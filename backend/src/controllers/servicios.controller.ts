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

export const createServicio = catchAsync(async (req: Request, res: Response) => {
  const { nombre, descripcion } = req.body;
  const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';

  if (!cleanNombre || cleanNombre.length < 3 || cleanNombre.length > 40) {
    return res.status(400).json({ error: 'El nombre de la disciplina debe tener entre 3 y 40 caracteres.' });
  }

  if (descripcion && typeof descripcion === 'string' && descripcion.trim().length > 150) {
    return res.status(400).json({ error: 'La descripción no puede superar los 150 caracteres.' });
  }

  // Validación case-insensitive para evitar disciplinas duplicadas
  const targetLower = cleanNombre.toLowerCase();
  const allActives = await prisma.servicio.findMany({
    where: { eliminado: false },
    select: { id: true, nombre: true }
  });

  const duplicate = allActives.find((s) => s.nombre.trim().toLowerCase() === targetLower);
  if (duplicate) {
    return res.status(409).json({ error: `La disciplina "${cleanNombre}" ya se encuentra registrada.` });
  }

  const data = await prisma.servicio.create({
    data: {
      nombre: cleanNombre,
      descripcion: descripcion && typeof descripcion === 'string' ? descripcion.trim() : null,
      estado: req.body.estado !== undefined ? Boolean(req.body.estado) : true,
    },
  });

  res.status(201).json({ data });
});

export const updateServicio = catchAsync(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { nombre, descripcion, estado } = req.body;

  const currentServicio = await prisma.servicio.findUnique({ where: { id } });
  if (!currentServicio) {
    return res.status(404).json({ error: 'Disciplina / servicio no encontrado.' });
  }

  const dataToUpdate: any = {};

  if (nombre !== undefined) {
    const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';
    if (!cleanNombre || cleanNombre.length < 3 || cleanNombre.length > 40) {
      return res.status(400).json({ error: 'El nombre de la disciplina debe tener entre 3 y 40 caracteres.' });
    }

    const targetLower = cleanNombre.toLowerCase();
    const otherActives = await prisma.servicio.findMany({
      where: {
        id: { not: id },
        eliminado: false,
      },
      select: { id: true, nombre: true }
    });

    const duplicate = otherActives.find((s) => s.nombre.trim().toLowerCase() === targetLower);
    if (duplicate) {
      return res.status(409).json({ error: `La disciplina "${cleanNombre}" ya se encuentra registrada.` });
    }

    dataToUpdate.nombre = cleanNombre;
  }

  if (descripcion !== undefined) {
    if (descripcion && typeof descripcion === 'string' && descripcion.trim().length > 150) {
      return res.status(400).json({ error: 'La descripción no puede superar los 150 caracteres.' });
    }
    dataToUpdate.descripcion = descripcion && typeof descripcion === 'string' ? descripcion.trim() : null;
  }

  if (estado !== undefined) {
    dataToUpdate.estado = Boolean(estado);
  }

  const data = await prisma.servicio.update({
    where: { id },
    data: dataToUpdate,
  });

  res.json({ data });
});

export const deleteServicio = servicioCrud.remove;

// Endpoints for nested entities (Planes & Horarios)
export const createPlan = catchAsync(async (req: Request, res: Response) => {
  const { tipo_plan, precio, matricula } = req.body;
  const servicioId = Number(req.params.id);

  if (!tipo_plan || precio === undefined || precio === null || precio === '') {
    return res.status(400).json({ error: 'El tipo de plan y el precio son obligatorios.' });
  }

  if (matricula === undefined || matricula === null || matricula === '') {
    return res.status(400).json({ error: 'El campo matrícula es obligatorio (ingresa 0 si no aplica).' });
  }

  // Validación previa de existencia para este servicio
  const existingPlan = await prisma.plan.findFirst({
    where: {
      servicio_id: servicioId,
      tipo_plan: String(tipo_plan).trim(),
      eliminado: false,
    },
  });

  if (existingPlan) {
    return res.status(409).json({
      error: 'Esta disciplina ya cuenta con un plan de este tipo configurado.',
    });
  }

  try {
    const data = await prisma.plan.create({
      data: {
        tipo_plan: String(tipo_plan).trim(),
        precio: Number(precio),
        matricula: Number(matricula),
        servicio_id: servicioId,
      },
    });
    return res.status(201).json({ data });
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return res.status(409).json({
        error: 'Esta disciplina ya cuenta con un plan de este tipo configurado.',
      });
    }
    throw error;
  }
});

export const deletePlan = catchAsync(async (req: Request, res: Response) => {
  await prisma.plan.update({
    where: { id: Number(req.params.planId) },
    data: { eliminado: true },
  });
  res.json({ message: 'Plan eliminado correctamente' });
});

export const createHorario = catchAsync(async (req: Request, res: Response) => {
  const { franjas, dias, hora_inicio, hora_fin, cupo_maximo } = req.body;
  const servicioId = Number(req.params.id);

  if (!cupo_maximo || isNaN(Number(cupo_maximo)) || Number(cupo_maximo) <= 0) {
    return res.status(400).json({ error: 'El cupo máximo de alumnos es obligatorio y debe ser mayor a 0.' });
  }

  const cupoNum = Number(cupo_maximo);

  // Modo Array: Si se envía un arreglo de franjas desde el Calendario Dinámico
  if (Array.isArray(franjas) && franjas.length > 0) {
    const nuevosHorarios = await prisma.$transaction(
      franjas.map((f: { dia: string; hora_inicio: string; hora_fin: string }) =>
        prisma.horario.create({
          data: {
            dias: f.dia,
            hora_inicio: f.hora_inicio,
            hora_fin: f.hora_fin,
            cupo_maximo: cupoNum,
            servicio_id: servicioId,
          }
        })
      )
    );

    return res.status(201).json({
      data: nuevosHorarios,
      message: `${nuevosHorarios.length} horario(s) asignado(s) exitosamente.`
    });
  }

  // Modo Estándar / Legacy
  if (!dias || !hora_inicio || !hora_fin) {
    return res.status(400).json({ error: 'Debes seleccionar al menos una franja horaria o ingresar días y horarios.' });
  }

  const data = await prisma.horario.create({
    data: {
      dias,
      hora_inicio,
      hora_fin,
      cupo_maximo: cupoNum,
      servicio_id: servicioId
    }
  });
  res.status(201).json({ data, message: 'Horario asignado correctamente.' });
});

export const updateHorarios = catchAsync(async (req: Request, res: Response) => {
  const servicioId = Number(req.params.id);
  const { franjas, cupo_maximo } = req.body;

  if (!cupo_maximo || isNaN(Number(cupo_maximo)) || Number(cupo_maximo) <= 0) {
    return res.status(400).json({ error: 'El cupo máximo de alumnos es obligatorio y debe ser mayor a 0.' });
  }

  const cupoNum = Number(cupo_maximo);
  const franjasArray = Array.isArray(franjas) ? franjas : [];

  // Edición Masiva Atómica: Eliminar todos los anteriores y registrar los nuevos
  await prisma.$transaction(async (tx) => {
    // 1. Eliminar todos los horarios previos de este servicio
    await tx.horario.deleteMany({
      where: { servicio_id: servicioId },
    });

    // 2. Crear las nuevas franjas si fueron enviadas
    if (franjasArray.length > 0) {
      await tx.horario.createMany({
        data: franjasArray.map((f: { dia: string; hora_inicio: string; hora_fin: string }) => ({
          servicio_id: servicioId,
          dias: f.dia,
          hora_inicio: f.hora_inicio,
          hora_fin: f.hora_fin,
          cupo_maximo: cupoNum,
        })),
      });
    }
  });

  const updatedHorarios = await prisma.horario.findMany({
    where: { servicio_id: servicioId, eliminado: false },
    orderBy: [{ dias: 'asc' }, { hora_inicio: 'asc' }],
  });

  res.json({
    data: updatedHorarios,
    message: `${updatedHorarios.length} franja(s) horaria(s) actualizada(s) correctamente.`,
  });
});

export const deleteHorario = catchAsync(async (req: Request, res: Response) => {
  await prisma.horario.update({
    where: { id: Number(req.params.horarioId) },
    data: { eliminado: true },
  });
  res.json({ message: 'Horario eliminado correctamente' });
});
