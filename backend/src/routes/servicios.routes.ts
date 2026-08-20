import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';
import { handleApiError } from '../utils/errorHandler';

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
      },
      orderBy: { fecha_creacion: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

router.get('/:id', servicioCtrl.getById);
router.post('/', servicioCtrl.create);
router.put('/:id', servicioCtrl.update);
router.delete('/:id', servicioCtrl.remove);

// Endpoints for nested entities (Planes & Horarios)
router.post('/:id/planes', async (req, res) => {
  try {
    const { tipo_plan, precio, matricula } = req.body;
    if (!tipo_plan || precio === undefined) {
      return res.status(400).json({ error: 'El tipo de plan y el precio son obligatorios.' });
    }

    const data = await prisma.plan.create({
      data: {
        tipo_plan,
        precio: Number(precio),
        matricula: matricula ? Number(matricula) : null,
        servicio_id: Number(req.params.id)
      }
    });
    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

router.delete('/planes/:planId', async (req, res) => {
  try {
    await prisma.plan.update({
      where: { id: Number(req.params.planId) },
      data: { eliminado: true }
    });
    res.json({ message: 'Plan eliminado correctamente' });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

router.post('/:id/horarios', async (req, res) => {
  try {
    const { dias, hora_inicio, hora_fin, cupo_maximo } = req.body;
    if (!dias || !hora_inicio || !hora_fin) {
      return res.status(400).json({ error: 'Los días y horarios de inicio/fin son obligatorios.' });
    }

    const data = await prisma.horario.create({
      data: {
        dias,
        hora_inicio,
        hora_fin,
        cupo_maximo: cupo_maximo ? Number(cupo_maximo) : 20,
        servicio_id: Number(req.params.id)
      }
    });
    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

router.delete('/horarios/:horarioId', async (req, res) => {
  try {
    await prisma.horario.update({
      where: { id: Number(req.params.horarioId) },
      data: { eliminado: true }
    });
    res.json({ message: 'Horario eliminado correctamente' });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

export default router;
