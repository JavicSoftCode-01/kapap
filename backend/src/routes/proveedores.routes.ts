import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';
import { handleApiError } from '../utils/errorHandler';

const router = Router();
const proveedorCtrl = crudFactory(prisma.proveedor);

router.use(authenticate);

// Listar proveedores incluyendo contador de productos suministrados
router.get('/', async (req, res) => {
  try {
    const data = await prisma.proveedor.findMany({
      where: { eliminado: false },
      include: {
        _count: {
          select: { productos: { where: { eliminado: false } } }
        }
      },
      orderBy: { fecha_creacion: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

router.get('/:id', proveedorCtrl.getById);
router.post('/', proveedorCtrl.create);
router.put('/:id', proveedorCtrl.update);
router.delete('/:id', proveedorCtrl.remove);

export default router;
