import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const router = Router();
const empleadoCtrl = crudFactory(prisma.empleado);

router.use(authenticate);

// Listar empleados activos
router.get('/', async (req, res) => {
  try {
    const data = await prisma.empleado.findMany({
      where: { eliminado: false },
      orderBy: { nombre: 'asc' }
    });
    res.json({ data });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', empleadoCtrl.getById);
router.post('/', empleadoCtrl.create);
router.put('/:id', empleadoCtrl.update);
router.delete('/:id', empleadoCtrl.remove);

// Registrar asistencia
router.post('/:id/asistencia', async (req, res) => {
  try {
    const { hora_entrada, hora_salida, horas_trabajadas, observacion } = req.body;
    const data = await prisma.asistencia.create({
      data: {
        empleado_id: Number(req.params.id),
        hora_entrada,
        hora_salida,
        horas_trabajadas: horas_trabajadas || 0,
        observacion
      }
    });
    res.status(201).json({ data });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Obtener asistencias del empleado
router.get('/:id/asistencia', async (req, res) => {
  try {
    const data = await prisma.asistencia.findMany({
      where: { empleado_id: Number(req.params.id) },
      orderBy: { fecha: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
