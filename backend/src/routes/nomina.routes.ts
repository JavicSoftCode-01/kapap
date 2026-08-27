import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as nominaController from '../controllers/nomina.controller';

const router = Router();

router.use(authenticate);

// Generar pago (nómina) para un empleado en un período
router.post('/', nominaController.createPago);

// Marcar pago como realizado
router.patch('/:id/pagar', nominaController.markAsPagado);

// Listar nómina
router.get('/', nominaController.getNomina);

export default router;
