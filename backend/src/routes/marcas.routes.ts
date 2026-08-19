import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const router = Router();
const marcaCtrl = crudFactory(prisma.marca);

router.use(authenticate);

router.get('/', marcaCtrl.getAll);
router.get('/:id', marcaCtrl.getById);
router.post('/', marcaCtrl.create);
router.put('/:id', marcaCtrl.update);
router.delete('/:id', marcaCtrl.remove);

export default router;
