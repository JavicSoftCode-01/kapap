import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as devolucionesController from '../controllers/devoluciones.controller';

const router = Router();

router.use(authenticate);

// Listar historial de devoluciones / reembolsos con paginación
router.get('/', devolucionesController.getAllDevoluciones);

// Procesar reembolso proporcional de membresía en caja registradora
router.post('/reembolso-membresia', devolucionesController.procesarReembolsoMembresia);

export default router;
