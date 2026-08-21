import prisma from '../db';

export class VentaService {
  async createVenta(data: {
    cliente_id?: number;
    caja_id: number;
    membresia_id?: number;
    tipo_venta: string;
    detalles: Array<{ producto_id?: number; cantidad: number; precio_unitario: number }>;
    pagos: Array<{ metodo_pago_id: number; monto: number; vuelto?: number; comprobante_url?: string }>;
  }) {
    if (!data.detalles || !Array.isArray(data.detalles) || data.detalles.length === 0) {
      throw new Error('La venta debe contener al menos un producto o servicio.');
    }

    if (!data.pagos || !Array.isArray(data.pagos) || data.pagos.length === 0) {
      throw new Error('Debe especificar al menos un método de pago.');
    }

    return await prisma.$transaction(async (tx) => {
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
            comprobante_url: p.comprobante_url || null
          }
        });
      }

      return venta;
    });
  }

  async getAll() {
    return await prisma.venta.findMany({
      orderBy: { fecha_creacion: 'desc' },
      include: {
        cliente: true,
        pagos: { include: { metodo_pago: true } },
        detalles: true
      }
    });
  }
}
