import { Request, Response } from 'express';
import { ProductoService } from '../services/productos.service';
import { handleApiError } from '../utils/errorHandler';
import { crudFactory } from '../utils/crudFactory';
import prisma from '../db';

const productoService = new ProductoService();
const productoCrud = crudFactory(prisma.producto);

export const getProductos = async (req: Request, res: Response) => {
  try {
    const data = await productoService.getAll();
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
};

export const getProductoById = productoCrud.getById;

export const createProducto = async (req: Request, res: Response) => {
  try {
    const data = await productoService.create(req.body);
    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

export const updateProducto = async (req: Request, res: Response) => {
  try {
    const data = await productoService.update(Number(req.params.id), req.body);
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

export const deleteProducto = productoCrud.remove;
