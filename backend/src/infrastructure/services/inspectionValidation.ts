import { Buffer } from 'node:buffer';

import type { InspectionSeverity, InspectionStatus } from '../../models/inspectionmodel';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_BASE64_LENGTH = Math.ceil(MAX_PHOTO_BYTES / 3) * 4;

interface PhotoInput {
  mimeType: 'image/jpeg' | 'image/png';
  contenido: Buffer;
}

export interface ValidInspection {
  nombreSitio: string;
  tipoId: number;
  fechaInspeccion: string;
  estado: InspectionStatus;
  severidad: InspectionSeverity | null;
  observaciones: string | null;
  requiereSeguimiento: boolean;
  fechaSeguimiento: string | null;
  fotos: PhotoInput[];
}

type ValidationResult = { ok: true; value: ValidInspection } | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1000-01-01') {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function todayInGuatemala(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Guatemala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (type: Intl.DateTimeFormatPartTypes): string => {
    const value = parts.find((part) => part.type === type)?.value;
    if (!value) throw new Error(`No se pudo determinar la fecha actual: ${type}`);
    return value;
  };
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function parsePhoto(value: unknown): PhotoInput | null {
  if (!isRecord(value) || (value.mimeType !== 'image/jpeg' && value.mimeType !== 'image/png')) return null;
  if (
    typeof value.base64 !== 'string' ||
    !value.base64 ||
    value.base64.length > MAX_BASE64_LENGTH ||
    value.base64.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(value.base64)
  ) return null;

  const contenido = Buffer.from(value.base64, 'base64');
  if (!contenido.length || contenido.length > MAX_PHOTO_BYTES || contenido.toString('base64') !== value.base64) {
    return null;
  }
  const isJpeg = contenido.length >= 4 &&
    contenido[0] === 0xff && contenido[1] === 0xd8 && contenido[2] === 0xff &&
    contenido[contenido.length - 2] === 0xff && contenido[contenido.length - 1] === 0xd9;
  const isPng = contenido.length >= 8 &&
    contenido.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if ((value.mimeType === 'image/jpeg' && !isJpeg) || (value.mimeType === 'image/png' && !isPng)) return null;
  return { mimeType: value.mimeType, contenido };
}

export function validateInspection(body: unknown): ValidationResult {
  if (!isRecord(body)) return { ok: false, error: 'Los datos de la inspección son inválidos' };

  const nombreSitio = typeof body.nombreSitio === 'string' ? body.nombreSitio.trim() : '';
  if (nombreSitio.length < 5 || nombreSitio.length > 60) {
    return { ok: false, error: 'El nombre del sitio debe tener entre 5 y 60 caracteres' };
  }
  if (typeof body.tipoId !== 'number' || !Number.isSafeInteger(body.tipoId) || body.tipoId < 1 || body.tipoId > 4294967295) {
    return { ok: false, error: 'Selecciona un tipo de inspección válido' };
  }
  if (!validDate(body.fechaInspeccion) || body.fechaInspeccion > todayInGuatemala()) {
    return { ok: false, error: 'La fecha de inspección debe ser válida y no puede ser futura' };
  }
  if (body.estado !== 'conforme' && body.estado !== 'no_conforme') {
    return { ok: false, error: 'Selecciona un estado válido' };
  }

  let severidad: InspectionSeverity | null = null;
  if (body.estado === 'no_conforme') {
    if (body.severidad !== 'baja' && body.severidad !== 'media' && body.severidad !== 'alta' && body.severidad !== 'critica') {
      return { ok: false, error: 'Selecciona una severidad válida' };
    }
    severidad = body.severidad;
  } else if (body.severidad !== undefined && body.severidad !== null) {
    return { ok: false, error: 'Una inspección conforme no debe tener severidad' };
  }

  if (body.observaciones !== undefined && body.observaciones !== null && typeof body.observaciones !== 'string') {
    return { ok: false, error: 'Las observaciones deben ser texto' };
  }
  const observaciones = typeof body.observaciones === 'string' ? body.observaciones.trim() : '';
  if (Buffer.byteLength(observaciones, 'utf8') > 65535) {
    return { ok: false, error: 'Las observaciones son demasiado extensas' };
  }
  if (body.estado === 'no_conforme' && observaciones.length < 20) {
    return { ok: false, error: 'Una inspección no conforme requiere al menos 20 caracteres de observaciones' };
  }

  const requiereSeguimiento = body.requiereSeguimiento === undefined ? false : body.requiereSeguimiento;
  if (typeof requiereSeguimiento !== 'boolean') {
    return { ok: false, error: 'El indicador de seguimiento debe ser verdadero o falso' };
  }
  let fechaSeguimiento: string | null = null;
  if (requiereSeguimiento) {
    if (!validDate(body.fechaSeguimiento) || body.fechaSeguimiento <= body.fechaInspeccion) {
      return { ok: false, error: 'La fecha de seguimiento debe ser posterior a la inspección' };
    }
    fechaSeguimiento = body.fechaSeguimiento;
  } else if (body.fechaSeguimiento !== undefined && body.fechaSeguimiento !== null) {
    return { ok: false, error: 'La fecha de seguimiento requiere activar el seguimiento' };
  }

  if (!Array.isArray(body.fotos) || body.fotos.length < 1 || body.fotos.length > 3) {
    return { ok: false, error: 'Adjunta entre una y tres fotografías' };
  }
  if (severidad === 'critica' && body.fotos.length < 2) {
    return { ok: false, error: 'La severidad crítica requiere al menos dos fotografías' };
  }
  const fotos = body.fotos.map(parsePhoto);
  if (fotos.some((foto) => foto === null)) {
    return { ok: false, error: 'Cada fotografía debe ser JPEG o PNG válido y pesar como máximo 5 MiB' };
  }

  return {
    ok: true,
    value: {
      nombreSitio,
      tipoId: body.tipoId,
      fechaInspeccion: body.fechaInspeccion,
      estado: body.estado,
      severidad,
      observaciones: observaciones || null,
      requiereSeguimiento,
      fechaSeguimiento,
      fotos: fotos.filter((foto): foto is PhotoInput => foto !== null),
    },
  };
}
