// Prisma types re-evaluation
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
      include: { horarios: true },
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

const validateHorarioPorHora = (tipoPago?: string | null, horarioLaboral?: string | null): string | null => {
  if (!tipoPago || !tipoPago.toLowerCase().includes('hora')) return null;
  if (!horarioLaboral) return null;

  const h = String(horarioLaboral).trim();
  if (h.includes('/')) {
    return 'Para la modalidad Por Hora no se permite horario en turnos partidos. Debe ser una jornada continua de máximo 1 hora de trabajo.';
  }

  const parts = h.split('-');
  if (parts.length === 2) {
    const entrada = parts[0].trim();
    const salida = parts[1].trim();
    if (entrada.includes(':') && salida.includes(':')) {
      const [h1, m1] = entrada.split(':').map(Number);
      const [h2, m2] = salida.split(':').map(Number);
      const diffMin = (h2 * 60 + m2) - (h1 * 60 + m1);
      if (diffMin <= 0) {
        return `La hora de salida (${salida}) debe ser posterior a la hora de entrada (${entrada}).`;
      }
      if (diffMin > 60) {
        const horas = (diffMin / 60).toFixed(1).replace('.0', '');
        return `Para la modalidad Por Hora, el horario no puede superar 1 hora de trabajo (actualmente: ${horas} horas de ${entrada} a ${salida}). Ajusta la hora de salida a máximo 1 hora después de la entrada.`;
      }
    }
  }

  return null;
};

export const getEmpleadoById = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.empleado.findUnique({
    where: { id: Number(req.params.id) },
    include: { horarios: true }
  });
  if (!data || data.eliminado) return res.status(404).json({ error: 'Registro no encontrado' });
  res.json({ data });
});

export const createEmpleado = catchAsync(async (req: Request, res: Response) => {
  const { nombre, cedula, telefono, cargo, tipo_pago, salario_base, fecha_inicio_labores, horario_laboral, horarios } = req.body;
  if (!nombre || !cedula || !cargo || !tipo_pago || salario_base === undefined) {
    return res.status(400).json({ error: 'Nombre, cédula, cargo, modalidad de pago y salario son obligatorios.' });
  }

  const horarioErr = validateHorarioPorHora(tipo_pago, horario_laboral);
  if (horarioErr) {
    return res.status(400).json({ error: horarioErr });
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
      horarios: horarios && horarios.length > 0 ? {
        create: horarios.filter((h: any) => h.activo !== false).map((h: any) => ({
          dia_semana: Number(h.dia_semana),
          hora_entrada: h.hora_entrada,
          hora_salida: h.hora_salida
        }))
      } : undefined,
    }
  });
  res.status(201).json({ data });
});

export const updateEmpleado = catchAsync(async (req: Request, res: Response) => {
  const empleadoId = Number(req.params.id);
  const { nombre, cedula, telefono, cargo, tipo_pago, salario_base, estado, fecha_inicio_labores, horario_laboral, horarios } = req.body;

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

  const effectiveTipoPago = tipo_pago !== undefined ? tipo_pago : empleado.tipo_pago;
  const effectiveHorario = horario_laboral !== undefined ? horario_laboral : empleado.horario_laboral;
  const horarioErr = validateHorarioPorHora(effectiveTipoPago, effectiveHorario);
  if (horarioErr) {
    return res.status(400).json({ error: horarioErr });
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
      ...(horarios ? {
        horarios: {
          deleteMany: {},
          create: horarios.filter((h: any) => h.activo !== false).map((h: any) => ({
            dia_semana: Number(h.dia_semana),
            hora_entrada: h.hora_entrada,
            hora_salida: h.hora_salida
          }))
        }
      } : {}),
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

// Registrar o Actualizar asistencia diaria (UPSERT por empleado y fecha)
export const createAsistencia = catchAsync(async (req: Request, res: Response) => {
  const empleadoId = Number(req.params.id);
  const { fecha, hora_entrada, hora_salida, horas_trabajadas, observacion, detalles_horas } = req.body;
  
  const dateStr = fecha
    ? (typeof fecha === 'string' ? fecha.split('T')[0] : new Date(fecha).toISOString().split('T')[0])
    : new Date().toISOString().split('T')[0];
  const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
  const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

  // Buscar si ya existe un registro de asistencia para este empleado en esta fecha
  const existing = await prisma.asistencia.findFirst({
    where: {
      empleado_id: empleadoId,
      fecha: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
  });

  let data;
  if (existing) {
    // Si ya existe, actualizamos el registro del día consolidando las horas reales (sin duplicar filas)
    data = await prisma.asistencia.update({
      where: { id: existing.id },
      data: {
        hora_entrada: hora_entrada || existing.hora_entrada,
        hora_salida: hora_salida || existing.hora_salida,
        horas_trabajadas: horas_trabajadas !== undefined ? Number(horas_trabajadas) : existing.horas_trabajadas,
        detalles_horas: detalles_horas ? JSON.stringify(detalles_horas) : existing.detalles_horas,
        observacion: observacion !== undefined ? (observacion ? observacion.trim() : null) : existing.observacion,
      },
    });
  } else {
    // Si no existe, creamos el registro del día
    data = await prisma.asistencia.create({
      data: {
        empleado_id: empleadoId,
        fecha: startOfDay,
        hora_entrada: hora_entrada || null,
        hora_salida: hora_salida || null,
        horas_trabajadas: horas_trabajadas ? Number(horas_trabajadas) : 0,
        detalles_horas: detalles_horas ? JSON.stringify(detalles_horas) : null,
        observacion: observacion ? observacion.trim() : null,
      },
    });
  }

  res.status(201).json({ data });
});

// Calcular Nómina Proporcional
export const calcularNominaProporcional = catchAsync(async (req: Request, res: Response) => {
  const empleadoId = Number(req.params.id);
  const { fecha_inicio, fecha_fin } = req.query;

  if (!fecha_inicio || !fecha_fin) {
    return res.status(400).json({ error: 'fechas requeridas' });
  }

  const inicio = new Date(String(fecha_inicio));
  const fin = new Date(String(fecha_fin));
  fin.setHours(23, 59, 59, 999);

  const empleado = await prisma.empleado.findUnique({
    where: { id: empleadoId },
    include: { horarios: true }
  });

  if (!empleado) return res.status(404).json({ error: 'Empleado no encontrado' });

  // Horas trabajadas reales
  const asistencias = await prisma.asistencia.findMany({
    where: {
      empleado_id: empleadoId,
      fecha: { gte: inicio, lte: fin }
    }
  });

  const horasTrabajadas = asistencias.reduce((acc, curr) => acc + Number(curr.horas_trabajadas), 0);

  // Horas esperadas
  let horasEsperadas = 0;
  if (empleado.horarios && empleado.horarios.length > 0) {
    let current = new Date(inicio);
    while (current <= fin) {
      const dayOfWeek = current.getDay() === 0 ? 7 : current.getDay(); // 1-7 (Lunes-Domingo)
      const hor = empleado.horarios.find(h => h.dia_semana === dayOfWeek);
      if (hor) {
        const [h1, m1] = hor.hora_entrada.split(':').map(Number);
        const [h2, m2] = hor.hora_salida.split(':').map(Number);
        horasEsperadas += (h2 * 60 + m2 - (h1 * 60 + m1)) / 60;
      }
      current.setDate(current.getDate() + 1);
    }
  }

  let tarifaHora = 0;
  let horasFaltantes = 0;
  let horasExtras = 0;
  let descuentoFaltantes = 0;
  let bonoHorasExtras = 0;
  let montoCalculado = Number(empleado.salario_base);
  const esPorHora = String(empleado.tipo_pago || '').toUpperCase().includes('HORA');

  if (esPorHora) {
    tarifaHora = Number(empleado.salario_base);
    montoCalculado = horasTrabajadas * tarifaHora;
  } else if (horasEsperadas > 0) {
    tarifaHora = Number(empleado.salario_base) / horasEsperadas;
    if (horasTrabajadas < horasEsperadas) {
      horasFaltantes = Number((horasEsperadas - horasTrabajadas).toFixed(2));
      descuentoFaltantes = Number((horasFaltantes * tarifaHora).toFixed(2));
      montoCalculado = Math.max(0, Number((Number(empleado.salario_base) - descuentoFaltantes).toFixed(2)));
    } else if (horasTrabajadas > horasEsperadas) {
      horasExtras = Number((horasTrabajadas - horasEsperadas).toFixed(2));
      // Ley laboral Ecuador Art. 55: Recargo del 50% fijo (1.5x tarifa ordinaria)
      bonoHorasExtras = Number((horasExtras * tarifaHora * 1.5).toFixed(2));
      montoCalculado = Number((Number(empleado.salario_base) + bonoHorasExtras).toFixed(2));
    } else {
      montoCalculado = Number(Number(empleado.salario_base).toFixed(2));
    }
  }

  res.json({
    data: {
      horas_trabajadas: Number(horasTrabajadas.toFixed(2)),
      horas_esperadas: Number(horasEsperadas.toFixed(2)),
      tarifa_hora: Number(tarifaHora.toFixed(2)),
      horas_faltantes: horasFaltantes,
      horas_extras: horasExtras,
      descuento_faltantes: descuentoFaltantes,
      bono_horas_extras: bonoHorasExtras,
      salario_base: Number(empleado.salario_base),
      monto_calculado: Number(montoCalculado.toFixed(2))
    }
  });
});

// Obtener asistencias del empleado
export const getAsistencias = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.asistencia.findMany({
    where: { empleado_id: Number(req.params.id) },
    orderBy: { fecha: 'desc' }
  });
  res.json({ data });
});

// Eliminar registro de asistencia
export const deleteAsistencia = catchAsync(async (req: Request, res: Response) => {
  const asistenciaId = Number(req.params.asistenciaId);
  await prisma.asistencia.delete({
    where: { id: asistenciaId }
  });
  res.json({ message: 'Asistencia eliminada correctamente' });
});
