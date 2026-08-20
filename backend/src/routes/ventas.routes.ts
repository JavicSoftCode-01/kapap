import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';

import { handleApiError } from '../utils/errorHandler';

const router = Router();

router.use(authenticate);

// Crear una venta (Transaccional)
router.post('/', async (req, res) => {
  try {
    const { cliente_id, caja_id, membresia_id, tipo_venta, detalles, pagos } = req.body;

    if (!detalles || !Array.isArray(detalles) || detalles.length === 0) {
      return res.status(400).json({ error: 'La venta debe contener al menos un producto o servicio.' });
    }

    if (!pagos || !Array.isArray(pagos) || pagos.length === 0) {
      return res.status(400).json({ error: 'Debe especificar al menos un método de pago.' });
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Calcular total
      const total = detalles.reduce((acc: number, d: any) => acc + (d.precio_unitario * d.cantidad), 0);
      
      // 2. Crear Venta
      const venta = await tx.venta.create({
        data: {
          cliente_id,
          caja_id,
          membresia_id,
          tipo_venta,
          total
        }
      });

      // 3. Crear Detalles y reducir stock si es producto
      for (const d of detalles) {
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
        }
      }

      // 4. Registrar Pagos
      for (const p of pagos) {
        await tx.pago.create({
          data: {
            venta_id: venta.id,
            metodo_pago_id: p.metodo_pago_id,
            monto: p.monto,
            vuelto: p.vuelto || 0,
            comprobante_url: p.comprobante_url || null
          }
        });
      }

      return venta;
    });

    res.status(201).json({ data: result });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

// Listar ventas
router.get('/', async (req, res) => {
  try {
    const data = await prisma.venta.findMany({
      orderBy: { fecha_creacion: 'desc' },
      include: {
        cliente: true,
        pagos: { include: { metodo_pago: true } },
        detalles: true
      }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

export default router;
