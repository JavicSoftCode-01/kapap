import { Router } from 'express';
import { login, register, getUsuarios, updateUsuarioRol, updateUsuario, deleteUsuario, getMe } from '../controllers/auth.controller';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware';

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

// Rutas de sesión propia (Autenticación requerida)
router.get('/me', authenticate, getMe);

// Rutas de administración interna de usuarios y roles (Requiere Autenticación + Autorización ADMIN)
router.get('/usuarios', authenticate, authorizeRoles('ADMIN'), getUsuarios);
router.put('/usuarios/:id', authenticate, authorizeRoles('ADMIN'), updateUsuario);
router.patch('/usuarios/:id/rol', authenticate, authorizeRoles('ADMIN'), updateUsuarioRol);
router.delete('/usuarios/:id', authenticate, authorizeRoles('ADMIN'), deleteUsuario);

export default router;
