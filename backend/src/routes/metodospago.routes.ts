import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as metodospagoController from '../controllers/metodospago.controller';

const router = Router();

router.use(authenticate);

router.get('/', metodospagoController.getAllMetodosPago);
router.get('/:id', metodospagoController.getMetodoPagoById);
router.post('/', metodospagoController.createMetodoPago);
router.put('/:id', metodospagoController.updateMetodoPago);
router.delete('/:id', metodospagoController.deleteMetodoPago);

export default router;

