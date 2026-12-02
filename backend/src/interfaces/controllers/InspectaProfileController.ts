import type { Request, Response } from 'express';

import InspectaProfile from '../../models/inspectaprofilemodel';
import Profile from '../../models/profilemodel';
import User from '../../models/usermodel';

function authenticatedUserId(req: Request): number | null {
  const id = (req as Request & { userId?: unknown }).userId;
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validField(value: unknown, limit: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= limit ? trimmed : null;
}

export const getProfile = async (req: Request, res: Response): Promise<Response> => {
  const userId = authenticatedUserId(req);
  if (userId === null) return res.status(401).json({ error: 'Sesión inválida' });

  const user = await User.findByPk(userId, { attributes: ['id_user', 'nombre', 'apellido'] });
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

  const saved = await InspectaProfile.findByPk(userId);
  if (saved) {
    return res.json({
      nombreCompleto: saved.nombreCompleto,
      telefono: saved.telefono,
      cargo: saved.cargo,
      zonaAsignada: saved.zonaAsignada,
    });
  }

  const original = await Profile.findOne({
    attributes: ['telefono'],
    where: { userId },
    order: [['id', 'DESC']],
  });
  return res.json({
    nombreCompleto: [user.nombre, user.apellido].filter(Boolean).join(' '),
    telefono: original?.telefono ?? '',
    cargo: '',
    zonaAsignada: '',
  });
};

export const updateProfile = async (req: Request, res: Response): Promise<Response> => {
  const userId = authenticatedUserId(req);
  if (userId === null) return res.status(401).json({ error: 'Sesión inválida' });

  const data: unknown = req.body;
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return res.status(422).json({ error: 'Completa todos los campos dentro de los límites permitidos' });
  }
  const fields = data as Record<string, unknown>;
  const nombreCompleto = validField(fields.nombreCompleto, 200);
  const telefono = validField(fields.telefono, 50);
  const cargo = validField(fields.cargo, 100);
  const zonaAsignada = validField(fields.zonaAsignada, 100);
  if (!nombreCompleto || !telefono || !cargo || !zonaAsignada) {
    return res.status(422).json({ error: 'Completa todos los campos dentro de los límites permitidos' });
  }

  const user = await User.findByPk(userId, { attributes: ['id_user'] });
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

  const profile = {
    userId,
    nombreCompleto,
    telefono,
    cargo,
    zonaAsignada,
  };
  await InspectaProfile.upsert(profile);
  return res.json({
    nombreCompleto: profile.nombreCompleto,
    telefono: profile.telefono,
    cargo: profile.cargo,
    zonaAsignada: profile.zonaAsignada,
  });
};
