import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';
import { normalizeAndValidatePhone } from '../utils/phoneValidator';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';
import { calculateFechaFinContrato } from '../utils/dateUtils';

const empleadoCrud = crudFactory(prisma.empleado);

// Listar empleados activos con soporte de paginación, búsqueda, estado y estadísticas dinámicas por modalidad
export const getEmpleados = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || (req.query.page ? 10 : 0);
  const search = ((req.query.search as string) || '').trim();
  const frecuenciaPago = ((req.query.frecuencia_pago as string) || (req.query.tipo_pago as string) || (req.query.frecuencia as string) || '').trim();
  const tipoPersonal = ((req.query.tipo_personal as string) || (req.query.tipo as string) || '').trim().toLowerCase();
  const status = ((req.query.status as string) || (req.query.estado as string) || 'all').trim().toLowerCase();

  const instructorCargoOr = [
    { cargo: { startsWith: 'Instructor', mode: 'insensitive' as const } },
    { cargo: { startsWith: 'Entrenador', mode: 'insensitive' as const } },
    { cargo: { startsWith: 'Coach', mode: 'insensitive' as const } },
    { cargo: { startsWith: 'Profesor', mode: 'insensitive' as const } },
    { cargo: { startsWith: 'Sensei', mode: 'insensitive' as const } },
  ];

  const andConditions: any[] = [];

  if (search) {
    andConditions.push({
      OR: [
        { nombre: { contains: search, mode: 'insensitive' as const } },
        { cedula: { contains: search } },
        { cargo: { contains: search, mode: 'insensitive' as const } },
        { frecuencia_pago: { contains: search, mode: 'insensitive' as const } },
      ],
    });
  }

  const freqUpper = frecuenciaPago.toUpperCase();
  if (freqUpper === 'DISCIPLINA' || tipoPersonal === 'disciplina') {
    andConditions.push({
      OR: [
        { clases_asignadas: { some: { eliminado: false, estado: true } } },
        ...instructorCargoOr,
      ],
    });
  } else if (freqUpper === 'CARGO' || tipoPersonal === 'cargo') {
    andConditions.push({
      clases_asignadas: { none: { eliminado: false, estado: true } },
      NOT: instructorCargoOr,
    });
  } else if (freqUpper && freqUpper !== 'ALL') {
    if (freqUpper === 'POR_HORA' || freqUpper === 'HORA') {
      andConditions.push({ frecuencia_pago: 'POR_HORA' });
    } else if (freqUpper === 'SEMANAL') {
      andConditions.push({ frecuencia_pago: 'SEMANAL' });
    } else if (freqUpper === 'QUINCENAL') {
      andConditions.push({ frecuencia_pago: 'QUINCENAL' });
    } else if (freqUpper === 'MENSUAL') {
      andConditions.push({ frecuencia_pago: 'MENSUAL' });
    } else {
      andConditions.push({ frecuencia_pago: { contains: frecuenciaPago } });
    }
  }

  const baseWhere: any = {
    eliminado: false,
    ...(andConditions.length > 0 ? { AND: andConditions } : {}),
  };

  const statusConditions: any[] = andConditions.length > 0 ? [...andConditions] : [];
  if (status === 'active') {
    statusConditions.push({ estado: true });
  } else if (status === 'inactive') {
    statusConditions.push({ estado: false });
  } else if (status === 'assigned') {
    statusConditions.push({ clases_asignadas: { some: { eliminado: false, estado: true } } });
  } else if (status === 'unassigned') {
    statusConditions.push({
      clases_asignadas: { none: { eliminado: false, estado: true } },
      OR: instructorCargoOr,
    });
  }

  const whereWithStatus: any = {
    eliminado: false,
    ...(statusConditions.length > 0 ? { AND: statusConditions } : {}),
  };

  const [
    data,
    total,
    activeCount,
    inactiveCount,
    assignedCount,
    unassignedCount,
    allFrecuencias,
    allCargos,
    allServicios
  ] = await Promise.all([
    prisma.empleado.findMany({
      where: whereWithStatus,
      orderBy: { fecha_actualizacion: 'desc' },
      include: {
        horarios: true,
        cargo_rel: true,
        _count: {
          select: {
            clases_asignadas: {
              where: { eliminado: false, estado: true }
            }
          }
        }
      },
      ...(limit > 0 ? { skip: (page - 1) * limit, take: limit } : {}),
    }),
    prisma.empleado.count({ where: whereWithStatus }),
    prisma.empleado.count({ where: { eliminado: false, estado: true } }),
    prisma.empleado.count({ where: { eliminado: false, estado: false } }),
    prisma.empleado.count({
      where: {
        eliminado: false,
        clases_asignadas: { some: { eliminado: false, estado: true } },
      },
    }),
    prisma.empleado.count({
      where: {
        eliminado: false,
        clases_asignadas: { none: { eliminado: false, estado: true } },
        OR: instructorCargoOr,
      },
    }),
    prisma.$queryRawUnsafe(`
      SELECT frecuencia_pago, COUNT(*)::int as count 
      FROM "Empleado" 
      WHERE eliminado = false 
      GROUP BY frecuencia_pago
    `),
    prisma.cargo.findMany({ where: { eliminado: false } }),
    prisma.servicio.findMany({ where: { eliminado: false }, select: { id: true, nombre: true } })
  ]);

  const totalAll = activeCount + inactiveCount;
  const disciplinasCount = assignedCount + unassignedCount;
  const cargosCount = Math.max(0, totalAll - disciplinasCount);

  const tabStats = {
    total: totalAll,
    active: activeCount,
    inactive: inactiveCount,
    assigned: assignedCount,
    unassigned: unassignedCount,
    disciplinas: disciplinasCount,
    cargos: cargosCount,
  };

  // Estadísticas por frecuencia de pago en orden jerárquico temporal estricto
  const categoryLabels: Record<string, string> = {
    'POR_HORA': 'Por Hora',
    'SEMANAL': 'Semanal',
    'QUINCENAL': 'Quincenal',
    'MENSUAL': 'Mensual',
  };
  const temporalOrder = ['POR_HORA', 'SEMANAL', 'QUINCENAL', 'MENSUAL'];
  const countsByKey: Record<string, number> = {};
  (allFrecuencias as any[]).forEach((row: any) => {
    const key = (row.frecuencia_pago || 'MENSUAL').trim().toUpperCase();
    const count = Number(row.count || 0);
    countsByKey[key] = (countsByKey[key] || 0) + count;
  });

  const cards: { id: string; key: string; label: string; count: number }[] = [];
  temporalOrder.forEach((k) => {
    if (countsByKey[k] && countsByKey[k] > 0) {
      cards.push({
        id: k,
        key: k,
        label: categoryLabels[k] || k,
        count: countsByKey[k]
      });
    }
  });

  // Agregar las dos tarjetas a continuación de Mensual
  cards.push({
    id: 'DISCIPLINA',
    key: 'DISCIPLINA',
    label: 'Disciplinas',
    count: disciplinasCount,
  });

  cards.push({
    id: 'CARGO',
    key: 'CARGO',
    label: 'Cargos',
    count: cargosCount,
  });

  const orderedCategories: Record<string, number> = {};
  cards.forEach(c => {
    orderedCategories[c.label] = c.count;
  });

  const cargoDescByName = new Map<string, string>();
  (allCargos as any[]).forEach((c: any) => {
    if (c.descripcion && c.nombre) {
      cargoDescByName.set(c.nombre.toLowerCase().trim(), c.descripcion);
    }
  });

  const servicioMap = new Map<number, string>();
  (allServicios as any[]).forEach((s: any) => {
    servicioMap.set(s.id, s.nombre);
  });

  const mappedData = data.map((emp) => {
    const desc = emp.cargo_rel?.descripcion 
      || (emp.cargo ? cargoDescByName.get(emp.cargo.toLowerCase().trim()) : null) 
      || null;

    const disciplinasResolved = (emp.disciplinas_ids || []).map((id: number) => ({
      id,
      nombre: servicioMap.get(id) || `Disciplina #${id}`,
    }));

    let alertaContrato = {
      estado: 'INDEFINIDO',
      dias_restantes: null as number | null,
      mensaje: 'Contrato Indefinido',
    };

    if (emp.tipo_contrato === 'PLAZO_FIJO' && emp.fecha_vencimiento_contrato) {
      const nowMs = new Date().getTime();
      const vencMs = new Date(emp.fecha_vencimiento_contrato).getTime();
      const diffDays = Math.ceil((vencMs - nowMs) / (1000 * 3600 * 24));

      if (diffDays < 0) {
        alertaContrato = {
          estado: 'VENCIDO',
          dias_restantes: diffDays,
          mensaje: `Contrato Vencido (${Math.abs(diffDays)}d)`,
        };
      } else if (diffDays <= 3) {
        alertaContrato = {
          estado: 'POR_VENCER',
          dias_restantes: diffDays,
          mensaje: diffDays === 0 ? 'Vence hoy' : `Vence en ${diffDays} día(s)`,
        };
      } else {
        alertaContrato = {
          estado: 'ACTIVO',
          dias_restantes: diffDays,
          mensaje: `Vigente (${diffDays}d)`,
        };
      }
    }

    return {
      ...emp,
      tipo_pago: emp.frecuencia_pago || (emp as any).tipo_pago || 'MENSUAL',
      clases_activas_count: emp._count?.clases_asignadas || 0,
      es_instructor: (emp._count?.clases_asignadas || 0) > 0 || (emp.disciplinas_ids || []).length > 0,
      cargo_descripcion: desc,
      disciplinas: disciplinasResolved,
      alerta_contrato: alertaContrato,
    };
  });

  res.json({
    data: mappedData,
    total,
    page,
    limit: limit > 0 ? limit : total,
    totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
    meta: {
      total,
      tabStats,
    },
    stats: {
      total: totalAll,
      categorias: orderedCategories,
      cards,
      tabStats,
    },
  });
});

/**
 * Frecuencias de pago válidas
 */
const FRECUENCIAS_VALIDAS = ['MENSUAL', 'QUINCENAL', 'SEMANAL', 'POR_HORA'] as const;
type FrecuenciaPago = typeof FRECUENCIAS_VALIDAS[number];

const validateFrecuenciaPago = (frecuencia?: string | null): string | null => {
  if (!frecuencia) return 'La frecuencia de pago es obligatoria.';
  const upper = frecuencia.trim().toUpperCase();
  if (!FRECUENCIAS_VALIDAS.includes(upper as FrecuenciaPago)) {
    return `Frecuencia de pago inválida. Valores permitidos: ${FRECUENCIAS_VALIDAS.join(', ')}.`;
  }
  return null;
};

export const getEmpleadoById = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.empleado.findUnique({
    where: { id: Number(req.params.id) },
    include: { horarios: true, cargo_rel: true }
  });
  if (!data || data.eliminado) return res.status(404).json({ error: 'Registro no encontrado' });
  let cargoDesc = data.cargo_rel?.descripcion;
  if (!cargoDesc && data.cargo) {
    const foundCargo = await prisma.cargo.findFirst({
      where: { nombre: { equals: data.cargo.trim(), mode: 'insensitive' }, eliminado: false }
    });
    cargoDesc = foundCargo?.descripcion || null;
  }
  let disciplinasResolved: Array<{ id: number; nombre: string }> = [];
  if (data.disciplinas_ids && data.disciplinas_ids.length > 0) {
    const servicios = await prisma.servicio.findMany({
      where: { id: { in: data.disciplinas_ids }, eliminado: false },
      select: { id: true, nombre: true }
    });
    disciplinasResolved = servicios;
  }
  res.json({
    data: {
      ...data,
      tipo_pago: data.frecuencia_pago || (data as any).tipo_pago || 'MENSUAL',
      cargo_descripcion: cargoDesc,
      disciplinas: disciplinasResolved,
    },
  });
});

export const createEmpleado = catchAsync(async (req: Request, res: Response) => {
  const { nombre, cedula, telefono, cargo, frecuencia_pago, tipo_pago, salario_base, fecha_inicio_labores, horario_laboral, horarios, tipo_contrato, duracion_meses, disciplinas_ids } = req.body;
  // Aceptar frecuencia_pago (nuevo) o tipo_pago (retrocompatibilidad)
  const frecuencia = (frecuencia_pago || tipo_pago || '').trim().toUpperCase();

  const cleanDisciplinasIds = Array.isArray(disciplinas_ids)
    ? disciplinas_ids.map((id: any) => Number(id)).filter((id: number) => !isNaN(id) && id > 0)
    : [];

  if (!nombre || !cedula || !cargo || !frecuencia || salario_base === undefined) {
    return res.status(400).json({ error: 'Nombre, cédula, cargo, frecuencia de pago y salario son obligatorios.' });
  }

  const frecuenciaErr = validateFrecuenciaPago(frecuencia);
  if (frecuenciaErr) {
    return res.status(400).json({ error: frecuenciaErr });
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

  const now = new Date();
  const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(now);

  if (fecha_inicio_labores) {
    const inputDateStr = String(fecha_inicio_labores).split('T')[0];
    if (inputDateStr < todayStr) {
      return res.status(400).json({
        error: `La fecha de inicio de labores (${inputDateStr}) no puede ser anterior a la fecha actual (${todayStr}).`,
      });
    }
  }

  const inicioLaboresDate = fecha_inicio_labores
    ? new Date(`${String(fecha_inicio_labores).split('T')[0]}T12:00:00Z`)
    : new Date();

  let finalHorarioLaboral = horario_laboral ? String(horario_laboral).trim() : null;
  if (!finalHorarioLaboral && horarios && Array.isArray(horarios) && horarios.length > 0) {
    const activeBlocks = horarios.filter((h: any) => h.activo !== false && h.hora_entrada && h.hora_salida);
    const turnosSet = new Set<string>();
    activeBlocks.forEach((h: any) => turnosSet.add(`${h.hora_entrada} - ${h.hora_salida}`));
    finalHorarioLaboral = Array.from(turnosSet).sort().join(' / ') || null;
  }

  // Comprobar si ya existe un empleado con esta cédula
  const existingByCedula = await prisma.empleado.findUnique({
    where: { cedula: cedula.trim() },
    include: { horarios: true }
  });

  if (existingByCedula) {
    if (!existingByCedula.eliminado) {
      return res.status(400).json({
        error: `Ya existe un personal activo registrado con la cédula ${cedula.trim()}.`
      });
    }

    // Reincorporación transparente de personal previamente desvinculado (Re-hire)
    await prisma.horarioEmpleado.deleteMany({
      where: { empleado_id: existingByCedula.id }
    });

    const reactivated = await prisma.empleado.update({
      where: { id: existingByCedula.id },
      data: {
        nombre: nombre.trim(),
        telefono: normalizedPhone,
        cargo: cargo.trim(),
        frecuencia_pago: frecuencia,
        salario_base: Number(salario_base),
        estado: true,
        eliminado: false,
        fecha_inicio_labores: inicioLaboresDate,
        fecha_cese: null,
        motivo_cese: null,
        horario_laboral: finalHorarioLaboral,
        disciplinas_ids: cleanDisciplinasIds,
        horarios: horarios && horarios.length > 0 ? {
          create: horarios.filter((h: any) => h.activo !== false).map((h: any) => ({
            dia_semana: Number(h.dia_semana),
            hora_entrada: h.hora_entrada,
            hora_salida: h.hora_salida
          }))
        } : undefined,
      },
      include: { horarios: true }
    });

    return res.status(201).json({
      data: {
        ...reactivated,
        tipo_pago: reactivated.frecuencia_pago || (reactivated as any).tipo_pago || 'MENSUAL',
      },
      message: 'Personal reincorporado exitosamente en catálogo.',
    });
  }

  const tipoContrato = (tipo_contrato || 'INDEFINIDO').trim().toUpperCase();
  const duracionMesesNum = tipoContrato === 'PLAZO_FIJO' && duracion_meses ? Math.max(1, Number(duracion_meses)) : null;
  const fechaVencimiento = tipoContrato === 'PLAZO_FIJO' && duracionMesesNum
    ? calculateFechaFinContrato(inicioLaboresDate, duracionMesesNum)
    : null;

  const data = await prisma.empleado.create({
    data: {
      nombre: nombre.trim(),
      cedula: cedula.trim(),
      telefono: normalizedPhone,
      cargo: cargo.trim(),
      frecuencia_pago: frecuencia,
      salario_base: Number(salario_base),
      tipo_contrato: tipoContrato,
      duracion_meses: duracionMesesNum,
      fecha_vencimiento_contrato: fechaVencimiento,
      fecha_inicio_labores: inicioLaboresDate,
      horario_laboral: finalHorarioLaboral,
      disciplinas_ids: cleanDisciplinasIds,
      horarios: horarios && horarios.length > 0 ? {
        create: horarios.filter((h: any) => h.activo !== false).map((h: any) => ({
          dia_semana: Number(h.dia_semana),
          hora_entrada: h.hora_entrada,
          hora_salida: h.hora_salida
        }))
      } : undefined,
    },
    include: { horarios: true }
  });
  res.status(201).json({
    data: {
      ...data,
      tipo_pago: data.frecuencia_pago || (data as any).tipo_pago || 'MENSUAL',
    },
  });
});

export const updateEmpleado = catchAsync(async (req: Request, res: Response) => {
  const empleadoId = Number(req.params.id);
  const { nombre, cedula, telefono, cargo, frecuencia_pago, tipo_pago, salario_base, estado, fecha_inicio_labores, horario_laboral, horarios } = req.body;
  // Aceptar frecuencia_pago (nuevo) o tipo_pago (retrocompatibilidad)
  const frecuencia = frecuencia_pago !== undefined ? String(frecuencia_pago).trim().toUpperCase()
    : tipo_pago !== undefined ? String(tipo_pago).trim().toUpperCase()
    : undefined;

  const empleado = await prisma.empleado.findUnique({ where: { id: empleadoId } });
  if (!empleado) {
    return res.status(404).json({ error: 'Empleado no encontrado' });
  }

  // Protección al trabajador: Validación al intentar inactivar (estado: false)
  let fechaCeseUpdate: Date | null | undefined = undefined;
  let motivoCeseUpdate: string | null | undefined = undefined;

  if (estado !== undefined) {
    if (estado === false && empleado.estado !== false) {
      // 1. Validar si tiene comprobantes con saldo pendiente por cobrar en nómina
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
          error: `Protección al trabajador: No es posible inactivar a ${empleado.nombre} porque tiene un comprobante de nómina con saldo pendiente por cobrar de $${totalDeuda.toFixed(2)}. Debe saldar o cancelar dicho pago antes de suspender su estado.`
        });
      }

      // 2. Validar si es instructor con clases activas en servicios
      const clasesActivas = await prisma.horario.findMany({
        where: {
          instructor_id: empleadoId,
          eliminado: false,
          estado: true,
        },
        include: {
          servicio: { select: { nombre: true } },
          membresias: {
            where: { estado: { in: ['ACTIVO', 'ACTIVA'] }, eliminado: false },
          },
        }
      });

      if (clasesActivas.length > 0 && !req.body.confirm_clases_afectadas) {
        const disciplinas = Array.from(new Set(clasesActivas.map(c => c.servicio.nombre))).join(', ');
        const totalAlumnos = clasesActivas.reduce((acc, c) => acc + c.membresias.length, 0);
        return res.status(409).json({
          requires_confirmation: true,
          tipo: 'CLASES_ACTIVAS',
          clases_count: clasesActivas.length,
          alumnos_count: totalAlumnos,
          disciplinas,
          error: `El instructor ${empleado.nombre} tiene ${clasesActivas.length} horario(s) activo(s) en las disciplinas: ${disciplinas} con ${totalAlumnos} alumno(s) inscritos. Al suspenderlo, estas clases quedarán sin instructor disponible para el POS y los alumnos requerirán traspaso a otro horario o reembolso en caja. ¿Deseas confirmar la suspensión de todas formas?`
        });
      }

      fechaCeseUpdate = req.body.fecha_cese ? new Date(req.body.fecha_cese) : new Date();
      motivoCeseUpdate = req.body.motivo_suspension || req.body.motivo || req.body.observacion_suspension || 'SUSPENSION_LABORAL';
    } else if (estado === true && empleado.estado === false) {
      // Reactivación de labores
      fechaCeseUpdate = null;
      motivoCeseUpdate = null;
    }
  }

  if (nombre && !validateNombreCompleto(nombre)) {
    return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).' });
  }

  if (cedula && !validateCedulaEcuador(cedula)) {
    return res.status(400).json({ error: 'Cédula inválida, solo se acepta cédula ecuatoriana.' });
  }

  if (cedula && cedula.trim() !== empleado.cedula) {
    const existingWithCedula = await prisma.empleado.findUnique({
      where: { cedula: cedula.trim() }
    });
    if (existingWithCedula && existingWithCedula.id !== empleadoId) {
      return res.status(400).json({
        error: `El número de cédula ${cedula.trim()} ya pertenece a otro registro de personal en el sistema.`
      });
    }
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

  if (frecuencia) {
    const frecuenciaErr = validateFrecuenciaPago(frecuencia);
    if (frecuenciaErr) {
      return res.status(400).json({ error: frecuenciaErr });
    }
  }

  if (fecha_inicio_labores !== undefined && fecha_inicio_labores !== null) {
    const inputDateStr = String(fecha_inicio_labores).split('T')[0];
    const prevDateStr = empleado.fecha_inicio_labores
      ? new Date(empleado.fecha_inicio_labores).toISOString().split('T')[0]
      : null;

    // Si se modifica la fecha respecto a la histórica original, no permitir fechas pasadas a hoy
    if (inputDateStr !== prevDateStr) {
      const now = new Date();
      const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(now);
      if (inputDateStr < todayStr) {
        return res.status(400).json({
          error: `La nueva fecha de inicio de labores (${inputDateStr}) no puede ser anterior a la fecha actual (${todayStr}).`,
        });
      }
    }
  }

  let finalHorarioLaboralUpdate = horario_laboral !== undefined ? (horario_laboral ? String(horario_laboral).trim() : null) : undefined;
  if (finalHorarioLaboralUpdate === undefined && horarios && Array.isArray(horarios)) {
    const activeBlocks = horarios.filter((h: any) => h.activo !== false && h.hora_entrada && h.hora_salida);
    const turnosSet = new Set<string>();
    activeBlocks.forEach((h: any) => turnosSet.add(`${h.hora_entrada} - ${h.hora_salida}`));
    finalHorarioLaboralUpdate = Array.from(turnosSet).sort().join(' / ') || null;
  }

  const data = await prisma.empleado.update({
    where: { id: empleadoId },
    data: {
      ...(nombre ? { nombre: nombre.trim() } : {}),
      ...(cedula ? { cedula: cedula.trim() } : {}),
      ...(normalizedPhone !== undefined ? { telefono: normalizedPhone } : {}),
      ...(cargo ? { cargo: cargo.trim() } : {}),
      ...(frecuencia ? { frecuencia_pago: frecuencia } : {}),
      ...(salario_base !== undefined ? { salario_base: Number(salario_base) } : {}),
      ...(estado !== undefined ? { estado: Boolean(estado) } : {}),
      ...(fechaCeseUpdate !== undefined ? { fecha_cese: fechaCeseUpdate } : {}),
      ...(motivoCeseUpdate !== undefined ? { motivo_cese: motivoCeseUpdate } : {}),
      ...(fecha_inicio_labores !== undefined ? { fecha_inicio_labores: new Date(`${String(fecha_inicio_labores).split('T')[0]}T12:00:00Z`) } : {}),
      ...(finalHorarioLaboralUpdate !== undefined ? { horario_laboral: finalHorarioLaboralUpdate } : {}),
      ...(req.body.disciplinas_ids !== undefined ? {
        disciplinas_ids: Array.isArray(req.body.disciplinas_ids)
          ? req.body.disciplinas_ids.map((id: any) => Number(id)).filter((id: number) => !isNaN(id) && id > 0)
          : []
      } : {}),
      ...(req.body.tipo_contrato !== undefined ? {
        tipo_contrato: String(req.body.tipo_contrato).trim().toUpperCase(),
        duracion_meses: String(req.body.tipo_contrato).trim().toUpperCase() === 'PLAZO_FIJO' ? Math.max(1, Number(req.body.duracion_meses || 1)) : null,
        fecha_vencimiento_contrato: String(req.body.tipo_contrato).trim().toUpperCase() === 'PLAZO_FIJO'
          ? calculateFechaFinContrato(
              fecha_inicio_labores ? new Date(fecha_inicio_labores) : empleado.fecha_inicio_labores,
              Math.max(1, Number(req.body.duracion_meses || 1))
            )
          : null,
      } : {}),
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
    },
    include: { horarios: true }
  });
  res.json({
    data: {
      ...data,
      tipo_pago: data.frecuencia_pago || (data as any).tipo_pago || 'MENSUAL',
    },
  });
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

  // 2. Validar si tiene saldos pendientes formalmente registrados en nómina

  // 4. Validar si es instructor con clases activas asignadas
  const clasesActivas = await prisma.horario.findMany({
    where: {
      instructor_id: empleadoId,
      eliminado: false,
      estado: true
    },
    include: { servicio: { select: { nombre: true } } }
  });
  if (clasesActivas.length > 0) {
    const disciplinas = Array.from(new Set(clasesActivas.map(c => c.servicio.nombre))).join(', ');
    return res.status(400).json({
      error: `No es posible eliminar al instructor ${empleado.nombre} porque tiene ${clasesActivas.length} horario(s) activo(s) en las disciplinas: ${disciplinas}. Debe reasignar o desvincular sus clases antes de eliminar su registro.`
    });
  }

  // 5. Comprobar historial contable/operativo (asistencias o nóminas)
  const empCounts = await prisma.empleado.findUnique({
    where: { id: empleadoId },
    select: {
      _count: {
        select: {
          asistencias: true,
          pagos: true,
        }
      }
    }
  });

  const totalHistorial = (empCounts?._count.asistencias || 0) + (empCounts?._count.pagos || 0);

  if (totalHistorial === 0) {
    // Hard Delete: Registro sin historial (prueba / error de registro) -> Eliminación física completa
    await prisma.horarioEmpleado.deleteMany({ where: { empleado_id: empleadoId } });
    await prisma.empleado.delete({ where: { id: empleadoId } });
    return res.json({ message: `Empleado "${empleado.nombre}" eliminado definitivamente del sistema`, data: empleado });
  }

  // Soft Delete: Registro con historial contable previo -> Preservar auditoría
  const now = new Date();
  await prisma.empleado.update({
    where: { id: empleadoId },
    data: {
      eliminado: true,
      estado: false,
      fecha_cese: now,
      motivo_cese: 'Desvinculación del catálogo de personal',
    }
  });

  res.json({ message: `Empleado "${empleado.nombre}" desvinculado correctamente`, data: empleado });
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

  const inicioParts = String(fecha_inicio).split('T')[0].split('-').map(Number);
  const finParts = String(fecha_fin).split('T')[0].split('-').map(Number);
  const inicio = new Date(inicioParts[0], inicioParts[1] - 1, inicioParts[2], 0, 0, 0);
  const fin = new Date(finParts[0], finParts[1] - 1, finParts[2], 23, 59, 59, 999);

  const empleado = await prisma.empleado.findUnique({
    where: { id: empleadoId },
    include: { horarios: true }
  });

  if (!empleado) return res.status(404).json({ error: 'Empleado no encontrado' });

  // Delimitar el cálculo al cese laboral si el empleado fue suspendido o retirado
  let effectiveFin = fin;
  const fechaCeseEmpleado = (empleado as any).fecha_cese as Date | null;
  if (fechaCeseEmpleado) {
    const ceseParts = new Date(fechaCeseEmpleado).toISOString().split('T')[0].split('-').map(Number);
    const ceseDate = new Date(ceseParts[0], ceseParts[1] - 1, ceseParts[2], 23, 59, 59, 999);
    effectiveFin = new Date(Math.min(fin.getTime(), ceseDate.getTime()));
  }

  // Horas trabajadas reales
  const asistencias = await prisma.asistencia.findMany({
    where: {
      empleado_id: empleadoId,
      fecha: { gte: inicio, lte: effectiveFin }
    }
  });

  const horasTrabajadas = asistencias.reduce((acc, curr) => acc + Number(curr.horas_trabajadas), 0);

  // Horas esperadas activas (hasta cese) y horas esperadas del período completo
  let horasEsperadas = 0;
  let totalHorasPeriodoCompleto = 0;

  if (empleado.horarios && empleado.horarios.length > 0) {
    let current = new Date(inicio);
    while (current <= fin) {
      const dayOfWeek = current.getDay() === 0 ? 7 : current.getDay(); // 1-7 (Lunes-Domingo)
      const hors = empleado.horarios.filter(h => h.dia_semana === dayOfWeek);
      for (const hor of hors) {
        const [h1, m1] = hor.hora_entrada.split(':').map(Number);
        const [h2, m2] = hor.hora_salida.split(':').map(Number);
        const duracion = (h2 * 60 + m2 - (h1 * 60 + m1)) / 60;
        totalHorasPeriodoCompleto += duracion;
        if (current <= effectiveFin) {
          horasEsperadas += duracion;
        }
      }
      current.setDate(current.getDate() + 1);
    }
  }

  // Fallback si no tiene horarios configurados: estándar semanal de 40h (o proporcional a los días)
  if (totalHorasPeriodoCompleto === 0) {
    let diasHabilesTotal = 0;
    let diasHabilesActivos = 0;
    let cur = new Date(inicio);
    while (cur <= fin) {
      if (cur.getDay() !== 0) {
        diasHabilesTotal++;
        if (cur <= effectiveFin) diasHabilesActivos++;
      }
      cur.setDate(cur.getDate() + 1);
    }
    totalHorasPeriodoCompleto = diasHabilesTotal > 0 ? diasHabilesTotal * 8 : 40;
    horasEsperadas = diasHabilesActivos > 0 ? diasHabilesActivos * 8 : totalHorasPeriodoCompleto;
  }

  const factorProporcional = totalHorasPeriodoCompleto > 0 ? (horasEsperadas / totalHorasPeriodoCompleto) : 1;
  const salarioBaseEfectivo = Number((Number(empleado.salario_base) * factorProporcional).toFixed(2));
  const tarifaHora = totalHorasPeriodoCompleto > 0
    ? Number((Number(empleado.salario_base) / totalHorasPeriodoCompleto).toFixed(2))
    : (horasEsperadas > 0 ? Number((Number(empleado.salario_base) / horasEsperadas).toFixed(2)) : 0);

  let horasFaltantes = 0;
  let horasExtras = 0;
  let descuentoFaltantes = 0;
  let bonoHorasExtras = 0;
  let montoCalculado = salarioBaseEfectivo;

  if (horasEsperadas > 0) {
    if (horasTrabajadas < horasEsperadas) {
      horasFaltantes = Number((horasEsperadas - horasTrabajadas).toFixed(2));
      descuentoFaltantes = Number((horasFaltantes * tarifaHora).toFixed(2));
      montoCalculado = Math.max(0, Number((salarioBaseEfectivo - descuentoFaltantes).toFixed(2)));
    } else if (horasTrabajadas > horasEsperadas) {
      horasExtras = Number((horasTrabajadas - horasEsperadas).toFixed(2));
      // Ley laboral Ecuador Art. 55: Recargo del 50% fijo (1.5x tarifa ordinaria)
      bonoHorasExtras = Number((horasExtras * tarifaHora * 1.5).toFixed(2));
      montoCalculado = Number((salarioBaseEfectivo + bonoHorasExtras).toFixed(2));
    } else {
      montoCalculado = salarioBaseEfectivo;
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
