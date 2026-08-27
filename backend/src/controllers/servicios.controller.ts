import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const servicioCrud = crudFactory(prisma.servicio);

// Override GET to include planes and horarios
export const getServicios = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.servicio.findMany({
    where: { eliminado: false },
    include: {
      planes: { where: { eliminado: false } },
      horarios: { where: { eliminado: false } }
    },
    orderBy: { fecha_creacion: 'desc' }
  });
  res.json({ data });
});

export const getServicioById = servicioCrud.getById;
export const createServicio = servicioCrud.create;
export const updateServicio = servicioCrud.update;
export const deleteServicio = servicioCrud.remove;

// Endpoints for nested entities (Planes & Horarios)
export const createPlan = catchAsync(async (req: Request, res: Response) => {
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
});

export const deletePlan = catchAsync(async (req: Request, res: Response) => {
  await prisma.plan.update({
    where: { id: Number(req.params.planId) },
    data: { eliminado: true }
  });
  res.json({ message: 'Plan eliminado correctamente' });
});

export const createHorario = catchAsync(async (req: Request, res: Response) => {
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
});

export const deleteHorario = catchAsync(async (req: Request, res: Response) => {
  await prisma.horario.update({
    where: { id: Number(req.params.horarioId) },
    data: { eliminado: true }
  });
  res.json({ message: 'Horario eliminado correctamente' });
});
