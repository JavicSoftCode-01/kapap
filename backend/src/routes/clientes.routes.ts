import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as clientesController from '../controllers/clientes.controller';

const router = Router();

router.use(authenticate);

router.get('/', clientesController.getClientes);
router.get('/:id', clientesController.getClienteById);
router.post('/', clientesController.createCliente);
router.put('/:id', clientesController.updateCliente);
router.delete('/:id', clientesController.deleteCliente);

// Asignar o renovar membresía a un cliente
router.post('/:id/membresias', clientesController.assignMembresia);

// Cambiar estado de una membresía (ACTIVA / SUSPENDIDA / VENCIDA)
router.put('/membresias/:membresiaId/estado', clientesController.updateMembresiaStatus);

export default router;

