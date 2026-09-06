import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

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
  const { periodo, estado, search, empleado_id } = req.query;

  const where: any = {};

  if (periodo) {
    where.periodo = { contains: String(periodo) };
  }

  if (estado && estado !== 'all') {
    where.estado = String(estado).toUpperCase();
  }

  if (empleado_id) {
    where.empleado_id = Number(empleado_id);
  }

  if (search) {
    const q = String(search).trim();
    where.OR = [
      { periodo: { contains: q } },
      { empleado: { nombre: { contains: q } } },
      { empleado: { cedula: { contains: q } } },
      { empleado: { cargo: { contains: q } } },
    ];
  }

  const [data, statsAgg, statsCount] = await Promise.all([
    prisma.pagoEmpleado.findMany({
      where,
      include: {
        empleado: {
          select: {
            id: true,
            nombre: true,
            cedula: true,
            cargo: true,
            tipo_pago: true,
            telefono: true,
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
    })
  ]);

  const stats = {
    total: 0,
    pendiente: 0,
    parcial: 0,
    pagado: 0,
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

  res.json({ data, stats });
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
        tipo_pago: true,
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
    metodo_pago = 'TRANSFERENCIA',
    referencia_pago,
    comprobante_url,
    notas,
    detalles = []
  } = req.body;

  const empleado = await prisma.empleado.findUnique({ where: { id: Number(empleado_id) } });
  if (!empleado) {
    return res.status(404).json({ error: 'Empleado no encontrado' });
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
    const saldoPend = Number(existingPago.saldo_pendiente);
    return res.status(400).json({
      error: `Ya existe un pago registrado para este empleado en el período "${existingPago.periodo}" (Estado: ${existingPago.estado}). ` +
             (saldoPend > 0
               ? `Tiene un saldo pendiente de $${saldoPend.toFixed(2)}. Por favor utiliza la opción "Abonar" en lugar de generar un pago duplicado.`
               : `Este período ya se encuentra totalmente cancelado. El siguiente registro debe corresponder al próximo ciclo.`)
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

  // Precisión monetaria Decimal garantizada
  const baseDec = toDecimal(monto_base !== undefined ? monto_base : empleado.salario_base);
  const bonosDec = toDecimal(bonos);
  const deducDec = toDecimal(deducciones);
  const saldoAntDec = toDecimal(saldo_anterior);

  // Total neto devengado = Base + Bonos - Deducciones + Saldo Anterior
  let totalNeto = baseDec.plus(bonosDec).minus(deducDec).plus(saldoAntDec);
  if (totalNeto.isNegative()) {
    totalNeto = new Prisma.Decimal(0);
  }

  // Monto que se desembolsa de inmediato
  let pagarAhoraDec = monto_a_pagar_ahora !== undefined ? toDecimal(monto_a_pagar_ahora) : totalNeto;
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
      empleado: { select: { nombre: true, cargo: true, tipo_pago: true } },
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

  // 1. Obtener empleados activos con sus pagos y asistencias recientes
  const empleados = await prisma.empleado.findMany({
    where: { eliminado: false, estado: true },
    include: {
      pagos: {
        orderBy: { fecha_fin: 'desc' },
        take: 10,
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
          fecha_creacion: true,
        },
      },
      asistencias: {
        orderBy: { fecha: 'desc' },
        take: 15,
      },
    },
  });

  const alertas: any[] = [];

  for (const emp of empleados) {
    const tipoPago = (emp.tipo_pago || '').toUpperCase().trim();
    const salarioBase = Number(emp.salario_base || 0);

    // A. Revisar deudas ya generadas con saldo pendiente (PENDIENTE o PARCIAL)
    for (const pago of emp.pagos) {
      const saldo = Number(pago.saldo_pendiente);
      if ((pago.estado === 'PENDIENTE' || pago.estado === 'PARCIAL') && saldo > 0) {
        alertas.push({
          id: `pago-${pago.id}`,
          empleado_id: emp.id,
          empleado_nombre: emp.nombre,
          cedula: emp.cedula,
          cargo: emp.cargo,
          tipo_pago: pago.tipo_periodo || tipoPago,
          periodo: pago.periodo,
          monto_pendiente: saldo,
          dias_atraso: Math.max(0, Math.floor((now.getTime() - new Date(pago.fecha_creacion).getTime()) / (1000 * 60 * 60 * 24))),
          fecha_limite: pago.fecha_fin ? pago.fecha_fin.toISOString().split('T')[0] : pago.fecha_creacion.toISOString().split('T')[0],
          motivo: 'SALDO_PENDIENTE',
          descripcion: `Saldo pendiente de liquidar ($${saldo.toFixed(2)}) correspondiente a ${pago.periodo}.`,
          fecha_referencia: pago.fecha_creacion.toISOString(),
        });
      }
    }

    // B. Detectar ciclo laboral actual vencido que no se ha registrado/liquidado aún
    const ultimoPago = emp.pagos.length > 0 ? emp.pagos[0] : null;

    if (tipoPago.includes('HORA')) {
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
    } else if (tipoPago.includes('DIAR')) {
      // Para DIARIO: Si no se ha liquidado el día anterior o día finalizado
      const fechaInicioBase = emp.fecha_inicio_labores ? new Date(emp.fecha_inicio_labores) : new Date(emp.fecha_creacion);
      let targetDate: Date;
      if (ultimoPago?.fecha_fin) {
        targetDate = new Date(ultimoPago.fecha_fin);
        targetDate.setDate(targetDate.getDate() + 1);
      } else {
        targetDate = new Date(fechaInicioBase);
      }
      targetDate.setHours(0, 0, 0, 0);

      // Si el día objetivo ya terminó (es anterior a hoy a las 00:00)
      if (targetDate < todayStart) {
        const dateStr = targetDate.toISOString().split('T')[0];
        alertas.push({
          id: `diario-${emp.id}-${dateStr}`,
          empleado_id: emp.id,
          empleado_nombre: emp.nombre,
          cedula: emp.cedula,
          cargo: emp.cargo,
          tipo_pago: 'DIARIO',
          periodo: `Día ${dateStr}`,
          monto_pendiente: salarioBase,
          dias_atraso: Math.max(1, Math.floor((todayStart.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24))),
          fecha_limite: dateStr,
          motivo: 'JORNADA_PENDIENTE',
          descripcion: `Jornada diaria del ${dateStr} pendiente de pago ($${salarioBase.toFixed(2)}).`,
          fecha_referencia: targetDate.toISOString(),
        });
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

      if (tipoPago.includes('SEMAN')) {
        endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 6);
      } else if (tipoPago.includes('QUINCEN')) {
        if (startDate.getDate() <= 15) {
          endDate = new Date(startDate.getFullYear(), startDate.getMonth(), 15);
        } else {
          endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
        }
      } else {
        // MENSUAL
        endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
      }
      endDate.setHours(23, 59, 59, 999);

      // Si la fecha fin ya culminó (es anterior al día de hoy) y no está pagada
      if (now > endDate) {
        const startStr = startDate.toISOString().split('T')[0];
        const endStr = endDate.toISOString().split('T')[0];
        const periodoStr = tipoPago.includes('SEMAN')
          ? `Semana (${startStr.slice(5)} - ${endStr.slice(5)})`
          : tipoPago.includes('QUINCEN')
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
