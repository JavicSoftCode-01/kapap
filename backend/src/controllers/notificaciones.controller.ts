import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { getNowEcuador } from '../utils/dateUtils';

/**
 * GET /api/v1/notificaciones/alertas-membresias
 * Busca membresías con estado 'ACTIVA' o 'ACTIVO' cuya fecha_fin esté a <= 2 días de la fecha actual de Ecuador (UTC-5).
 * Responde con lista estructurada y mensaje formateado:
 * "La membresía [Tipo] de [Nombre Cliente] caduca el [Fecha]".
 */
export const getAlertasMembresias = catchAsync(async (_req: Request, res: Response) => {
  const nowEc = getNowEcuador();

  // 1. Evaluación Perezosa en caliente: Si ya expiró (fecha_fin < nowEc), actualizarla a 'VENCIDA'
  const expiradas = await prisma.membresia.findMany({
    where: {
      estado: { in: ['ACTIVO', 'ACTIVA'] },
      eliminado: false,
      fecha_fin: { lt: nowEc }
    },
    select: { id: true }
  });

  if (expiradas.length > 0) {
    await prisma.membresia.updateMany({
      where: { id: { in: expiradas.map((e) => e.id) } },
      data: { estado: 'VENCIDA' }
    });
  }

  // 2. Umbral de 2 días (48 horas hacia adelante desde la hora actual de Ecuador)
  const dosDiasDespues = new Date(nowEc.getTime() + (2 * 24 * 60 * 60 * 1000));

  // 3. Consultar membresías activas que caducan en los próximos <= 2 días
  const membresiasPorCaducar = await prisma.membresia.findMany({
    where: {
      estado: { in: ['ACTIVO', 'ACTIVA'] },
      eliminado: false,
      fecha_fin: {
        gte: nowEc,
        lte: dosDiasDespues
      }
    },
    include: {
      cliente: {
        select: {
          id: true,
          nombre: true,
          cedula: true,
          telefono: true
        }
      },
      plan: {
        include: {
          servicio: {
            select: {
              id: true,
              nombre: true
            }
          }
        }
      },
      horario: true
    },
    orderBy: {
      fecha_fin: 'asc'
    }
  });

  // 4. Formatear respuesta con el formato exacto requerido
  const data = membresiasPorCaducar.map((m) => {
    const fechaFinDate = m.fecha_fin ? new Date(m.fecha_fin) : nowEc;
    // Formatear en zona horaria de Ecuador (es-EC)
    const fechaFinFormatted = fechaFinDate.toLocaleDateString('es-EC', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'America/Guayaquil'
    });

    const tipoPlan = m.plan?.tipo_plan || 'Estándar';
    const nombreCliente = m.cliente?.nombre || 'Cliente';
    const nombreServicio = m.plan?.servicio?.nombre ? ` (${m.plan.servicio.nombre})` : '';

    // Cálculo exacto de horas restantes
    const diffMs = fechaFinDate.getTime() - nowEc.getTime();
    const horasRestantes = Math.max(0, Math.round(diffMs / (1000 * 60 * 60)));

    return {
      id: m.id,
      membresia_id: m.id,
      cliente_id: m.cliente_id,
      cliente_nombre: nombreCliente,
      tipo_plan: tipoPlan,
      servicio_nombre: m.plan?.servicio?.nombre || '',
      fecha_inicio: m.fecha_inicio,
      fecha_fin: m.fecha_fin,
      horas_restantes: horasRestantes,
      dias_restantes: Math.ceil(horasRestantes / 24),
      // Formato solicitado: "La membresía [Tipo] de [Nombre Cliente] caduca el [Fecha]"
      mensaje: `La membresía ${tipoPlan}${nombreServicio} de ${nombreCliente} caduca el ${fechaFinFormatted}`
    };
  });

  res.json({
    total: data.length,
    data
  });
});
