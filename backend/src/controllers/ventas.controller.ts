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
  const excluirConDevolucion = req.query.excluir_con_devolucion === 'true' || req.query.sin_devolucion === 'true';
  const skip = (page - 1) * limit;

  const whereClause: any = { eliminado: false };

  if (excluirConDevolucion) {
    whereClause.devoluciones = { none: { eliminado: false } };
  }

  if (search) {
    const isNum = !isNaN(Number(search));
    whereClause.OR = [
      ...(isNum ? [{ id: Number(search) }] : []),
      { cliente: { nombre: { contains: search } } },
      { cliente: { cedula: { contains: search } } },
      { tipo_venta: { contains: search } },
    ];
  }

  const [data, total] = await Promise.all([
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
            producto: { select: { id: true, nombre: true } }
          }
        },
        devoluciones: {
          where: { eliminado: false },
          select: { id: true, cantidad_devuelta: true, monto_reembolsado: true }
        }
      }
    }),
    prisma.venta.count({ where: whereClause })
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
