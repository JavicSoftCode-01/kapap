import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';
import { handleApiError } from '../utils/errorHandler';

const router = Router();
const clienteCtrl = crudFactory(prisma.cliente);

router.use(authenticate);

// Listar clientes con membresías activas, historial de planes y conteo de compras
router.get('/', async (req, res) => {
  try {
    const data = await prisma.cliente.findMany({
      where: { eliminado: false },
      include: {
        membresias: {
          where: { eliminado: false },
          include: {
            plan: {
              include: { servicio: true }
            },
            horario: true
          },
          orderBy: { fecha_creacion: 'desc' }
        },
        _count: {
          select: { ventas: { where: { eliminado: false } } }
        }
      },
      orderBy: { fecha_creacion: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

router.get('/:id', clienteCtrl.getById);

router.post('/', async (req, res) => {
  try {
    const { nombre, cedula, telefono } = req.body;
    if (!nombre || !cedula || !telefono) {
      return res.status(400).json({ error: 'Nombre, cédula y teléfono son campos obligatorios.' });
    }

    const data = await prisma.cliente.create({
      data: {
        nombre: nombre.trim(),
        cedula: cedula.trim(),
        telefono: telefono.trim(),
      },
      include: {
        membresias: {
          include: { plan: { include: { servicio: true } }, horario: true }
        }
      }
    });

    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { nombre, cedula, telefono } = req.body;
    const data = await prisma.cliente.update({
      where: { id: Number(req.params.id) },
      data: {
        ...(nombre ? { nombre: nombre.trim() } : {}),
        ...(cedula ? { cedula: cedula.trim() } : {}),
        ...(telefono ? { telefono: telefono.trim() } : {}),
      },
      include: {
        membresias: {
          include: { plan: { include: { servicio: true } }, horario: true }
        }
      }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

router.delete('/:id', clienteCtrl.remove);

// Asignar o renovar membresía a un cliente
router.post('/:id/membresias', async (req, res) => {
  try {
    const cliente_id = Number(req.params.id);
    const { plan_id, horario_id, fecha_inicio, meses_duracion } = req.body;

    if (!plan_id) {
      return res.status(400).json({ error: 'Debes seleccionar un plan de membresía.' });
    }

    const start = fecha_inicio ? new Date(fecha_inicio) : new Date();
    const end = new Date(start);
    const duracionMeses = Number(meses_duracion) || 1;
    end.setMonth(end.getMonth() + duracionMeses);

    const membresia = await prisma.membresia.create({
      data: {
        cliente_id,
        plan_id: Number(plan_id),
        horario_id: horario_id ? Number(horario_id) : null,
        fecha_inicio: start,
        fecha_fin: end,
        estado: 'ACTIVA',
      },
      include: {
        plan: { include: { servicio: true } },
        horario: true,
      }
    });

    res.status(201).json({ data: membresia });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

// Cambiar estado de una membresía (ACTIVA / SUSPENDIDA / VENCIDA)
router.put('/membresias/:membresiaId/estado', async (req, res) => {
  try {
    const { estado } = req.body;
    const data = await prisma.membresia.update({
      where: { id: Number(req.params.membresiaId) },
      data: { estado },
      include: { plan: { include: { servicio: true } }, horario: true }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

export default router;
