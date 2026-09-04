import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';
import { normalizeAndValidatePhone } from '../utils/phoneValidator';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';

const empleadoCrud = crudFactory(prisma.empleado);

// Listar empleados activos con soporte de paginación, búsqueda y estadísticas globales
export const getEmpleados = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || (req.query.page ? 10 : 0);
  const search = ((req.query.search as string) || '').trim();
  const tipoPago = ((req.query.tipo_pago as string) || '').trim();

  const where: any = { eliminado: false };

  if (search) {
    where.OR = [
      { nombre: { contains: search } },
      { cedula: { contains: search } },
      { cargo: { contains: search } },
    ];
  }

  if (tipoPago && tipoPago !== 'all') {
    if (tipoPago === 'hora') {
      where.tipo_pago = { contains: 'hora' };
    } else if (tipoPago === 'fijo') {
      where.NOT = { tipo_pago: { contains: 'hora' } };
    }
  }

  const [data, total] = await Promise.all([
    prisma.empleado.findMany({
      where,
      orderBy: { fecha_actualizacion: 'desc' },
      ...(limit > 0 ? { skip: (page - 1) * limit, take: limit } : {}),
    }),
    prisma.empleado.count({ where }),
  ]);

  // KPIs globales
  const [totalAll, totalHora] = await Promise.all([
    prisma.empleado.count({ where: { eliminado: false } }),
    prisma.empleado.count({ where: { eliminado: false, tipo_pago: { contains: 'hora' } } }),
  ]);
  const totalFijo = totalAll - totalHora;

  res.json({
    data,
    total,
    page,
    limit: limit > 0 ? limit : total,
    totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
    stats: {
      total: totalAll,
      fijo: totalFijo,
      hora: totalHora,
    },
  });
});

export const getEmpleadoById = empleadoCrud.getById;

export const createEmpleado = catchAsync(async (req: Request, res: Response) => {
  const { nombre, cedula, telefono, cargo, tipo_pago, salario_base } = req.body;
  if (!nombre || !cedula || !cargo || !tipo_pago || salario_base === undefined) {
    return res.status(400).json({ error: 'Nombre, cédula, cargo, modalidad de pago y salario son obligatorios.' });
  }

  if (!validateNombreCompleto(nombre)) {
    return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).' });
  }

  if (!validateCedulaEcuador(cedula)) {
    return res.status(400).json({ error: 'Cédula inválida, solo se acepta cédula ecuatoriana.' });
  }

  let normalizedPhone: string | null = null;
  if (telefono) {
    const phoneValidation = normalizeAndValidatePhone(telefono);
    if (phoneValidation.error) {
      return res.status(400).json({ error: phoneValidation.error });
    }
    normalizedPhone = phoneValidation.phone;
  }

  const data = await prisma.empleado.create({
    data: {
      nombre: nombre.trim(),
      cedula: cedula.trim(),
      telefono: normalizedPhone,
      cargo: cargo.trim(),
      tipo_pago,
      salario_base: Number(salario_base),
    }
  });
  res.status(201).json({ data });
});

export const updateEmpleado = catchAsync(async (req: Request, res: Response) => {
  const { nombre, cedula, telefono, cargo, tipo_pago, salario_base } = req.body;

  if (nombre && !validateNombreCompleto(nombre)) {
    return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).' });
  }

  if (cedula && !validateCedulaEcuador(cedula)) {
    return res.status(400).json({ error: 'Cédula inválida, solo se acepta cédula ecuatoriana.' });
  }
  
  let normalizedPhone: string | null | undefined = undefined;
  if (telefono !== undefined) {
    if (telefono) {
      const phoneValidation = normalizeAndValidatePhone(telefono);
      if (phoneValidation.error) {
        return res.status(400).json({ error: phoneValidation.error });
      }
      normalizedPhone = phoneValidation.phone;
    } else {
      normalizedPhone = null;
    }
  }

  const data = await prisma.empleado.update({
    where: { id: Number(req.params.id) },
    data: {
      ...(nombre ? { nombre: nombre.trim() } : {}),
      ...(cedula ? { cedula: cedula.trim() } : {}),
      ...(normalizedPhone !== undefined ? { telefono: normalizedPhone } : {}),
      ...(cargo ? { cargo: cargo.trim() } : {}),
      ...(tipo_pago ? { tipo_pago } : {}),
      ...(salario_base !== undefined ? { salario_base: Number(salario_base) } : {}),
    }
  });
  res.json({ data });
});

export const deleteEmpleado = empleadoCrud.remove;

// Registrar asistencia
export const createAsistencia = catchAsync(async (req: Request, res: Response) => {
  const { hora_entrada, hora_salida, horas_trabajadas, observacion } = req.body;
  const data = await prisma.asistencia.create({
    data: {
      empleado_id: Number(req.params.id),
      hora_entrada: hora_entrada || null,
      hora_salida: hora_salida || null,
      horas_trabajadas: horas_trabajadas ? Number(horas_trabajadas) : 0,
      observacion: observacion ? observacion.trim() : null,
    }
  });
  res.status(201).json({ data });
});

// Obtener asistencias del empleado
export const getAsistencias = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.asistencia.findMany({
    where: { empleado_id: Number(req.params.id) },
    orderBy: { fecha: 'desc' }
  });
  res.json({ data });
});
