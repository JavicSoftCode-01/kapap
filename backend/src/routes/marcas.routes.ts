import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';
import { handleApiError } from '../utils/errorHandler';

const router = Router();
const marcaCtrl = crudFactory(prisma.marca);

router.use(authenticate);

// Listar marcas con contador de productos y lista de artículos asociados
router.get('/', async (req, res) => {
  try {
    const data = await prisma.marca.findMany({
      where: { eliminado: false },
      include: {
        _count: {
          select: { productos: { where: { eliminado: false } } }
        },
        productos: {
          where: { eliminado: false },
          select: { id: true, nombre: true, stock: true, pvp: true }
        }
      },
      orderBy: { fecha_creacion: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

router.get('/:id', marcaCtrl.getById);
router.post('/', marcaCtrl.create);
router.put('/:id', marcaCtrl.update);
router.delete('/:id', marcaCtrl.remove);

export default router;
