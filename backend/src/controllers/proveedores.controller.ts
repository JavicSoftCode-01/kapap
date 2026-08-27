import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';
import { validateCedulaEcuador } from '../utils/validators';

const proveedorCrud = crudFactory(prisma.proveedor);

// Listar proveedores incluyendo contador de productos suministrados
export const getProveedores = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.proveedor.findMany({
    where: { eliminado: false },
    include: {
      _count: {
        select: { productos: { where: { eliminado: false } } }
      }
    },
    orderBy: { fecha_creacion: 'desc' }
  });
  res.json({ data });
});

export const getProveedorById = proveedorCrud.getById;

export const createProveedor = catchAsync(async (req: Request, res: Response) => {
  const { ruc_cedula } = req.body;
  if (ruc_cedula && ruc_cedula.length === 10 && !validateCedulaEcuador(ruc_cedula)) {
    return res.status(400).json({ error: 'Cédula inválida, solo se acepta cédula ecuatoriana.' });
  }
  
  const data = await prisma.proveedor.create({ data: req.body });
  res.status(201).json({ data });
});

export const updateProveedor = catchAsync(async (req: Request, res: Response) => {
  const { ruc_cedula } = req.body;
  if (ruc_cedula && ruc_cedula.length === 10 && !validateCedulaEcuador(ruc_cedula)) {
    return res.status(400).json({ error: 'Cédula inválida, solo se acepta cédula ecuatoriana.' });
  }
  const data = await prisma.proveedor.update({
    where: { id: Number(req.params.id) },
    data: req.body
  });
  res.json({ data });
});

export const deleteProveedor = proveedorCrud.remove;
