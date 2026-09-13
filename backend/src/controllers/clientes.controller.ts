import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { crudFactory } from '../utils/crudFactory';
import prisma from '../db';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';
import { getNowEcuador, calculateFechaFinPlan, parseCalendarDate } from '../utils/dateUtils';

const clienteCrud = crudFactory(prisma.cliente);

/**
 * Función de Evaluación Perezosa (Lazy Evaluation):
 * Revisa si alguna membresía activa ha superado su fecha_fin comparada contra la hora actual de Ecuador (UTC-5).
 * Si fecha_actual > fecha_fin, actualiza silenciosamente el registro en BD a estado: 'VENCIDA'.
 */
async function lazyEvaluateExpiredMemberships(membresias: any[]) {
  if (!membresias || membresias.length === 0) return;
  const nowEc = getNowEcuador();
  const expiredIds: number[] = [];

  for (const m of membresias) {
    if (m.fecha_fin && (m.estado === 'ACTIVO' || m.estado === 'ACTIVA')) {
      const fechaFinDate = new Date(m.fecha_fin);
      if (nowEc > fechaFinDate) {
        expiredIds.push(m.id);
        m.estado = 'VENCIDA'; // Actualizar en memoria para el JSON actual
      }
    }
  }

  if (expiredIds.length > 0) {
    await prisma.membresia.updateMany({
      where: { id: { in: expiredIds } },
      data: { estado: 'VENCIDA' }
    });
  }
}

export const getClientes = catchAsync(async (req: Request, res: Response) => {
  // Primero ejecutamos la evaluación perezosa en todas las membresías activas que ya hayan caducado
  const nowEc = getNowEcuador();
  const caducadas = await prisma.membresia.findMany({
    where: {
      estado: { in: ['ACTIVO', 'ACTIVA'] },
      eliminado: false,
      fecha_fin: { lt: nowEc }
    },
    select: { id: true }
  });

  if (caducadas.length > 0) {
    await prisma.membresia.updateMany({
      where: { id: { in: caducadas.map((c) => c.id) } },
      data: { estado: 'VENCIDA' }
    });
  }

  const data = await prisma.cliente.findMany({
    where: { eliminado: false },
    include: {
      membresias: {
        where: {
          estado: { in: ['ACTIVO', 'ACTIVA'] },
          eliminado: false,
        },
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
});

export const getClienteById = catchAsync(async (req: Request, res: Response) => {
  const clienteId = Number(req.params.id);

  // Evaluación perezosa específica para este cliente
  const nowEc = getNowEcuador();
  const caducadasCliente = await prisma.membresia.findMany({
    where: {
      cliente_id: clienteId,
      estado: { in: ['ACTIVO', 'ACTIVA'] },
      eliminado: false,
      fecha_fin: { lt: nowEc }
    },
    select: { id: true }
  });

  if (caducadasCliente.length > 0) {
    await prisma.membresia.updateMany({
      where: { id: { in: caducadasCliente.map((c) => c.id) } },
      data: { estado: 'VENCIDA' }
    });
  }

  const data = await prisma.cliente.findUnique({
    where: { id: clienteId },
    include: {
      membresias: {
        where: {
          estado: { in: ['ACTIVO', 'ACTIVA'] },
          eliminado: false,
        },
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
    }
  });
  if (!data || data.eliminado) return res.status(404).json({ error: 'Cliente no encontrado' });
  res.json({ data });
});

export const createCliente = catchAsync(async (req: Request, res: Response) => {
  const { nombre, cedula, telefono } = req.body;
  if (!nombre || !cedula || !telefono) {
    return res.status(400).json({ error: 'Nombre, cédula y teléfono son campos obligatorios.' });
  }
  if (!validateNombreCompleto(nombre)) {
    return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).' });
  }
  if (!validateCedulaEcuador(cedula)) {
    return res.status(400).json({ error: 'Cédula inválida, solo se acepta cédula ecuatoriana.' });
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
});

export const updateCliente = catchAsync(async (req: Request, res: Response) => {
  const { nombre, cedula, telefono } = req.body;
  if (nombre && !validateNombreCompleto(nombre)) {
    return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).' });
  }
  if (cedula && !validateCedulaEcuador(cedula)) {
    return res.status(400).json({ error: 'Cédula inválida, solo se acepta cédula ecuatoriana.' });
  }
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
});

export const deleteCliente = clienteCrud.remove;

export const assignMembresia = catchAsync(async (req: Request, res: Response) => {
  const { plan_id, horario_id, fecha_inicio, meses_duracion } = req.body;
  const cliente_id = Number(req.params.id);

  if (!plan_id) {
    return res.status(400).json({ error: 'Debes seleccionar un plan de membresía.' });
  }

  // Verificar membresías activas actuales del cliente
  const membresiasActivas = await prisma.membresia.findMany({
    where: {
      cliente_id,
      estado: { in: ['ACTIVO', 'ACTIVA'] },
      eliminado: false,
    },
    include: {
      plan: { include: { servicio: true } },
      horario: true,
    }
  });

  const targetPlan = await prisma.plan.findUnique({
    where: { id: Number(plan_id) },
    include: { servicio: true }
  });

  if (!targetPlan || targetPlan.eliminado) {
    return res.status(404).json({ error: 'Plan de membresía no encontrado.' });
  }

  // Regla 1: Bloqueo por Servicio Duplicado
  const tieneMembresiaMismoServicio = membresiasActivas.some(
    (m) => m.plan && m.plan.servicio_id === targetPlan.servicio_id
  );
  if (tieneMembresiaMismoServicio) {
    return res.status(409).json({
      error: 'Venta bloqueada: El cliente ya posee una membresía ACTIVA para este servicio.'
    });
  }

  // Regla 2: Bloqueo por Choque de Horarios (Solapamiento)
  if (horario_id) {
    const nuevoHorario = await prisma.horario.findUnique({
      where: { id: Number(horario_id) }
    });

    if (nuevoHorario) {
      const normalizeDay = (d: string) => d.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
      const parseDays = (str: string) => str.split(/[,/-]+/).map(normalizeDay).filter(Boolean);
      const timeToMin = (t: string) => {
        const parts = t.trim().split(':');
        return (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
      };

      const daysN = parseDays(nuevoHorario.dias);
      const sN = timeToMin(nuevoHorario.hora_inicio);
      const eN = timeToMin(nuevoHorario.hora_fin);

      for (const mActiva of membresiasActivas) {
        if (!mActiva.horario) continue;
        const daysA = parseDays(mActiva.horario.dias);
        const compartenDia = daysN.some((dn) => daysA.some((da) => dn.includes(da) || da.includes(dn)));

        if (compartenDia) {
          const sA = timeToMin(mActiva.horario.hora_inicio);
          const eA = timeToMin(mActiva.horario.hora_fin);
          if (sN < eA && eN > sA) {
            return res.status(409).json({
              error: 'Choque de horarios: El cliente ya tiene otra clase activa en esta misma franja horaria.'
            });
          }
        }
      }
    }
  }

  const start = fecha_inicio ? (parseCalendarDate(fecha_inicio) || getNowEcuador()) : getNowEcuador();
  let end: Date;
  if (meses_duracion && !isNaN(Number(meses_duracion))) {
    end = new Date(start);
    end.setMonth(end.getMonth() + Number(meses_duracion));
  } else {
    end = calculateFechaFinPlan(start, targetPlan.tipo_plan);
  }

  const data = await prisma.membresia.create({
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
  res.status(201).json({ data });
});

export const updateMembresiaStatus = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.membresia.update({
    where: { id: Number(req.params.membresiaId) },
    data: { estado: req.body.estado },
    include: { plan: { include: { servicio: true } }, horario: true }
  });
  res.json({ data });
});
