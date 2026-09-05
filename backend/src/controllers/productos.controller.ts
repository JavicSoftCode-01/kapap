import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { crudFactory } from '../utils/crudFactory';
import { parseCalendarDate } from '../utils/dateUtils';
import prisma from '../db';

const productoCrud = crudFactory(prisma.producto);

export const getProductos = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.producto.findMany({ 
    where: { eliminado: false },
    include: { marca: true, proveedor: true },
    orderBy: { fecha_creacion: 'desc' }
  });
  res.json({ data });
});

export const getProductoById = productoCrud.getById;

export const createProducto = catchAsync(async (req: Request, res: Response) => {
  const { nombre, marca_id, proveedor_id, precio_compra, pvp, stock, fecha_vencimiento } = req.body;
  
  if (!nombre || precio_compra === undefined || pvp === undefined || !marca_id || !proveedor_id) {
    return res.status(400).json({ error: 'Nombre, marca, proveedor, costo de compra y PVP son obligatorios.' });
  }

  const data = await prisma.producto.create({
    data: {
      nombre,
      marca_id: Number(marca_id),
      proveedor_id: Number(proveedor_id),
      precio_compra: Number(precio_compra),
      pvp: Number(pvp),
      stock: stock ? Number(stock) : 0,
      fecha_vencimiento: parseCalendarDate(fecha_vencimiento),
    },
    include: { marca: true, proveedor: true }
  });
  res.status(201).json({ data });
});

export const updateProducto = catchAsync(async (req: Request, res: Response) => {
  const { nombre, marca_id, proveedor_id, precio_compra, pvp, stock, fecha_vencimiento } = req.body;

  const data = await prisma.producto.update({
    where: { id: Number(req.params.id) },
    data: {
      ...(nombre ? { nombre } : {}),
      ...(marca_id ? { marca_id: Number(marca_id) } : {}),
      ...(proveedor_id ? { proveedor_id: Number(proveedor_id) } : {}),
      ...(precio_compra !== undefined ? { precio_compra: Number(precio_compra) } : {}),
      ...(pvp !== undefined ? { pvp: Number(pvp) } : {}),
      ...(stock !== undefined ? { stock: Number(stock) } : {}),
      ...(fecha_vencimiento !== undefined ? { fecha_vencimiento: parseCalendarDate(fecha_vencimiento) } : {}),
    },
    include: { marca: true, proveedor: true }
  });
  res.json({ data });
});

export const deleteProducto = productoCrud.remove;
