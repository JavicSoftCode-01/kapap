import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const router = Router();
const proveedorCtrl = crudFactory(prisma.proveedor);

router.use(authenticate);

router.get('/', proveedorCtrl.getAll);
router.get('/:id', proveedorCtrl.getById);
router.post('/', proveedorCtrl.create);
router.put('/:id', proveedorCtrl.update);
router.delete('/:id', proveedorCtrl.remove);

export default router;
