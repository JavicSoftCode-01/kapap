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
      m.id as m_id, m.estado as m_estado, m.fecha_inicio as m_inicio, m.fecha_fin as m_fin, m.reembolso_ejecutado as m_reembolsado,
      p.id as p_id, p.tipo_plan as p_tipo, p.precio as p_precio,
      s.id as s_id, s.nombre as s_nombre,
      h.id as h_id, h.dias as h_dias, h.hora_inicio as h_inicio, h.hora_fin as h_fin,
      emp.id as emp_id, emp.nombre as emp_nombre, emp.estado as emp_estado, emp.fecha_cese as emp_cese, emp.motivo_cese as emp_motivo
    FROM "Cliente" c
    LEFT JOIN "Membresia" m ON m.cliente_id = c.id AND m.estado IN ('ACTIVO', 'ACTIVA') AND m.eliminado = false
    LEFT JOIN "Plan" p ON m.plan_id = p.id
    LEFT JOIN "Servicio" s ON p.servicio_id = s.id
    LEFT JOIN "Horario" h ON m.horario_id = h.id
    LEFT JOIN "Empleado" emp ON h.instructor_id = emp.id
    WHERE c.eliminado = false
    ORDER BY c.fecha_creacion DESC
    ${paginationSql}
  `);

  const data = rows.map((r) => {
    let devolucion_pendiente: any = null;
    if (r.m_id && r.m_fin && r.emp_id && !r.m_reembolsado && (r.emp_estado === false || r.emp_cese)) {
      const fInicio = new Date(r.m_inicio);
      const fFin = new Date(r.m_fin);
      const fCese = r.emp_cese ? new Date(r.emp_cese) : new Date();
      if (fCese < fFin) {
        const totalDias = Math.max(1, Math.round((fFin.getTime() - fInicio.getTime()) / (1000 * 60 * 60 * 24)));
        const totalSemanas = Math.max(1, Math.round(totalDias / 7));
        const diasRestantes = Math.max(0, Math.round((fFin.getTime() - Math.max(fInicio.getTime(), fCese.getTime())) / (1000 * 60 * 60 * 24)));
        const semanasRestantes = Math.min(totalSemanas, Math.max(1, Math.round(diasRestantes / 7)));
        const precioPlan = Number(r.p_precio || 0);
        const cuotaSemanal = totalSemanas > 0 ? precioPlan / totalSemanas : 0;
        const montoReembolso = Number((cuotaSemanal * semanasRestantes).toFixed(2));
        if (montoReembolso > 0) {
          devolucion_pendiente = {
            membresia_id: r.m_id,
            instructor_id: r.emp_id,
            instructor_nombre: r.emp_nombre,
            servicio_nombre: r.s_nombre,
            semanas_no_impartidas: semanasRestantes,
            dias_restantes: diasRestantes,
            monto_devolucion: montoReembolso,
            motivo: r.emp_motivo || 'Retiro de docente titular',
            fecha_cese: fCese.toISOString(),
          };
        }
      }
    }

    return {
      id: r.id,
      nombre: r.nombre,
      cedula: r.cedula,
      telefono: r.telefono,
      contador_membresias: r.contador_membresias,
      estado: Boolean(r.estado),
      fecha_creacion: r.fecha_creacion,
      fecha_actualizacion: r.fecha_actualizacion,
      devolucion_pendiente,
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
    };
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
          horario: {
            include: { instructor: true }
          }
        },
        orderBy: { fecha_creacion: 'desc' }
      },
      _count: {
        select: { ventas: { where: { eliminado: false } } }
      }
    }
  });
  if (!data || data.eliminado) return res.status(404).json({ error: 'Cliente no encontrado' });

  let devolucion_pendiente: any = null;
  const activeM = data.membresias?.[0];
  const inst = activeM?.horario?.instructor;
  if (activeM && activeM.fecha_fin && inst && (inst.estado === false || inst.fecha_cese)) {
    const fInicio = new Date(activeM.fecha_inicio);
    const fFin = new Date(activeM.fecha_fin);
    const fCese = inst.fecha_cese ? new Date(inst.fecha_cese) : new Date(inst.fecha_actualizacion);
    if (fCese < fFin) {
      const totalDias = Math.max(1, Math.round((fFin.getTime() - fInicio.getTime()) / (1000 * 60 * 60 * 24)));
      const totalSemanas = Math.max(1, Math.round(totalDias / 7));
      const diasRestantes = Math.max(0, Math.round((fFin.getTime() - Math.max(fInicio.getTime(), fCese.getTime())) / (1000 * 60 * 60 * 24)));
      const semanasRestantes = Math.min(totalSemanas, Math.max(1, Math.round(diasRestantes / 7)));
      const precioPlan = Number(activeM.plan?.precio || 0);
      const cuotaSemanal = totalSemanas > 0 ? precioPlan / totalSemanas : 0;
      const montoReembolso = Number((cuotaSemanal * semanasRestantes).toFixed(2));
      if (montoReembolso > 0) {
        devolucion_pendiente = {
          instructor_id: inst.id,
          instructor_nombre: inst.nombre,
          servicio_nombre: activeM.plan?.servicio?.nombre || 'Servicio',
          semanas_no_impartidas: semanasRestantes,
          monto_devolucion: montoReembolso,
          motivo: inst.motivo_cese || 'Retiro de docente titular',
          fecha_cese: fCese.toISOString(),
        };
      }
    }
  }

  res.json({ data: { ...data, devolucion_pendiente } });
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

export const updateMembresiaStatus = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.membresia.update({
    where: { id: Number(req.params.membresiaId) },
    data: { estado: req.body.estado },
    include: { plan: { include: { servicio: true } }, horario: true }
  });
  res.json({ data });
});
