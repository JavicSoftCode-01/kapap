import prisma from '../db';

export class ProductoService {
  async getAll() {
    return await prisma.producto.findMany({ 
      where: { eliminado: false },
      include: { marca: true, proveedor: true },
      orderBy: { fecha_creacion: 'desc' }
    });
  }

  async create(data: {
    nombre: string;
    marca_id: number;
    proveedor_id: number;
    precio_compra: number;
    pvp: number;
    stock?: number;
    fecha_vencimiento?: Date | string;
  }) {
    if (!data.nombre || data.precio_compra === undefined || data.pvp === undefined || !data.marca_id || !data.proveedor_id) {
      throw new Error('Nombre, marca, proveedor, costo de compra y PVP son obligatorios.');
    }

    return await prisma.producto.create({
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

  async update(id: number, data: any) {
    return await prisma.producto.update({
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
