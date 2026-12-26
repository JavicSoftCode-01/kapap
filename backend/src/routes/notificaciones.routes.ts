import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as notificacionesController from '../controllers/notificaciones.controller';

const router = Router();

router.use(authenticate);

// Fase 3: Endpoint de Alertas Proactivas de Membresías (caducan en <= 2 días)
router.get('/alertas-membresias', notificacionesController.getAlertasMembresias);

// Alertas de Stock y Caducidad acotadas para el centro de notificaciones
router.get('/alertas-stock', notificacionesController.getAlertasStock);

// Alertas de Devoluciones a Alumnos por Retiro o Baja de Docente Titular
router.get('/alertas-devoluciones-docentes', notificacionesController.getAlertasDevolucionesDocentes);

export default router;
