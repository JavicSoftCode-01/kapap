import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

// Helper para clasificar la familia temporal (HORA, DIA_DIARIO, SEMANAL, QUINCENAL, MENSUAL, etc.)
const getTemporalFamily = (nombre: string): string => {
  const upper = nombre.trim().toUpperCase();
  if (/^(POR\s+)?HORAS?(\b|_|\s|$)/i.test(upper) || /^PAGO\s+(POR\s+)?HORAS?(\b|_|\s|$)/i.test(upper)) {
    return 'HORA';
  }
  if (/^(POR\s+)?(D[IÍ]AS?|D[IÍ]ARI[OA]S?)(\b|_|\s|$)/i.test(upper)) {
    return 'DIA_DIARIO';
  }
  if (/^SEMANAL(ES)?(\b|_|\s|$)/i.test(upper) || /^SEMANA(\b|_|\s|$)/i.test(upper)) {
    return 'SEMANAL';
  }
  if (/^QUINCENAL(ES)?(\b|_|\s|$)/i.test(upper) || /^QUINCENA(\b|_|\s|$)/i.test(upper)) {
    return 'QUINCENAL';
  }
  if (/^MENSUAL(ES)?(\b|_|\s|$)/i.test(upper) || /^MES(\b|_|\s|$)/i.test(upper)) {
    return 'MENSUAL';
  }
  return upper.split(/\s+/)[0];
};

const getCategoriaSqlCondition = (cat: string) => {
  if (!cat) return '';
  const upper = cat.trim().toUpperCase();
  if (upper === 'POR HORA' || upper === 'HORA') {
    return `AND (UPPER(nombre) LIKE 'POR HORA%' OR UPPER(nombre) LIKE 'HORA%' OR UPPER(nombre) LIKE 'PAGO POR HORA%' OR UPPER(nombre) LIKE 'PAGO HORA%')`;
  }
  if (
    upper === 'DÍA' || 
    upper === 'DIA' || 
    upper === 'DIARIO' || 
    upper === 'DIARIA' || 
    upper.startsWith('DIA') || 
    upper.startsWith('DÍA')
  ) {
    return `AND (
      UPPER(nombre) LIKE 'DÍA%' OR 
      UPPER(nombre) LIKE 'DIA%' OR 
      UPPER(nombre) LIKE 'DIARIO%' OR 
      UPPER(nombre) LIKE 'DIARIA%' OR 
      UPPER(nombre) LIKE 'POR DÍA%' OR 
      UPPER(nombre) LIKE 'POR DIA%' OR 
      UPPER(nombre) LIKE 'POR DIARIO%'
    )`;
  }
  if (upper === 'SEMANAL') {
    return `AND UPPER(nombre) LIKE 'SEMANAL%'`;
  }
  if (upper === 'QUINCENAL') {
    return `AND UPPER(nombre) LIKE 'QUINCENAL%'`;
  }
  if (upper === 'MENSUAL') {
    return `AND UPPER(nombre) LIKE 'MENSUAL%'`;
  }
  return `AND UPPER(nombre) LIKE '${cat.replace(/'/g, "''")}%'`;
};

// Caché en memoria para estadísticas de modalidades
let cachedModalidadesStats: { timestamp: number; stats: Record<string, number> } | null = null;
const STATS_TTL_MS = 10 * 60 * 1000; // 10 minutos

export const invalidateModalidadesStatsCache = () => {
  cachedModalidadesStats = null;
};

// Obtener todas las modalidades (no eliminadas) con paginación
export const getModalidades = catchAsync(async (req: Request, res: Response) => {
  if (req.query.all === 'true') {
    const data = await prisma.modalidadPago.findMany({
      where: { eliminado: false, estado: true },
      orderBy: { nombre: 'asc' },
      select: { id: true, nombre: true, descripcion: true, valor_defecto: true, estado: true }
    });
    return res.json({ data });
  }

  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const search = (req.query.search as string || '').trim().toLowerCase();
  const statusFilter = req.query.status as string || 'all';
  const categoria = (req.query.categoria as string || '').toUpperCase();

  const skip = (page - 1) * limit;

  // 1. Estadísticas agrupadas dinámicamente según el primer registro creado
  let stats: Record<string, number> = {};
  if (cachedModalidadesStats && (Date.now() - cachedModalidadesStats.timestamp < STATS_TTL_MS)) {
    stats = cachedModalidadesStats.stats;
  } else {
    const todasModalidades = await prisma.modalidadPago.findMany({
      where: { eliminado: false },
      orderBy: { id: 'asc' }, // El primer registro define el nombre de la tarjeta en su familia
      select: { nombre: true, estado: true }
    });

    const familyLabels: Record<string, string> = {};
    const familyCounts: Record<string, number> = {};

    todasModalidades.forEach((m) => {
      const family = getTemporalFamily(m.nombre);
      const upper = m.nombre.trim().toUpperCase();

      // Si es la primera vez que encontramos esta familia, determinamos el nombre de la tarjeta
      if (!familyLabels[family]) {
        if (family === 'HORA') {
          familyLabels[family] = 'POR HORA';
        } else if (family === 'DIA_DIARIO') {
          // Si el primer registro existente es DIARIO (o similar), la tarjeta se llama DIARIO.
          // Si es DÍA (o DIA), la tarjeta se llama DÍA.
          familyLabels[family] = upper.startsWith('DIARI') ? 'DIARIO' : 'DÍA';
        } else {
          familyLabels[family] = family;
        }
      }

      // Sumamos todas las modalidades de esa misma familia (ej: DÍA + DIARIO GYM = 2)
      familyCounts[family] = (familyCounts[family] || 0) + 1;
    });

    Object.keys(familyCounts).forEach((fam) => {
      const displayLabel = familyLabels[fam] || fam;
      stats[displayLabel] = familyCounts[fam];
    });

    cachedModalidadesStats = { timestamp: Date.now(), stats };
  }

  // 2. Construir baseWhere (sin statusFilter) para calcular tabStats exactos
  const baseWhere: any = { eliminado: false };
  
  if (categoria) {
    if (categoria === 'POR HORA' || categoria === 'HORA') {
      baseWhere.OR = [
        { nombre: { startsWith: 'POR HORA' } },
        { nombre: { startsWith: 'HORA' } },
        { nombre: { startsWith: 'PAGO POR HORA' } },
        { nombre: { startsWith: 'PAGO HORA' } },
      ];
    } else if (
      categoria === 'DÍA' || 
      categoria === 'DIA' || 
      categoria === 'DIARIO' || 
      categoria === 'DIARIA' ||
      categoria.startsWith('DIA') ||
      categoria.startsWith('DÍA')
    ) {
      // Agrupa tanto DÍA como DIARIO bajo la misma familia al filtrar
      baseWhere.OR = [
        { nombre: { startsWith: 'DÍA' } },
        { nombre: { startsWith: 'DIA' } },
        { nombre: { startsWith: 'Día' } },
        { nombre: { startsWith: 'Dia' } },
        { nombre: { startsWith: 'día' } },
        { nombre: { startsWith: 'dia' } },
        { nombre: { startsWith: 'DIARIO' } },
        { nombre: { startsWith: 'Diario' } },
        { nombre: { startsWith: 'diario' } },
        { nombre: { startsWith: 'DIARIA' } },
        { nombre: { startsWith: 'Diaria' } },
        { nombre: { startsWith: 'diaria' } },
        { nombre: { startsWith: 'POR DÍA' } },
        { nombre: { startsWith: 'POR DIA' } },
        { nombre: { startsWith: 'POR DIARIO' } },
        { nombre: { startsWith: 'POR DIARIA' } },
      ];
    } else if (categoria === 'SEMANAL') {
      baseWhere.nombre = { startsWith: 'SEMANAL' };
    } else if (categoria === 'QUINCENAL') {
      baseWhere.nombre = { startsWith: 'QUINCENAL' };
    } else if (categoria === 'MENSUAL') {
      baseWhere.nombre = { startsWith: 'MENSUAL' };
    } else {
      baseWhere.nombre = { startsWith: categoria };
    }
  }
  
  if (search) {
    if (baseWhere.nombre) {
      baseWhere.nombre = { ...baseWhere.nombre, contains: search };
    } else {
      baseWhere.nombre = { contains: search };
    }
  }

  // Calcular conteos de tabStats para la vista actual de forma optimizada
  let assignedCount = 0;
  try {
    const rawAssigned: any = await prisma.$queryRawUnsafe(`
      SELECT COUNT(*) as count FROM ModalidadPago 
      WHERE eliminado = 0 
        ${search ? `AND LOWER(nombre) LIKE '%${search.replace(/'/g, "''")}%'` : ''}
        ${getCategoriaSqlCondition(categoria)}
        AND nombre IN (SELECT DISTINCT tipo_pago FROM Empleado WHERE eliminado = 0)
    `);
    assignedCount = Number(rawAssigned[0]?.count || 0);
  } catch (e) {
    assignedCount = 0;
  }

  const [totalBase, activeCount, inactiveCount] = await Promise.all([
    prisma.modalidadPago.count({ where: baseWhere }),
    prisma.modalidadPago.count({ where: { ...baseWhere, estado: true } }),
    prisma.modalidadPago.count({ where: { ...baseWhere, estado: false } }),
  ]);
  const unassignedCount = Math.max(0, totalBase - assignedCount);

  // 3. Obtener página y conteo total
  let modalidades: any[] = [];
  let total = 0;

  if (statusFilter === 'assigned' || statusFilter === 'unassigned') {
    const operator = statusFilter === 'assigned' ? 'IN' : 'NOT IN';
    const whereSql = `
      eliminado = 0
      ${search ? `AND LOWER(nombre) LIKE '%${search.replace(/'/g, "''")}%'` : ''}
      ${getCategoriaSqlCondition(categoria)}
      AND nombre ${operator} (SELECT DISTINCT tipo_pago FROM Empleado WHERE eliminado = 0)
    `;
    const [rawRows, rawTotal]: [any, any] = await Promise.all([
      prisma.$queryRawUnsafe(`
        SELECT * FROM ModalidadPago 
        WHERE ${whereSql}
        ORDER BY fecha_actualizacion DESC
        LIMIT ${limit} OFFSET ${skip}
      `),
      prisma.$queryRawUnsafe(`
        SELECT COUNT(*) as count FROM ModalidadPago 
        WHERE ${whereSql}
      `)
    ]);
    modalidades = rawRows.map((r: any) => ({
      ...r,
      estado: Boolean(r.estado),
      eliminado: Boolean(r.eliminado),
      valor_defecto: Number(r.valor_defecto),
    }));
    total = Number(rawTotal[0]?.count || 0);
  } else {
    const whereClause: any = { ...baseWhere };
    if (statusFilter === 'active') whereClause.estado = true;
    if (statusFilter === 'inactive') whereClause.estado = false;

    const [rows, count] = await Promise.all([
      prisma.modalidadPago.findMany({
        where: whereClause,
        orderBy: { fecha_actualizacion: 'desc' },
        skip,
        take: limit,
      }),
      prisma.modalidadPago.count({ where: whereClause })
    ]);
    modalidades = rows;
    total = count;
  }

  // 4. Conteo de empleados para la página actual
  const nombresPagina = modalidades.map(m => m.nombre);
  const empleados = await prisma.empleado.groupBy({
    by: ['tipo_pago'],
    where: { 
      eliminado: false,
      tipo_pago: { in: nombresPagina }
    },
    _count: { id: true }
  });

  const counts: Record<string, number> = {};
  empleados.forEach((e) => {
    const tp = e.tipo_pago?.trim().toLowerCase();
    if (tp) {
      counts[tp] = e._count.id;
    }
  });

  const data = modalidades.map((mod) => ({
    ...mod,
    empleados_count: counts[mod.nombre.trim().toLowerCase()] || 0,
  }));

  res.json({
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      tabStats: {
        total: totalBase,
        active: activeCount,
        inactive: inactiveCount,
        assigned: assignedCount,
        unassigned: unassignedCount,
      }
    },
    stats
  });
});

// Crear nueva modalidad
export const createModalidad = catchAsync(async (req: Request, res: Response) => {
  const { nombre, descripcion, valor_defecto, estado } = req.body;

  if (!nombre) {
    return res.status(400).json({ error: 'El nombre es requerido' });
  }

  if (descripcion && descripcion.trim().length > 100) {
    return res.status(400).json({ error: 'La descripción no puede superar los 100 caracteres' });
  }

  // Validación robusta: Tarifa Base debe estar entre $1 y $700
  if (valor_defecto !== undefined) {
    const tarifa = Number(valor_defecto);
    if (isNaN(tarifa) || tarifa < 1 || tarifa > 700) {
      return res.status(400).json({ error: 'La Tarifa Base debe ser un valor entre $1 y $700' });
    }
  }

  let cleanNombre = nombre.trim();

  // Auto-estandarización inteligente: Si el nombre inicia solo con 'HORA' o 'HORAS', normalizar a 'POR HORA'
  if (/^HORAS?(\b|_|\s|$)/i.test(cleanNombre) && !/^POR\s+HORAS?/i.test(cleanNombre)) {
    cleanNombre = cleanNombre.replace(/^HORAS?/i, 'POR HORA');
  }

  if (cleanNombre.length < 3 || cleanNombre.length > 40) {
    return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres.' });
  }
  
  const allMods = await prisma.modalidadPago.findMany();
  const existe = allMods.find(
    (m) => m.nombre.trim().toLowerCase() === cleanNombre.toLowerCase()
  );

  if (existe && !existe.eliminado) {
    return res.status(400).json({ error: 'Ya existe una modalidad con ese nombre' });
  }

  // Si existía pero estaba eliminado lógicamente, reactivamos
  if (existe && existe.eliminado) {
    const modalidadReactivada = await prisma.modalidadPago.update({
      where: { id: existe.id },
      data: {
        nombre: cleanNombre,
        descripcion,
        valor_defecto: valor_defecto || 0,
        estado: estado !== undefined ? estado : true,
        eliminado: false,
      },
    });
    return res.json({ message: 'Modalidad reactivada y actualizada', data: modalidadReactivada });
  }

  const nuevaModalidad = await prisma.modalidadPago.create({
    data: {
      nombre: cleanNombre,
      descripcion,
      valor_defecto: valor_defecto || 0,
      estado: estado !== undefined ? estado : true,
    },
  });

  invalidateModalidadesStatsCache();
  res.json({ message: 'Modalidad creada exitosamente', data: nuevaModalidad });
});

// Actualizar modalidad
export const updateModalidad = catchAsync(async (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);
  const { nombre, descripcion, valor_defecto, estado } = req.body;

  const currentModalidad = await prisma.modalidadPago.findUnique({ where: { id } });
  if (!currentModalidad) {
    return res.status(404).json({ error: 'Modalidad no encontrada' });
  }

  if (descripcion && descripcion.trim().length > 100) {
    return res.status(400).json({ error: 'La descripción no puede superar los 100 caracteres' });
  }

  // Validación robusta: Tarifa Base debe estar entre $1 y $700
  if (valor_defecto !== undefined) {
    const tarifa = Number(valor_defecto);
    if (isNaN(tarifa) || tarifa < 1 || tarifa > 700) {
      return res.status(400).json({ error: 'La Tarifa Base debe ser un valor entre $1 y $700' });
    }
  }

  let cleanNombre: string | undefined = undefined;

  if (nombre) {
    cleanNombre = nombre.trim();
    if (/^HORAS?(\b|_|\s|$)/i.test(cleanNombre) && !/^POR\s+HORAS?/i.test(cleanNombre)) {
      cleanNombre = cleanNombre.replace(/^HORAS?/i, 'POR HORA');
    }

    if (cleanNombre.length < 3 || cleanNombre.length > 40) {
      return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres.' });
    }

    const allOtherMods = await prisma.modalidadPago.findMany({
      where: { id: { not: id }, eliminado: false },
    });
    
    const existeOtro = allOtherMods.find(
      (m) => m.nombre.trim().toLowerCase() === cleanNombre!.toLowerCase()
    );
    
    if (existeOtro) {
      return res.status(400).json({ error: 'Ya existe otra modalidad con ese nombre' });
    }
  }

  // Validar si se intenta desactivar una modalidad con empleados asignados
  if (estado === false) {
    const empleadosAsignados = await prisma.empleado.findMany({
      where: { eliminado: false },
    });

    const hasEmpleados = empleadosAsignados.some(
      (e) => e.tipo_pago?.trim().toLowerCase() === currentModalidad.nombre.trim().toLowerCase()
    );

    if (hasEmpleados) {
      return res.status(400).json({
        error: `No se puede desactivar la modalidad "${currentModalidad.nombre}" porque tiene personal asignado.`,
      });
    }
  }

  const modalidadActualizada = await prisma.modalidadPago.update({
    where: { id },
    data: {
      ...(cleanNombre && { nombre: cleanNombre }),
      ...(descripcion !== undefined && { descripcion }),
      ...(valor_defecto !== undefined && { valor_defecto }),
      ...(estado !== undefined && { estado }),
    },
  });

  // Si el nombre de la modalidad cambió, actualizar en cascada a los empleados asignados
  if (cleanNombre && currentModalidad.nombre !== cleanNombre) {
    await prisma.empleado.updateMany({
      where: { tipo_pago: currentModalidad.nombre },
      data: { tipo_pago: cleanNombre },
    });
  }

  invalidateModalidadesStatsCache();
  res.json({ message: 'Modalidad actualizada', data: modalidadActualizada });
});

// Eliminar (Soft Delete)
export const deleteModalidad = catchAsync(async (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);

  const modalidad = await prisma.modalidadPago.findUnique({ where: { id } });
  if (!modalidad) {
    return res.status(404).json({ error: 'Modalidad no encontrada' });
  }

  // Validar si tiene personal asignado antes de eliminar
  const empleados = await prisma.empleado.findMany({
    where: { eliminado: false },
  });

  const hasEmpleados = empleados.some(
    (e) => e.tipo_pago?.trim().toLowerCase() === modalidad.nombre.trim().toLowerCase()
  );

  if (hasEmpleados) {
    return res.status(400).json({ error: 'No se puede eliminar la modalidad porque tiene personal asignado.' });
  }

  await prisma.modalidadPago.update({
    where: { id },
    data: { 
      eliminado: true,
      estado: false 
    },
  });

  invalidateModalidadesStatsCache();
  res.json({ message: 'Modalidad eliminada exitosamente' });
});
