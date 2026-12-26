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
                estado: true,
                fecha_cese: true,
                eliminado: true,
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

// Función auxiliar de validación estricta de cargo de docencia
const validarCargoDocente = async (instructorId: number | null | undefined) => {
  if (!instructorId) return;
  const emp = await prisma.empleado.findUnique({
    where: { id: Number(instructorId) },
    select: { id: true, nombre: true, cargo: true, estado: true, eliminado: true, fecha_cese: true },
  });
  if (!emp || emp.eliminado) {
    throw new Error('El docente seleccionado no existe o fue eliminado.');
  }
  const cargoLower = (emp.cargo || '').trim().toLowerCase();
  if (!cargoLower.startsWith('instructor') && !cargoLower.startsWith('entrenador')) {
    throw new Error(
      `El empleado "${emp.nombre}" tiene el cargo "${emp.cargo}". Solo el personal cuyo cargo inicie con "Instructor" o "Entrenador" puede ser asignado a clases de dojo.`
    );
  }
};

export const createHorario = catchAsync(async (req: Request, res: Response) => {
  const { franjas, dias, hora_inicio, hora_fin, cupo_maximo, instructor_id } = req.body;
  const servicioId = Number(req.params.id);

  if (!cupo_maximo || isNaN(Number(cupo_maximo)) || Number(cupo_maximo) <= 0) {
    return res.status(400).json({ error: 'El cupo máximo de alumnos es obligatorio y debe ser mayor a 0.' });
  }

  const cupoNum = Number(cupo_maximo);
  const defaultInstructorId = instructor_id ? Number(instructor_id) : null;

  try {
    await validarCargoDocente(defaultInstructorId);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }

  // Modo Array: Si se envía un arreglo de franjas desde el Calendario Dinámico
  if (Array.isArray(franjas) && franjas.length > 0) {
    for (const f of franjas) {
      const fInst = f.instructor_id !== undefined ? (f.instructor_id ? Number(f.instructor_id) : null) : defaultInstructorId;
      try {
        await validarCargoDocente(fInst);
      } catch (err: any) {
        return res.status(400).json({ error: err.message });
      }
    }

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
              select: { id: true, nombre: true, cargo: true, telefono: true, estado: true, fecha_cese: true, eliminado: true, horarios: true }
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
        select: { id: true, nombre: true, cargo: true, telefono: true, estado: true, fecha_cese: true, eliminado: true, horarios: true }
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

  let cupoNum = servicio.cupo_maximo;
  if (cupo_maximo !== undefined && cupo_maximo !== null && cupo_maximo !== '') {
    const parsed = Number(cupo_maximo);
    if (!isNaN(parsed) && parsed >= 0 && parsed <= 200) {
      cupoNum = parsed;
    }
  }

  const defaultInstructorId = instructor_id ? Number(instructor_id) : null;
  try {
    await validarCargoDocente(defaultInstructorId);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }

  const franjasArray = Array.isArray(franjas) ? franjas : [];

  for (const f of franjasArray) {
    const fInst = f.instructor_id !== undefined ? (f.instructor_id ? Number(f.instructor_id) : null) : defaultInstructorId;
    try {
      await validarCargoDocente(fInst);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }

  // Verificar si hay membresías activas vinculadas
  const horariosExistentes = await prisma.horario.findMany({
    where: { servicio_id: servicioId, eliminado: false },
    include: {
      membresias: {
        where: { estado: { in: ['ACTIVO', 'ACTIVA'] }, eliminado: false },
      },
    },
  });

  const totalAlumnosAfectados = horariosExistentes.reduce((acc, h) => acc + h.membresias.length, 0);

  if (franjasArray.length === 0 && totalAlumnosAfectados > 0) {
    return res.status(400).json({
      error: `No se pueden eliminar todas las franjas horarias: Existen ${totalAlumnosAfectados} alumno(s) inscritos con membresías activas. Utilice "Traspaso de Alumnos" antes de remover las clases.`,
    });
  }

  // Edición Masiva Segura
  await prisma.$transaction(async (tx) => {
    // Si no tienen alumnos, eliminamos los horarios antiguos
    const idsSinAlumnos = horariosExistentes.filter((h) => h.membresias.length === 0).map((h) => h.id);
    if (idsSinAlumnos.length > 0) {
      await tx.horario.deleteMany({
        where: { id: { in: idsSinAlumnos } },
      });
    }

    // Para los que tienen alumnos, actualizamos sus propiedades con la primera franja o creamos nuevas
    if (franjasArray.length > 0) {
      const horariosConAlumnos = horariosExistentes.filter((h) => h.membresias.length > 0);

      for (let i = 0; i < franjasArray.length; i++) {
        const f = franjasArray[i];
        const fInst = f.instructor_id !== undefined ? (f.instructor_id ? Number(f.instructor_id) : null) : defaultInstructorId;

        if (i < horariosConAlumnos.length) {
          // Reutilizar horario existente conservando las membresías vinculadas
          await tx.horario.update({
            where: { id: horariosConAlumnos[i].id },
            data: {
              dias: f.dia,
              hora_inicio: f.hora_inicio,
              hora_fin: f.hora_fin,
              cupo_maximo: cupoNum,
              instructor_id: fInst,
            },
          });
        } else {
          // Crear nuevas franjas adicionales
          await tx.horario.create({
            data: {
              servicio_id: servicioId,
              dias: f.dia,
              hora_inicio: f.hora_inicio,
              hora_fin: f.hora_fin,
              cupo_maximo: cupoNum,
              instructor_id: fInst,
            },
          });
        }
      }
    }
  });

  const updatedHorarios = await prisma.horario.findMany({
    where: { servicio_id: servicioId, eliminado: false },
    include: {
      instructor: {
        select: { id: true, nombre: true, cargo: true, telefono: true, estado: true, fecha_cese: true, eliminado: true, horarios: true }
      }
    },
    orderBy: [{ dias: 'asc' }, { hora_inicio: 'asc' }],
  });

  res.json({
    data: updatedHorarios,
    message: `${updatedHorarios.length} franja(s) horaria(s) procesada(s) correctamente.`,
  });
});

export const deleteHorario = catchAsync(async (req: Request, res: Response) => {
  const horarioId = Number(req.params.horarioId);
  const horario = await prisma.horario.findUnique({
    where: { id: horarioId },
    include: {
      membresias: {
        where: { estado: { in: ['ACTIVO', 'ACTIVA'] }, eliminado: false },
      },
    },
  });

  if (!horario) {
    return res.status(404).json({ error: 'Horario no encontrado.' });
  }

  if (horario.membresias.length > 0) {
    return res.status(400).json({
      error: `No es posible eliminar esta clase: Cuenta con ${horario.membresias.length} alumno(s) inscritos con membresía activa. Utilice "Traspaso de Alumnos" para transferirlos a otra clase o gestione su reembolso antes de eliminar el horario.`
    });
  }

  await prisma.horario.update({
    where: { id: horarioId },
    data: { eliminado: true },
  });
  res.json({ message: 'Horario eliminado correctamente.' });
});

/**
 * Traspasar alumnos de una franja/docente a otra clase (individual o masivo)
 * POST /api/v1/servicios/traspasar-alumnos
 */
export const traspasarAlumnos = catchAsync(async (req: Request, res: Response) => {
  const { horario_origen_id, horario_destino_id, alumno_ids, motivo } = req.body;

  if (!horario_origen_id || !horario_destino_id) {
    return res.status(400).json({ error: 'Debe especificar el horario de origen y el horario de destino para el traspaso.' });
  }

  if (Number(horario_origen_id) === Number(horario_destino_id)) {
    return res.status(400).json({ error: 'El horario de origen y destino no pueden ser el mismo.' });
  }

  const [origen, destino] = await Promise.all([
    prisma.horario.findUnique({
      where: { id: Number(horario_origen_id) },
      include: {
        servicio: true,
        instructor: true,
      }
    }),
    prisma.horario.findUnique({
      where: { id: Number(horario_destino_id) },
      include: {
        servicio: true,
        instructor: true,
        membresias: {
          where: { estado: { in: ['ACTIVO', 'ACTIVA'] }, eliminado: false },
        }
      }
    })
  ]);

  if (!origen || origen.eliminado) {
    return res.status(404).json({ error: 'El horario de origen no existe.' });
  }
  if (!destino || destino.eliminado || !destino.estado) {
    return res.status(404).json({ error: 'El horario de destino no existe o está inactivo.' });
  }

  // Validar docente activo en destino
  if (!destino.instructor || !destino.instructor.estado || destino.instructor.fecha_cese || destino.instructor.eliminado) {
    return res.status(400).json({
      error: `El horario de destino (${destino.dias} ${destino.hora_inicio}-${destino.hora_fin}) no tiene un docente activo disponible.`
    });
  }

  const whereMembresias: any = {
    horario_id: Number(horario_origen_id),
    estado: { in: ['ACTIVO', 'ACTIVA'] },
    eliminado: false,
  };

  if (Array.isArray(alumno_ids) && alumno_ids.length > 0) {
    whereMembresias.cliente_id = { in: alumno_ids.map(Number) };
  }

  const membresiasATraspasar = await prisma.membresia.findMany({
    where: whereMembresias,
    include: { cliente: true, plan: { include: { servicio: true } } }
  });

  if (membresiasATraspasar.length === 0) {
    return res.status(400).json({ error: 'No se encontraron membresías activas para traspasar en este horario.' });
  }

  // Validar cupo en destino
  const cupoDestino = destino.cupo_maximo > 0 ? destino.cupo_maximo : (destino.servicio?.cupo_maximo || 30);
  const inscritosDestino = destino.membresias.length;
  if (cupoDestino > 0 && inscritosDestino + membresiasATraspasar.length > cupoDestino) {
    return res.status(400).json({
      error: `Capacidad insuficiente en el horario de destino. Cupo máximo: ${cupoDestino}, inscritos actuales: ${inscritosDestino}, a traspasar: ${membresiasATraspasar.length}.`
    });
  }

  const idsToUpdate = membresiasATraspasar.map(m => m.id);
  await prisma.membresia.updateMany({
    where: { id: { in: idsToUpdate } },
    data: {
      horario_id: destino.id,
    }
  });

  res.json({
    ok: true,
    message: `Se traspasaron con éxito ${membresiasATraspasar.length} alumno(s) a la clase de ${destino.servicio?.nombre} (${destino.dias} ${destino.hora_inicio}-${destino.hora_fin} con ${destino.instructor.nombre}).`,
    total_transferidos: membresiasATraspasar.length,
    alumnos: membresiasATraspasar.map(m => ({
      membresia_id: m.id,
      cliente_id: m.cliente_id,
      cliente_nombre: m.cliente.nombre,
      plan_nombre: m.plan.tipo_plan,
    }))
  });
});

/**
 * Obtener alumnos activos asignados a las clases de un docente específico
 * GET /api/v1/servicios/docentes/:instructorId/alumnos
 */
export const getAlumnosPorDocente = catchAsync(async (req: Request, res: Response) => {
  const instructorId = Number(req.params.instructorId);

  const horarios = await prisma.horario.findMany({
    where: { instructor_id: instructorId, eliminado: false },
    select: { id: true }
  });

  const horarioIds = horarios.map(h => h.id);

  const membresias = await prisma.membresia.findMany({
    where: {
      horario_id: { in: horarioIds },
      estado: { in: ['ACTIVO', 'ACTIVA'] },
      eliminado: false,
    },
    include: {
      cliente: true,
      plan: { include: { servicio: true } },
      horario: { include: { servicio: true, instructor: true } }
    },
    orderBy: { fecha_inicio: 'desc' }
  });

  res.json({ data: membresias });
});

/**
 * Obtener alumnos activos asignados a una franja horaria específica
 * GET /api/v1/servicios/horarios/:horarioId/alumnos
 */
export const getAlumnosPorHorario = catchAsync(async (req: Request, res: Response) => {
  const horarioId = Number(req.params.horarioId);

  const membresias = await prisma.membresia.findMany({
    where: {
      horario_id: horarioId,
      estado: { in: ['ACTIVO', 'ACTIVA'] },
      eliminado: false,
    },
    include: {
      cliente: true,
      plan: { include: { servicio: true } },
      horario: { include: { instructor: true } }
    },
    orderBy: { fecha_inicio: 'desc' }
  });

  res.json({ data: membresias });
});
