import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as reportesController from '../controllers/reportes.controller';

const router = Router();

router.use(authenticate);

// Resumen del dashboard gerencial
router.get('/resumen', reportesController.getResumen);

// Ventas agrupadas por día (últimos 30 días)
router.get('/ventas-recientes', reportesController.getVentasRecientes);

export default router;
