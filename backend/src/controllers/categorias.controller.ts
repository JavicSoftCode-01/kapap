import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const categoriaCrud = crudFactory(prisma.categoria);

export const getCategorias = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.categoria.findMany({
    where: { eliminado: false },
    include: {
      _count: {
        select: { productos: { where: { eliminado: false } } }
      }
    },
    orderBy: { nombre: 'asc' }
  });
  res.json({ data });
});

export const getCategoriaById = categoriaCrud.getById;
export const createCategoria = categoriaCrud.create;
export const updateCategoria = categoriaCrud.update;
export const deleteCategoria = categoriaCrud.remove;
