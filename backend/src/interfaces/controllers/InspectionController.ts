import type { Request, Response } from 'express';
import type { Includeable, WhereOptions } from 'sequelize';

import { sequelize } from '../../infrastructure/database/sequelize';
import { authenticatedUserId } from '../../infrastructure/middleware/authenticatedUserId';
import { validateInspection } from '../../infrastructure/services/inspectionValidation';
import type { InspectionAttributes } from '../../models/inspectionmodel';
import { Inspection, InspectionPhoto, InspectionSequence, InspectionType } from '../../models/inspectionmodel';
import User from '../../models/usermodel';

const CARD_SUFFIX = '7391';

class SequenceExhaustedError extends Error {}

function routeId(value: string | string[] | undefined): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id <= 4294967295 ? id : null;
}

function serializeInspection(inspection: Inspection) {
  if (!inspection.tipo || !inspection.fotos) {
    throw new Error('La inspección no incluye su tipo o sus fotografías');
  }
  return {
    id: inspection.id,
    codigo: inspection.codigo,
    nombreSitio: inspection.nombreSitio,
    tipo: { id: inspection.tipo.id, nombre: inspection.tipo.nombre },
    fechaInspeccion: inspection.fechaInspeccion,
    estado: inspection.estado,
    severidad: inspection.severidad,
    observaciones: inspection.observaciones,
    requiereSeguimiento: Boolean(inspection.requiereSeguimiento),
    fechaSeguimiento: inspection.fechaSeguimiento,
    fotos: inspection.fotos.map((foto) => ({
      id: foto.id,
      url: `/api/inspecta/fotos/${foto.id}`,
    })),
  };
}

const inspectionIncludes: Includeable[] = [
  { model: InspectionType, as: 'tipo', attributes: ['id', 'nombre'] },
  { model: InspectionPhoto, as: 'fotos', attributes: ['id', 'orden'], separate: true, order: [['orden', 'ASC']] },
];

export const listTypes = async (req: Request, res: Response): Promise<Response> => {
  if (authenticatedUserId(req) === null) return res.status(401).json({ error: 'Sesión inválida' });
  const types = await InspectionType.findAll({ attributes: ['id', 'nombre'], order: [['nombre', 'ASC']] });
  return res.json(types);
};

export const createInspection = async (req: Request, res: Response): Promise<Response> => {
  const userId = authenticatedUserId(req);
  if (userId === null) return res.status(401).json({ error: 'Sesión inválida' });
  const validation = validateInspection(req.body);
  if (!validation.ok) return res.status(422).json({ error: validation.error });

  const user = await User.findByPk(userId, { attributes: ['id_user'] });
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  const category = await InspectionType.findByPk(validation.value.tipoId);
  if (!category) return res.status(422).json({ error: 'El tipo de inspección no existe' });

  try {
    const inspection = await sequelize.transaction(async (transaction) => {
      await sequelize.query(
        'INSERT INTO inspecta_secuencias (`userId`, `ultimoNumero`) VALUES (:userId, 0) ' +
          'ON DUPLICATE KEY UPDATE `userId` = VALUES(`userId`)',
        { replacements: { userId }, transaction }
      );
      const sequence = await InspectionSequence.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!sequence) throw new Error('No se pudo obtener el correlativo de inspección');
      if (sequence.ultimoNumero >= 999) throw new SequenceExhaustedError();
      sequence.ultimoNumero += 1;
      await sequence.save({ transaction });

      const { fotos, ...data } = validation.value;
      const saved = await Inspection.create({
        ...data,
        userId,
        numero: sequence.ultimoNumero,
        codigo: `INS-${CARD_SUFFIX}-${String(sequence.ultimoNumero).padStart(3, '0')}`,
      }, { transaction });
      for (const [index, foto] of fotos.entries()) {
        await InspectionPhoto.create({
          inspeccionId: saved.id,
          orden: index + 1,
          mimeType: foto.mimeType,
          contenido: foto.contenido,
        }, { transaction });
      }
      return saved;
    });
    return res.status(201).json({ id: inspection.id, codigo: inspection.codigo });
  } catch (error) {
    if (error instanceof SequenceExhaustedError) {
      return res.status(409).json({ error: 'Se agotaron los correlativos de inspección del usuario' });
    }
    throw error;
  }
};

export const listInspections = async (req: Request, res: Response): Promise<Response> => {
  const userId = authenticatedUserId(req);
  if (userId === null) return res.status(401).json({ error: 'Sesión inválida' });
  const estado = req.query.estado;
  if (estado !== undefined && estado !== 'conforme' && estado !== 'no_conforme') {
    return res.status(422).json({ error: 'El filtro de estado es inválido' });
  }
  const where: WhereOptions<InspectionAttributes> = { userId };
  if (estado === 'conforme' || estado === 'no_conforme') where.estado = estado;

  const inspections = await Inspection.findAll({
    where,
    include: inspectionIncludes,
    order: [['id', 'DESC']],
  });
  return res.json(inspections.map(serializeInspection));
};

export const getInspection = async (req: Request, res: Response): Promise<Response> => {
  const userId = authenticatedUserId(req);
  if (userId === null) return res.status(401).json({ error: 'Sesión inválida' });
  const id = routeId(req.params.id);
  if (id === null) return res.status(404).json({ error: 'Inspección no encontrada' });

  const inspection = await Inspection.findOne({ where: { id, userId }, include: inspectionIncludes });
  if (!inspection) return res.status(404).json({ error: 'Inspección no encontrada' });
  return res.json(serializeInspection(inspection));
};

export const deleteInspection = async (req: Request, res: Response): Promise<Response> => {
  const userId = authenticatedUserId(req);
  if (userId === null) return res.status(401).json({ error: 'Sesión inválida' });
  const id = routeId(req.params.id);
  if (id === null) return res.status(404).json({ error: 'Inspección no encontrada' });
  const deleted = await Inspection.destroy({ where: { id, userId } });
  return deleted ? res.status(204).send() : res.status(404).json({ error: 'Inspección no encontrada' });
};

export const getPhoto = async (req: Request, res: Response): Promise<Response> => {
  const userId = authenticatedUserId(req);
  if (userId === null) return res.status(401).json({ error: 'Sesión inválida' });
  const id = routeId(req.params.id);
  if (id === null) return res.status(404).json({ error: 'Fotografía no encontrada' });
  const photo = await InspectionPhoto.findOne({
    where: { id },
    include: [{ model: Inspection, as: 'inspeccion', where: { userId }, attributes: [] }],
  });
  if (!photo) return res.status(404).json({ error: 'Fotografía no encontrada' });
  return res
    .set({ 'Content-Type': photo.mimeType, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' })
    .send(photo.contenido);
};
