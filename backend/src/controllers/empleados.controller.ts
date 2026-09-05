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
    } else if (lower === 'dia' || lower === 'día' || lower.startsWith('diar') || lower.startsWith('dia') || lower.startsWith('día')) {
      baseWhere.OR = [
        { tipo_pago: { contains: 'dia' } },
        { tipo_pago: { contains: 'día' } },
        { tipo_pago: { contains: 'diar' } },
      ];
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
    } else if (lower.startsWith('dia') || lower.startsWith('día') || lower.startsWith('diar') || lower.includes('diario') || lower.includes('diaria')) {
      categoryKey = 'Día';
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
  const temporalOrder = ['Por Hora', 'Día', 'Diario', 'Semanal', 'Quincenal', 'Mensual'];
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
  const { nombre, cedula, telefono, cargo, tipo_pago, salario_base, fecha_inicio_labores, horario_laboral } = req.body;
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

  const inicioLaboresDate = fecha_inicio_labores
    ? new Date(`${String(fecha_inicio_labores).split('T')[0]}T12:00:00Z`)
    : new Date();

  const data = await prisma.empleado.create({
    data: {
      nombre: nombre.trim(),
      cedula: cedula.trim(),
      telefono: normalizedPhone,
      cargo: cargo.trim(),
      tipo_pago,
      salario_base: Number(salario_base),
      fecha_inicio_labores: inicioLaboresDate,
      horario_laboral: horario_laboral ? String(horario_laboral).trim() : null,
    }
  });
  res.status(201).json({ data });
});

export const updateEmpleado = catchAsync(async (req: Request, res: Response) => {
  const empleadoId = Number(req.params.id);
  const { nombre, cedula, telefono, cargo, tipo_pago, salario_base, estado, fecha_inicio_labores, horario_laboral } = req.body;

  const empleado = await prisma.empleado.findUnique({ where: { id: empleadoId } });
  if (!empleado) {
    return res.status(404).json({ error: 'Empleado no encontrado' });
  }

  // Protección al trabajador: Validación al intentar inactivar (estado: false)
  if (estado !== undefined && estado === false && empleado.estado !== false) {
    // 1. Validar si tiene saldos pendientes por cobrar
    const pagosPendientes = await prisma.pagoEmpleado.findMany({
      where: {
        empleado_id: empleadoId,
        estado: { in: ['PENDIENTE', 'PARCIAL'] },
        saldo_pendiente: { gt: 0 }
      }
    });

    if (pagosPendientes.length > 0) {
      const totalDeuda = pagosPendientes.reduce((acc, p) => acc + Number(p.saldo_pendiente), 0);
      return res.status(400).json({
        error: `Protección al trabajador: No es posible inactivar a ${empleado.nombre} porque tiene un saldo pendiente por cobrar de $${totalDeuda.toFixed(2)} en nómina. Debe liquidar o saldar sus haberes antes de suspender su estado.`
      });
    }

    // 2. Validar si tiene asistencias o jornadas en curso sin liquidar
    const ultimoPago = await prisma.pagoEmpleado.findFirst({
      where: { empleado_id: empleadoId },
      orderBy: { fecha_fin: 'desc' }
    });

    const asistenciasPendientes = await prisma.asistencia.findMany({
      where: {
        empleado_id: empleadoId,
        ...(ultimoPago?.fecha_fin ? { fecha: { gt: ultimoPago.fecha_fin } } : {})
      }
    });

    if (asistenciasPendientes.length > 0) {
      return res.status(400).json({
        error: `Protección al trabajador: No es posible inactivar a ${empleado.nombre} porque tiene ${asistenciasPendientes.length} jornada(s) o asistencia(s) en curso que aún no han sido liquidadas. Debe generar y cancelar el pago correspondiente antes de inactivar.`
      });
    }

    // 3. Validar si tiene un ciclo laboral activo o haberes en curso sin liquidar/pagar
    const isPorHora = String(empleado.tipo_pago || '').toLowerCase().includes('hora');

    if (!isPorHora) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (!ultimoPago) {
        return res.status(400).json({
          error: `Protección al trabajador: No es posible inactivar a ${empleado.nombre} porque tiene un ciclo laboral activo (${empleado.tipo_pago}) que aún no ha sido liquidado ni pagado. Debe liquidar sus haberes antes de suspender su estado.`
        });
      } else {
        const lastFinDate = new Date(ultimoPago.fecha_fin);
        lastFinDate.setHours(0, 0, 0, 0);

        if (today > lastFinDate) {
          return res.status(400).json({
            error: `Protección al trabajador: No es posible inactivar a ${empleado.nombre} porque tiene un nuevo ciclo laboral en curso posterior al ${lastFinDate.toLocaleDateString('es-ES')} que aún no ha sido liquidado. Debe liquidar sus haberes antes de suspender su estado.`
          });
        }
      }
    }
  }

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
    where: { id: empleadoId },
    data: {
      ...(nombre ? { nombre: nombre.trim() } : {}),
      ...(cedula ? { cedula: cedula.trim() } : {}),
      ...(normalizedPhone !== undefined ? { telefono: normalizedPhone } : {}),
      ...(cargo ? { cargo: cargo.trim() } : {}),
      ...(tipo_pago ? { tipo_pago } : {}),
      ...(salario_base !== undefined ? { salario_base: Number(salario_base) } : {}),
      ...(estado !== undefined ? { estado: Boolean(estado) } : {}),
      ...(fecha_inicio_labores !== undefined ? { fecha_inicio_labores: new Date(`${String(fecha_inicio_labores).split('T')[0]}T12:00:00Z`) } : {}),
      ...(horario_laboral !== undefined ? { horario_laboral: horario_laboral ? String(horario_laboral).trim() : null } : {}),
    }
  });
  res.json({ data });
});

export const deleteEmpleado = catchAsync(async (req: Request, res: Response) => {
  const empleadoId = Number(req.params.id);
  const empleado = await prisma.empleado.findUnique({ where: { id: empleadoId } });
  if (!empleado) {
    return res.status(404).json({ error: 'Empleado no encontrado' });
  }

  // 1. Validar si tiene saldos pendientes por cobrar
  const pagosPendientes = await prisma.pagoEmpleado.findMany({
    where: {
      empleado_id: empleadoId,
      estado: { in: ['PENDIENTE', 'PARCIAL'] },
      saldo_pendiente: { gt: 0 }
    }
  });

  if (pagosPendientes.length > 0) {
    const totalDeuda = pagosPendientes.reduce((acc, p) => acc + Number(p.saldo_pendiente), 0);
    return res.status(400).json({
      error: `Protección al trabajador: No es posible eliminar a ${empleado.nombre} porque tiene saldos pendientes por cobrar de $${totalDeuda.toFixed(2)}. Debe saldar la totalidad de haberes pendientes antes de proceder.`
    });
  }

  // 2. Validar si tiene asistencias o jornadas en curso sin liquidar
  const ultimoPago = await prisma.pagoEmpleado.findFirst({
    where: { empleado_id: empleadoId },
    orderBy: { fecha_fin: 'desc' }
  });

  const asistenciasPendientes = await prisma.asistencia.findMany({
    where: {
      empleado_id: empleadoId,
      ...(ultimoPago?.fecha_fin ? { fecha: { gt: ultimoPago.fecha_fin } } : {})
    }
  });

  if (asistenciasPendientes.length > 0) {
    return res.status(400).json({
      error: `Protección al trabajador: No es posible eliminar a ${empleado.nombre} porque tiene ${asistenciasPendientes.length} jornada(s) o asistencia(s) en curso sin liquidar. Debe procesar y cancelar la nómina correspondiente antes de eliminar su registro.`
    });
  }

  // 3. Ejecutar soft-delete
  await prisma.empleado.update({
    where: { id: empleadoId },
    data: {
      eliminado: true,
      estado: false
    }
  });

  res.json({ message: `Empleado "${empleado.nombre}" eliminado correctamente`, data: empleado });
});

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
