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
    prisma.producto.findMany({
      where: { eliminado: false, stock: { lte: 5 } },
      select: { id: true, nombre: true, stock: true }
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
