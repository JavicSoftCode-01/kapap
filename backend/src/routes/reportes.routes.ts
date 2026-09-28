import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as reportesController from '../controllers/reportes.controller';

const router = Router();

router.use(authenticate);

// Resumen del dashboard gerencial
router.get('/resumen', reportesController.getResumen);

// Ventas agrupadas por día (últimos 30 días)
router.get('/ventas-recientes', reportesController.getVentasRecientes);

// Métricas de facturación y devoluciones (Ganancia neta sin devoluciones, total reembolsado)
router.get('/metricas', reportesController.getMetricas);

export default router;
