import { Router } from 'express';
import { authenticate, AuthRequest } from '../middlewares/auth.middleware';
import prisma from '../db';
import { handleApiError } from '../utils/errorHandler';

const router = Router();

router.use(authenticate);

// Obtener la caja activa del usuario actual
router.get('/activa', async (req: AuthRequest, res) => {
  try {
    const usuario_id = req.user?.id;
    if (!usuario_id) return res.status(401).json({ error: 'No autorizado' });

    const caja = await prisma.caja.findFirst({
      where: {
        usuario_id,
        fecha_cierre: null,
        eliminado: false,
      },
      include: {
        usuario: { select: { username: true } },
        ventas: {
          where: { eliminado: false },
          include: { pagos: true, detalles: true },
        },
      },
    });

    res.json({ data: caja });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

// Listar todas las cajas
router.get('/', async (req, res) => {
  try {
    const data = await prisma.caja.findMany({
      orderBy: { fecha_creacion: 'desc' },
      include: { usuario: { select: { username: true } } }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

// Apertura de caja
router.post('/apertura', async (req: AuthRequest, res) => {
  try {
    const { monto_inicial } = req.body;
    const usuario_id = req.user?.id;
    if (!usuario_id) return res.status(401).json({ error: 'No autorizado' });

    if (monto_inicial === undefined || Number(monto_inicial) < 0) {
      return res.status(400).json({ error: 'El monto inicial debe ser un número mayor o igual a 0.' });
    }

    // Verificar si ya hay una caja abierta para este usuario
    const cajaAbierta = await prisma.caja.findFirst({
      where: { usuario_id, fecha_cierre: null, eliminado: false }
    });
    if (cajaAbierta) {
      return res.status(400).json({ error: 'Ya tienes una sesión de caja abierta activa.' });
    }

    const caja = await prisma.caja.create({
      data: {
        usuario_id,
        monto_inicial: Number(monto_inicial)
      }
    });
    res.status(201).json({ data: caja });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

// Cierre de caja
router.post('/:id/cierre', async (req, res) => {
  try {
    const caja = await prisma.caja.update({
      where: { id: Number(req.params.id) },
      data: { fecha_cierre: new Date() }
    });
    res.json({ data: caja });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

export default router;
