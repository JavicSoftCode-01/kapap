import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const presentacionCrud = crudFactory(prisma.presentacion);

export const getPresentaciones = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.presentacion.findMany({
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

export const getPresentacionById = presentacionCrud.getById;
export const createPresentacion = presentacionCrud.create;
export const updatePresentacion = presentacionCrud.update;
export const deletePresentacion = presentacionCrud.remove;
