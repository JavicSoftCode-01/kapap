import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as ventasController from '../controllers/ventas.controller';

const router = Router();

router.use(authenticate);

// Crear una venta (Transaccional)
router.post('/', ventasController.createVenta);

// Listar ventas
router.get('/', ventasController.getVentas);

export default router;

