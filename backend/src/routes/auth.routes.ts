import { Router } from 'express';
import { login, register, getUsuarios, updateUsuarioRol, updateUsuario, deleteUsuario, getMe } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';

import rateLimit from 'express-rate-limit';

const router = Router();

// Limitador de seguridad estricto contra ataques de fuerza bruta en autenticación (15 intentos cada 15 min)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { error: 'Demasiados intentos de acceso desde esta IP. Por favor espere 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rutas públicas con protección anti-fuerza bruta
router.post('/login', authLimiter, login);
router.post('/register', authLimiter, register);

// Rutas internas de administración de usuarios y roles
router.get('/me', authenticate, getMe);
router.get('/usuarios', authenticate, getUsuarios);
router.put('/usuarios/:id', authenticate, updateUsuario);
router.patch('/usuarios/:id/rol', authenticate, updateUsuarioRol);
router.delete('/usuarios/:id', authenticate, deleteUsuario);

export default router;
