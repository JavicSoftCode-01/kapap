import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as ventasController from '../controllers/ventas.controller';
import * as devolucionesController from '../controllers/devoluciones.controller';

const router = Router();

router.use(authenticate);

// Crear una venta (Transaccional)
router.post('/', ventasController.createVenta);

// Listar ventas
router.get('/', ventasController.getVentas);

// Obtener detalle de una venta por ID (con devoluciones)
router.get('/:id', devolucionesController.getVentaById);

// Registrar devolución parcial o total de una venta
router.post('/:id/devolucion', devolucionesController.procesarDevolucionVenta);

export default router;

