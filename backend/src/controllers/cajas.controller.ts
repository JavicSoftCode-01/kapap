import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

export const getCajaActiva = catchAsync(async (req: AuthRequest, res: Response) => {
  const usuario_id = req.user?.id;
  // Note: auth middleware ensures req.user exists, but keeping the check for safety if needed
  if (!usuario_id) {
    return res.status(401).json({ error: 'No autorizado' });
  }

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
});

export const getAllCajas = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.caja.findMany({
    orderBy: { fecha_creacion: 'desc' },
    include: { usuario: { select: { username: true } } }
  });
  res.json({ data });
});

export const abrirCaja = catchAsync(async (req: AuthRequest, res: Response) => {
  const { monto_inicial } = req.body;
  const usuario_id = req.user?.id;
  if (!usuario_id) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const monto = Number(monto_inicial);
  if (monto_inicial === undefined || monto < 0 || isNaN(monto)) {
    return res.status(400).json({ error: 'El monto inicial debe ser un número mayor o igual a 0.' });
  }

  const cajaAbierta = await prisma.caja.findFirst({
    where: { usuario_id, fecha_cierre: null, eliminado: false }
  });
  
  if (cajaAbierta) {
    return res.status(400).json({ error: 'Ya tienes una sesión de caja abierta activa.' });
  }

  const caja = await prisma.caja.create({
    data: {
      usuario_id,
      monto_inicial: monto
    }
  });

  res.status(201).json({ data: caja });
});

export const cerrarCaja = catchAsync(async (req: Request, res: Response) => {
  const caja = await prisma.caja.update({
    where: { id: Number(req.params.id) },
    data: { fecha_cierre: new Date() }
  });
  res.json({ data: caja });
});
