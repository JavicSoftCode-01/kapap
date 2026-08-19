import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const router = Router();
const servicioCtrl = crudFactory(prisma.servicio);

router.use(authenticate);

// Override GET to include planes and horarios
router.get('/', async (req, res) => {
  try {
    const data = await prisma.servicio.findMany({
      where: { eliminado: false },
      include: {
        planes: { where: { eliminado: false } },
        horarios: { where: { eliminado: false } }
      }
    });
    res.json({ data });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', servicioCtrl.getById);
router.post('/', servicioCtrl.create);
router.put('/:id', servicioCtrl.update);
router.delete('/:id', servicioCtrl.remove);

// Endpoints for nested entities (Planes & Horarios)
router.post('/:id/planes', async (req, res) => {
  try {
    const data = await prisma.plan.create({
      data: {
        ...req.body,
        servicio_id: Number(req.params.id)
      }
    });
    res.status(201).json({ data });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/:id/horarios', async (req, res) => {
  try {
    const data = await prisma.horario.create({
      data: {
        ...req.body,
        servicio_id: Number(req.params.id)
      }
    });
    res.status(201).json({ data });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
