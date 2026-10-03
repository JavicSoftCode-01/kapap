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

/**
 * GET /api/v1/notificaciones/alertas-stock
 * Consulta rápida y ligera para el centro de notificaciones:
 * Devuelve únicamente los primeros 20 productos críticos (agotados, stock bajo o caducidad próxima)
 * evitando traer 50.000 productos y congelar la interfaz.
 */
export const getAlertasStock = catchAsync(async (req: Request, res: Response) => {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const limiteCaducidad = new Date(hoy.getTime() + (5 * 24 * 60 * 60 * 1000));

  const limit = req.query.limit ? Math.min(100, Math.max(1, Number(req.query.limit))) : 20;
  const page = req.query.page ? Math.max(1, Number(req.query.page)) : 1;
  const offset = (page - 1) * limit;
  const tipoFiltro = (req.query.tipo as string) || 'ALL'; // 'ALL' | 'CADUCIDAD' | 'STOCK'

  let whereFilter = `(stock <= stock_minimo OR (es_perecedero = true AND fecha_vencimiento IS NOT NULL AND fecha_vencimiento <= '${limiteCaducidad.toISOString()}'))`;
  if (tipoFiltro === 'CADUCIDAD') {
    whereFilter = `(es_perecedero = true AND fecha_vencimiento IS NOT NULL AND fecha_vencimiento <= '${limiteCaducidad.toISOString()}')`;
  } else if (tipoFiltro === 'STOCK') {
    whereFilter = `(stock <= stock_minimo)`;
  }

  const [productosCriticos, totalCriticos, totalCaducidadRes, totalStockRes] = await Promise.all([
    prisma.$queryRawUnsafe<any[]>(`
      SELECT id, nombre, stock, stock_minimo, es_perecedero, fecha_vencimiento
      FROM "Producto"
      WHERE eliminado = false 
        AND estado = true
        AND ${whereFilter}
      ORDER BY stock ASC, fecha_vencimiento ASC
      LIMIT ${limit} OFFSET ${offset}
    `),
    prisma.$queryRawUnsafe<any[]>(`
      SELECT COUNT(*)::int as total
      FROM "Producto"
      WHERE eliminado = false 
        AND estado = true
        AND ${whereFilter}
    `),
    prisma.$queryRawUnsafe<any[]>(`
      SELECT COUNT(*)::int as total
      FROM "Producto"
      WHERE eliminado = false 
        AND estado = true
        AND (es_perecedero = true AND fecha_vencimiento IS NOT NULL AND fecha_vencimiento <= '${limiteCaducidad.toISOString()}')
    `),
    prisma.$queryRawUnsafe<any[]>(`
      SELECT COUNT(*)::int as total
      FROM "Producto"
      WHERE eliminado = false 
        AND estado = true
        AND stock <= stock_minimo
    `)
  ]);

  const total = totalCriticos[0]?.total || 0;
  const total_caducidad = totalCaducidadRes[0]?.total || 0;
  const total_stock_bajo = totalStockRes[0]?.total || 0;

  const data = productosCriticos.map((p) => {
    const alerta_stock = p.stock <= (p.stock_minimo ?? 5);
    let alerta_caducidad = false;
    let dias_para_caducar: number | null = null;
    let fecha_proxima_caducidad: string | null = null;

    if (p.es_perecedero && p.fecha_vencimiento) {
      const fv = new Date(p.fecha_vencimiento);
      if (!isNaN(fv.getTime())) {
        fecha_proxima_caducidad = fv.toISOString();
        const diffTime = fv.getTime() - hoy.getTime();
        dias_para_caducar = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (dias_para_caducar <= 5) {
          alerta_caducidad = true;
        }
      }
    }

    return {
      id: p.id,
      nombre: p.nombre,
      stock: p.stock,
      stock_minimo: p.stock_minimo,
      es_perecedero: p.es_perecedero,
      alerta_stock,
      alerta_caducidad,
      dias_para_caducar,
      fecha_proxima_caducidad
    };
  });

  res.json({
    total,
    total_caducidad,
    total_stock_bajo,
    data
  });
});

/**
 * GET /api/v1/notificaciones/alertas-devoluciones-docentes
 * Detecta alumnos con membresías activas en servicios o clases cuyo docente titular se retiró
 * o fue suspendido, calculando el valor proporcional a reembolsar por clases no impartidas.
 */
export const getAlertasDevolucionesDocentes = catchAsync(async (_req: Request, res: Response) => {
  // 1. Docentes cesados o inactivos que tengan clases asignadas
  const docentesInactivos = await prisma.empleado.findMany({
    where: {
      OR: [
        { estado: false },
        { fecha_cese: { not: null } }
      ],
      eliminado: false,
    },
    select: {
      id: true,
      nombre: true,
      fecha_cese: true,
      motivo_cese: true,
      fecha_actualizacion: true,
      clases_asignadas: {
        where: { eliminado: false },
        select: {
          id: true,
          servicio_id: true,
          servicio: {
            select: { id: true, nombre: true }
          }
        }
      }
    }
  });

  const alertas: any[] = [];

  for (const doc of docentesInactivos) {
    if (!doc.clases_asignadas || doc.clases_asignadas.length === 0) continue;

    const horarioIds = doc.clases_asignadas.map(c => c.id);
    const servicioIds = Array.from(new Set(doc.clases_asignadas.map(c => c.servicio_id)));
    const fechaCese = doc.fecha_cese || doc.fecha_actualizacion;

    // Buscar membresías activas que dependen de este docente o su servicio
    const membresiasAfectadas = await prisma.membresia.findMany({
      where: {
        estado: { in: ['ACTIVO', 'ACTIVA'] },
        eliminado: false,
        OR: [
          { horario_id: { in: horarioIds } },
          { plan: { servicio_id: { in: servicioIds } } }
        ]
      },
      include: {
        cliente: {
          select: { id: true, nombre: true, cedula: true, telefono: true }
        },
        plan: {
          include: {
            servicio: { select: { id: true, nombre: true } }
          }
        }
      }
    });

    for (const m of membresiasAfectadas) {
      if (!m.fecha_fin) continue;
      const fInicio = new Date(m.fecha_inicio);
      const fFin = new Date(m.fecha_fin);
      const fCese = new Date(fechaCese);

      // Si la fecha de cese es posterior a la culminación de la membresía, no hay clases pendientes
      if (fCese >= fFin) continue;

      const totalDias = Math.max(1, Math.round((fFin.getTime() - fInicio.getTime()) / (1000 * 60 * 60 * 24)));
      const totalSemanas = Math.max(1, Math.round(totalDias / 7));
      const diasRestantes = Math.max(0, Math.round((fFin.getTime() - Math.max(fInicio.getTime(), fCese.getTime())) / (1000 * 60 * 60 * 24)));
      const semanasRestantes = Math.min(totalSemanas, Math.max(1, Math.round(diasRestantes / 7)));

      const precioPlan = Number(m.plan.precio || 0);
      const cuotaSemanal = totalSemanas > 0 ? precioPlan / totalSemanas : 0;
      const montoReembolso = Number((cuotaSemanal * semanasRestantes).toFixed(2));

      if (montoReembolso > 0) {
        alertas.push({
          id: `reembolso-${m.id}`,
          membresia_id: m.id,
          cliente_id: m.cliente.id,
          cliente_nombre: m.cliente.nombre,
          cliente_cedula: m.cliente.cedula,
          cliente_telefono: m.cliente.telefono,
          servicio_nombre: m.plan.servicio?.nombre || 'Servicio',
          tipo_plan: m.plan.tipo_plan,
          docente_nombre: doc.nombre,
          fecha_cese: fechaCese.toISOString(),
          motivo_cese: doc.motivo_cese || 'Retiro de docente titular',
          semanas_no_impartidas: semanasRestantes,
          total_semanas: totalSemanas,
          precio_plan: precioPlan,
          monto_reembolso: montoReembolso,
          mensaje: `Docente ${doc.nombre} retirado de ${m.plan.servicio?.nombre}. Reembolso de $${montoReembolso.toFixed(2)} por ${semanasRestantes} semana(s) no impartida(s).`
        });
      }
    }
  }

  res.json({
    total: alertas.length,
    data: alertas
  });
});

