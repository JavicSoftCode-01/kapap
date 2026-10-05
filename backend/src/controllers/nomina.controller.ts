/**
 * ============================================================================
 * PROYECTO: KAPAP (POS & ACADEMY) - BACKEND
 * AUTOR: JSC JavicSoftCode
 * ESTÁNDAR: ISO/IEC/IEEE 12207 (Software Lifecycle Processes), ISO 8601 (Dates)
 * MÓDULO: Controlador de Nómina y Liquidaciones Automatizadas
 * DESCRIPCIÓN: Cálculo de nómina con precisión monetaria en centavos enteros (integers),
 *              aplicación de divisor por modalidad de frecuencia y generación de estructura
 *              tipo factura (PagoEmpleado Cabecera + DetallePagoEmpleado Detalles inmutables)
 *              mediante cruce automatizado con el control de asistencia laboral.
 * ============================================================================
 */

import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { getNowEcuador, getEcuadorDateString, calculateCicloNomina } from '../utils/dateUtils';
import { addDays, format } from 'date-fns';

/**
 * Helper para convertir fechas de calendario (YYYY-MM-DD) a mediodía UTC evitando desfasajes de zona horaria
 */
function parseCalendarDate(val: any): Date | null {
  if (!val) return null;
  const clean = String(val).split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3) {
    return new Date(`${clean}T12:00:00Z`);
  }
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Helper para convertir cualquier entrada numérica/string a Prisma.Decimal seguro con 2 decimales
 */
function toDecimal(val: any): Prisma.Decimal {
  if (val === null || val === undefined || val === '') {
    return new Prisma.Decimal(0);
  }
  const parsed = Number(val);
  if (isNaN(parsed)) {
    return new Prisma.Decimal(0);
  }
  return new Prisma.Decimal(parsed.toFixed(2));
}

/**
 * Listar nómina y liquidaciones con soporte de filtros, paginación y búsqueda
 */
export const getNomina = catchAsync(async (req: Request, res: Response) => {
  const { periodo, estado, search, empleado_id, metodo_pago } = req.query;

  const where: any = {};

  if (periodo) {
    where.periodo = { contains: String(periodo), mode: 'insensitive' };
  }

  if (estado && estado !== 'all') {
    where.estado = String(estado).toUpperCase();
  }

  if (metodo_pago && metodo_pago !== 'all') {
    const mp = String(metodo_pago).trim();
    where.OR = [
      { metodo_pago: { contains: mp, mode: 'insensitive' } },
      { abonos: { some: { metodo_pago: { contains: mp, mode: 'insensitive' } } } }
    ];
  }

  if (empleado_id) {
    where.empleado_id = Number(empleado_id);
  }

  if (search) {
    const q = String(search).trim();
    const isNum = /^\d+$/.test(q);
    const numId = isNum ? parseInt(q, 10) : null;
    const searchConditions: any[] = [
      ...(numId !== null ? [{ id: numId }] : []),
      { periodo: { contains: q, mode: 'insensitive' } },
      { empleado: { nombre: { contains: q, mode: 'insensitive' } } },
      { empleado: { cedula: { contains: q, mode: 'insensitive' } } },
      { empleado: { cargo: { contains: q, mode: 'insensitive' } } },
    ];
    if (where.OR) {
      where.AND = [
        { OR: where.OR },
        { OR: searchConditions }
      ];
      delete where.OR;
    } else {
      where.OR = searchConditions;
    }
  }

  const [data, statsAgg, statsCount, statsMetodos] = await Promise.all([
    prisma.pagoEmpleado.findMany({
      where,
      include: {
        empleado: {
          select: {
            id: true,
            nombre: true,
            cedula: true,
            cargo: true,
            frecuencia_pago: true,
            telefono: true,
            salario_base: true,
          }
        },
        detalles: {
          orderBy: { id: 'asc' }
        },
        abonos: {
          orderBy: { fecha_pago: 'desc' }
        }
      },
      orderBy: { fecha_creacion: 'desc' }
    }),
    prisma.pagoEmpleado.aggregate({
      _sum: {
        total: true,
        monto_pagado: true,
        saldo_pendiente: true,
      }
    }),
    prisma.pagoEmpleado.groupBy({
      by: ['estado'],
      _count: true,
    }),
    prisma.pagoEmpleado.groupBy({
      by: ['metodo_pago'],
      _count: true,
    })
  ]);

  const metodosCount: Record<string, number> = {};
  statsMetodos.forEach((m) => {
    if (m.metodo_pago) {
      const k = m.metodo_pago.trim();
      metodosCount[k] = (metodosCount[k] || 0) + m._count;
    }
  });

  const metodosList = Object.entries(metodosCount).map(([metodo, count]) => ({ metodo, count }));

  const stats = {
    total: 0,
    pendiente: 0,
    parcial: 0,
    pagado: 0,
    metodos: metodosCount,
    metodos_list: metodosList,
    monto_total_devengado: Number(statsAgg._sum.total ?? 0),
    monto_total_pagado: Number(statsAgg._sum.monto_pagado ?? 0),
    monto_total_pendiente: Number(statsAgg._sum.saldo_pendiente ?? 0),
  };

  statsCount.forEach((item) => {
    const count = item._count;
    stats.total += count;
    if (item.estado === 'PENDIENTE') stats.pendiente = count;
    if (item.estado === 'PARCIAL') stats.parcial = count;
    if (item.estado === 'PAGADO') stats.pagado = count;
  });

  const formattedData = data.map((pago: any) => ({
    ...pago,
    empleado: pago.empleado
      ? {
          ...pago.empleado,
          tipo_pago: pago.empleado.frecuencia_pago || (pago.empleado as any).tipo_pago || 'MENSUAL',
        }
      : undefined,
  }));

  res.json({ data: formattedData, stats });
});

/**
 * Obtener deudas pendientes o saldos no liquidados de un empleado específico
 */
export const getDeudaPendienteEmpleado = catchAsync(async (req: Request, res: Response) => {
  const empleadoId = Number(req.params.id);

  const [pagosPendientes, ultimoPago, empleadoInfo] = await Promise.all([
    prisma.pagoEmpleado.findMany({
      where: {
        empleado_id: empleadoId,
        estado: { in: ['PENDIENTE', 'PARCIAL'] },
        saldo_pendiente: { gt: 0 }
      },
      select: {
        id: true,
        periodo: true,
        tipo_periodo: true,
        total: true,
        monto_pagado: true,
        saldo_pendiente: true,
        estado: true,
        fecha_inicio: true,
        fecha_fin: true,
        fecha_creacion: true
      },
      orderBy: { fecha_creacion: 'asc' }
    }),
    prisma.pagoEmpleado.findFirst({
      where: { empleado_id: empleadoId },
      orderBy: { fecha_fin: 'desc' },
      select: {
        id: true,
        periodo: true,
        tipo_periodo: true,
        fecha_inicio: true,
        fecha_fin: true,
        estado: true,
        total: true,
        monto_pagado: true,
        saldo_pendiente: true,
        fecha_creacion: true
      }
    }),
    prisma.empleado.findUnique({
      where: { id: empleadoId },
      select: {
        id: true,
        nombre: true,
        frecuencia_pago: true,
        salario_base: true,
        fecha_inicio_labores: true,
        horario_laboral: true,
        fecha_creacion: true
      }
    })
  ]);

  let totalDeuda = new Prisma.Decimal(0);
  pagosPendientes.forEach(p => {
    totalDeuda = totalDeuda.plus(new Prisma.Decimal(p.saldo_pendiente));
  });

  res.json({
    data: {
      empleado_id: empleadoId,
      empleado: empleadoInfo,
      total_deuda: Number(totalDeuda.toFixed(2)),
      pagos_pendientes: pagosPendientes,
      ultimo_pago: ultimoPago
    }
  });
});

/**
 * Generar o registrar una liquidación de nómina (soporta pago total o parcial)
 */
export const createPago = catchAsync(async (req: Request, res: Response) => {
  const {
    empleado_id,
    periodo,
    tipo_periodo = 'MENSUAL',
    fecha_inicio,
    fecha_fin,
    horas,
    monto_base,
    bonos,
    deducciones,
    saldo_anterior,
    pagos_absorbidos_ids = [],
    monto_a_pagar_ahora,
    monto_desembolsar,
    metodo_pago = 'TRANSFERENCIA',
    referencia_pago,
    comprobante_url,
    notas,
    detalles = []
  } = req.body;
  const montoDesembolsoEfectivo = monto_a_pagar_ahora !== undefined ? monto_a_pagar_ahora : monto_desembolsar;

  const empleado = await prisma.empleado.findUnique({ where: { id: Number(empleado_id) } });
  if (!empleado) {
    return res.status(404).json({ error: 'Empleado no encontrado' });
  }

  if (montoDesembolsoEfectivo !== undefined && Number(montoDesembolsoEfectivo) > 0) {
    if (!metodo_pago || !String(metodo_pago).trim()) {
      return res.status(400).json({ error: 'Debe seleccionar un método de pago válido' });
    }
  }

  const fechaInicioDate = parseCalendarDate(fecha_inicio);
  const fechaFinDate = parseCalendarDate(fecha_fin);

  // 1. Validar duplicidad de período para este empleado
  const duplicateOr: any[] = [{ periodo: String(periodo).trim() }];
  if (fechaInicioDate && fechaFinDate) {
    duplicateOr.push({
      AND: [
        { fecha_inicio: { lte: fechaFinDate } },
        { fecha_fin: { gte: fechaInicioDate } }
      ]
    });
  }

  const existingPago = await prisma.pagoEmpleado.findFirst({
    where: {
      empleado_id: Number(empleado_id),
      OR: duplicateOr
    },
    select: {
      id: true,
      periodo: true,
      estado: true,
      saldo_pendiente: true,
      total: true
    }
  });

  if (existingPago) {
    return res.status(400).json({
      error: `Ya existe una liquidación registrada para este empleado en el período "${existingPago.periodo}". Cada período debe liquidarse una sola vez al culminar su ciclo correspondiente.`
    });
  }

  // 2. Validar que el ciclo de nómina haya culminado (no permitir liquidación anticipada)
  if (fechaFinDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const finDate = new Date(fechaFinDate);
    finDate.setHours(0, 0, 0, 0);

    if (today < finDate) {
      const formattedFin = finDate.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      return res.status(400).json({
        error: `El ciclo laboral aún está en curso. La nómina solo puede liquidarse a partir de la fecha de corte (${formattedFin}).`
      });
    }
  }

  // 3. Validar que registre al menos una jornada de asistencia u horas laboradas en este período
  if (fechaInicioDate && fechaFinDate) {
    const asisRegistros = await prisma.asistencia.findMany({
      where: {
        empleado_id: Number(empleado_id),
        fecha: {
          gte: fechaInicioDate,
          lte: fechaFinDate
        },
        horas_trabajadas: { gt: 0 }
      },
      select: { horas_trabajadas: true }
    });
    const totalHoras = asisRegistros.reduce((acc, a) => acc + Number(a.horas_trabajadas || 0), 0);
    if (totalHoras <= 0 && Number(montoDesembolsoEfectivo) > 0) {
      return res.status(400).json({
        error: 'No se puede registrar el pago: el colaborador no registra asistencia ni horas laboradas en este período.'
      });
    }
  }

  // Precisión monetaria Decimal garantizada por modalidad
  const frecuencia = (empleado.frecuencia_pago || 'MENSUAL').toUpperCase();
  const divisor = getDivisorModalidad(frecuencia);

  let baseCalculada: number;
  if (monto_base !== undefined && monto_base !== null && monto_base !== '') {
    baseCalculada = Number(monto_base);
  } else {
    const rawSalario = Number(empleado.salario_base || 0);
    baseCalculada = divisor > 0 ? Number((rawSalario / divisor).toFixed(2)) : rawSalario;
  }
  const baseDec = toDecimal(baseCalculada);
  const bonosDec = toDecimal(bonos);
  const deducDec = toDecimal(deducciones);
  const saldoAntDec = toDecimal(saldo_anterior);

  // Total neto devengado = Base del período + Bonos - Deducciones + Saldo Anterior
  let totalNeto = baseDec.plus(bonosDec).minus(deducDec).plus(saldoAntDec);
  if (totalNeto.isNegative()) {
    totalNeto = new Prisma.Decimal(0);
  }

  // Monto que se desembolsa de inmediato
  let pagarAhoraDec = montoDesembolsoEfectivo !== undefined ? toDecimal(montoDesembolsoEfectivo) : totalNeto;
  if (pagarAhoraDec.greaterThan(totalNeto)) {
    pagarAhoraDec = totalNeto;
  }
  if (pagarAhoraDec.isNegative()) {
    pagarAhoraDec = new Prisma.Decimal(0);
  }

  const saldoPendienteDec = totalNeto.minus(pagarAhoraDec);

  let estado = 'PENDIENTE';
  if (saldoPendienteDec.equals(0) && pagarAhoraDec.greaterThan(0)) {
    estado = 'PAGADO';
  } else if (pagarAhoraDec.greaterThan(0) && saldoPendienteDec.greaterThan(0)) {
    estado = 'PARCIAL';
  } else if (pagarAhoraDec.equals(0)) {
    estado = 'PENDIENTE';
  }

  const result = await prisma.$transaction(async (tx) => {
    // 1. Crear registro cabecera de PagoEmpleado
    const nuevoPago = await tx.pagoEmpleado.create({
      data: {
        empleado_id: Number(empleado_id),
        periodo: String(periodo).trim(),
        tipo_periodo: String(tipo_periodo).toUpperCase(),
        fecha_inicio: parseCalendarDate(fecha_inicio),
        fecha_fin: parseCalendarDate(fecha_fin),
        horas: horas ? toDecimal(horas) : null,
        monto_base: baseDec,
        bonos: bonosDec,
        deducciones: deducDec,
        saldo_anterior: saldoAntDec,
        total: totalNeto,
        monto_pagado: pagarAhoraDec,
        saldo_pendiente: saldoPendienteDec,
        estado,
        metodo_pago: pagarAhoraDec.greaterThan(0) ? metodo_pago : null,
        referencia_pago: pagarAhoraDec.greaterThan(0) ? referencia_pago : null,
        notas: notas || null,
        fecha_pago: pagarAhoraDec.greaterThan(0) ? new Date() : null,
      }
    });

    // 2. Registrar detalle de rubros para auditoría
    const itemsDetalle: Array<{ pago_empleado_id: number; tipo: string; concepto: string; monto: Prisma.Decimal }> = [];

    // Concepto base
    itemsDetalle.push({
      pago_empleado_id: nuevoPago.id,
      tipo: 'INGRESO',
      concepto: `Sueldo Base (${tipo_periodo})`,
      monto: baseDec
    });

    // Items personalizados de detalles recibidos
    if (Array.isArray(detalles) && detalles.length > 0) {
      detalles.forEach((d: any) => {
        const montoItem = toDecimal(d.monto);
        if (montoItem.greaterThan(0)) {
          itemsDetalle.push({
            pago_empleado_id: nuevoPago.id,
            tipo: d.tipo === 'DEDUCCION' ? 'DEDUCCION' : 'INGRESO',
            concepto: String(d.concepto || 'Ajuste').trim(),
            monto: montoItem
          });
        }
      });
    } else {
      if (bonosDec.greaterThan(0)) {
        itemsDetalle.push({
          pago_empleado_id: nuevoPago.id,
          tipo: 'INGRESO',
          concepto: 'Bonos y Recargos Adicionales',
          monto: bonosDec
        });
      }
      if (deducDec.greaterThan(0)) {
        itemsDetalle.push({
          pago_empleado_id: nuevoPago.id,
          tipo: 'DEDUCCION',
          concepto: 'Deducciones y Anticipos',
          monto: deducDec
        });
      }
    }

    // Saldo anterior arrastrado
    if (saldoAntDec.greaterThan(0)) {
      itemsDetalle.push({
        pago_empleado_id: nuevoPago.id,
        tipo: 'INGRESO',
        concepto: 'Saldo pendiente consolidado de período(s) anterior(es)',
        monto: saldoAntDec
      });
    }

    if (itemsDetalle.length > 0) {
      await tx.detallePagoEmpleado.createMany({
        data: itemsDetalle
      });
    }

    // 3. Si hubo desembolso inicial, registrar en AbonoPagoEmpleado
    if (pagarAhoraDec.greaterThan(0)) {
      await tx.abonoPagoEmpleado.create({
        data: {
          pago_empleado_id: nuevoPago.id,
          monto: pagarAhoraDec,
          metodo_pago: metodo_pago || 'TRANSFERENCIA',
          referencia: referencia_pago || null,
          comprobante_url: comprobante_url || null,
          observacion: saldoPendienteDec.equals(0) ? 'Liquidación completa inmediata' : 'Desembolso inicial (Pago parcial)',
          fecha_pago: new Date()
        }
      });
    }

    // 4. Si se absorbieron pagos deudas previas, marcarlas como consolidadas y saldadas
    if (Array.isArray(pagos_absorbidos_ids) && pagos_absorbidos_ids.length > 0) {
      for (const prevId of pagos_absorbidos_ids) {
        const prevPago = await tx.pagoEmpleado.findUnique({ where: { id: Number(prevId) } });
        if (prevPago && Number(prevPago.saldo_pendiente) > 0) {
          await tx.pagoEmpleado.update({
            where: { id: prevPago.id },
            data: {
              estado: 'PAGADO',
              monto_pagado: prevPago.total,
              saldo_pendiente: new Prisma.Decimal(0),
              fecha_pago: new Date(),
              notas: (prevPago.notas ? `${prevPago.notas} | ` : '') + `Consolidado y saldado en período ${periodo}`
            }
          });

          await tx.abonoPagoEmpleado.create({
            data: {
              pago_empleado_id: prevPago.id,
              monto: prevPago.saldo_pendiente,
              metodo_pago: metodo_pago || 'TRANSFERENCIA',
              observacion: `Absorbido y liquidado en ${periodo} (Pago #${nuevoPago.id})`,
              fecha_pago: new Date()
            }
          });
        }
      }
    }

    return nuevoPago;
  });

  const responseData = await prisma.pagoEmpleado.findUnique({
    where: { id: result.id },
    include: {
      empleado: { select: { nombre: true, cargo: true, frecuencia_pago: true } },
      detalles: true,
      abonos: true
    }
  });

  res.status(201).json({ data: responseData });
});

/**
 * Registrar un abono a un pago existente con saldo pendiente
 */
export const createAbono = catchAsync(async (req: Request, res: Response) => {
  const pagoId = Number(req.params.id);
  const { monto, metodo_pago = 'TRANSFERENCIA', referencia, comprobante_url, observacion } = req.body;

  const abonoMontoDec = toDecimal(monto);
  if (abonoMontoDec.lessThanOrEqualTo(0)) {
    return res.status(400).json({ error: 'El monto a abonar debe ser mayor a 0' });
  }

  const pago = await prisma.pagoEmpleado.findUnique({ where: { id: pagoId } });
  if (!pago) {
    return res.status(404).json({ error: 'Registro de nómina no encontrado' });
  }

  const saldoPendienteActual = new Prisma.Decimal(pago.saldo_pendiente);
  if (saldoPendienteActual.lessThanOrEqualTo(0)) {
    return res.status(400).json({ error: 'Esta liquidación ya está completamente pagada' });
  }

  // Limitar abono al saldo pendiente máximo
  const montoRealAbono = abonoMontoDec.greaterThan(saldoPendienteActual) ? saldoPendienteActual : abonoMontoDec;
  const nuevoMontoPagado = new Prisma.Decimal(pago.monto_pagado).plus(montoRealAbono);
  const nuevoSaldoPendiente = saldoPendienteActual.minus(montoRealAbono);
  const nuevoEstado = nuevoSaldoPendiente.equals(0) ? 'PAGADO' : 'PARCIAL';

  const updatedPago = await prisma.$transaction(async (tx) => {
    await tx.abonoPagoEmpleado.create({
      data: {
        pago_empleado_id: pagoId,
        monto: montoRealAbono,
        metodo_pago,
        referencia: referencia || null,
        comprobante_url: comprobante_url || null,
        observacion: observacion || (nuevoSaldoPendiente.equals(0) ? 'Liquidación de saldo pendiente' : 'Abono a saldo'),
        fecha_pago: new Date()
      }
    });

    return tx.pagoEmpleado.update({
      where: { id: pagoId },
      data: {
        monto_pagado: nuevoMontoPagado,
        saldo_pendiente: nuevoSaldoPendiente,
        estado: nuevoEstado,
        fecha_pago: nuevoSaldoPendiente.equals(0) ? new Date() : pago.fecha_pago
      },
      include: {
        empleado: { select: { nombre: true, cargo: true } },
        detalles: true,
        abonos: { orderBy: { fecha_pago: 'desc' } }
      }
    });
  });

  res.json({ data: updatedPago });
});

/**
 * Marcar pago completo (retrocompatibilidad)
 */
export const markAsPagado = catchAsync(async (req: Request, res: Response) => {
  const pagoId = Number(req.params.id);
  const pago = await prisma.pagoEmpleado.findUnique({ where: { id: pagoId } });
  if (!pago) return res.status(404).json({ error: 'Liquidación no encontrada' });

  const saldoPendiente = new Prisma.Decimal(pago.saldo_pendiente);
  const total = new Prisma.Decimal(pago.total);

  const updated = await prisma.$transaction(async (tx) => {
    if (saldoPendiente.greaterThan(0)) {
      await tx.abonoPagoEmpleado.create({
        data: {
          pago_empleado_id: pagoId,
          monto: saldoPendiente,
          metodo_pago: pago.metodo_pago || 'TRANSFERENCIA',
          observacion: 'Liquidación total marcada como realizada',
          fecha_pago: new Date()
        }
      });
    }

    return tx.pagoEmpleado.update({
      where: { id: pagoId },
      data: {
        estado: 'PAGADO',
        monto_pagado: total,
        saldo_pendiente: new Prisma.Decimal(0),
        fecha_pago: new Date()
      },
      include: {
        empleado: { select: { nombre: true, cargo: true } },
        detalles: true,
        abonos: true
      }
    });
  });

  res.json({ data: updated });
});

/**
 * Obtener lista unificada de alertas de nómina pendientes o vencidas por empleado
 */
export const getAlertasPendientesNomina = catchAsync(async (_req: Request, res: Response) => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

  // 1. Obtener deudas generadas pendientes directamente con límite para evitar P2029 en SQLite
  const pagosPendientes = await prisma.pagoEmpleado.findMany({
    where: {
      estado: { in: ['PENDIENTE', 'PARCIAL'] },
      saldo_pendiente: { gt: 0 }
    },
    take: 500,
    orderBy: { fecha_creacion: 'desc' },
    include: {
      empleado: {
        select: {
          id: true,
          nombre: true,
          cedula: true,
          cargo: true,
          frecuencia_pago: true
        }
      }
    }
  });

  const alertas: any[] = [];

  for (const pago of pagosPendientes) {
    const emp = pago.empleado;
    if (!emp) continue;
    const saldo = Number(pago.saldo_pendiente);
    alertas.push({
      id: `pago-${pago.id}`,
      empleado_id: emp.id,
      empleado_nombre: emp.nombre,
      cedula: emp.cedula,
      cargo: emp.cargo,
      tipo_pago: pago.tipo_periodo || emp.frecuencia_pago || 'MENSUAL',
      periodo: pago.periodo,
      monto_pendiente: saldo,
      dias_atraso: Math.max(0, Math.floor((now.getTime() - new Date(pago.fecha_creacion).getTime()) / (1000 * 60 * 60 * 24))),
      fecha_limite: pago.fecha_fin ? pago.fecha_fin.toISOString().split('T')[0] : pago.fecha_creacion.toISOString().split('T')[0],
      motivo: 'SALDO_PENDIENTE',
      descripcion: `Saldo pendiente de liquidar ($${saldo.toFixed(2)}) correspondiente a ${pago.periodo}.`,
      fecha_referencia: pago.fecha_creacion.toISOString(),
    });
  }

  // 2. Muestra representativa de empleados activos para verificación de ciclos recientes
  const empleados = await prisma.empleado.findMany({
    where: { eliminado: false, estado: true },
    take: 200,
    orderBy: { fecha_actualizacion: 'desc' },
    select: {
      id: true,
      nombre: true,
      cedula: true,
      cargo: true,
      frecuencia_pago: true,
      salario_base: true,
      fecha_inicio_labores: true,
      fecha_creacion: true,
      pagos: {
        orderBy: { fecha_fin: 'desc' },
        take: 1,
        select: {
          id: true,
          periodo: true,
          tipo_periodo: true,
          total: true,
          monto_pagado: true,
          saldo_pendiente: true,
          estado: true,
          fecha_fin: true
        }
      },
      asistencias: {
        orderBy: { fecha: 'desc' },
        take: 5
      }
    }
  });

  for (const emp of empleados) {
    const tipoPago = (emp.frecuencia_pago || 'MENSUAL').toUpperCase().trim();
    const salarioBase = Number(emp.salario_base || 0);

    // B. Detectar ciclo laboral actual vencido que no se ha registrado/liquidado aún
    const ultimoPago = emp.pagos.length > 0 ? emp.pagos[0] : null;

    if (tipoPago === 'POR_HORA') {
      // Para POR_HORA: Asistencias registradas no cubiertas por pagos
      const lastPagoEnd = ultimoPago?.fecha_fin ? new Date(ultimoPago.fecha_fin) : null;
      const asistenciasPendientes = emp.asistencias.filter((a) => {
        if (!lastPagoEnd) return true;
        return new Date(a.fecha) > lastPagoEnd;
      });

      for (const asis of asistenciasPendientes) {
        const asisDate = new Date(asis.fecha);
        // Verificar si han transcurrido más de 4 horas desde la hora de salida o fecha
        let horaSalidaDate = new Date(asisDate);
        if (asis.hora_salida && asis.hora_salida.includes(':')) {
          const [hh, mm] = asis.hora_salida.split(':').map(Number);
          horaSalidaDate.setHours(hh, mm, 0, 0);
        } else {
          horaSalidaDate.setHours(20, 0, 0, 0); // Asume fin de jornada tarde si no hay hora precisa
        }

        const horasTranscurridas = (now.getTime() - horaSalidaDate.getTime()) / (1000 * 60 * 60);
        if (horasTranscurridas >= 4) {
          const horasNum = Number(asis.horas_trabajadas || 0);
          const totalPendiente = Number((horasNum * salarioBase).toFixed(2));
          alertas.push({
            id: `asis-${asis.id}`,
            empleado_id: emp.id,
            empleado_nombre: emp.nombre,
            cedula: emp.cedula,
            cargo: emp.cargo,
            tipo_pago: 'POR_HORA',
            periodo: `Asistencia ${asisDate.toLocaleDateString('es-EC')} (${horasNum} hrs)`,
            monto_pendiente: totalPendiente,
            dias_atraso: Math.max(0, Math.floor(horasTranscurridas / 24)),
            fecha_limite: asisDate.toISOString().split('T')[0],
            motivo: 'HORAS_PENDIENTES',
            descripcion: `Turno por hora no liquidado (${horasNum}h a $${salarioBase}/h). Superó el límite de 4 horas de corte.`,
            fecha_referencia: asisDate.toISOString(),
          });
        }
      }
    } else {
      // SEMANAL, QUINCENAL, MENSUAL
      let startDate: Date;
      let endDate: Date;

      if (ultimoPago?.fecha_fin) {
        startDate = new Date(ultimoPago.fecha_fin);
        startDate.setDate(startDate.getDate() + 1);
      } else {
        startDate = emp.fecha_inicio_labores ? new Date(emp.fecha_inicio_labores) : new Date(emp.fecha_creacion);
      }
      startDate.setHours(0, 0, 0, 0);

      const ciclo = calculateCicloNomina(startDate, tipoPago as any);
      endDate = ciclo.fechaFin;
      endDate.setHours(23, 59, 59, 999);

      // Si la fecha fin ya culminó (es anterior al día de hoy) y no está pagada
      if (now > endDate) {
        const startStr = startDate.toISOString().split('T')[0];
        const endStr = endDate.toISOString().split('T')[0];
        const periodoStr = tipoPago === 'SEMANAL'
          ? `Semana (${startStr.slice(5)} - ${endStr.slice(5)})`
          : tipoPago === 'QUINCENAL'
          ? `Quincena (${startStr.slice(5)} - ${endStr.slice(5)})`
          : `Mes ${endStr.slice(0, 7)}`;

        const diasAtraso = Math.max(1, Math.floor((now.getTime() - endDate.getTime()) / (1000 * 60 * 60 * 24)));

        alertas.push({
          id: `ciclo-${emp.id}-${endStr}`,
          empleado_id: emp.id,
          empleado_nombre: emp.nombre,
          cedula: emp.cedula,
          cargo: emp.cargo,
          tipo_pago: tipoPago,
          periodo: periodoStr,
          monto_pendiente: salarioBase,
          dias_atraso: diasAtraso,
          fecha_limite: endStr,
          motivo: 'CICLO_VENCIDO',
          descripcion: `Ciclo ${tipoPago.toLowerCase()} culminado el ${endStr} sin liquidación registrada ($${salarioBase.toFixed(2)}).`,
          fecha_referencia: endDate.toISOString(),
        });
      }
    }
  }

  // Ordenar por días de atraso descendente
  alertas.sort((a, b) => (b.dias_atraso || 0) - (a.dias_atraso || 0));

  res.json({
    data: alertas,
    total: alertas.length,
  });
});

/**
 * ============================================================================
 * LÓGICA DE NEGOCIO MATEMÁTICA: NÓMINA AUTOMATIZADA EN CENTAVOS (FACTURA)
 * ============================================================================
 */

export interface DetalleCalculadoItem {
  tipo: 'INGRESO' | 'DEDUCCION';
  concepto: string;
  montoCents: number; // Centavos enteros (Integer)
}

export interface ResultadoNominaAutomatica {
  empleado_id: number;
  empleado_nombre: string;
  cedula: string;
  cargo: string;
  periodo: string;
  tipo_periodo: string;
  fecha_inicio: string;
  fecha_fin: string;
  salario_base_cents: number;
  divisor_modalidad: number;
  monto_base_cents: number;
  tarifa_hora_cents: number;
  horas_esperadas_total: number;
  horas_trabajadas_total: number;
  horas_extras_total: number;
  horas_faltantes_total: number;
  bonos_cents: number;
  deducciones_cents: number;
  total_neto_cents: number;
  detalles: DetalleCalculadoItem[];
}

/**
 * Determina el divisor matemático según la frecuencia de pago del empleado.
 * El salario base es el ancla mensual; frecuencia_pago determina en cuántas partes se divide.
 */
export function getDivisorModalidad(frecuenciaPago: string): number {
  const clean = String(frecuenciaPago || '').trim().toUpperCase();
  if (clean === 'QUINCENAL') return 2; // 2 quincenas en 1 mes
  if (clean === 'SEMANAL') return 4;   // 4 semanas en 1 mes comercial
  if (clean === 'POR_HORA') return 1;  // En pago por hora la tarifa ya es horaria (sin divisor)
  return 1; // MENSUAL por defecto (1 periodo = 1 mes completo)
}

/**
 * Extrae la duración en horas (con decimales) entre dos cadenas "HH:mm".
 */
function getHorasEntreTiempos(horaInicio: string, horaFin: string): number {
  const [h1, m1] = horaInicio.split(':').map(Number);
  const [h2, m2] = horaFin.split(':').map(Number);
  if (isNaN(h1) || isNaN(m1) || isNaN(h2) || isNaN(m2)) return 0;
  const mins = (h2 * 60 + m2) - (h1 * 60 + m1);
  return mins > 0 ? Number((mins / 60).toFixed(2)) : 0;
}

/**
 * Función matemática central: Cruce de Asistencia vs Horario en Centavos Enteros
 * Demostración:
 *   1. salarioBaseCents = Math.round(Number(empleado.salario_base) * 100)
 *   2. divisor = getDivisorModalidad(empleado.tipo_pago)
 *   3. montoBaseFraccionCents = Math.round(salarioBaseCents / divisor)
 *   4. tarifaHoraCents = Math.round(salarioBaseCents / horasMensualesNormativas)
 *   5. Cruce día por día:
 *      - Horas extras = extraHours * tarifaHoraCents * 1.5
 *      - Ausencias / Salidas tempranas = missingHours * tarifaHoraCents
 *   6. TotalNetoCents = montoBaseFraccionCents + bonosCents - deduccionesCents
 */
export async function procesarCalculoNominaCentavos(
  empleadoId: number,
  fechaInicioStr: string,
  fechaFinStr: string,
  periodoCustom?: string
): Promise<ResultadoNominaAutomatica> {
  const fechaInicio = parseCalendarDate(fechaInicioStr);
  const fechaFin = parseCalendarDate(fechaFinStr);

  if (!fechaInicio || !fechaFin) {
    throw new Error('Fechas de período inválidas o incompletas (requiere YYYY-MM-DD)');
  }
  if (fechaInicio > fechaFin) {
    throw new Error('La fecha de inicio no puede ser posterior a la fecha de corte');
  }

  // 1. Cargar datos del empleado con su Cargo y Horarios
  const empleado = await prisma.empleado.findUnique({
    where: { id: empleadoId },
    include: {
      cargo_rel: true,
      horarios: true,
    }
  });

  if (!empleado) {
    throw new Error(`Empleado con ID ${empleadoId} no encontrado`);
  }

  // 2. Ancla Salarial (del Cargo o Empleado) y Divisor (de frecuencia_pago) en Centavos
  const frecuencia = (empleado.frecuencia_pago || 'MENSUAL').toUpperCase();
  const divisor = getDivisorModalidad(frecuencia);
  const esPorHora = frecuencia === 'POR_HORA';

  // Si tiene cargo_rel con sueldo_base, ese sueldo es mensual.
  // Si no tiene cargo_rel, el salario_base guardado en empleado corresponde a su cuota según frecuencia.
  // Por tanto, en SEMANAL se mensualiza multiplicando por 4, y en QUINCENAL por 2.
  let salarioBaseMensualNum = 0;
  const rawSalario = Number(empleado.salario_base || 0);
  if (rawSalario > 0) {
    if (frecuencia === 'SEMANAL') {
      salarioBaseMensualNum = rawSalario * 4;
    } else if (frecuencia === 'QUINCENAL') {
      salarioBaseMensualNum = rawSalario * 2;
    } else {
      salarioBaseMensualNum = rawSalario;
    }
  } else if (empleado.cargo_rel && empleado.cargo_rel.sueldo_base > 0) {
    salarioBaseMensualNum = Number(empleado.cargo_rel.sueldo_base) / 100;
  }
  const salarioBaseCents = Math.round(salarioBaseMensualNum * 100);

  const modalidadNombre = frecuencia;

  // Fracción del período según divisor
  const montoBaseFraccionCents = esPorHora ? 0 : Math.round(salarioBaseCents / divisor);

  // Calcular horas semanales normativas configuradas en HorarioEmpleado
  let horasSemanaConfiguradas = 0;
  if (empleado.horarios && empleado.horarios.length > 0) {
    for (const h of empleado.horarios) {
      horasSemanaConfiguradas += getHorasEntreTiempos(h.hora_entrada, h.hora_salida);
    }
  }
  // Si no tiene horario configurado, usamos la jornada estándar de 40h semanales
  const horasSemanalesEfectivas = horasSemanaConfiguradas > 0 ? horasSemanaConfiguradas : 40;
  const horasMensualesNormativas = horasSemanalesEfectivas * 4; // 1 mes comercial = 4 semanas

  // Tarifa por hora en centavos
  const tarifaHoraCents = esPorHora
    ? salarioBaseCents // En modalidad por hora, el salario base es la tarifa horaria
    : Math.max(1, Math.round(salarioBaseCents / horasMensualesNormativas));

  // 3. Consultar asistencias del empleado en el rango de fechas
  const asistencias = await prisma.asistencia.findMany({
    where: {
      empleado_id: empleadoId,
      fecha: {
        gte: new Date(`${fechaInicioStr.split('T')[0]}T00:00:00.000Z`),
        lte: new Date(`${fechaFinStr.split('T')[0]}T23:59:59.999Z`),
      }
    },
    orderBy: { fecha: 'asc' }
  });

  // Mapa de asistencias por fecha 'YYYY-MM-DD'
  const mapAsistenciasPorFecha = new Map<string, { horas_trabajadas: number; hora_entrada?: string | null; hora_salida?: string | null }>();
  for (const asis of asistencias) {
    const key = asis.fecha.toISOString().split('T')[0];
    const prev = mapAsistenciasPorFecha.get(key) || { horas_trabajadas: 0, hora_entrada: asis.hora_entrada, hora_salida: asis.hora_salida };
    prev.horas_trabajadas += Number(asis.horas_trabajadas);
    mapAsistenciasPorFecha.set(key, prev);
  }

  // 4. Cruce Diario Automatizado: Asistencia vs Horario
  const detalles: DetalleCalculadoItem[] = [];
  let horasEsperadasTotal = 0;
  let horasTrabajadasTotal = 0;
  let horasExtrasTotal = 0;
  let horasFaltantesTotal = 0;
  let bonosCents = 0;
  let deduccionesCents = 0;

  const inicioLaboresStr = empleado.fecha_inicio_labores
    ? empleado.fecha_inicio_labores.toISOString().split('T')[0]
    : null;

  const ceseLaboresStr = empleado.fecha_cese
    ? empleado.fecha_cese.toISOString().split('T')[0]
    : null;

  const nowEc = getNowEcuador();
  const nowIso = getEcuadorDateString(nowEc);
  const nowMinutesFromMidnight = nowEc.getHours() * 60 + nowEc.getMinutes();

  let diasLaborablesPeriodo = 0;
  let diasLaborablesActivos = 0;

  const curDate = new Date(fechaInicio);
  while (curDate <= fechaFin) {
    const dateIso = curDate.toISOString().split('T')[0];
    const dayOfWeek = curDate.getDay() === 0 ? 7 : curDate.getDay(); // 1=Lun, 7=Dom

    // Horario configurado para este día
    const horariosDia = empleado.horarios.filter((h) => h.dia_semana === dayOfWeek);
    if (horariosDia.length > 0) {
      diasLaborablesPeriodo++;
    }

    // Si la fecha evaluada es anterior al inicio de labores del trabajador, no computar como ausencia
    if (inicioLaboresStr && dateIso < inicioLaboresStr) {
      curDate.setDate(curDate.getDate() + 1);
      continue;
    }

    // Si la fecha evaluada es posterior al cese de labores del trabajador, no computar como ausencia
    if (ceseLaboresStr && dateIso > ceseLaboresStr) {
      curDate.setDate(curDate.getDate() + 1);
      continue;
    }

    if (horariosDia.length > 0) {
      diasLaborablesActivos++;
    }

    // Horas esperadas del día: sumar todos los turnos/bloques del día (ej. mañana + tarde)
    let horasEsperadasDia = 0;
    let latestHoraSalidaMins = 0;
    for (const h of horariosDia) {
      horasEsperadasDia += getHorasEntreTiempos(h.hora_entrada, h.hora_salida);
      const [hSal, mSal] = h.hora_salida.split(':').map(Number);
      const minsSal = (hSal * 60) + (mSal || 0);
      if (minsSal > latestHoraSalidaMins) {
        latestHoraSalidaMins = minsSal;
      }
    }
    horasEsperadasTotal += horasEsperadasDia;

    // Asistencia registrada en este día
    const regAsis = mapAsistenciasPorFecha.get(dateIso);
    const horasTrabajadasDia = regAsis ? regAsis.horas_trabajadas : 0;
    horasTrabajadasTotal += horasTrabajadasDia;

    const fechaLegible = curDate.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });

    // Determinar si la jornada de este día ya culminó efectivamente (días pasados o turno de hoy finalizado)
    const esDiaFuturo = dateIso > nowIso;
    const esDiaHoy = dateIso === nowIso;
    const jornadaHoyFinalizada = esDiaHoy && nowMinutesFromMidnight >= latestHoraSalidaMins;
    const diaCulminado = !esDiaFuturo && (!esDiaHoy || jornadaHoyFinalizada);

    if (esPorHora) {
      // En modalidad por hora, cada jornada trabajada genera su ingreso exacto
      if (horasTrabajadasDia > 0) {
        const itemMonto = Math.round(horasTrabajadasDia * tarifaHoraCents);
        bonosCents += itemMonto;
        detalles.push({
          tipo: 'INGRESO',
          concepto: `Jornada laborada el ${fechaLegible} (${horasTrabajadasDia.toFixed(2)} hrs)`,
          montoCents: itemMonto
        });
      }
    } else {
      // Modalidad de Sueldo Fijo (Mensual, Quincenal, Semanal)
      if (horasEsperadasDia > 0) {
        if (horasTrabajadasDia === 0) {
          // Solo deducir ausencia injustificada si el día o turno ya concluyó efectivamente
          if (diaCulminado) {
            const itemMonto = Math.round(horasEsperadasDia * tarifaHoraCents);
            deduccionesCents += itemMonto;
            horasFaltantesTotal += horasEsperadasDia;
            detalles.push({
              tipo: 'DEDUCCION',
              concepto: `Ausencia injustificada jornada completa el ${fechaLegible} (-${horasEsperadasDia.toFixed(1)} hrs)`,
              montoCents: itemMonto
            });
          }
        } else if (horasTrabajadasDia < horasEsperadasDia) {
          // Salida temprana o jornada parcial incompleta: solo deducir si la jornada ya concluyó
          if (diaCulminado) {
            const diff = Number((horasEsperadasDia - horasTrabajadasDia).toFixed(2));
            const itemMonto = Math.round(diff * tarifaHoraCents);
            deduccionesCents += itemMonto;
            horasFaltantesTotal += diff;
            detalles.push({
              tipo: 'DEDUCCION',
              concepto: `Salió temprano / jornada incompleta el ${fechaLegible} (-${diff.toFixed(1)} hrs no laboradas)`,
              montoCents: itemMonto
            });
          }
        } else if (horasTrabajadasDia > horasEsperadasDia) {
          // Horas extras ordinarias (Recargo legal del 50% = 1.5x)
          const extra = Number((horasTrabajadasDia - horasEsperadasDia).toFixed(2));
          const itemMonto = Math.round(extra * tarifaHoraCents * 1.5);
          bonosCents += itemMonto;
          horasExtrasTotal += extra;
          detalles.push({
            tipo: 'INGRESO',
            concepto: `Hora extra el ${fechaLegible} (+${extra.toFixed(1)} hrs adicionales)`,
            montoCents: itemMonto
          });
        }
      } else {
        // Día libre o descanso pactado: si asistió, se reconoce como jornada extraordinaria (1.5x)
        if (horasTrabajadasDia > 0) {
          const itemMonto = Math.round(horasTrabajadasDia * tarifaHoraCents * 1.5);
          bonosCents += itemMonto;
          horasExtrasTotal += horasTrabajadasDia;
          detalles.push({
            tipo: 'INGRESO',
            concepto: `Jornada en día de descanso / festivo el ${fechaLegible} (+${horasTrabajadasDia.toFixed(1)} hrs)`,
            montoCents: itemMonto
          });
        }
      }
    }

    curDate.setDate(curDate.getDate() + 1);
  }

  // 5. Total Neto en Centavos (Cero pérdidas por coma flotante)
  let baseCalculadaCents = esPorHora ? bonosCents : montoBaseFraccionCents;
  if (!esPorHora && ceseLaboresStr && ceseLaboresStr < fechaFinStr) {
    const ceseDate = parseCalendarDate(ceseLaboresStr)!;
    const diffDias = Math.max(0, Math.floor((ceseDate.getTime() - fechaInicio.getTime()) / (1000 * 60 * 60 * 24)) + 1);
    const semanasActivas = Math.min(4, Math.ceil(diffDias / 7));
    baseCalculadaCents = Math.round((montoBaseFraccionCents / 4) * semanasActivas);
  } else if (!esPorHora && diasLaborablesPeriodo > 0 && diasLaborablesActivos < diasLaborablesPeriodo) {
    // Proporcional a días activos cuando el colaborador cesó o suspendió labores durante el período
    baseCalculadaCents = Math.round(montoBaseFraccionCents * (diasLaborablesActivos / diasLaborablesPeriodo));
  }
  const bonosAdicionalesCents = esPorHora ? 0 : bonosCents;
  const totalNetoCents = Math.max(0, baseCalculadaCents + bonosAdicionalesCents - deduccionesCents);

  const startStr = fechaInicioStr.split('T')[0];
  const endStr = fechaFinStr.split('T')[0];
  const periodoDefault = periodoCustom || (
    modalidadNombre.toUpperCase().includes('QUINCEN')
      ? `Quincena (${startStr.slice(5)} - ${endStr.slice(5)})`
      : modalidadNombre.toUpperCase().includes('SEMAN')
      ? `Semana (${startStr.slice(5)} - ${endStr.slice(5)})`
      : `Período ${startStr} al ${endStr}`
  );

  const cargoNombre = empleado.cargo_rel?.nombre || empleado.cargo || 'General';

  return {
    empleado_id: empleado.id,
    empleado_nombre: empleado.nombre,
    cedula: empleado.cedula,
    cargo: cargoNombre,
    periodo: periodoDefault,
    tipo_periodo: modalidadNombre.toUpperCase(),
    fecha_inicio: startStr,
    fecha_fin: endStr,
    salario_base_cents: salarioBaseCents,
    divisor_modalidad: divisor,
    monto_base_cents: baseCalculadaCents,
    tarifa_hora_cents: tarifaHoraCents,
    horas_esperadas_total: Number(horasEsperadasTotal.toFixed(2)),
    horas_trabajadas_total: Number(horasTrabajadasTotal.toFixed(2)),
    horas_extras_total: Number(horasExtrasTotal.toFixed(2)),
    horas_faltantes_total: Number(horasFaltantesTotal.toFixed(2)),
    bonos_cents: bonosAdicionalesCents,
    deducciones_cents: deduccionesCents,
    total_neto_cents: totalNetoCents,
    detalles
  };
}

/**
 * Previsualizar el cálculo de nómina automatizada tipo factura sin persistir en BD
 * POST /api/v1/nomina/preview-automatica
 */
export const previewNominaAutomatica = catchAsync(async (req: Request, res: Response) => {
  const { empleado_id, fecha_inicio, fecha_fin, periodo } = req.body;

  if (!empleado_id || !fecha_inicio || !fecha_fin) {
    return res.status(400).json({ error: 'Parámetros requeridos: empleado_id, fecha_inicio (YYYY-MM-DD), fecha_fin (YYYY-MM-DD)' });
  }

  const resultado = await procesarCalculoNominaCentavos(
    Number(empleado_id),
    String(fecha_inicio),
    String(fecha_fin),
    periodo ? String(periodo) : undefined
  );

  const nowIso = new Date().toISOString().split('T')[0];
  const finIso = String(fecha_fin);
  const empDb = await prisma.empleado.findUnique({ where: { id: Number(empleado_id) }, select: { fecha_cese: true } });
  const ceseIso = empDb?.fecha_cese ? empDb.fecha_cese.toISOString().split('T')[0] : null;
  const isTooEarly = nowIso < finIso && (!ceseIso || nowIso < ceseIso);

  // Retornar en centavos (para auditoría y frontend) y su equivalente decimal
  res.json({
    data: {
      ...resultado,
      is_too_early: isTooEarly,
      puede_liquidar: !isTooEarly && resultado.horas_trabajadas_total > 0,
      horas_trabajadas_total: resultado.horas_trabajadas_total,
      // Conversión amigable a decimales para renderizado frontend
      monto_base_usd: Number((resultado.monto_base_cents / 100).toFixed(2)),
      bonos_usd: Number((resultado.bonos_cents / 100).toFixed(2)),
      deducciones_usd: Number((resultado.deducciones_cents / 100).toFixed(2)),
      total_neto_usd: Number((resultado.total_neto_cents / 100).toFixed(2)),
      tarifa_hora_usd: Number((resultado.tarifa_hora_cents / 100).toFixed(2)),
      detalles_usd: resultado.detalles.map(d => ({
        tipo: d.tipo,
        concepto: d.concepto,
        monto_usd: Number((d.montoCents / 100).toFixed(2))
      }))
    }
  });
});

/**
 * Liquidar nómina automatizada con persistencia atómica tipo factura (Cabecera + Detalles)
 * POST /api/v1/nomina/liquidar-automatica
 */
export const liquidarNominaAutomatica = catchAsync(async (req: Request, res: Response) => {
  const {
    empleado_id,
    fecha_inicio,
    fecha_fin,
    periodo,
    monto_a_pagar_ahora,
    metodo_pago = 'TRANSFERENCIA',
    referencia_pago,
    notas
  } = req.body;

  if (!empleado_id || !fecha_inicio || !fecha_fin) {
    return res.status(400).json({ error: 'Parámetros requeridos: empleado_id, fecha_inicio, fecha_fin' });
  }

  const empId = Number(empleado_id);
  const fechaInicioDate = parseCalendarDate(fecha_inicio);
  const fechaFinDate = parseCalendarDate(fecha_fin);

  if (!fechaInicioDate || !fechaFinDate) {
    return res.status(400).json({ error: 'Formato de fechas inválido' });
  }

  // 1. Validar que la fecha actual haya alcanzado la fecha de corte del período pactado
  const nowIso = new Date().toISOString().split('T')[0];
  const finIso = fechaFinDate.toISOString().split('T')[0];
  const empDb = await prisma.empleado.findUnique({ where: { id: empId }, select: { fecha_cese: true } });
  const ceseIso = empDb?.fecha_cese ? empDb.fecha_cese.toISOString().split('T')[0] : null;
  if (nowIso < finIso && (!ceseIso || nowIso < ceseIso)) {
    return res.status(400).json({
      error: `No se puede liquidar un período en curso antes de su fecha de corte (${finIso}). La liquidación se habilita al término del período laboral pactado.`
    });
  }

  // 2. Validar duplicidad de período antes de calcular
  const duplicate = await prisma.pagoEmpleado.findFirst({
    where: {
      empleado_id: empId,
      OR: [
        { periodo: String(periodo || '').trim() },
        {
          AND: [
            { fecha_inicio: { lte: fechaFinDate } },
            { fecha_fin: { gte: fechaInicioDate } }
          ]
        }
      ]
    }
  });

  if (duplicate) {
    return res.status(400).json({
      error: `Ya existe una liquidación registrada para este empleado en el período indicado (ID Pago: #${duplicate.id}, Estado: ${duplicate.estado}).`
    });
  }

  // 3. Ejecutar cálculo matemático exacto en centavos
  const calculo = await procesarCalculoNominaCentavos(
    empId,
    String(fecha_inicio),
    String(fecha_fin),
    periodo ? String(periodo) : undefined
  );

  // Validación estricta de negocio: Requiere al menos 1 hora o jornada laborada
  if (calculo.horas_trabajadas_total <= 0) {
    return res.status(400).json({
      error: 'No se puede procesar el pago: el empleado no registra asistencias u horas laboradas en el período evaluado.'
    });
  }

  // 4. Montos en Decimal para Prisma (derivados estrictamente de los centavos enteros)
  const baseDec = new Prisma.Decimal((calculo.monto_base_cents / 100).toFixed(2));
  const bonosDec = new Prisma.Decimal((calculo.bonos_cents / 100).toFixed(2));
  const deducDec = new Prisma.Decimal((calculo.deducciones_cents / 100).toFixed(2));
  const totalNetoDec = new Prisma.Decimal((calculo.total_neto_cents / 100).toFixed(2));

  // Manejo del desembolso inmediato si se especifica
  let pagarAhoraCents = calculo.total_neto_cents;
  if (monto_a_pagar_ahora !== undefined) {
    pagarAhoraCents = Math.min(calculo.total_neto_cents, Math.max(0, Math.round(Number(monto_a_pagar_ahora) * 100)));
  }
  const pagarAhoraDec = new Prisma.Decimal((pagarAhoraCents / 100).toFixed(2));
  const saldoPendienteDec = totalNetoDec.minus(pagarAhoraDec);

  let estado = 'PENDIENTE';
  if (saldoPendienteDec.equals(0) && pagarAhoraDec.greaterThan(0)) {
    estado = 'PAGADO';
  } else if (pagarAhoraDec.greaterThan(0) && saldoPendienteDec.greaterThan(0)) {
    estado = 'PARCIAL';
  }

  // 4. Transacción Atómica tipo Factura: Cabecera (PagoEmpleado) + Detalles (DetallePagoEmpleado)
  const resultadoTransaccion = await prisma.$transaction(async (tx) => {
    // A. Cabecera tipo factura con detalles inmutables anidados
    const cabeceraPago = await tx.pagoEmpleado.create({
      data: {
        empleado_id: empId,
        periodo: calculo.periodo,
        tipo_periodo: calculo.tipo_periodo,
        fecha_inicio: fechaInicioDate,
        fecha_fin: fechaFinDate,
        horas: new Prisma.Decimal(calculo.horas_trabajadas_total.toFixed(2)),
        monto_base: baseDec,
        bonos: bonosDec,
        deducciones: deducDec,
        saldo_anterior: new Prisma.Decimal(0),
        total: totalNetoDec,
        monto_pagado: pagarAhoraDec,
        saldo_pendiente: saldoPendienteDec,
        estado,
        metodo_pago: pagarAhoraDec.greaterThan(0) ? metodo_pago : null,
        referencia_pago: pagarAhoraDec.greaterThan(0) ? referencia_pago : null,
        notas: notas || `Liquidación automatizada generada cruzando ${calculo.horas_trabajadas_total} hrs trabajadas`,
        fecha_pago: pagarAhoraDec.greaterThan(0) ? new Date() : null,

        // Ítems o detalles anidados de la factura
        detalles: {
          create: [
            // Línea 1: Monto Base pactado
            {
              tipo: 'INGRESO',
              concepto: `Salario Base Período (${calculo.tipo_periodo})`,
              monto: baseDec
            },
            // Líneas automáticas de Cruce de Asistencia (Horas Extras y Deducciones)
            ...calculo.detalles.map((d) => ({
              tipo: d.tipo,
              concepto: d.concepto,
              monto: new Prisma.Decimal((d.montoCents / 100).toFixed(2))
            }))
          ]
        }
      },
      include: {
        empleado: {
          select: {
            id: true,
            nombre: true,
            cedula: true,
            cargo: true,
            frecuencia_pago: true
          }
        },
        detalles: true
      }
    });

    // B. Si hubo abono inmediato, registrar en AbonoPagoEmpleado
    if (pagarAhoraDec.greaterThan(0)) {
      await tx.abonoPagoEmpleado.create({
        data: {
          pago_empleado_id: cabeceraPago.id,
          monto: pagarAhoraDec,
          metodo_pago: String(metodo_pago || 'TRANSFERENCIA').toUpperCase(),
          referencia: referencia_pago || null,
          observacion: 'Desembolso inicial registrado al emitir liquidación automatizada',
          fecha_pago: new Date()
        }
      });
    }

    return cabeceraPago;
  });

  res.status(201).json({
    message: 'Nómina liquidada exitosamente con estructura tipo factura',
    data: resultadoTransaccion
  });
});

/**
 * Detectar el siguiente ciclo laboral pendiente a liquidar para un colaborador (regla secuencial de fecha a fecha).
 * Garantiza que la nómina se liquide estrictamente en orden cronológico, sin saltos de períodos ni adelantos prematuros.
 * GET /api/v1/nomina/siguiente-ciclo/:empleadoId
 */
export const getSiguienteCicloEmpleado = catchAsync(async (req: Request, res: Response) => {
  const empleadoId = Number(req.params.empleadoId);
  if (!empleadoId || isNaN(empleadoId)) {
    return res.status(400).json({ error: 'ID de empleado inválido' });
  }

  const empleado = await prisma.empleado.findUnique({
    where: { id: empleadoId },
    select: {
      id: true,
      nombre: true,
      cedula: true,
      cargo: true,
      frecuencia_pago: true,
      salario_base: true,
      fecha_inicio_labores: true,
      fecha_cese: true,
      cargo_rel: { select: { nombre: true, sueldo_base: true } },
      horarios: true
    }
  });

  if (!empleado) {
    return res.status(404).json({ error: 'Empleado no encontrado' });
  }

  // 1. Buscar el último pago registrado para determinar la fecha inicial del siguiente ciclo
  const ultimoPago = await prisma.pagoEmpleado.findFirst({
    where: { empleado_id: empleadoId },
    orderBy: { fecha_fin: 'desc' }
  });

  let fechaInicioCiclo: Date;
  if (ultimoPago && ultimoPago.fecha_fin) {
    // Siguiente día inmediato a la fecha de fin del último ciclo pagado
    fechaInicioCiclo = addDays(ultimoPago.fecha_fin, 1);
  } else {
    // Primer ciclo: inicia en su fecha de inicio laboral
    fechaInicioCiclo = empleado.fecha_inicio_labores || new Date();
  }

  // 2. Calcular fecha de fin según frecuencia de pago (Semanal: +6 días, Quincenal: +14 días, Mensual: +1 mes - 1 día)
  const cicloCalculado = calculateCicloNomina(fechaInicioCiclo, empleado.frecuencia_pago);
  let fechaFinCiclo = cicloCalculado.fechaFin;

  // Si el colaborador cesó labores y su fecha de cese cae antes del fin del ciclo, se ancla al cese
  if (empleado.fecha_cese && empleado.fecha_cese < fechaFinCiclo) {
    fechaFinCiclo = empleado.fecha_cese;
  }

  // 3. Numeración del ciclo secuencial
  const totalPagosPrevios = await prisma.pagoEmpleado.count({
    where: { empleado_id: empleadoId }
  });
  const numeroCiclo = totalPagosPrevios + 1;

  const freq = (empleado.frecuencia_pago || 'MENSUAL').toUpperCase().trim();
  const startStr = format(fechaInicioCiclo, 'yyyy-MM-dd');
  const endStr = format(fechaFinCiclo, 'yyyy-MM-dd');
  const sLegible = format(fechaInicioCiclo, 'dd/MM/yyyy');
  const eLegible = format(fechaFinCiclo, 'dd/MM/yyyy');

  let labelCiclo = `Ciclo ${numeroCiclo} (${format(fechaInicioCiclo, 'dd/MM')} - ${format(fechaFinCiclo, 'dd/MM')})`;
  if (freq === 'SEMANAL') {
    labelCiclo = `Semana ${numeroCiclo} (${format(fechaInicioCiclo, 'dd/MM')} - ${format(fechaFinCiclo, 'dd/MM')})`;
  } else if (freq === 'QUINCENAL') {
    labelCiclo = `${numeroCiclo}ª Quincena (${format(fechaInicioCiclo, 'dd/MM')} - ${format(fechaFinCiclo, 'dd/MM')})`;
  } else if (freq === 'MENSUAL') {
    labelCiclo = `Mes ${numeroCiclo} (${format(fechaInicioCiclo, 'dd/MM')} - ${format(fechaFinCiclo, 'dd/MM')})`;
  } else if (freq === 'POR_HORA') {
    labelCiclo = `Horas Acumuladas (${format(fechaInicioCiclo, 'dd/MM')} - ${format(fechaFinCiclo, 'dd/MM')})`;
  }

  // 4. Evaluar si el período sigue en curso (hoy < fecha_fin)
  const nowIso = getEcuadorDateString();
  const ceseIso = empleado.fecha_cese ? format(empleado.fecha_cese, 'yyyy-MM-dd') : null;
  const isTooEarly = nowIso < endStr && (!ceseIso || nowIso < ceseIso);
  const minDateFormatted = format(fechaFinCiclo, 'dd/MM/yyyy');

  // 5. Previsualización automatizada de horas laboradas y deducciones en el rango del ciclo
  const calculo = await procesarCalculoNominaCentavos(
    empleadoId,
    startStr,
    endStr,
    labelCiclo
  );

  res.json({
    data: {
      empleado_id: empleado.id,
      empleado_nombre: empleado.nombre,
      frecuencia_pago: freq,
      numero_ciclo: numeroCiclo,
      periodo: labelCiclo,
      rango_legible: `${sLegible} al ${eLegible}`,
      fecha_inicio: startStr,
      fecha_fin: endStr,
      fecha_corte_legible: minDateFormatted,
      is_too_early: isTooEarly,
      puede_liquidar: !isTooEarly && calculo.horas_trabajadas_total > 0,
      horas_trabajadas_total: calculo.horas_trabajadas_total,
      monto_base_usd: Number((calculo.monto_base_cents / 100).toFixed(2)),
      bonos_usd: Number((calculo.bonos_cents / 100).toFixed(2)),
      deducciones_usd: Number((calculo.deducciones_cents / 100).toFixed(2)),
      total_neto_usd: Number((calculo.total_neto_cents / 100).toFixed(2)),
      tarifa_hora_usd: Number((calculo.tarifa_hora_cents / 100).toFixed(2)),
      detalles_usd: calculo.detalles.map((d) => ({
        tipo: d.tipo,
        concepto: d.concepto,
        monto_usd: Number((d.montoCents / 100).toFixed(2))
      }))
    }
  });
});

