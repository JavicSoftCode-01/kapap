import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';

const categoriaCrud = crudFactory(prisma.categoria);

// Listar categorías con contador de productos y muestra de artículos asociados
export const getCategorias = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.categoria.findMany({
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

export const getCategoriaById = categoriaCrud.getById;

export const createCategoria = catchAsync(async (req: Request, res: Response) => {
  const { nombre, descripcion } = req.body;
  const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';

  if (!cleanNombre || cleanNombre.length < 3 || cleanNombre.length > 40) {
    return res.status(400).json({ error: 'El nombre de la categoría debe tener entre 3 y 40 caracteres.' });
  }

  if (descripcion && typeof descripcion === 'string' && descripcion.trim().length > 150) {
    return res.status(400).json({ error: 'La descripción no puede superar los 150 caracteres.' });
  }

  // Validación case-insensitive para evitar duplicados
  const targetLower = cleanNombre.toLowerCase();
  const allActives = await prisma.categoria.findMany({
    where: { eliminado: false },
    select: { id: true, nombre: true }
  });

  const duplicate = allActives.find((c) => c.nombre.trim().toLowerCase() === targetLower);
  if (duplicate) {
    return res.status(409).json({ error: `Esta categoría ya se encuentra registrada.` });
  }

  const data = await prisma.categoria.create({
    data: {
      nombre: cleanNombre,
      descripcion: descripcion && typeof descripcion === 'string' ? descripcion.trim() : null,
      estado: req.body.estado !== undefined ? Boolean(req.body.estado) : true,
    },
  });

  res.status(201).json({ data });
});

export const updateCategoria = catchAsync(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { nombre, descripcion, estado } = req.body;

  const currentCategoria = await prisma.categoria.findUnique({ where: { id } });
  if (!currentCategoria) {
    return res.status(404).json({ error: 'Categoría no encontrada.' });
  }

  const dataToUpdate: any = {};

  if (nombre !== undefined) {
    const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';
    if (!cleanNombre || cleanNombre.length < 3 || cleanNombre.length > 40) {
      return res.status(400).json({ error: 'El nombre de la categoría debe tener entre 3 y 40 caracteres.' });
    }

    const targetLower = cleanNombre.toLowerCase();
    const otherActives = await prisma.categoria.findMany({
      where: {
        id: { not: id },
        eliminado: false,
      },
      select: { id: true, nombre: true }
    });

    const duplicate = otherActives.find((c) => c.nombre.trim().toLowerCase() === targetLower);
    if (duplicate) {
      return res.status(409).json({ error: `Esta categoría ya se encuentra registrada.` });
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

  const data = await prisma.categoria.update({
    where: { id },
    data: dataToUpdate,
  });

  res.json({ data });
});

export const deleteCategoria = categoriaCrud.remove;
