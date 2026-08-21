import { Router } from 'express';
import { login, register, getUsuarios, updateUsuarioRol, getMe } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

// Rutas públicas
router.post('/login', login);
router.post('/register', register);

// Rutas internas de administración de usuarios y roles
router.get('/me', authenticate, getMe);
router.get('/usuarios', authenticate, getUsuarios);
router.patch('/usuarios/:id/rol', authenticate, updateUsuarioRol);

export default router;
