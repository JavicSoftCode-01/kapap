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
    stock_minimo?: number;
    codigo_barras?: string;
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
        stock_minimo: data.stock_minimo ? Number(data.stock_minimo) : 5,
        codigo_barras: data.codigo_barras || null,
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
        ...(data.stock_minimo !== undefined ? { stock_minimo: Number(data.stock_minimo) } : {}),
        ...(data.codigo_barras !== undefined ? { codigo_barras: data.codigo_barras } : {}),
      },
      include: { marca: true, proveedor: true }
    });
  }
}
