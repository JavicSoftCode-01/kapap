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
      },
      productos: {
        where: { eliminado: false },
        select: { id: true, nombre: true, stock: true, precio_1: true },
        take: 10
      }
    },
    orderBy: { nombre: 'asc' }
  });
  res.json({ data });
});

export const getPresentacionById = presentacionCrud.getById;

export const createPresentacion = catchAsync(async (req: Request, res: Response) => {
  const { nombre, descripcion } = req.body;
  const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';

  if (!cleanNombre) {
    return res.status(400).json({ error: 'El nombre o formato de la presentación es obligatorio.' });
  }

  if (descripcion && typeof descripcion === 'string' && descripcion.trim().length > 150) {
    return res.status(400).json({ error: 'La descripción no puede superar los 150 caracteres.' });
  }

  // Verificación case-insensitive e ignorando espacios extra
  const targetLower = cleanNombre.toLowerCase();
  const allActives = await prisma.presentacion.findMany({
    where: { eliminado: false },
    select: { id: true, nombre: true }
  });

  const duplicate = allActives.find((p) => p.nombre.trim().toLowerCase() === targetLower);
  if (duplicate) {
    return res.status(409).json({ error: 'Esta presentación ya se encuentra registrada.' });
  }

  const data = await prisma.presentacion.create({
    data: {
      nombre: cleanNombre,
      descripcion: descripcion && typeof descripcion === 'string' ? descripcion.trim() : null,
      estado: req.body.estado !== undefined ? Boolean(req.body.estado) : true,
    },
  });

  res.status(201).json({ data });
});

export const updatePresentacion = catchAsync(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { nombre, descripcion, estado } = req.body;

  const currentPres = await prisma.presentacion.findUnique({ where: { id } });
  if (!currentPres) {
    return res.status(404).json({ error: 'Presentación no encontrada.' });
  }

  const dataToUpdate: any = {};

  if (nombre !== undefined) {
    const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';
    if (!cleanNombre) {
      return res.status(400).json({ error: 'El nombre de la presentación no puede estar vacío.' });
    }

    const targetLower = cleanNombre.toLowerCase();
    const otherActives = await prisma.presentacion.findMany({
      where: {
        id: { not: id },
        eliminado: false,
      },
      select: { id: true, nombre: true }
    });

    const duplicate = otherActives.find((p) => p.nombre.trim().toLowerCase() === targetLower);
    if (duplicate) {
      return res.status(409).json({ error: 'Esta presentación ya se encuentra registrada.' });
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

  const data = await prisma.presentacion.update({
    where: { id },
    data: dataToUpdate,
  });

  res.json({ data });
});

export const deletePresentacion = presentacionCrud.remove;
