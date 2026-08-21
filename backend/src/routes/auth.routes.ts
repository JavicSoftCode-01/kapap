import { Router } from 'express';
import { login, register, getUsuarios, updateUsuarioRol, updateUsuario, deleteUsuario, getMe } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

// Rutas públicas
router.post('/login', login);
router.post('/register', register);

// Rutas internas de administración de usuarios y roles
router.get('/me', authenticate, getMe);
router.get('/usuarios', authenticate, getUsuarios);
router.put('/usuarios/:id', authenticate, updateUsuario);
router.patch('/usuarios/:id/rol', authenticate, updateUsuarioRol);
router.delete('/usuarios/:id', authenticate, deleteUsuario);

export default router;
