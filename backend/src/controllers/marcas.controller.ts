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
        select: { id: true, nombre: true, stock: true, precio_1: true },
        take: 10
      }
    },
    orderBy: { fecha_creacion: 'desc' }
  });
  res.json({ data });
});

export const getMarcaById = marcaCrud.getById;

export const createMarca = catchAsync(async (req: Request, res: Response) => {
  const { nombre, descripcion } = req.body;
  const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';

  if (!cleanNombre || cleanNombre.length < 3 || cleanNombre.length > 40) {
    return res.status(400).json({ error: 'El nombre de la marca debe tener entre 3 y 40 caracteres.' });
  }

  if (descripcion && typeof descripcion === 'string' && descripcion.trim().length > 150) {
    return res.status(400).json({ error: 'La descripción no puede superar los 150 caracteres.' });
  }

  const existing = await prisma.marca.findFirst({
    where: { nombre: { equals: cleanNombre }, eliminado: false },
  });

  if (existing) {
    return res.status(400).json({ error: `Ya existe una marca registrada con el nombre "${cleanNombre}".` });
  }

  const data = await prisma.marca.create({
    data: {
      nombre: cleanNombre,
      descripcion: descripcion && typeof descripcion === 'string' ? descripcion.trim() : null,
      estado: req.body.estado !== undefined ? Boolean(req.body.estado) : true,
    },
  });

  res.status(201).json({ data });
});

export const updateMarca = catchAsync(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { nombre, descripcion, estado } = req.body;

  const currentMarca = await prisma.marca.findUnique({ where: { id } });
  if (!currentMarca) {
    return res.status(404).json({ error: 'Marca no encontrada.' });
  }

  const dataToUpdate: any = {};

  if (nombre !== undefined) {
    const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';
    if (!cleanNombre || cleanNombre.length < 3 || cleanNombre.length > 40) {
      return res.status(400).json({ error: 'El nombre de la marca debe tener entre 3 y 40 caracteres.' });
    }

    const existing = await prisma.marca.findFirst({
      where: {
        nombre: { equals: cleanNombre },
        id: { not: id },
        eliminado: false,
      },
    });

    if (existing) {
      return res.status(400).json({ error: `Ya existe otra marca registrada con el nombre "${cleanNombre}".` });
    }

    dataToUpdate.nombre = cleanNombre;
  }

  if (descripcion !== undefined) {
    if (descripcion && typeof descripcion === 'string' && descripcion.trim().length > 150) {
      return res.status(400).json({ error: 'La descripción no puede superar los 150 caracteres.' });
    }
    dataToUpdate.descripcion = descripcion && typeof descripcion === 'string' ? descripcion.trim() : null;
  }

  if (estado !== undefined) {
    dataToUpdate.estado = Boolean(estado);
  }

  const data = await prisma.marca.update({
    where: { id },
    data: dataToUpdate,
  });

  res.json({ data });
});

export const deleteMarca = marcaCrud.remove;
