import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';
import { normalizeAndValidatePhone } from '../utils/phoneValidator';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';

const empleadoCrud = crudFactory(prisma.empleado);

// Listar empleados activos con soporte de paginación, búsqueda, estado y estadísticas dinámicas por modalidad
export const getEmpleados = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || (req.query.page ? 10 : 0);
  const search = ((req.query.search as string) || '').trim();
  const tipoPago = ((req.query.tipo_pago as string) || (req.query.modalidad as string) || '').trim();
  const status = ((req.query.status as string) || (req.query.estado as string) || 'all').trim().toLowerCase();

  const baseWhere: any = { eliminado: false };

  if (search) {
    baseWhere.OR = [
      { nombre: { contains: search } },
      { cedula: { contains: search } },
      { cargo: { contains: search } },
      { tipo_pago: { contains: search } },
    ];
  }

  if (tipoPago && tipoPago !== 'all') {
    const lower = tipoPago.toLowerCase();
    if (lower === 'hora' || lower === 'por hora' || lower === 'por_hora') {
      baseWhere.tipo_pago = { contains: 'hora' };
    } else if (lower.startsWith('diar')) {
      baseWhere.tipo_pago = { contains: 'diar' };
    } else if (lower.startsWith('seman')) {
      baseWhere.tipo_pago = { contains: 'seman' };
    } else if (lower.startsWith('quincen')) {
      baseWhere.tipo_pago = { contains: 'quincen' };
    } else if (lower.startsWith('mensual')) {
      baseWhere.tipo_pago = { contains: 'mensual' };
    } else {
      baseWhere.tipo_pago = { contains: tipoPago };
    }
  }

  const whereWithStatus: any = { ...baseWhere };
  if (status === 'active') {
    whereWithStatus.estado = true;
  } else if (status === 'inactive') {
    whereWithStatus.estado = false;
  }

  const [data, total, activeCount, inactiveCount, allTiposPago]: [any[], number, number, number, any] = await Promise.all([
    prisma.empleado.findMany({
      where: whereWithStatus,
      orderBy: { fecha_actualizacion: 'desc' },
      ...(limit > 0 ? { skip: (page - 1) * limit, take: limit } : {}),
    }),
    prisma.empleado.count({ where: whereWithStatus }),
    prisma.empleado.count({ where: { ...baseWhere, estado: true } }),
    prisma.empleado.count({ where: { ...baseWhere, estado: false } }),
    prisma.$queryRawUnsafe(`
      SELECT tipo_pago, COUNT(*) as count 
      FROM Empleado 
      WHERE eliminado = 0 
      GROUP BY tipo_pago
    `)
  ]);

  const totalCurrentFilter = activeCount + inactiveCount;

  // Agrupación dinámica inteligente de modalidades
  const dynamicCategories: Record<string, number> = {};
  let totalAll = 0;

  allTiposPago.forEach((row: any) => {
    const rawName = (row.tipo_pago || '').trim();
    const count = Number(row.count || 0);
    totalAll += count;

    const lower = rawName.toLowerCase();
    let categoryKey = 'Otros';

    if (lower.includes('hora')) {
      categoryKey = 'Por Hora';
    } else if (lower.startsWith('diar') || lower.includes('diario') || lower.includes('diaria')) {
      categoryKey = 'Diario';
    } else if (lower.startsWith('seman') || lower.includes('semanal')) {
      categoryKey = 'Semanal';
    } else if (lower.startsWith('quincen') || lower.includes('quincenal')) {
      categoryKey = 'Quincenal';
    } else if (lower.startsWith('mensual') || lower.includes('mensual')) {
      categoryKey = 'Mensual';
    } else {
      const firstWord = rawName.split(/\s+/)[0];
      categoryKey = firstWord ? firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase() : 'Otros';
    }

    dynamicCategories[categoryKey] = (dynamicCategories[categoryKey] || 0) + count;
  });

  // Orden jerárquico temporal estándar
  const temporalOrder = ['Por Hora', 'Diario', 'Semanal', 'Quincenal', 'Mensual'];
  const orderedCategories: Record<string, number> = {};
  
  temporalOrder.forEach((key) => {
    if (dynamicCategories[key] && dynamicCategories[key] > 0) {
      orderedCategories[key] = dynamicCategories[key];
    }
  });

  Object.keys(dynamicCategories).forEach((key) => {
    if (!temporalOrder.includes(key) && dynamicCategories[key] > 0) {
      orderedCategories[key] = dynamicCategories[key];
    }
  });

  res.json({
    data,
    total,
    page,
    limit: limit > 0 ? limit : total,
    totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
    meta: {
      total: totalCurrentFilter,
      tabStats: {
        total: totalCurrentFilter,
        active: activeCount,
        inactive: inactiveCount,
      }
    },
    stats: {
      total: totalAll,
      categorias: orderedCategories,
      tabStats: {
        total: totalCurrentFilter,
        active: activeCount,
        inactive: inactiveCount,
      }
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
  const { nombre, cedula, telefono, cargo, tipo_pago, salario_base, estado } = req.body;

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
      ...(estado !== undefined ? { estado: Boolean(estado) } : {}),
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
