"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductoService = void 0;
const db_1 = __importDefault(require("../db"));
class ProductoService {
    async getAll() {
        return await db_1.default.producto.findMany({
            where: { eliminado: false },
            include: { marca: true, proveedor: true },
            orderBy: { fecha_creacion: 'desc' }
        });
    }
    async create(data) {
        if (!data.nombre || data.precio_compra === undefined || data.pvp === undefined || !data.marca_id || !data.proveedor_id) {
            throw new Error('Nombre, marca, proveedor, costo de compra y PVP son obligatorios.');
        }
        return await db_1.default.producto.create({
            data: {
                nombre: data.nombre,
                marca_id: Number(data.marca_id),
                proveedor_id: Number(data.proveedor_id),
                precio_compra: Number(data.precio_compra),
                pvp: Number(data.pvp),
                stock: data.stock ? Number(data.stock) : 0,
                fecha_vencimiento: data.fecha_vencimiento ? new Date(data.fecha_vencimiento) : null,
            },
            include: { marca: true, proveedor: true }
        });
    }
    async update(id, data) {
        return await db_1.default.producto.update({
            where: { id },
            data: {
                ...(data.nombre ? { nombre: data.nombre } : {}),
                ...(data.marca_id ? { marca_id: Number(data.marca_id) } : {}),
                ...(data.proveedor_id ? { proveedor_id: Number(data.proveedor_id) } : {}),
                ...(data.precio_compra !== undefined ? { precio_compra: Number(data.precio_compra) } : {}),
                ...(data.pvp !== undefined ? { pvp: Number(data.pvp) } : {}),
                ...(data.stock !== undefined ? { stock: Number(data.stock) } : {}),
                ...(data.fecha_vencimiento !== undefined ? { fecha_vencimiento: data.fecha_vencimiento ? new Date(data.fecha_vencimiento) : null } : {}),
            },
            include: { marca: true, proveedor: true }
        });
    }
}
exports.ProductoService = ProductoService;
