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

let ultimaEvaluacionCaducidad = 0;

export const getClientes = catchAsync(async (req: Request, res: Response) => {
  // Evaluación perezosa con throttle de 60s para evitar escribir en BD en cada GET
  const nowMs = Date.now();
  if (nowMs - ultimaEvaluacionCaducidad > 60000) {
    ultimaEvaluacionCaducidad = nowMs;
    const nowEc = getNowEcuador();
    prisma.membresia.updateMany({
      where: {
        estado: { in: ['ACTIVO', 'ACTIVA'] },
        eliminado: false,
        fecha_fin: { lt: nowEc }
      },
      data: { estado: 'VENCIDA' }
    }).catch(console.error);
  }

  const take = req.query.limit ? Number(req.query.limit) : 0;
  const page = req.query.page ? Number(req.query.page) : 1;
  const skip = take > 0 ? (page - 1) * take : 0;

  const paginationSql = take > 0 ? `LIMIT ${take} OFFSET ${skip}` : '';

  const rows: any[] = await prisma.$queryRawUnsafe(`
    SELECT 
      c.id, c.nombre, c.cedula, c.telefono, c.contador_membresias, c.estado, c.fecha_creacion, c.fecha_actualizacion,
      m.id as m_id, m.estado as m_estado, m.fecha_inicio as m_inicio, m.fecha_fin as m_fin,
      p.id as p_id, p.tipo_plan as p_tipo, p.precio as p_precio,
      s.id as s_id, s.nombre as s_nombre,
      h.id as h_id, h.dias as h_dias, h.hora_inicio as h_inicio, h.hora_fin as h_fin
    FROM "Cliente" c
    LEFT JOIN "Membresia" m ON m.cliente_id = c.id AND m.estado IN ('ACTIVO', 'ACTIVA') AND m.eliminado = false
    LEFT JOIN "Plan" p ON m.plan_id = p.id
    LEFT JOIN "Servicio" s ON p.servicio_id = s.id
    LEFT JOIN "Horario" h ON m.horario_id = h.id
    WHERE c.eliminado = false
    ORDER BY c.fecha_creacion DESC
    ${paginationSql}
  `);

  const data = rows.map((r) => ({
    id: r.id,
    nombre: r.nombre,
    cedula: r.cedula,
    telefono: r.telefono,
    contador_membresias: r.contador_membresias,
    estado: Boolean(r.estado),
    fecha_creacion: r.fecha_creacion,
    fecha_actualizacion: r.fecha_actualizacion,
    membresias: r.m_id ? [{
      id: r.m_id,
      estado: r.m_estado,
      fecha_inicio: r.m_inicio,
      fecha_fin: r.m_fin,
      plan: r.p_id ? {
        id: r.p_id,
        tipo_plan: r.p_tipo,
        precio: r.p_precio,
        servicio: r.s_id ? { id: r.s_id, nombre: r.s_nombre } : undefined,
      } : undefined,
      horario: r.h_id ? {
        id: r.h_id,
        dias: r.h_dias,
        hora_inicio: r.h_inicio,
        hora_fin: r.h_fin,
      } : null,
    }] : [],
    _count: { ventas: 0 }
  }));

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
