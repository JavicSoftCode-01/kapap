import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as devolucionesController from '../controllers/devoluciones.controller';

const router = Router();

router.use(authenticate);

// Listar historial de devoluciones / reembolsos con paginación
router.get('/', devolucionesController.getAllDevoluciones);

export default router;
