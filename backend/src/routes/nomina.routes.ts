import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as nominaController from '../controllers/nomina.controller';

const router = Router();

router.use(authenticate);

// Alertas de pagos vencidos o pendientes de nómina
router.get('/alertas-pendientes', nominaController.getAlertasPendientesNomina);

// Consultar deuda pendiente de un empleado antes de liquidar
router.get('/empleado/:id/deuda', nominaController.getDeudaPendienteEmpleado);

// Detectar el siguiente ciclo laboral pendiente a liquidar (regla secuencial de fecha a fecha)
router.get('/siguiente-ciclo/:empleadoId', nominaController.getSiguienteCicloEmpleado);

// Previsualizar liquidación automatizada con cruce de asistencia (sin persistir)
router.post('/preview-automatica', nominaController.previewNominaAutomatica);

// Generar liquidación automatizada tipo factura con cruce de asistencia (transacción atómica)
router.post('/liquidar-automatica', nominaController.liquidarNominaAutomatica);

// Generar pago o liquidación tradicional (total o parcial)
router.post('/', nominaController.createPago);

// Registrar abono a un pago parcial existente
router.post('/:id/abono', nominaController.createAbono);

// Marcar pago completo
router.patch('/:id/pagar', nominaController.markAsPagado);

// Listar nómina e historial
router.get('/', nominaController.getNomina);

export default router;
