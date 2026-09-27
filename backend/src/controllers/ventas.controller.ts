import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { getNowEcuador, calculateFechaFinPlan } from '../utils/dateUtils';

// Helpers de validación de horarios y membresías
const normalizeDay = (day: string) =>
  day.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

const parseDaysList = (daysStr: string): string[] => {
  return daysStr
    .split(/[,/-]+/)
    .map((d) => normalizeDay(d))
    .filter(Boolean);
};

const doDaysOverlap = (daysAStr: string, daysBStr: string): boolean => {
  const daysA = parseDaysList(daysAStr);
  const daysB = parseDaysList(daysBStr);
  return daysA.some((da) => daysB.some((db) => da.includes(db) || db.includes(da)));
};

const timeToMinutes = (timeStr: string): number => {
  const parts = timeStr.trim().split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return h * 60 + m;
};

const doHoursOverlap = (
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean => {
  const sA = timeToMinutes(startA);
  const eA = timeToMinutes(endA);
  const sB = timeToMinutes(startB);
  const eB = timeToMinutes(endB);
  return sA < eB && eA > sB;
};

// Helper para identificar si un plan es de tipo Clase Individual / Suelta
const isClaseSueltaPlan = (tipoPlan?: string | null): boolean => {
  if (!tipoPlan) return false;
  const t = tipoPlan.toUpperCase().trim();
  return t.includes('CLASE') || t.includes('SUELTA') || t.includes('INDIVIDUAL') || t.includes('DIARIO') || t.includes('DIA');
};

export const createVenta = catchAsync(async (req: AuthRequest, res: Response) => {
  const data = req.body;

  if (!data.detalles || !Array.isArray(data.detalles) || data.detalles.length === 0) {
    return res.status(400).json({ error: 'La venta debe contener al menos un producto o servicio.' });
  }

  if (!data.pagos || !Array.isArray(data.pagos) || data.pagos.length === 0) {
    return res.status(400).json({ error: 'Debe especificar al menos un método de pago.' });
  }

  // Identificar planes incluidos en los detalles
  const detallesConPlan = data.detalles.filter((d: any) => Boolean(d.plan_id));
  const planIdsList: number[] = detallesConPlan.map((d: any) => Number(d.plan_id));

  // Cargar información de los planes para validar sus tipos y verificar horarios
  const planesDB = planIdsList.length > 0
    ? await prisma.plan.findMany({
        where: { id: { in: planIdsList }, eliminado: false },
        include: {
          servicio: {
            include: {
              horarios: {
                where: { eliminado: false, estado: true }
              }
            }
          }
        }
      })
    : [];

  const planesDBMap = new Map<number, any>();
  planesDB.forEach((p) => planesDBMap.set(p.id, p));

  // Restricción: No se puede vender un servicio que no tenga al menos un horario de entrenamiento configurado
  for (const p of planesDB) {
    const horariosValidos = (p.servicio?.horarios || []).filter(
      (h: any) =>
        Boolean(h.dias && h.dias.trim()) &&
        Boolean(h.hora_inicio && h.hora_inicio.trim()) &&
        Boolean(h.hora_fin && h.hora_fin.trim())
    );

    if (horariosValidos.length === 0) {
      return res.status(400).json({
        error: `La disciplina "${p.servicio?.nombre || 'Servicio'}" no tiene horarios de entrenamiento configurados. Asigne al menos un día y horario en el Catálogo de Servicios antes de vender este plan.`
      });
    }
  }

  // Verificar si hay planes recurrentes que requieran obligatoriamente cliente registrado
  const tienePlanRecurrente = data.detalles.some((d: any) => {
    if (!d.plan_id) return false;
    const p = planesDBMap.get(Number(d.plan_id));
    return p && !isClaseSueltaPlan(p.tipo_plan);
  }) || (data.tipo_venta === 'MEMBRESIA' && !data.cliente_id && data.detalles.some((d: any) => {
    const p = planesDBMap.get(Number(d.plan_id));
    return !p || !isClaseSueltaPlan(p.tipo_plan);
  }));

  if (tienePlanRecurrente && !data.cliente_id) {
    return res.status(400).json({
      error: 'Los planes recurrentes (Mensuales, Trimestrales, Semestrales o Anuales) requieren obligatoriamente un cliente registrado (no permitido para Consumidor Final).'
    });
  }

  const tieneItemMembresia = data.detalles.some((d: any) => Boolean(d.plan_id)) || data.tipo_venta === 'MEMBRESIA' || Boolean(data.membresia_id);

  // Identificar qué planes y horarios se intentan adquirir en esta venta
  const incomingPlanIds: number[] = [];
  const incomingHorarioIds: number[] = [];

  if (data.horario_id) {
    incomingHorarioIds.push(Number(data.horario_id));
  }

  for (const d of data.detalles) {
    if (d.plan_id) {
      incomingPlanIds.push(Number(d.plan_id));
    }
    if (d.horario_id) {
      incomingHorarioIds.push(Number(d.horario_id));
    }
  }

  // Si no vinieron plan_id explícitos en detalles pero hay membresia_id
  if (incomingPlanIds.length === 0 && data.membresia_id) {
    const memObj = await prisma.membresia.findUnique({
      where: { id: Number(data.membresia_id) },
      select: { plan_id: true, horario_id: true }
    });
    if (memObj?.plan_id) incomingPlanIds.push(memObj.plan_id);
    if (memObj?.horario_id) incomingHorarioIds.push(memObj.horario_id);
  }

  // Fase 4: Validaciones Estrictas de Seguridad en POS para Planes de Membresía
  if (tieneItemMembresia && data.cliente_id) {
    // 1. Obtener todas las membresías activas actuales del cliente
    const membresiasActivas = await prisma.membresia.findMany({
      where: {
        cliente_id: Number(data.cliente_id),
        estado: { in: ['ACTIVO', 'ACTIVA'] },
        eliminado: false,
      },
      include: {
        plan: {
          include: { servicio: true }
        },
        horario: true
      }
    });

    // 2. Comprobar membresías para cada plan entrante y calcular rangos de fechas
    // Si el cliente ya tiene una membresía ACTIVA para este servicio, se apilan las fechas (Renovación Anticipada)
    const planCantidadesMap = new Map<number, number>();
    for (const d of data.detalles) {
      if (d.plan_id) {
        const pId = Number(d.plan_id);
        const prev = planCantidadesMap.get(pId) || 0;
        planCantidadesMap.set(pId, prev + (Number(d.cantidad) || 1));
      }
    }

    // Mapa de rango proyectado para cada plan [inicioProyectado, finProyectado]
    const planRangosProyectados = new Map<number, { inicio: Date; fin: Date; plan: any }>();

    if (incomingPlanIds.length > 0) {
      const incomingPlanes = await prisma.plan.findMany({
        where: { id: { in: incomingPlanIds } },
        include: { servicio: true }
      });

      const nowEc = getNowEcuador();

      for (const targetPlan of incomingPlanes) {
        const cantidad = planCantidadesMap.get(targetPlan.id) || 1;

        // Buscar membresía activa más reciente de ese cliente para este mismo servicio
        const membresiasMismoServicio = membresiasActivas
          .filter((m) => m.plan && m.plan.servicio_id === targetPlan.servicio_id && m.fecha_fin)
          .sort((a, b) => new Date(b.fecha_fin!).getTime() - new Date(a.fecha_fin!).getTime());

        const membresiaActivaReciente = membresiasMismoServicio[0] || null;

        let inicioProyectado: Date;
        if (membresiaActivaReciente && membresiaActivaReciente.fecha_fin && new Date(membresiaActivaReciente.fecha_fin) > nowEc) {
          // Si SÍ tiene una membresía ACTIVA: fecha_inicio = membresia_activa.fecha_fin
          inicioProyectado = new Date(membresiaActivaReciente.fecha_fin);
        } else {
          // Si NO tiene membresía activa o ya venció: fecha_inicio = fecha_actual_Ecuador_UTC_5
          inicioProyectado = nowEc;
        }

        const finProyectado = calculateFechaFinPlan(inicioProyectado, targetPlan.tipo_plan, cantidad);
        planRangosProyectados.set(targetPlan.id, { inicio: inicioProyectado, fin: finProyectado, plan: targetPlan });
      }
    }

    // Regla 2: Prevención de Choques en la misma franja de entrenamiento Y en el mismo periodo temporal
    // Solo compara contra horarios de membresías que van a estar activas en el mismo periodo de tiempo
    if (incomingHorarioIds.length > 0) {
      const incomingHorarios = await prisma.horario.findMany({
        where: { id: { in: incomingHorarioIds } }
      });

      for (const d of data.detalles) {
        if (!d.horario_id || !d.plan_id) continue;
        const targetHorario = incomingHorarios.find((h) => h.id === Number(d.horario_id));
        const rangoProyectado = planRangosProyectados.get(Number(d.plan_id));
        if (!targetHorario || !rangoProyectado) continue;

        for (const mActiva of membresiasActivas) {
          if (!mActiva.horario || !mActiva.fecha_inicio || !mActiva.fecha_fin) continue;

          // Si es del mismo servicio y la nueva membresía se encola para después de que termine la actual, no hay colisión
          if (mActiva.plan && rangoProyectado.plan && mActiva.plan.servicio_id === rangoProyectado.plan.servicio_id) {
            if (rangoProyectado.inicio >= new Date(mActiva.fecha_fin)) {
              continue;
            }
          }

          // Verificar si coinciden en el periodo de tiempo (solapamiento de vigencia de fechas de membresía)
          const inicioMActiva = new Date(mActiva.fecha_inicio);
          const finMActiva = new Date(mActiva.fecha_fin);
          const periodosSolapan = rangoProyectado.inicio < finMActiva && rangoProyectado.fin > inicioMActiva;

          if (periodosSolapan) {
            const hActivo = mActiva.horario;
            const compartenDia = doDaysOverlap(targetHorario.dias, hActivo.dias);
            if (compartenDia) {
              const horasChocan = doHoursOverlap(
                targetHorario.hora_inicio,
                targetHorario.hora_fin,
                hActivo.hora_inicio,
                hActivo.hora_fin
              );

              if (horasChocan) {
                return res.status(409).json({
                  error: 'Choque de horarios: El cliente ya tiene otra clase activa en esta misma franja horaria.'
                });
              }
            }
          }
        }
      }
    }

    // Regla 3: Control Estricto de Aforo y Cupo Máximo por Clase
    if (incomingHorarioIds.length > 0) {
      const nowForCupo = getNowEcuador();
      const horariosWithService = await prisma.horario.findMany({
        where: { id: { in: incomingHorarioIds } },
        include: {
          servicio: true,
          _count: {
            select: {
              membresias: {
                where: {
                  eliminado: false,
                  estado: { in: ['ACTIVO', 'ACTIVA'] },
                  OR: [
                    { fecha_fin: null },
                    { fecha_fin: { gte: nowForCupo } }
                  ]
                }
              }
            }
          }
        }
      });

      for (const h of horariosWithService) {
        // El límite de aforo se toma del cupo del horario o del cupo del servicio
        const maxCupo = h.cupo_maximo > 0 ? h.cupo_maximo : (h.servicio?.cupo_maximo || 0);
        if (maxCupo > 0) {
          const ocupados = (h as any)._count?.membresias || 0;
          if (ocupados >= maxCupo) {
            return res.status(409).json({
              error: `Cupo agotado: La clase de ${h.dias} (${h.hora_inicio} - ${h.hora_fin}) ya alcanzó su aforo máximo de ${maxCupo} alumnos. No es posible realizar más inscripciones.`
            });
          }
        }
      }
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    // 1. Calcular total
    const total = data.detalles.reduce((acc: number, d: any) => acc + (d.precio_unitario * d.cantidad), 0);
    
    // 2. Crear Venta
    const venta = await tx.venta.create({
      data: {
        cliente_id: data.cliente_id,
        caja_id: data.caja_id,
        membresia_id: data.membresia_id,
        tipo_venta: data.tipo_venta,
        total
      }
    });

    // 3. Crear Detalles y reducir stock si es producto
    for (const d of data.detalles) {
      await tx.detalleVenta.create({
        data: {
          venta_id: venta.id,
          producto_id: d.producto_id,
          cantidad: d.cantidad,
          precio_unitario: d.precio_unitario,
          subtotal: d.cantidad * d.precio_unitario
        }
      });

      if (d.producto_id) {
        const product = await tx.producto.findUnique({ where: { id: d.producto_id } });
        if (!product || product.stock < d.cantidad) {
          throw new Error(`Stock insuficiente para el producto seleccionado (Disponibles: ${product?.stock ?? 0})`);
        }
        
        await tx.producto.update({
          where: { id: d.producto_id },
          data: { stock: product.stock - d.cantidad }
        });

        // Registrar trazabilidad inmutable en Kardex
        await tx.movimientoInventario.create({
          data: {
            producto_id: d.producto_id,
            tipo: 'SALIDA_VENTA',
            cantidad: d.cantidad,
            motivo: `Venta POS #${venta.id} - ${data.tipo_venta || 'MOSTRADOR'}`,
            usuario_id: req.user?.id || 1,
          }
        });
      }
    }

    // 4. Registrar Pagos
    for (const p of data.pagos) {
      await tx.pago.create({
        data: {
          venta_id: venta.id,
          metodo_pago_id: p.metodo_pago_id,
          monto: p.monto,
          vuelto: p.vuelto || 0,
          comprobante_url: p.comprobante_url || null,
          referencia: p.referencia || null
        }
      });
    }

    // 5. Incrementar automáticamente el contador_membresias y registrar la Membresia con Cronómetro UTC-5
    let createdMembresiaId: number | null = null;
    if (tieneItemMembresia && data.cliente_id) {
      await tx.cliente.update({
        where: { id: Number(data.cliente_id) },
        data: { contador_membresias: { increment: 1 } }
      });

      // Si se adquirió un plan de membresía, generar el registro en la tabla Membresia
      if (incomingPlanIds.length > 0) {
        const targetPlanId = incomingPlanIds[0];
        const targetHorarioId = incomingHorarioIds[0] || null;
        const planRecord = await tx.plan.findUnique({
          where: { id: targetPlanId },
          include: { servicio: true }
        });

        if (planRecord) {
          const nowEc = getNowEcuador();
          const targetDetalle = data.detalles.find((d: any) => Number(d.plan_id) === targetPlanId);
          const cantidad = Math.max(1, Number(targetDetalle?.cantidad) || 1);

          // Buscar la membresía más reciente de ese cliente para ese mismo servicio_id
          const membresiaActivaReciente = await tx.membresia.findFirst({
            where: {
              cliente_id: Number(data.cliente_id),
              estado: { in: ['ACTIVO', 'ACTIVA'] },
              eliminado: false,
              plan: { servicio_id: planRecord.servicio_id },
              fecha_fin: { not: null }
            },
            orderBy: { fecha_fin: 'desc' }
          });

          // Cálculo de fecha_inicio:
          // Si NO tiene membresía activa o ya venció: fecha_inicio = fecha_actual_Ecuador_UTC_5
          // Si SÍ tiene una membresía ACTIVA: fecha_inicio = membresia_activa.fecha_fin (encolada)
          let fechaInicio: Date;
          if (membresiaActivaReciente && membresiaActivaReciente.fecha_fin && new Date(membresiaActivaReciente.fecha_fin) > nowEc) {
            fechaInicio = new Date(membresiaActivaReciente.fecha_fin);
          } else {
            fechaInicio = nowEc;
          }

          // Cálculo de fecha_fin con Multiplicador:
          // fecha_fin = fecha_inicio + (tiempo_del_plan * cantidad)
          // Guarda un solo registro en la tabla Membresia que cubre todo este nuevo periodo
          const fechaFin = calculateFechaFinPlan(fechaInicio, planRecord.tipo_plan, cantidad);

          const nuevaMembresia = await tx.membresia.create({
            data: {
              cliente_id: Number(data.cliente_id),
              plan_id: targetPlanId,
              horario_id: targetHorarioId,
              fecha_inicio: fechaInicio,
              fecha_fin: fechaFin,
              estado: 'ACTIVA',
            }
          });
          createdMembresiaId = nuevaMembresia.id;

          // Vincular la venta con la membresía recién creada
          await tx.venta.update({
            where: { id: venta.id },
            data: { membresia_id: createdMembresiaId }
          });
        }
      }
    }

    return {
      ...venta,
      membresia_id: createdMembresiaId || venta.membresia_id
    };
  });

  res.status(201).json({ data: result });
});

export const getVentas = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const search = (req.query.search as string || '').trim();
  const excluirTotalmenteDevueltas = req.query.excluir_con_devolucion === 'true' || req.query.sin_devolucion === 'true';
  const skip = (page - 1) * limit;

  const whereClause: any = { eliminado: false };

  if (search) {
    const isNum = !isNaN(Number(search));
    whereClause.OR = [
      ...(isNum ? [{ id: Number(search) }] : []),
      { cliente: { nombre: { contains: search } } },
      { cliente: { cedula: { contains: search } } },
      { tipo_venta: { contains: search } },
    ];
  }

  const [rawVentas, totalCount] = await Promise.all([
    prisma.venta.findMany({
      where: whereClause,
      orderBy: { fecha_creacion: 'desc' },
      skip,
      take: limit,
      include: {
        cliente: true,
        caja: {
          select: {
            id: true,
            usuario: { select: { id: true, username: true } },
          }
        },
        membresia: {
          include: {
            plan: {
              include: {
                servicio: true
              }
            }
          }
        },
        pagos: { include: { metodo_pago: true } },
        detalles: {
          include: {
            producto: {
              select: {
                id: true,
                nombre: true,
                presentacion: { select: { id: true, nombre: true } }
              }
            },
            devoluciones: {
              where: { eliminado: false },
              select: {
                id: true,
                cantidad_devuelta: true,
                monto_reembolsado: true,
                motivo: true,
                estado_producto: true,
                fecha_creacion: true
              }
            }
          }
        },
        devoluciones: {
          where: { eliminado: false },
          include: {
            metodo_pago: { select: { id: true, nombre: true } }
          },
          orderBy: { fecha_creacion: 'desc' }
        }
      }
    }),
    prisma.venta.count({ where: whereClause })
  ]);

  // Enriquecer cada venta con métricas de devolución y saldo neto
  const processedData = (rawVentas as any[]).map((venta) => {
    const totalOriginal = Number(venta.total);
    const sumReembolsosCentavos = (venta.devoluciones || []).reduce(
      (acc: number, d: any) => acc + Number(d.monto_reembolsado || 0),
      0
    );
    const totalReembolsado = Number((sumReembolsosCentavos / 100).toFixed(2));
    const totalNeto = Math.max(0, Number((totalOriginal - totalReembolsado).toFixed(2)));

    // Verificar si todos los ítems de los detalles fueron devueltos
    const totalItemsVendidos = (venta.detalles || []).reduce((acc, det) => acc + det.cantidad, 0);
    const totalItemsDevueltos = (venta.detalles || []).reduce((acc, det) => {
      const devDet = (det.devoluciones || []).reduce((dAcc, d) => dAcc + d.cantidad_devuelta, 0);
      return acc + devDet;
    }, 0);

    let estado_devolucion: 'NINGUNA' | 'PARCIAL' | 'TOTAL' = 'NINGUNA';
    if ((venta.devoluciones || []).length > 0) {
      if (totalNeto <= 0 || (totalItemsVendidos > 0 && totalItemsDevueltos >= totalItemsVendidos)) {
        estado_devolucion = 'TOTAL';
      } else {
        estado_devolucion = 'PARCIAL';
      }
    }

    return {
      ...venta,
      total_original: totalOriginal,
      total_reembolsado: totalReembolsado,
      total_neto: totalNeto,
      items_vendidos_count: totalItemsVendidos,
      items_devueltos_count: totalItemsDevueltos,
      items_restantes_count: Math.max(0, totalItemsVendidos - totalItemsDevueltos),
      estado_devolucion
    };
  });

  // Filtrar ventas totalmente devueltas si el flag de exclusión vino activado
  const filteredData = excluirTotalmenteDevueltas
    ? processedData.filter((v) => v.estado_devolucion !== 'TOTAL')
    : processedData;

  res.json({
    data: filteredData,
    meta: {
      total: totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit) || 1,
    },
    pagination: {
      total: totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit) || 1,
    }
  });
});
