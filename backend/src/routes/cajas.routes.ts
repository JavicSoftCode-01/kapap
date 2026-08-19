import { Router } from 'express';
import { authenticate, AuthRequest } from '../middlewares/auth.middleware';
import prisma from '../db';

const router = Router();

router.use(authenticate);

// Listar todas las cajas
router.get('/', async (req, res) => {
  try {
    const data = await prisma.caja.findMany({
      orderBy: { fecha_creacion: 'desc' },
      include: { usuario: { select: { username: true } } }
    });
    res.json({ data });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Apertura de caja
router.post('/apertura', async (req: AuthRequest, res) => {
  try {
    const { monto_inicial } = req.body;
    const usuario_id = req.user?.id;
    if (!usuario_id) return res.status(401).json({ error: 'Unauthorized' });

    // Verificar si ya hay una caja abierta para este usuario
    const cajaAbierta = await prisma.caja.findFirst({
      where: { usuario_id, fecha_cierre: null, eliminado: false }
    });
    if (cajaAbierta) throw new Error('Ya tienes una caja abierta.');

    const caja = await prisma.caja.create({
      data: {
        usuario_id,
        monto_inicial
      }
    });
    res.status(201).json({ data: caja });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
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
    res.status(400).json({ error: err.message });
  }
});

export default router;
