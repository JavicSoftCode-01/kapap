import prisma from '../db';
import { getNowEcuador, calculateFechaFinPlan } from '../utils/dateUtils';
import { doDaysOverlap, doHoursOverlap, isClaseSueltaPlan } from '../utils/scheduleUtils';

export interface VentaDetalleInput {
  producto_id?: number | null;
  plan_id?: number | null;
  horario_id?: number | null;
  cantidad: number;
  precio_unitario: number;
}

export interface VentaPagoInput {
  metodo_pago_id: number;
  monto: number;
  vuelto?: number;
  comprobante_url?: string | null;
  referencia?: string | null;
}

export interface CreateVentaInput {
  cliente_id?: number | null;
  caja_id: number;
  membresia_id?: number | null;
  tipo_venta?: string;
  detalles: VentaDetalleInput[];
  pagos: VentaPagoInput[];
  horario_id?: number | null;
  usuario_id: number;
}

export class VentasService {
  /**
   * Ejecuta el flujo completo de validación y creación transaccional de venta
   * aplicando prevención del problema N+1 mediante consultas por lotes (Batching).
   */
  static async processSale(data: CreateVentaInput) {
    if (!data.detalles || !Array.isArray(data.detalles) || data.detalles.length === 0) {
      throw { status: 400, message: 'La venta debe contener al menos un producto o servicio.' };
    }

    if (!data.pagos || !Array.isArray(data.pagos) || data.pagos.length === 0) {
      throw { status: 400, message: 'Debe especificar al menos un método de pago.' };
    }

    // 1. Cargar planes si existen en los detalles
    const detallesConPlan = data.detalles.filter((d) => Boolean(d.plan_id));
    const planIdsList: number[] = detallesConPlan.map((d) => Number(d.plan_id));

    const planesDB = planIdsList.length > 0
      ? await prisma.plan.findMany({
          where: { id: { in: planIdsList }, eliminado: false },
          include: {
            servicio: {
              include: {
                horarios: {
                  where: { eliminado: false, estado: true },
                  include: {
                    instructor: true,
                  },
                },
              },
            },
          },
        })
      : [];

    const planesDBMap = new Map<number, any>();
    planesDB.forEach((p) => planesDBMap.set(p.id, p));

    // Validación de horarios requeridos por disciplina y existencia de docente activo
    for (const p of planesDB) {
      const horariosValidos = (p.servicio?.horarios || []).filter(
        (h: any) =>
          Boolean(h.dias && h.dias.trim()) &&
          Boolean(h.hora_inicio && h.hora_inicio.trim()) &&
          Boolean(h.hora_fin && h.hora_fin.trim()) &&
          Boolean(h.instructor && h.instructor.estado && !h.instructor.fecha_cese && !h.instructor.eliminado)
      );

      if (horariosValidos.length === 0) {
        throw {
          status: 400,
          message: `No es posible vender la membresía: La disciplina "${p.servicio?.nombre || 'Servicio'}" no cuenta con instructores activos disponibles para impartir clases. Asigne un docente en Servicios antes de vender este plan.`,
        };
      }
    }

    // Verificar si hay planes recurrentes que exijan cliente
    const tienePlanRecurrente = data.detalles.some((d) => {
      if (!d.plan_id) return false;
      const p = planesDBMap.get(Number(d.plan_id));
      return p && !isClaseSueltaPlan(p.tipo_plan);
    }) || (data.tipo_venta === 'MEMBRESIA' && !data.cliente_id && data.detalles.some((d) => {
      const p = planesDBMap.get(Number(d.plan_id));
      return !p || !isClaseSueltaPlan(p.tipo_plan);
    }));

    if (tienePlanRecurrente && !data.cliente_id) {
      throw {
        status: 400,
        message: 'Los planes recurrentes (Mensuales, Trimestrales, Semestrales o Anuales) requieren obligatoriamente un cliente registrado (no permitido para Consumidor Final).',
      };
    }

    const tieneItemMembresia = data.detalles.some((d) => Boolean(d.plan_id)) || data.tipo_venta === 'MEMBRESIA' || Boolean(data.membresia_id);

    // Identificar planes y horarios a adquirir
    const incomingPlanIds: number[] = [];
    const incomingHorarioIds: number[] = [];

    if (data.horario_id) {
      incomingHorarioIds.push(Number(data.horario_id));
    }

    for (const d of data.detalles) {
      if (d.plan_id) incomingPlanIds.push(Number(d.plan_id));
      if (d.horario_id) incomingHorarioIds.push(Number(d.horario_id));
    }

    if (incomingPlanIds.length === 0 && data.membresia_id) {
      const memObj = await prisma.membresia.findUnique({
        where: { id: Number(data.membresia_id) },
        select: { plan_id: true, horario_id: true },
      });
      if (memObj?.plan_id) incomingPlanIds.push(memObj.plan_id);
      if (memObj?.horario_id) incomingHorarioIds.push(memObj.horario_id);
    }

    // Validaciones de membresías y colisión de horarios
    if (tieneItemMembresia && data.cliente_id) {
      const membresiasActivas = await prisma.membresia.findMany({
        where: {
          cliente_id: Number(data.cliente_id),
          estado: { in: ['ACTIVO', 'ACTIVA'] },
          eliminado: false,
        },
        include: {
          plan: { include: { servicio: true } },
          horario: true,
        },
      });

      const planCantidadesMap = new Map<number, number>();
      for (const d of data.detalles) {
        if (d.plan_id) {
          const pId = Number(d.plan_id);
          const prev = planCantidadesMap.get(pId) || 0;
          planCantidadesMap.set(pId, prev + (Number(d.cantidad) || 1));
        }
      }

      const planRangosProyectados = new Map<number, { inicio: Date; fin: Date; plan: any }>();

      if (incomingPlanIds.length > 0) {
        const incomingPlanes = await prisma.plan.findMany({
          where: { id: { in: incomingPlanIds } },
          include: { servicio: true },
        });

        const nowEc = getNowEcuador();

        for (const targetPlan of incomingPlanes) {
          const cantidad = planCantidadesMap.get(targetPlan.id) || 1;
          const membresiasMismoServicio = membresiasActivas
            .filter((m) => m.plan && m.plan.servicio_id === targetPlan.servicio_id && m.fecha_fin)
            .sort((a, b) => new Date(b.fecha_fin!).getTime() - new Date(a.fecha_fin!).getTime());

          const membresiaActivaReciente = membresiasMismoServicio[0] || null;

          let inicioProyectado: Date;
          if (membresiaActivaReciente && membresiaActivaReciente.fecha_fin && new Date(membresiaActivaReciente.fecha_fin) > nowEc) {
            inicioProyectado = new Date(membresiaActivaReciente.fecha_fin);
          } else {
            inicioProyectado = nowEc;
          }

          const finProyectado = calculateFechaFinPlan(inicioProyectado, targetPlan.tipo_plan, cantidad);
          planRangosProyectados.set(targetPlan.id, { inicio: inicioProyectado, fin: finProyectado, plan: targetPlan });
        }
      }

      if (incomingHorarioIds.length > 0) {
        const incomingHorarios = await prisma.horario.findMany({
          where: { id: { in: incomingHorarioIds } },
          include: { instructor: true, servicio: true },
        });

        for (const h of incomingHorarios) {
          if (!h.instructor || !h.instructor.estado || h.instructor.fecha_cese || h.instructor.eliminado) {
            throw {
              status: 400,
              message: `No es posible vender la membresía: La clase seleccionada (${h.servicio?.nombre || 'Disciplina'} - ${h.dias} ${h.hora_inicio}-${h.hora_fin}) no cuenta con un instructor activo disponible. Asigne un docente en Servicios antes de procesar la venta.`,
            };
          }
        }

        for (const d of data.detalles) {
          if (!d.horario_id || !d.plan_id) continue;
          const targetHorario = incomingHorarios.find((h) => h.id === Number(d.horario_id));
          const rangoProyectado = planRangosProyectados.get(Number(d.plan_id));
          if (!targetHorario || !rangoProyectado) continue;

          for (const mActiva of membresiasActivas) {
            if (!mActiva.horario || !mActiva.fecha_inicio || !mActiva.fecha_fin) continue;

            // Si es el mismo servicio/disciplina, se trata de una renovación o extensión acumulativa (Stacking)
            if (mActiva.plan && rangoProyectado.plan && mActiva.plan.servicio_id === rangoProyectado.plan.servicio_id) {
              continue;
            }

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
                  throw {
                    status: 409,
                    message: 'Choque de horarios: El cliente ya tiene otra clase activa en esta misma franja horaria.',
                  };
                }
              }
            }
          }
        }
      }

      // Validar aforo y cupo de los horarios seleccionados
      if (incomingHorarioIds.length > 0) {
        const horariosConServicio = await prisma.horario.findMany({
          where: { id: { in: incomingHorarioIds } },
          include: {
            servicio: true,
            membresias: {
              where: {
                estado: { in: ['ACTIVO', 'ACTIVA'] },
                eliminado: false,
              },
            },
          },
        });

        for (const targetHorario of horariosConServicio) {
          const cupoMaximoClase = targetHorario.cupo_maximo > 0
            ? targetHorario.cupo_maximo
            : targetHorario.servicio?.cupo_maximo || 0;

          if (cupoMaximoClase > 0) {
            const inscritosActivos = targetHorario.membresias?.length || 0;
            if (inscritosActivos >= cupoMaximoClase) {
              throw {
                status: 409,
                message: `Cupo agotado: El horario seleccionado para ${targetHorario.servicio?.nombre} ya alcanzó su capacidad máxima (${cupoMaximoClase} alumnos).`,
              };
            }
          }
        }
      }
    }

    // 2. ANTIDOTO N+1: Cargar todos los productos involucrados en 1 SOLA CONSULTA POR LOTES (Batching)
    const productDetailMap = new Map<number, number>();
    for (const d of data.detalles) {
      if (d.producto_id) {
        const pId = Number(d.producto_id);
        const currentQty = productDetailMap.get(pId) || 0;
        productDetailMap.set(pId, currentQty + d.cantidad);
      }
    }

    const productIds = Array.from(productDetailMap.keys());
    const productsDB = productIds.length > 0
      ? await prisma.producto.findMany({
          where: { id: { in: productIds } },
        })
      : [];

    const productsMap = new Map<number, any>();
    productsDB.forEach((p) => productsMap.set(p.id, p));

    // Validación preventiva en memoria de stock antes de abrir transacción
    for (const [pId, requestedQty] of productDetailMap.entries()) {
      const prod = productsMap.get(pId);
      if (!prod) {
        throw { status: 404, message: `El producto ID #${pId} no fue encontrado.` };
      }
      if (prod.stock < requestedQty) {
        throw {
          status: 400,
          message: `Stock insuficiente para "${prod.nombre}". Disponibles: ${prod.stock}, solicitados: ${requestedQty}`,
        };
      }
    }

    // 3. Transacción atómica en Base de Datos (Prisma $transaction)
    return await prisma.$transaction(async (tx) => {
      const total = data.detalles.reduce((acc, d) => acc + (d.precio_unitario * d.cantidad), 0);

      // Crear cabecera de Venta
      const venta = await tx.venta.create({
        data: {
          cliente_id: data.cliente_id ? Number(data.cliente_id) : null,
          caja_id: Number(data.caja_id),
          membresia_id: data.membresia_id ? Number(data.membresia_id) : null,
          tipo_venta: data.tipo_venta || 'MOSTRADOR',
          total,
        },
      });

      // Crear Detalles de Venta en lote (Batch createMany)
      const detallesData = data.detalles.map((d) => ({
        venta_id: venta.id,
        producto_id: d.producto_id ? Number(d.producto_id) : null,
        cantidad: d.cantidad,
        precio_unitario: d.precio_unitario,
        subtotal: d.cantidad * d.precio_unitario,
      }));

      await tx.detalleVenta.createMany({
        data: detallesData,
      });

      // Actualizar stocks de productos y generar movimientos de inventario por lotes
      if (productIds.length > 0) {
        const movimientosKardex: Array<{
          producto_id: number;
          tipo: string;
          cantidad: number;
          motivo: string;
          usuario_id: number;
        }> = [];

        for (const [pId, qty] of productDetailMap.entries()) {
          const currentStock = productsMap.get(pId)!.stock;
          await tx.producto.update({
            where: { id: pId },
            data: { stock: currentStock - qty },
          });

          movimientosKardex.push({
            producto_id: pId,
            tipo: 'SALIDA_VENTA',
            cantidad: qty,
            motivo: `Venta POS #${venta.id} - ${data.tipo_venta || 'MOSTRADOR'}`,
            usuario_id: data.usuario_id || 1,
          });
        }

        await tx.movimientoInventario.createMany({
          data: movimientosKardex,
        });
      }

      // Registrar Pagos en lote (Batch createMany)
      const pagosData = data.pagos.map((p) => ({
        venta_id: venta.id,
        metodo_pago_id: Number(p.metodo_pago_id),
        monto: p.monto,
        vuelto: p.vuelto || 0,
        comprobante_url: p.comprobante_url || null,
        referencia: p.referencia || null,
      }));

      await tx.pago.createMany({
        data: pagosData,
      });

      // Registro/actualización automática de Membresía si aplica
      let createdMembresiaId: number | null = null;
      if (tieneItemMembresia && data.cliente_id) {
        await tx.cliente.update({
          where: { id: Number(data.cliente_id) },
          data: { contador_membresias: { increment: 1 } },
        });

        const primerItemPlan = data.detalles.find((d) => Boolean(d.plan_id));
        if (primerItemPlan?.plan_id) {
          const planDB = await tx.plan.findUnique({
            where: { id: Number(primerItemPlan.plan_id) },
          });

          if (planDB) {
            const nowEc = getNowEcuador();
            const membresiasPrevias = await tx.membresia.findMany({
              where: {
                cliente_id: Number(data.cliente_id),
                plan_id: planDB.id,
                estado: { in: ['ACTIVO', 'ACTIVA'] },
                eliminado: false,
              },
              orderBy: { fecha_fin: 'desc' },
              take: 1,
            });

            let fechaInicio: Date;
            if (membresiasPrevias.length > 0 && membresiasPrevias[0].fecha_fin && new Date(membresiasPrevias[0].fecha_fin) > nowEc) {
              fechaInicio = new Date(membresiasPrevias[0].fecha_fin);
            } else {
              fechaInicio = nowEc;
            }

            const fechaFin = calculateFechaFinPlan(fechaInicio, planDB.tipo_plan, Number(primerItemPlan.cantidad) || 1);

            const nuevaMembresia = await tx.membresia.create({
              data: {
                cliente_id: Number(data.cliente_id),
                plan_id: planDB.id,
                horario_id: primerItemPlan.horario_id ? Number(primerItemPlan.horario_id) : (data.horario_id ? Number(data.horario_id) : null),
                fecha_inicio: fechaInicio,
                fecha_fin: fechaFin,
                estado: 'ACTIVA',
              },
            });

            createdMembresiaId = nuevaMembresia.id;
          }
        }
      }

      if (createdMembresiaId) {
        await tx.venta.update({
          where: { id: venta.id },
          data: { membresia_id: createdMembresiaId },
        });
      }

      return {
        ...venta,
        membresia_id: createdMembresiaId || venta.membresia_id,
      };
    });
  }

  /**
   * Obtiene el listado de ventas enriquecido con devoluciones y cálculos de auditoría.
   */
  static async getVentasList(queryParams: any) {
    const page = parseInt(queryParams.page as string) || 1;
    const limit = parseInt(queryParams.limit as string) || 10;
    const rawSearch = (queryParams.search as string || '').trim();
    const cleanSearch = rawSearch.replace(/^[#№]\s*/, '').trim();
    const isNum = cleanSearch !== '' && !isNaN(Number(cleanSearch));
    const skip = (page - 1) * limit;

    const estadoFiltro = (queryParams.estado_devolucion as string || '').toUpperCase();
    const excluirTotalmenteDevueltas = queryParams.excluir_con_devolucion === 'true' || queryParams.sin_devolucion === 'true';

    const whereClause: any = { eliminado: false };

    if (rawSearch) {
      const isExplicitTicket = /^([#№]|ticket|tk)\s*\d+$/i.test(rawSearch);
      const isPureNum = /^\d+$/.test(cleanSearch);

      if (isExplicitTicket) {
        whereClause.id = Number(cleanSearch);
      } else if (isPureNum) {
        whereClause.OR = [
          { id: Number(cleanSearch) },
          ...(cleanSearch.length >= 6
            ? [{ cliente: { cedula: { contains: cleanSearch, mode: 'insensitive' } } }]
            : [{ cliente: { cedula: { startsWith: cleanSearch } } }]),
        ];
      } else {
        whereClause.OR = [
          { cliente: { nombre: { contains: rawSearch, mode: 'insensitive' } } },
          { cliente: { cedula: { contains: rawSearch, mode: 'insensitive' } } },
          { tipo_venta: { contains: rawSearch, mode: 'insensitive' } },
          { pagos: { some: { metodo_pago: { nombre: { contains: rawSearch, mode: 'insensitive' } } } } },
        ];
      }
    }

    // Filtros de base de datos directos cuando aplique
    if (estadoFiltro === 'EMITIDAS' || estadoFiltro === 'NINGUNA') {
      whereClause.devoluciones = { none: { eliminado: false } };
    } else if (estadoFiltro === 'CON_DEVOLUCION' || estadoFiltro === 'DEV_TOTAL' || estadoFiltro === 'DEV_PARCIAL') {
      whereClause.devoluciones = { some: { eliminado: false } };
    }

    const isCustomGranular = estadoFiltro === 'DEV_TOTAL' || estadoFiltro === 'DEV_PARCIAL';

    const [rawVentas, totalCount] = await Promise.all([
      prisma.venta.findMany({
        where: whereClause,
        orderBy: { fecha_creacion: 'desc' },
        ...(isCustomGranular ? {} : { skip, take: limit }),
        include: {
          cliente: true,
          caja: {
            select: {
              id: true,
              usuario: { select: { id: true, username: true } },
            },
          },
          membresia: {
            include: {
              plan: {
                include: {
                  servicio: true,
                },
              },
            },
          },
          pagos: { include: { metodo_pago: true } },
          detalles: {
            include: {
              producto: {
                select: {
                  id: true,
                  nombre: true,
                  presentacion: { select: { id: true, nombre: true } },
                },
              },
              devoluciones: {
                where: { eliminado: false },
                select: {
                  id: true,
                  cantidad_devuelta: true,
                  monto_reembolsado: true,
                  motivo: true,
                  estado_producto: true,
                  fecha_creacion: true,
                },
              },
            },
          },
          devoluciones: {
            where: { eliminado: false },
            include: {
              metodo_pago: { select: { id: true, nombre: true } },
            },
            orderBy: { fecha_creacion: 'desc' },
          },
        },
      }),
      isCustomGranular ? Promise.resolve(0) : prisma.venta.count({ where: whereClause }),
    ]);

    const processedData = (rawVentas as any[]).map((venta) => {
      const totalOriginal = Number(venta.total);
      const sumReembolsosCentavos = (venta.devoluciones || []).reduce(
        (acc: number, d: any) => acc + Number(d.monto_reembolsado || 0),
        0
      );
      const totalReembolsado = Number((sumReembolsosCentavos / 100).toFixed(2));
      const totalNeto = Math.max(0, Number((totalOriginal - totalReembolsado).toFixed(2)));

      const totalItemsVendidos = (venta.detalles || []).reduce((acc: number, det: any) => acc + det.cantidad, 0);
      const totalItemsDevueltos = (venta.detalles || []).reduce((acc: number, det: any) => {
        const devDet = (det.devoluciones || []).reduce((dAcc: number, d: any) => dAcc + d.cantidad_devuelta, 0);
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
        estado_devolucion,
      };
    });

    let finalData = processedData;
    let finalTotal = totalCount;

    if (estadoFiltro === 'DEV_TOTAL') {
      const filtered = processedData.filter((v) => v.estado_devolucion === 'TOTAL');
      finalTotal = filtered.length;
      finalData = filtered.slice(skip, skip + limit);
    } else if (estadoFiltro === 'DEV_PARCIAL') {
      const filtered = processedData.filter((v) => v.estado_devolucion === 'PARCIAL');
      finalTotal = filtered.length;
      finalData = filtered.slice(skip, skip + limit);
    } else if (excluirTotalmenteDevueltas) {
      finalData = processedData.filter((v) => v.estado_devolucion !== 'TOTAL');
    }

    return {
      data: finalData,
      meta: {
        total: finalTotal,
        page,
        limit,
        totalPages: Math.ceil(finalTotal / limit) || 1,
      },
      pagination: {
        total: finalTotal,
        page,
        limit,
        totalPages: Math.ceil(finalTotal / limit) || 1,
      },
    };
  }
}
