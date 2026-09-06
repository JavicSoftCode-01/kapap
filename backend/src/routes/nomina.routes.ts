import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as nominaController from '../controllers/nomina.controller';

const router = Router();

router.use(authenticate);

// Alertas de pagos vencidos o pendientes de nómina
router.get('/alertas-pendientes', nominaController.getAlertasPendientesNomina);

// Consultar deuda pendiente de un empleado antes de liquidar
router.get('/empleado/:id/deuda', nominaController.getDeudaPendienteEmpleado);

// Generar pago o liquidación (total o parcial)
router.post('/', nominaController.createPago);

// Registrar abono a un pago parcial existente
router.post('/:id/abono', nominaController.createAbono);

// Marcar pago completo
router.patch('/:id/pagar', nominaController.markAsPagado);

// Listar nómina e historial
router.get('/', nominaController.getNomina);

export default router;
