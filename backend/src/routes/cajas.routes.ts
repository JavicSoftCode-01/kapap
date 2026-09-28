import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as cajasController from '../controllers/cajas.controller';

const router = Router();

router.use(authenticate);

// Obtener la caja activa del usuario actual
router.get('/activa', cajasController.getCajaActiva);

// Obtener el estado actual consolidado y agrupado por método de pago para arqueo
router.get('/estado-actual', cajasController.getEstadoActualCaja);

// Listar todas las cajas
router.get('/', cajasController.getAllCajas);

// Apertura de caja
router.post('/apertura', cajasController.abrirCaja);

// Cierre de caja
router.post('/:id/cierre', cajasController.cerrarCaja);

export default router;

