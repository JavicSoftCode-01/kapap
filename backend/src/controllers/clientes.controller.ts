import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { crudFactory } from '../utils/crudFactory';
import prisma from '../db';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';

const clienteCrud = crudFactory(prisma.cliente);

export const getClientes = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.cliente.findMany({
    where: { eliminado: false },
    include: {
      membresias: {
        where: { eliminado: false },
        include: {
          plan: {
            include: { servicio: true }
          },
          horario: true
        },
        orderBy: { fecha_creacion: 'desc' }
      },
      _count: {
        select: { ventas: { where: { eliminado: false } } }
      }
    },
    orderBy: { fecha_creacion: 'desc' }
  });
  res.json({ data });
});

export const getClienteById = clienteCrud.getById;

export const createCliente = catchAsync(async (req: Request, res: Response) => {
  const { nombre, cedula, telefono } = req.body;
  if (!nombre || !cedula || !telefono) {
    return res.status(400).json({ error: 'Nombre, cédula y teléfono son campos obligatorios.' });
  }
  if (!validateNombreCompleto(nombre)) {
    return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).' });
  }
  if (!validateCedulaEcuador(cedula)) {
    return res.status(400).json({ error: 'Cédula inválida, solo se acepta cédula ecuatoriana.' });
  }
  const data = await prisma.cliente.create({
    data: {
      nombre: nombre.trim(),
      cedula: cedula.trim(),
      telefono: telefono.trim(),
    },
    include: {
      membresias: {
        include: { plan: { include: { servicio: true } }, horario: true }
      }
    }
  });
  res.status(201).json({ data });
});

export const updateCliente = catchAsync(async (req: Request, res: Response) => {
  const { nombre, cedula, telefono } = req.body;
  if (nombre && !validateNombreCompleto(nombre)) {
    return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).' });
  }
  if (cedula && !validateCedulaEcuador(cedula)) {
    return res.status(400).json({ error: 'Cédula inválida, solo se acepta cédula ecuatoriana.' });
  }
  const data = await prisma.cliente.update({
    where: { id: Number(req.params.id) },
    data: {
      ...(nombre ? { nombre: nombre.trim() } : {}),
      ...(cedula ? { cedula: cedula.trim() } : {}),
      ...(telefono ? { telefono: telefono.trim() } : {}),
    },
    include: {
      membresias: {
        include: { plan: { include: { servicio: true } }, horario: true }
      }
    }
  });
  res.json({ data });
});

export const deleteCliente = clienteCrud.remove;

import { parseCalendarDate } from '../utils/dateUtils';

export const assignMembresia = catchAsync(async (req: Request, res: Response) => {
  const { plan_id, horario_id, fecha_inicio, meses_duracion } = req.body;
  const cliente_id = Number(req.params.id);

  if (!plan_id) {
    return res.status(400).json({ error: 'Debes seleccionar un plan de membresía.' });
  }

  const start = parseCalendarDate(fecha_inicio) || new Date();
  const end = new Date(start);
  const duracionMeses = Number(meses_duracion) || 1;
  end.setMonth(end.getMonth() + duracionMeses);

  const data = await prisma.membresia.create({
    data: {
      cliente_id,
      plan_id: Number(plan_id),
      horario_id: horario_id ? Number(horario_id) : null,
      fecha_inicio: start,
      fecha_fin: end,
      estado: 'ACTIVA',
    },
    include: {
      plan: { include: { servicio: true } },
      horario: true,
    }
  });
  res.status(201).json({ data });
});

export const updateMembresiaStatus = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.membresia.update({
    where: { id: Number(req.params.membresiaId) },
    data: { estado: req.body.estado },
    include: { plan: { include: { servicio: true } }, horario: true }
  });
  res.json({ data });
});
