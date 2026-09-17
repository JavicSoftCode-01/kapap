import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

// Resumen del dashboard gerencial
export const getResumen = catchAsync(async (_req: Request, res: Response) => {
  const hoy = new Date();
  const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  const finDia = new Date(hoy);
  finDia.setHours(23, 59, 59, 999);
  const inicioDia = new Date(hoy);
  inicioDia.setHours(0, 0, 0, 0);

  const [
    totalClientes,
    membresiasActivas,
    ventasMes,
    totalStockBajo,
    stockBajo,
    empleadosActivos,
    ventasHoy,
    nominaPendienteAgg,
    nominaPagadaAbonosMes,
    nominaPagadaDirectaMes
  ] = await Promise.all([
    prisma.cliente.count({ where: { eliminado: false } }),
    prisma.membresia.count({ where: { estado: 'ACTIVA', eliminado: false } }),
    prisma.venta.aggregate({
      _sum: { total: true },
      where: {
        eliminado: false,
        fecha_creacion: { gte: inicioMes }
      }
    }),
    prisma.producto.count({
      where: { eliminado: false, stock: { lte: 5 } }
    }),
    prisma.producto.findMany({
      where: { eliminado: false, stock: { lte: 5 } },
      select: { id: true, nombre: true, stock: true },
      orderBy: { stock: 'asc' },
      take: 20
    }),
    prisma.empleado.count({ where: { eliminado: false } }),
    prisma.venta.aggregate({
      _sum: { total: true },
      _count: true,
      where: {
        eliminado: false,
        fecha_creacion: {
          gte: inicioDia,
          lte: finDia
        }
      }
    }),
    // Nómina pendiente de pago (saldos adeudados activos)
    prisma.pagoEmpleado.aggregate({
      _sum: { saldo_pendiente: true },
      where: {
        estado: { in: ['PENDIENTE', 'PARCIAL'] },
        saldo_pendiente: { gt: 0 }
      }
    }),
    // Desembolsos reales de nómina realizados durante este mes (vía abonos registrados)
    prisma.abonoPagoEmpleado.aggregate({
      _sum: { monto: true },
      where: {
        fecha_pago: { gte: inicioMes }
      }
    }),
    // Fallback para pagos directos legacy que tengan fecha_pago en este mes
    prisma.pagoEmpleado.aggregate({
      _sum: { monto_pagado: true },
      where: {
        fecha_pago: { gte: inicioMes },
        abonos: { none: {} }
      }
    })
  ]);

  const ingresosMes = Number(ventasMes._sum.total ?? 0);
  const nominaPendiente = Number(nominaPendienteAgg._sum.saldo_pendiente ?? 0);
  const nominaPagadaMes = Number(nominaPagadaAbonosMes._sum.monto ?? 0) + Number(nominaPagadaDirectaMes._sum.monto_pagado ?? 0);
  const balanceOperativo = Number((ingresosMes - nominaPagadaMes).toFixed(2));

  res.json({
    data: {
      clientes: totalClientes,
      membresias_activas: membresiasActivas,
      ingresos_mes: ingresosMes,
      ingresos_hoy: Number(ventasHoy._sum.total ?? 0),
      ventas_hoy_count: ventasHoy._count,
      empleados: empleadosActivos,
      stock_bajo: stockBajo,
      total_stock_bajo: totalStockBajo,
      nomina_pendiente: nominaPendiente,
      nomina_pagada_mes: nominaPagadaMes,
      balance_operativo: balanceOperativo
    }
  });
});

// Ventas agrupadas por día (últimos 30 días)
export const getVentasRecientes = catchAsync(async (_req: Request, res: Response) => {
  const hace30dias = new Date();
  hace30dias.setDate(hace30dias.getDate() - 30);

  const ventas = await prisma.venta.findMany({
    where: { eliminado: false, fecha_creacion: { gte: hace30dias } },
    select: { total: true, fecha_creacion: true, tipo_venta: true },
    orderBy: { fecha_creacion: 'asc' }
  });
  res.json({ data: ventas });
});

/**
 * Métricas consolidadas para el módulo de Reportes & Facturación:
 * - Ganancia Neta: suma de ventas activas que NO tienen devolución
 * - Total Devuelto: suma real de reembolsos de devoluciones activas
 * - Total Ventas con Devolución: cantidad de tickets afectados
 */
export const getMetricas = catchAsync(async (_req: Request, res: Response) => {
  const [ventasActivas, devolucionesAgg] = await Promise.all([
    // Obtener todas las ventas activas con sus devoluciones para calcular saldos con exactitud matemática
    prisma.venta.findMany({
      where: { eliminado: false },
      select: {
        id: true,
        total: true,
        detalles: {
          select: {
            id: true,
            cantidad: true,
            devoluciones: {
              where: { eliminado: false },
              select: { cantidad_devuelta: true, monto_reembolsado: true }
            }
          }
        },
        devoluciones: {
          where: { eliminado: false },
          select: { monto_reembolsado: true, cantidad_devuelta: true }
        }
      }
    }),
    // Suma de reembolsos (monto_reembolsado está en centavos)
    prisma.devolucion.aggregate({
      _sum: { monto_reembolsado: true },
      _count: { id: true },
      where: { eliminado: false }
    })
  ]);

  let gananciaNeta = 0;
  let totalVentasSinDevolucion = 0;
  let ventasConDevolucionParcialCount = 0;
  let ventasConDevolucionTotalCount = 0;

  for (const v of ventasActivas) {
    const totalOriginal = Number(v.total);
    const sumDevCentavos = (v.devoluciones || []).reduce((acc, d) => acc + Number(d.monto_reembolsado || 0), 0);
    const totalReembolsado = Number((sumDevCentavos / 100).toFixed(2));
    const totalNeto = Math.max(0, Number((totalOriginal - totalReembolsado).toFixed(2)));

    const totalItemsVendidos = (v.detalles || []).reduce((acc, det) => acc + det.cantidad, 0);
    const totalItemsDevueltos = (v.detalles || []).reduce((acc, det) => {
      const devDet = (det.devoluciones || []).reduce((dAcc, d) => dAcc + d.cantidad_devuelta, 0);
      return acc + devDet;
    }, 0);

    const tieneDevolucion = (v.devoluciones || []).length > 0;
    const esTotal = tieneDevolucion && (totalNeto <= 0 || (totalItemsVendidos > 0 && totalItemsDevueltos >= totalItemsVendidos));

    if (!tieneDevolucion) {
      totalVentasSinDevolucion++;
      gananciaNeta += totalOriginal;
    } else if (esTotal) {
      ventasConDevolucionTotalCount++;
      // No suma al neto de ganancias
    } else {
      ventasConDevolucionParcialCount++;
      gananciaNeta += totalNeto; // Suma únicamente el saldo neto remanente
    }
  }

  const montoDevueltoCentavos = Number(devolucionesAgg._sum.monto_reembolsado ?? 0);
  const totalDevuelto = Number((montoDevueltoCentavos / 100).toFixed(2));
  const totalDevoluciones = devolucionesAgg._count.id;

  res.json({
    data: {
      ganancia_neta: Number(gananciaNeta.toFixed(2)),
      total_devuelto: totalDevuelto,
      ventas_sin_devolucion_count: totalVentasSinDevolucion,
      ventas_con_devolucion_count: ventasConDevolucionParcialCount + ventasConDevolucionTotalCount,
      ventas_devolucion_parcial_count: ventasConDevolucionParcialCount,
      ventas_devolucion_total_count: ventasConDevolucionTotalCount,
      devoluciones_count: totalDevoluciones
    }
  });
});
