import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const marcaCrud = crudFactory(prisma.marca);

// Listar marcas con contador de productos y lista de artículos asociados
export const getMarcas = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.marca.findMany({
    where: { eliminado: false },
    include: {
      _count: {
        select: { productos: { where: { eliminado: false } } }
      },
      productos: {
        where: { eliminado: false },
        select: { id: true, nombre: true, stock: true, precio_1: true }
      }
    },
    orderBy: { fecha_creacion: 'desc' }
  });
  res.json({ data });
});

export const getMarcaById = marcaCrud.getById;
export const createMarca = marcaCrud.create;
export const updateMarca = marcaCrud.update;
export const deleteMarca = marcaCrud.remove;
