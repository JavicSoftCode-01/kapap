import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const router = Router();
const productoCtrl = crudFactory(prisma.producto);

router.use(authenticate);

// Extend generic crud with related data
router.get('/', async (req, res) => {
  try {
    const data = await prisma.producto.findMany({ 
      where: { eliminado: false },
      include: { marca: true, proveedor: true } 
    });
    res.json({ data });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', productoCtrl.getById);
router.post('/', productoCtrl.create);
router.put('/:id', productoCtrl.update);
router.delete('/:id', productoCtrl.remove);

export default router;
