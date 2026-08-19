import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const router = Router();
const metodoPagoCtrl = crudFactory(prisma.metodoPago);

router.use(authenticate);

router.get('/', metodoPagoCtrl.getAll);
router.get('/:id', metodoPagoCtrl.getById);
router.post('/', metodoPagoCtrl.create);
router.put('/:id', metodoPagoCtrl.update);
router.delete('/:id', metodoPagoCtrl.remove);

export default router;
