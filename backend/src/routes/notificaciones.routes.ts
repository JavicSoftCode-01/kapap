import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as notificacionesController from '../controllers/notificaciones.controller';

const router = Router();

router.use(authenticate);

// Fase 3: Endpoint de Alertas Proactivas de Membresías (caducan en <= 2 días)
router.get('/alertas-membresias', notificacionesController.getAlertasMembresias);

// Alertas de Stock y Caducidad acotadas para el centro de notificaciones
router.get('/alertas-stock', notificacionesController.getAlertasStock);

export default router;
