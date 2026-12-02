import type { Request } from 'express';

export function authenticatedUserId(req: Request): number | null {
  const id = (req as Request & { userId?: unknown }).userId;
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : null;
}
