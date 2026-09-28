import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const servicioCrud = crudFactory(prisma.servicio);

// Override GET to include planes and horarios con cupos ocupados en vivo por alumnos únicos
export const getServicios = catchAsync(async (req: Request, res: Response) => {
  const now = new Date();

  const [data, membresiasActivas] = await Promise.all([
    prisma.servicio.findMany({
      where: { eliminado: false },
      include: {
        planes: {
          where: { eliminado: false },
        },
        horarios: {
          where: { eliminado: false },
          include: {
            instructor: {
              select: {
                id: true,
                nombre: true,
                cargo: true,
                telefono: true,
                horarios: true,
              }
            }
          }
        }
      },
      orderBy: { fecha_creacion: 'desc' }
    }),
    // Membresías activas vigentes para calcular cupos reales por alumno único (concurrencia física)
    prisma.membresia.findMany({
      where: {
        eliminado: false,
        estado: { in: ['ACTIVO', 'ACTIVA'] },
        OR: [
          { fecha_fin: null },
          { fecha_fin: { gte: now } }
        ]
      },
      select: {
        cliente_id: true,
        horario_id: true,
        plan: {
          select: {
            id: true,
            servicio_id: true
          }
        }
      }
    })
  ]);

  // Mapear conjuntos (Sets) de alumnos únicos por servicio, horario y plan
  const clientesPorServicio = new Map<number, Set<number>>();
  const clientesPorHorario = new Map<number, Set<number>>();
  const clientesPorPlan = new Map<number, Set<number>>();

  for (const m of membresiasActivas) {
    if (!m.cliente_id) continue;
    const servId = m.plan?.servicio_id;
    if (servId) {
      if (!clientesPorServicio.has(servId)) clientesPorServicio.set(servId, new Set());
      clientesPorServicio.get(servId)!.add(m.cliente_id);
    }
    if (m.horario_id) {
      if (!clientesPorHorario.has(m.horario_id)) clientesPorHorario.set(m.horario_id, new Set());
      clientesPorHorario.get(m.horario_id)!.add(m.cliente_id);
    }
    if (m.plan?.id) {
      if (!clientesPorPlan.has(m.plan.id)) clientesPorPlan.set(m.plan.id, new Set());
      clientesPorPlan.get(m.plan.id)!.add(m.cliente_id);
    }
  }

  // Mapear para exponer cupo_maximo del servicio, cupos totales y cupos por horario
  const mapped = data.map((s) => {
    const sCupo = s.cupo_maximo || 0;
    // Conteo de alumnos únicos concurrentes en este servicio (no se duplica por meses acumulados)
    const totalOcupadosServicio = clientesPorServicio.get(s.id)?.size || 0;

    const mappedHorarios = s.horarios.map((h) => {
      const hCupo = h.cupo_maximo > 0 ? h.cupo_maximo : sCupo;
      const ocupados = clientesPorHorario.get(h.id)?.size || 0;
      const disponibles = Math.max(0, hCupo - ocupados);
      return {
        ...h,
        cupo_maximo: hCupo,
        cupos_ocupados: ocupados,
        cupos_disponibles: disponibles,
        sin_cupo: hCupo > 0 && ocupados >= hCupo,
      };
    });

    const mappedPlanes = s.planes.map((p) => {
      const pOcupados = clientesPorPlan.get(p.id)?.size || 0;
      return {
        ...p,
        cupos_ocupados: pOcupados,
      };
    });

    return {
      ...s,
      cupos_ocupados: totalOcupadosServicio,
      cupos_disponibles: Math.max(0, sCupo - totalOcupadosServicio),
      sin_cupo: sCupo > 0 && totalOcupadosServicio >= sCupo,
      planes: mappedPlanes,
      horarios: mappedHorarios,
    };
  });

  res.json({ data: mapped });
});

export const getServicioById = servicioCrud.getById;

export const createServicio = catchAsync(async (req: Request, res: Response) => {
  const { nombre, descripcion, cupo_maximo } = req.body;
  const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';

  if (!cleanNombre || cleanNombre.length < 3 || cleanNombre.length > 40) {
    return res.status(400).json({ error: 'El nombre de la disciplina debe tener entre 3 y 40 caracteres.' });
  }

  if (descripcion && typeof descripcion === 'string' && descripcion.trim().length > 150) {
    return res.status(400).json({ error: 'La descripción no puede superar los 150 caracteres.' });
  }

  let cupoNum = 0;
  if (cupo_maximo !== undefined && cupo_maximo !== null && cupo_maximo !== '') {
    cupoNum = Number(cupo_maximo);
    if (isNaN(cupoNum) || !Number.isInteger(cupoNum) || cupoNum < 0 || cupoNum > 200) {
      return res.status(400).json({ error: 'El cupo máximo de alumnos debe ser un número entero entre 0 y 200.' });
    }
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
      cupo_maximo: cupoNum,
      estado: req.body.estado !== undefined ? Boolean(req.body.estado) : true,
    },
  });

  res.status(201).json({ data });
});

export const updateServicio = catchAsync(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { nombre, descripcion, cupo_maximo, estado } = req.body;

  try {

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

  if (cupo_maximo !== undefined && cupo_maximo !== null && cupo_maximo !== '') {
    const cupoNum = Number(cupo_maximo);
    if (isNaN(cupoNum) || !Number.isInteger(cupoNum) || cupoNum < 0 || cupoNum > 200) {
      return res.status(400).json({ error: 'El cupo máximo de alumnos debe ser un número entero entre 0 y 200.' });
    }
    dataToUpdate.cupo_maximo = cupoNum;
  }

  if (estado !== undefined) {
    dataToUpdate.estado = Boolean(estado);
  }

  const data = await prisma.servicio.update({
    where: { id },
    data: dataToUpdate,
  });

  // Si se actualizó el cupo máximo del servicio, sincronizar las franjas horarias existentes de este servicio
  if (dataToUpdate.cupo_maximo !== undefined) {
    await prisma.horario.updateMany({
      where: { servicio_id: id },
      data: { cupo_maximo: dataToUpdate.cupo_maximo },
    });
  }

    res.json({ data });
  } catch (error: any) {
    console.error('DEBUG updateServicio error:', error);
    throw error;
  }
});

export const deleteServicio = servicioCrud.remove;

// Endpoints for nested entities (Planes & Horarios)
export const createPlan = catchAsync(async (req: Request, res: Response) => {
  const { tipo_plan, precio, matricula, kit_incluido } = req.body;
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
        kit_incluido: kit_incluido && typeof kit_incluido === 'string' ? kit_incluido.trim() : null,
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
  const { franjas, dias, hora_inicio, hora_fin, cupo_maximo, instructor_id } = req.body;
  const servicioId = Number(req.params.id);

  if (!cupo_maximo || isNaN(Number(cupo_maximo)) || Number(cupo_maximo) <= 0) {
    return res.status(400).json({ error: 'El cupo máximo de alumnos es obligatorio y debe ser mayor a 0.' });
  }

  const cupoNum = Number(cupo_maximo);
  const defaultInstructorId = instructor_id ? Number(instructor_id) : null;

  // Modo Array: Si se envía un arreglo de franjas desde el Calendario Dinámico
  if (Array.isArray(franjas) && franjas.length > 0) {
    const nuevosHorarios = await prisma.$transaction(
      franjas.map((f: { dia: string; hora_inicio: string; hora_fin: string; instructor_id?: number | null }) =>
        prisma.horario.create({
          data: {
            dias: f.dia,
            hora_inicio: f.hora_inicio,
            hora_fin: f.hora_fin,
            cupo_maximo: cupoNum,
            servicio_id: servicioId,
            instructor_id: f.instructor_id !== undefined ? (f.instructor_id ? Number(f.instructor_id) : null) : defaultInstructorId,
          },
          include: {
            instructor: {
              select: { id: true, nombre: true, cargo: true, telefono: true, horarios: true }
            }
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
      servicio_id: servicioId,
      instructor_id: defaultInstructorId,
    },
    include: {
      instructor: {
        select: { id: true, nombre: true, cargo: true, telefono: true, horarios: true }
      }
    }
  });
  res.status(201).json({ data, message: 'Horario asignado correctamente.' });
});

export const updateHorarios = catchAsync(async (req: Request, res: Response) => {
  const servicioId = Number(req.params.id);
  const { franjas, cupo_maximo, instructor_id } = req.body;

  const servicio = await prisma.servicio.findUnique({ where: { id: servicioId } });
  if (!servicio) {
    return res.status(404).json({ error: 'Disciplina / servicio no encontrado.' });
  }

  // Si envían cupo_maximo explícito, validar y usar; si no, heredar el cupo del Servicio
  let cupoNum = servicio.cupo_maximo;
  if (cupo_maximo !== undefined && cupo_maximo !== null && cupo_maximo !== '') {
    const parsed = Number(cupo_maximo);
    if (!isNaN(parsed) && parsed >= 0 && parsed <= 200) {
      cupoNum = parsed;
    }
  }

  const defaultInstructorId = instructor_id ? Number(instructor_id) : null;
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
        data: franjasArray.map((f: { dia: string; hora_inicio: string; hora_fin: string; instructor_id?: number | null }) => ({
          servicio_id: servicioId,
          instructor_id: f.instructor_id !== undefined ? (f.instructor_id ? Number(f.instructor_id) : null) : defaultInstructorId,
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
    include: {
      instructor: {
        select: { id: true, nombre: true, cargo: true, telefono: true, horarios: true }
      }
    },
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
