import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../../middlewares/auth.middleware';

export function createTestToken(payload: { id?: number; rol?: string } = {}): string {
  const defaultPayload = {
    id: payload.id ?? 1,
    rol: payload.rol ?? 'SUPERADMIN',
  };
  return jwt.sign(defaultPayload, getJwtSecret(), { expiresIn: '1h' });
}

export function createAuthHeaders(payload: { id?: number; rol?: string } = {}) {
  const token = createTestToken(payload);
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}
