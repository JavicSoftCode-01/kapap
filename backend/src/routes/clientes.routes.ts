import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const router = Router();
const clienteCtrl = crudFactory(prisma.cliente);

router.use(authenticate);

router.get('/', clienteCtrl.getAll);
router.get('/:id', clienteCtrl.getById);
router.post('/', clienteCtrl.create);
router.put('/:id', clienteCtrl.update);
router.delete('/:id', clienteCtrl.remove);

export default router;
