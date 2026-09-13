import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { catchAsync } from '../utils/catchAsync';
import { parseCalendarDate } from '../utils/dateUtils';
import prisma from '../db';

// Registrar movimiento de Kardex (ENTRADA / SALIDA_VENTA / AJUSTE_MERMA)
export const createMovimiento = catchAsync(async (req: AuthRequest, res: Response) => {
  const { producto_id, tipo, cantidad, motivo, lote, fecha_caducidad } = req.body;
  const usuario_id = req.user?.id || 1;

  if (!producto_id || !tipo || !cantidad || Number(cantidad) <= 0) {
    return res.status(400).json({ error: 'Producto, tipo de movimiento y cantidad válida (>0) son obligatorios.' });
  }

  // Normalización de tipos de movimiento inmutables
  const tipoNormalizado = String(tipo).trim().toUpperCase();
  const TIPOS_VALIDOS = ['ENTRADA', 'SALIDA_VENTA', 'AJUSTE_MERMA', 'SALIDA', 'ENTRADA_DEVOLUCION'];
  if (!TIPOS_VALIDOS.includes(tipoNormalizado)) {
    return res.status(400).json({ 
      error: `Tipo de movimiento inválido (${tipoNormalizado}). Permitidos: ENTRADA, SALIDA_VENTA, AJUSTE_MERMA, ENTRADA_DEVOLUCION.` 
    });
  }

  // Transaction to ensure stock is updated atomically with the movement
  const result = await prisma.$transaction(async (tx) => {
    const product = await tx.producto.findUnique({ where: { id: Number(producto_id) } });
    if (!product || product.eliminado) throw new Error('Producto no encontrado en el inventario');

    const cant = Math.round(Number(cantidad));
    let nuevoStock = product.stock;

    if (tipoNormalizado === 'ENTRADA' || tipoNormalizado === 'ENTRADA_DEVOLUCION') {
      nuevoStock += cant;
    } else {
      // Salidas: SALIDA_VENTA, AJUSTE_MERMA, SALIDA legacy
      nuevoStock -= cant;
    }

    if (nuevoStock < 0) {
      throw new Error(`Stock insuficiente. Stock actual: ${product.stock} unidades, intentas retirar: ${cant}`);
    }

    // Si es perecedero y es entrada, validar o tomar fecha de caducidad
    let fechaCadParsed = parseCalendarDate(fecha_caducidad);
    if (product.es_perecedero && tipoNormalizado === 'ENTRADA' && !fechaCadParsed) {
      fechaCadParsed = product.fecha_vencimiento ? new Date(product.fecha_vencimiento) : null;
      if (!fechaCadParsed) {
        throw new Error('El producto es perecedero: Se requiere indicar la fecha de caducidad.');
      }
    }

    // Motivo por defecto según el tipo
    let motivoFinal = motivo ? String(motivo).trim() : '';
    if (!motivoFinal) {
      if (tipoNormalizado === 'ENTRADA') motivoFinal = 'Reabastecimiento de inventario';
      else if (tipoNormalizado === 'AJUSTE_MERMA') motivoFinal = 'Pérdida por merma / caducidad / rotura';
      else if (tipoNormalizado === 'SALIDA_VENTA') motivoFinal = 'Venta en mostrador / POS';
      else motivoFinal = 'Salida de inventario';
    }

    const movimiento = await tx.movimientoInventario.create({
      data: {
        producto_id: Number(producto_id),
        tipo: tipoNormalizado === 'SALIDA' ? 'AJUSTE_MERMA' : tipoNormalizado,
        cantidad: cant,
        motivo: motivoFinal,
        lote: lote ? String(lote).trim() : null,
        fecha_caducidad: fechaCadParsed,
        usuario_id,
      },
      include: {
        producto: { select: { id: true, nombre: true, es_perecedero: true } },
        usuario: { select: { id: true, username: true } },
      }
    });

    const updatedProduct = await tx.producto.update({
      where: { id: Number(producto_id) },
      data: { 
        stock: nuevoStock,
        // Si la entrada trae una fecha de caducidad y el producto no tenía una o la nueva es más próxima, actualizar
        ...(fechaCadParsed ? { fecha_vencimiento: fechaCadParsed } : {})
      }
    });

    return { movimiento, stock: updatedProduct.stock };
  });

  res.status(201).json({ data: result });
});

// Listar todos los movimientos globales de Kardex
export const getMovimientos = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.movimientoInventario.findMany({
    include: {
      producto: {
        select: {
          id: true,
          nombre: true,
          presentacion: { select: { id: true, nombre: true } }
        }
      },
      usuario: { select: { id: true, username: true } },
    },
    orderBy: { fecha_creacion: 'desc' },
    take: 100,
  });
  res.json({ data });
});

// Listar movimientos de un producto específico
export const getMovimientosByProducto = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.movimientoInventario.findMany({
    where: { producto_id: Number(req.params.producto_id) },
    include: {
      producto: {
        select: {
          id: true,
          nombre: true,
          presentacion: { select: { id: true, nombre: true } }
        }
      },
      usuario: { select: { username: true } }
    },
    orderBy: { fecha_creacion: 'desc' }
  });
  res.json({ data });
});
