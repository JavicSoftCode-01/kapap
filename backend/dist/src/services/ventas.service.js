"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VentaService = void 0;
const db_1 = __importDefault(require("../db"));
class VentaService {
    async createVenta(data) {
        if (!data.detalles || !Array.isArray(data.detalles) || data.detalles.length === 0) {
            throw new Error('La venta debe contener al menos un producto o servicio.');
        }
        if (!data.pagos || !Array.isArray(data.pagos) || data.pagos.length === 0) {
            throw new Error('Debe especificar al menos un método de pago.');
        }
        return await db_1.default.$transaction(async (tx) => {
            // 1. Calcular total
            const total = data.detalles.reduce((acc, d) => acc + (d.precio_unitario * d.cantidad), 0);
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
        return await db_1.default.venta.findMany({
            orderBy: { fecha_creacion: 'desc' },
            include: {
                cliente: true,
                pagos: { include: { metodo_pago: true } },
                detalles: true
            }
        });
    }
}
exports.VentaService = VentaService;
