import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

export const createVenta = catchAsync(async (req: AuthRequest, res: Response) => {
  const data = req.body;

  if (!data.detalles || !Array.isArray(data.detalles) || data.detalles.length === 0) {
    return res.status(400).json({ error: 'La venta debe contener al menos un producto o servicio.' });
  }

  if (!data.pagos || !Array.isArray(data.pagos) || data.pagos.length === 0) {
    return res.status(400).json({ error: 'Debe especificar al menos un método de pago.' });
  }

  // Validación de Regla de Negocio: Membresía requiere cliente registrado
  const tieneItemMembresia = data.detalles.some((d: any) => !d.producto_id) || data.tipo_venta === 'MEMBRESIA' || Boolean(data.membresia_id);
  if (tieneItemMembresia && !data.cliente_id) {
    return res.status(400).json({
      error: 'Las membresías y planes de entrenamiento requieren obligatoriamente un cliente registrado (no permitido para Consumidor Final).'
    });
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

    return venta;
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
