import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { AuthRequest } from '../middlewares/auth.middleware';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

/**
 * Obtener una venta por ID con todos sus detalles y devoluciones previas
 * GET /api/v1/ventas/:id
 */
export const getVentaById = catchAsync(async (req: AuthRequest, res: Response) => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId as string, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'ID de venta inválido.' });
  }

  const venta = await prisma.venta.findUnique({
    where: { id },
    include: {
      cliente: true,
      caja: {
        select: {
          id: true,
          usuario_id: true,
          fecha_cierre: true,
          usuario: { select: { id: true, username: true } },
        },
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
      pagos: {
        include: {
          metodo_pago: {
            select: { id: true, nombre: true, permite_desembolso: true, aplica_pos: true }
          }
        }
      },
      detalles: {
        include: {
          producto: {
            select: {
              id: true,
              nombre: true,
              stock: true,
              codigo_barras: true,
              presentacion: { select: { id: true, nombre: true } }
            }
          },
          devoluciones: {
            where: { eliminado: false },
            include: {
              metodo_pago: { select: { id: true, nombre: true } }
            }
          }
        }
      },
      devoluciones: {
        where: { eliminado: false },
        include: {
          metodo_pago: { select: { id: true, nombre: true } },
          detalle_venta: {
            include: {
              producto: { select: { id: true, nombre: true } }
            }
          }
        },
        orderBy: { fecha_creacion: 'desc' }
      }
    }
  });

  if (!venta || venta.eliminado) {
    return res.status(404).json({ error: 'Venta no encontrada.' });
  }

  const totalOriginal = Number(venta.total);
  const sumReembolsosCentavos = (venta.devoluciones || []).reduce(
    (acc, d) => acc + Number(d.monto_reembolsado || 0),
    0
  );
  const totalReembolsado = Number((sumReembolsosCentavos / 100).toFixed(2));
  const totalNeto = Math.max(0, Number((totalOriginal - totalReembolsado).toFixed(2)));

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

  const enrichedVenta = {
    ...venta,
    total_original: totalOriginal,
    total_reembolsado: totalReembolsado,
    total_neto: totalNeto,
    items_vendidos_count: totalItemsVendidos,
    items_devueltos_count: totalItemsDevueltos,
    items_restantes_count: Math.max(0, totalItemsVendidos - totalItemsDevueltos),
    estado_devolucion
  };

  res.json({ data: enrichedVenta });
});

/**
 * Registrar Devolución (Parcial o Total) en POS con Transacción Atómica
 * POST /api/v1/ventas/:id/devolucion
 * 
 * Body:
 * {
 *   detalle_venta_id: number;
 *   cantidad_devuelta: number;
 *   monto_reembolsado: number; // en centavos o monto float
 *   metodo_pago_id: number;
 *   motivo: string;
 *   estado_producto: 'BUENO' | 'DANADO';
 * }
 */
export const procesarDevolucionVenta = catchAsync(async (req: AuthRequest, res: Response) => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const ventaId = parseInt(rawId as string, 10);
  const usuario_id = req.user?.id || 1;

  if (isNaN(ventaId)) {
    return res.status(400).json({ error: 'ID de venta inválido.' });
  }

  const {
    metodo_pago_id,
    items,
    detalle_venta_id,
    cantidad_devuelta,
    monto_reembolsado,
    motivo,
    estado_producto,
  } = req.body;

  // Normalizar payload a lista de ítems a devolver
  let itemsADevolver: Array<{
    detalle_venta_id: number;
    cantidad_devuelta: number;
    monto_reembolsado?: number;
    motivo: string;
    estado_producto: string;
  }> = [];

  if (Array.isArray(items) && items.length > 0) {
    itemsADevolver = items;
  } else if (detalle_venta_id && cantidad_devuelta) {
    itemsADevolver = [
      {
        detalle_venta_id: Number(detalle_venta_id),
        cantidad_devuelta: Number(cantidad_devuelta),
        monto_reembolsado: Number(monto_reembolsado) || 0,
        motivo: String(motivo || '').trim(),
        estado_producto: String(estado_producto || 'BUENO').trim().toUpperCase(),
      },
    ];
  }

  if (itemsADevolver.length === 0) {
    return res.status(400).json({ error: 'Debe especificar al menos un ítem a devolver con cantidad mayor a cero.' });
  }

  if (!metodo_pago_id) {
    return res.status(400).json({ error: 'Debe seleccionar un método de pago autorizado para el reembolso.' });
  }

  // 1. Verificar método de pago autorizado
  const metodoPago = await prisma.metodoPago.findUnique({
    where: { id: Number(metodo_pago_id) },
  });

  if (!metodoPago || metodoPago.eliminado) {
    return res.status(404).json({ error: 'Método de pago no encontrado.' });
  }

  if (!metodoPago.permite_desembolso) {
    return res.status(400).json({
      error: `El método de pago "${metodoPago.nombre}" NO está autorizado para realizar desembolsos / devoluciones en caja.`
    });
  }

  // 2. Verificar caja abierta activa
  const cajaActiva = await prisma.caja.findFirst({
    where: {
      usuario_id,
      fecha_cierre: null,
      eliminado: false,
    },
  });

  if (!cajaActiva) {
    return res.status(400).json({
      error: 'No tienes una sesión de caja activa abierta para registrar la salida de dinero por devolución.',
    });
  }

  // 3. Ejecutar transacción atómica para todo el lote
  const resultado = await prisma.$transaction(async (tx) => {
    const venta = await tx.venta.findUnique({
      where: { id: ventaId },
      include: {
        detalles: {
          include: {
            devoluciones: { where: { eliminado: false } },
            producto: true,
          },
        },
        membresia: true,
      },
    });

    if (!venta || venta.eliminado) {
      throw new Error('Venta no encontrada o eliminada.');
    }

    const devolucionesCreadas: any[] = [];
    let granTotalReembolsadoInt = 0;
    const detallesDevueltosIds: number[] = [];

    for (const itemInput of itemsADevolver) {
      const cantDev = Math.round(Number(itemInput.cantidad_devuelta));
      if (cantDev <= 0) continue;

      const detalle = venta.detalles.find((d) => d.id === Number(itemInput.detalle_venta_id));
      if (!detalle) {
        throw new Error(`El detalle de venta #${itemInput.detalle_venta_id} no pertenece a esta transacción.`);
      }

      const yaDevuelto = detalle.devoluciones.reduce((acc, d) => acc + d.cantidad_devuelta, 0);
      const maxDisponible = detalle.cantidad - yaDevuelto;

      if (cantDev > maxDisponible) {
        throw new Error(
          `Cantidad a devolver excede lo disponible para "${detalle.producto?.nombre || 'Membresía'}". Disponible: ${maxDisponible}.`
        );
      }

      // Calcular monto de reembolso para este ítem
      const unitPrice = Number(detalle.precio_unitario);
      const montoCalcCentavos = Math.round(unitPrice * cantDev * 100);
      const itemMontoInt = itemInput.monto_reembolsado && itemInput.monto_reembolsado > 0
        ? Math.round(itemInput.monto_reembolsado)
        : montoCalcCentavos;

      granTotalReembolsadoInt += itemMontoInt;

      const estadoProd = String(itemInput.estado_producto || 'BUENO').trim().toUpperCase() === 'DANADO' ? 'DANADO' : 'BUENO';
      const motivoTxt = String(itemInput.motivo || 'Devolución de ítem en POS').trim() || 'Devolución en POS';

      // Registrar modelo Devolucion
      const devolucion = await tx.devolucion.create({
        data: {
          venta_id: ventaId,
          detalle_venta_id: detalle.id,
          cantidad_devuelta: cantDev,
          monto_reembolsado: itemMontoInt,
          metodo_pago_id: Number(metodo_pago_id),
          motivo: motivoTxt,
          estado_producto: estadoProd,
          usuario_id,
        },
      });

      devolucionesCreadas.push(devolucion);
      detallesDevueltosIds.push(detalle.id);

      // Kardex si es producto físico
      if (detalle.producto_id && detalle.producto) {
        const prodId = detalle.producto_id;

        if (estadoProd === 'BUENO') {
          await tx.producto.update({
            where: { id: prodId },
            data: { stock: { increment: cantDev } },
          });

          await tx.movimientoInventario.create({
            data: {
              producto_id: prodId,
              tipo: 'ENTRADA_DEVOLUCION',
              cantidad: cantDev,
              motivo: `Devolución de cliente (Buen estado) - Venta #${ventaId}: ${motivoTxt}`,
              usuario_id,
            },
          });
        } else {
          await tx.movimientoInventario.create({
            data: {
              producto_id: prodId,
              tipo: 'ENTRADA_DEVOLUCION',
              cantidad: cantDev,
              motivo: `Devolución de cliente (Recepción física) - Venta #${ventaId}: ${motivoTxt}`,
              usuario_id,
            },
          });

          await tx.movimientoInventario.create({
            data: {
              producto_id: prodId,
              tipo: 'AJUSTE_MERMA',
              cantidad: cantDev,
              motivo: `Merma por devolución de producto dañado - Venta #${ventaId}: ${motivoTxt}`,
              usuario_id,
            },
          });
        }
      } else if (!detalle.producto_id && venta.membresia_id) {
        // Es una membresía / servicio: actualizar estado de membresía a CANCELADA
        await tx.membresia.update({
          where: { id: venta.membresia_id },
          data: { estado: 'CANCELADA' },
        });
      }
    }

    if (devolucionesCreadas.length === 0) {
      throw new Error('No se seleccionaron ítems válidos para devolver.');
    }

    // Registrar un único MovimientoCaja consolidado de salida
    const montoDecimal = (granTotalReembolsadoInt / 100).toFixed(2);
    await tx.movimientoCaja.create({
      data: {
        caja_id: cajaActiva.id,
        tipo: 'SALIDA_DEVOLUCION',
        monto: Number(montoDecimal),
        motivo: `Reembolso Venta #${ventaId} (${devolucionesCreadas.length} ítems devueltos) vía ${metodoPago.nombre}`,
      },
    });

    return devolucionesCreadas;
  });

  res.status(201).json({
    message: 'Devolución procesada y registrada exitosamente.',
    data: resultado,
  });
});

/**
 * Registrar Reembolso Proporcional de Membresía por Retiro Docente o Causa de Fuerza Mayor
 * POST /api/v1/devoluciones/reembolso-membresia
 */
export const procesarReembolsoMembresia = catchAsync(async (req: AuthRequest, res: Response) => {
  const usuario_id = req.user?.id || 1;
  const { membresia_id, metodo_pago_id, motivo, monto_manual } = req.body;

  if (!membresia_id) {
    return res.status(400).json({ error: 'Debe especificar el ID de la membresía a reembolsar.' });
  }
  if (!metodo_pago_id) {
    return res.status(400).json({ error: 'Debe seleccionar un método de pago para el desembolso.' });
  }

  // 1. Validar método de pago autorizado para desembolso
  const metodoPago = await prisma.metodoPago.findUnique({
    where: { id: Number(metodo_pago_id) },
  });

  if (!metodoPago || metodoPago.eliminado) {
    return res.status(404).json({ error: 'Método de pago no encontrado.' });
  }
  if (!metodoPago.permite_desembolso) {
    return res.status(400).json({
      error: `El método de pago "${metodoPago.nombre}" no está autorizado para realizar desembolsos / devoluciones en caja.`
    });
  }

  // 2. Validar caja abierta del usuario
  const cajaActiva = await prisma.caja.findFirst({
    where: {
      usuario_id,
      fecha_cierre: null,
      eliminado: false,
    },
  });

  if (!cajaActiva) {
    return res.status(400).json({
      error: 'No tienes una sesión de caja activa abierta para registrar la salida de dinero por reembolso.',
    });
  }

  // 3. Cargar membresía y su venta original
  const membresia = await prisma.membresia.findUnique({
    where: { id: Number(membresia_id) },
    include: {
      cliente: true,
      plan: { include: { servicio: true } },
      horario: { include: { instructor: true } },
      ventas: {
        where: { eliminado: false },
        include: {
          pagos: true,
          devoluciones: { where: { eliminado: false } }
        },
        orderBy: { fecha_creacion: 'desc' }
      },
      devoluciones: { where: { eliminado: false } }
    }
  });

  if (!membresia || membresia.eliminado) {
    return res.status(404).json({ error: 'Membresía no encontrada.' });
  }

  if (membresia.estado === 'CANCELADA' || membresia.reembolso_ejecutado) {
    return res.status(400).json({
      error: `Esta membresía ya fue cancelada o reembolsada previamente ($${Number(membresia.monto_reembolsado || 0).toFixed(2)}).`
    });
  }

  const ventaOriginal = membresia.ventas[0];
  if (!ventaOriginal) {
    return res.status(400).json({ error: 'No se encontró la venta o pago original asociado a esta membresía.' });
  }

  const precioPlan = Number(ventaOriginal.total);
  const now = new Date();
  const fInicio = new Date(membresia.fecha_inicio);
  const fFin = membresia.fecha_fin ? new Date(membresia.fecha_fin) : new Date(fInicio.getTime() + 30 * 24 * 60 * 60 * 1000);

  // Cálculo proporcional exacto por días calendario
  const diffTiempoTotal = fFin.getTime() - fInicio.getTime();
  const diasTotales = Math.max(1, Math.round(diffTiempoTotal / (1000 * 60 * 60 * 24)));

  const diffTiempoRestante = fFin.getTime() - now.getTime();
  const diasRestantes = Math.max(0, Math.round(diffTiempoRestante / (1000 * 60 * 60 * 24)));

  let montoReembolsoDecimal: number;
  if (monto_manual !== undefined && Number(monto_manual) >= 0) {
    montoReembolsoDecimal = Number(Number(monto_manual).toFixed(2));
  } else {
    if (diasRestantes <= 0) {
      montoReembolsoDecimal = 0;
    } else {
      montoReembolsoDecimal = Number(((precioPlan / diasTotales) * diasRestantes).toFixed(2));
    }
  }

  const montoCentavos = Math.round(montoReembolsoDecimal * 100);
  const motivoReembolso = String(motivo || 'Reembolso proporcional de membresía por retiro docente / fuerza mayor').trim();

  // 4. Transacción atómica: Devolucion + MovimientoCaja + Update Membresia
  const resultado = await prisma.$transaction(async (tx) => {
    const devolucion = await tx.devolucion.create({
      data: {
        venta_id: ventaOriginal.id,
        membresia_id: membresia.id,
        cantidad_devuelta: 1,
        monto_reembolsado: montoCentavos,
        metodo_pago_id: Number(metodo_pago_id),
        motivo: motivoReembolso,
        estado_producto: 'REEMBOLSO_SERVICIO',
        usuario_id,
      }
    });

    const movCaja = await tx.movimientoCaja.create({
      data: {
        caja_id: cajaActiva.id,
        tipo: 'SALIDA_DEVOLUCION',
        monto: new Prisma.Decimal(montoReembolsoDecimal.toFixed(2)),
        motivo: `Reembolso Membresía #${membresia.id} (${membresia.cliente.nombre} - ${membresia.plan.servicio?.nombre || 'Dojo'}): ${motivoReembolso}`,
      }
    });

    const memActualizada = await tx.membresia.update({
      where: { id: membresia.id },
      data: {
        estado: 'CANCELADA',
        reembolso_ejecutado: true,
        monto_reembolsado: new Prisma.Decimal(montoReembolsoDecimal.toFixed(2)),
        fecha_reembolso: now,
      }
    });

    return { devolucion, movCaja, memActualizada };
  });

  res.status(201).json({
    ok: true,
    message: `Reembolso de $${montoReembolsoDecimal.toFixed(2)} procesado con éxito y registrado como egreso en la caja registradora #${cajaActiva.id}.`,
    data: {
      devolucion_id: resultado.devolucion.id,
      movimiento_caja_id: resultado.movCaja.id,
      monto_reembolsado: montoReembolsoDecimal,
      dias_totales: diasTotales,
      dias_restantes: diasRestantes,
      cliente: membresia.cliente.nombre,
      estado_membresia: resultado.memActualizada.estado,
    }
  });
});

/**
 * Listar todo el historial de devoluciones y reembolsos con paginación y filtros
 * GET /api/v1/devoluciones
 */
export const getAllDevoluciones = catchAsync(async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const search = (req.query.search as string || '').trim();
  const skip = (page - 1) * limit;

  const whereClause: any = { eliminado: false };

  if (search) {
    const rawSearch = (search as string || '').trim();
    const cleanSearch = rawSearch.replace(/^[#№]\s*/, '').trim();
    const isExplicitTicket = /^([#№]|ticket|tk)\s*\d+$/i.test(rawSearch);
    const isPureNum = /^\d+$/.test(cleanSearch);

    if (isExplicitTicket) {
      whereClause.OR = [{ venta_id: Number(cleanSearch) }, { id: Number(cleanSearch) }];
    } else if (isPureNum) {
      whereClause.OR = [
        { venta_id: Number(cleanSearch) },
        { id: Number(cleanSearch) },
        ...(cleanSearch.length >= 6
          ? [{ venta: { cliente: { cedula: { contains: cleanSearch, mode: 'insensitive' } } } }]
          : [{ venta: { cliente: { cedula: { startsWith: cleanSearch } } } }]),
      ];
    } else {
      whereClause.OR = [
        { motivo: { contains: rawSearch, mode: 'insensitive' } },
        { estado_producto: { contains: rawSearch, mode: 'insensitive' } },
        { venta: { cliente: { nombre: { contains: rawSearch, mode: 'insensitive' } } } },
        { venta: { cliente: { cedula: { contains: rawSearch, mode: 'insensitive' } } } },
        { metodo_pago: { nombre: { contains: rawSearch, mode: 'insensitive' } } },
        { detalle_venta: { producto: { nombre: { contains: rawSearch, mode: 'insensitive' } } } },
      ];
    }
  }

  // Obtenemos todas las devoluciones para consolidar por venta / lote de auditoría
  const rawDevoluciones = await prisma.devolucion.findMany({
    where: whereClause,
    orderBy: { fecha_creacion: 'desc' },
    include: {
      venta: {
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
          pagos: {
            include: {
              metodo_pago: {
                select: { id: true, nombre: true }
              }
            }
          },
          detalles: {
            include: {
              producto: {
                select: { id: true, nombre: true, stock: true, codigo_barras: true }
              },
              devoluciones: {
                where: { eliminado: false },
                include: {
                  metodo_pago: { select: { id: true, nombre: true } }
                }
              }
            }
          },
          devoluciones: {
            where: { eliminado: false },
            include: {
              metodo_pago: { select: { id: true, nombre: true } },
              detalle_venta: {
                include: {
                  producto: { select: { id: true, nombre: true } }
                }
              }
            },
            orderBy: { fecha_creacion: 'desc' }
          }
        }
      },
      detalle_venta: {
        include: {
          producto: { select: { id: true, nombre: true } }
        }
      },
      membresia: {
        include: {
          cliente: true,
          plan: { include: { servicio: true } },
          horario: { include: { instructor: true } }
        }
      },
      metodo_pago: {
        select: { id: true, nombre: true, permite_desembolso: true }
      }
    }
  });

  // Agrupar devoluciones por venta_id y ventana de tiempo cercana (mismo lote de reembolso)
  const groupedMap = new Map<string, any>();

  for (const dev of rawDevoluciones) {
    // Si se procesaron con menos de 1 minuto de diferencia para la misma venta, pertenecen a la misma auditoría
    const devDate = new Date(dev.fecha_creacion).getTime();
    const timeKey = Math.floor(devDate / 60000); // Bloques de 1 minuto
    const groupKey = `${dev.venta_id}_${timeKey}`;

    if (!groupedMap.has(groupKey)) {
      groupedMap.set(groupKey, {
        ...dev,
        monto_reembolsado: dev.monto_reembolsado,
        cantidad_devuelta: dev.cantidad_devuelta,
        items_devueltos: [dev],
      });
    } else {
      const existing = groupedMap.get(groupKey);
      existing.monto_reembolsado += dev.monto_reembolsado;
      existing.cantidad_devuelta += dev.cantidad_devuelta;
      existing.items_devueltos.push(dev);
    }
  }

  const groupedList = Array.from(groupedMap.values()).map((item: any) => {
    if (item.venta) {
      const totalOriginal = Number(item.venta.total);
      const sumReembolsosCentavos = (item.venta.devoluciones || []).reduce(
        (acc: number, d: any) => acc + Number(d.monto_reembolsado || 0),
        0
      );
      const totalReembolsado = Number((sumReembolsosCentavos / 100).toFixed(2));
      const totalNeto = Math.max(0, Number((totalOriginal - totalReembolsado).toFixed(2)));

      item.venta = {
        ...item.venta,
        total_original: totalOriginal,
        total_reembolsado: totalReembolsado,
        total_neto: totalNeto,
      };
    }
    return item;
  });
  const total = groupedList.length;
  const paginatedData = groupedList.slice(skip, skip + limit);

  res.json({
    data: paginatedData,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    }
  });
});
