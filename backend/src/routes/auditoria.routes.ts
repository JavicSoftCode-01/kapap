import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as auditoriaController from '../controllers/auditoria.controller';

const router = Router();

router.use(authenticate);

/**
 * GET /api/v1/auditoria
 * Retorna los logs de trazabilidad y eventos de seguridad y operación del sistema
 */
router.get('/', auditoriaController.getAuditoria);

export default router;
