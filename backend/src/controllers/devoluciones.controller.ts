import { Response } from 'express';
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
      caja: { select: { id: true, usuario_id: true, fecha_cierre: true } },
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
  });

  if (!venta || venta.eliminado) {
    return res.status(404).json({ error: 'Venta no encontrada.' });
  }

  res.json({ data: venta });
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
    detalle_venta_id,
    cantidad_devuelta,
    monto_reembolsado,
    metodo_pago_id,
    motivo,
    estado_producto,
  } = req.body;

  // 1. Validaciones de entrada obligatorias
  if (!detalle_venta_id || !cantidad_devuelta || Number(cantidad_devuelta) <= 0) {
    return res.status(400).json({ error: 'Debe especificar el ítem y una cantidad a devolver mayor a cero.' });
  }

  const cantDevolver = Math.round(Number(cantidad_devuelta));
  const montoReembolsoInt = Math.round(Number(monto_reembolsado) || 0);

  if (montoReembolsoInt < 0) {
    return res.status(400).json({ error: 'El monto reembolsado no puede ser negativo.' });
  }

  if (!metodo_pago_id) {
    return res.status(400).json({ error: 'Debe seleccionar un método de pago autorizado para el reembolso.' });
  }

  const estadoProd = String(estado_producto || 'BUENO').trim().toUpperCase();
  if (estadoProd !== 'BUENO' && estadoProd !== 'DANADO') {
    return res.status(400).json({ error: 'El estado del producto debe ser "BUENO" o "DANADO".' });
  }

  const motivoTexto = String(motivo || '').trim();
  if (motivoTexto.length < 3) {
    return res.status(400).json({ error: 'Debe ingresar un motivo para la devolución (mínimo 3 caracteres).' });
  }

  // 2. Verificar que el método de pago esté autorizado para desembolso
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

  // 3. Verificar que el cajero tenga una caja abierta activa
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

  // 4. Ejecutar la Transacción Atómica
  const resultado = await prisma.$transaction(async (tx) => {
    // A. Validar la venta
    const venta = await tx.venta.findUnique({
      where: { id: ventaId },
      include: {
        detalles: {
          where: { id: Number(detalle_venta_id) },
          include: {
            devoluciones: { where: { eliminado: false } },
            producto: true,
          }
        }
      }
    });

    if (!venta || venta.eliminado) {
      throw new Error('Venta no encontrada o eliminada.');
    }

    const detalle = venta.detalles[0];
    if (!detalle) {
      throw new Error('El detalle de venta especificado no pertenece a esta transacción.');
    }

    // B. Validación de Devolución Parcial vs Cantidad Disponible
    const yaDevuelto = detalle.devoluciones.reduce((acc, d) => acc + d.cantidad_devuelta, 0);
    const maxDisponible = detalle.cantidad - yaDevuelto;

    if (cantDevolver > maxDisponible) {
      throw new Error(
        `Cantidad a devolver excede lo disponible. Original: ${detalle.cantidad}, ya devuelto: ${yaDevuelto}, disponible: ${maxDisponible}.`
      );
    }

    // C. Registrar el modelo Devolucion
    const devolucion = await tx.devolucion.create({
      data: {
        venta_id: ventaId,
        detalle_venta_id: detalle.id,
        cantidad_devuelta: cantDevolver,
        monto_reembolsado: montoReembolsoInt,
        metodo_pago_id: Number(metodo_pago_id),
        motivo: motivoTexto,
        estado_producto: estadoProd,
        usuario_id,
      },
    });

    // D. Registrar MovimientoCaja negativo (SALIDA_DEVOLUCION) en el turno activo del cajero
    // Convertir centavos a formato decimal para MovimientoCaja (ej: 1000 centavos = 10.00)
    const montoDecimal = (montoReembolsoInt / 100).toFixed(2);

    await tx.movimientoCaja.create({
      data: {
        caja_id: cajaActiva.id,
        tipo: 'SALIDA_DEVOLUCION',
        monto: Number(montoDecimal),
        motivo: `Devolución Venta #${ventaId} - Ítem #${detalle.id} (${metodoPago.nombre}): ${motivoTexto}`,
      }
    });

    // E. Lógica de Kardex (Doble Vía si es un producto físico)
    if (detalle.producto_id && detalle.producto) {
      const prodId = detalle.producto_id;

      if (estadoProd === 'BUENO') {
        // Opción A: Buen estado -> Regresa al inventario. Stock físico suma (+)
        await tx.producto.update({
          where: { id: prodId },
          data: { stock: { increment: cantDevolver } },
        });

        await tx.movimientoInventario.create({
          data: {
            producto_id: prodId,
            tipo: 'ENTRADA_DEVOLUCION',
            cantidad: cantDevolver,
            motivo: `Devolución de cliente (Buen estado) - Venta #${ventaId}: ${motivoTexto}`,
            usuario_id,
          },
        });
      } else {
        // Opción B: Dañado/Caducado -> Registra ENTRADA_DEVOLUCION (+) y luego AJUSTE_MERMA (-)
        // El stock físico final se mantiene intacto.
        await tx.movimientoInventario.create({
          data: {
            producto_id: prodId,
            tipo: 'ENTRADA_DEVOLUCION',
            cantidad: cantDevolver,
            motivo: `Devolución de cliente (Recepción física) - Venta #${ventaId}: ${motivoTexto}`,
            usuario_id,
          },
        });

        await tx.movimientoInventario.create({
          data: {
            producto_id: prodId,
            tipo: 'AJUSTE_MERMA',
            cantidad: cantDevolver,
            motivo: `Merma por devolución de producto dañado - Venta #${ventaId}: ${motivoTexto}`,
            usuario_id,
          },
        });
      }
    }

    return devolucion;
  });

  res.status(201).json({
    message: 'Devolución procesada y registrada exitosamente.',
    data: resultado,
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
    const isNum = !isNaN(Number(search));
    whereClause.OR = [
      ...(isNum ? [{ venta_id: Number(search) }, { id: Number(search) }] : []),
      { motivo: { contains: search } },
      { estado_producto: { contains: search } },
      { venta: { cliente: { nombre: { contains: search } } } },
      { venta: { cliente: { cedula: { contains: search } } } },
      { metodo_pago: { nombre: { contains: search } } },
      { detalle_venta: { producto: { nombre: { contains: search } } } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.devolucion.findMany({
      where: whereClause,
      orderBy: { fecha_creacion: 'desc' },
      skip,
      take: limit,
      include: {
        venta: {
          include: {
            cliente: true,
            caja: {
              select: {
                id: true,
                usuario: { select: { id: true, username: true } },
              }
            }
          }
        },
        detalle_venta: {
          include: {
            producto: { select: { id: true, nombre: true } }
          }
        },
        metodo_pago: {
          select: { id: true, nombre: true, permite_desembolso: true }
        }
      }
    }),
    prisma.devolucion.count({ where: whereClause })
  ]);

  res.json({
    data,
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
