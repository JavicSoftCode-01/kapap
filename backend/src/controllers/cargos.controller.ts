import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

// Caché en memoria para estadísticas de cargos (evita escanear 10,000 filas en cada clic de paginación)
let cachedStats: { timestamp: number; stats: Record<string, number> } | null = null;
const STATS_TTL_MS = 10 * 60 * 1000; // 10 minutos

export const invalidateCargoStatsCache = () => {
  cachedStats = null;
};

// Listar cargos/especialidades con conteo de personal asignado y paginación
export const getCargos = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const search = (req.query.search as string || '').trim().toLowerCase();
  const statusFilter = req.query.status as string || 'all';
  const categoria = (req.query.categoria as string || '').toUpperCase();

  const skip = (page - 1) * limit;

  // Construir clausula baseWhere (sin statusFilter) para calcular tabStats exactos
  const baseWhere: any = { eliminado: false };
  if (search) {
    baseWhere.nombre = { contains: search };
  }
  if (categoria) {
    baseWhere.nombre = Object.assign(baseWhere.nombre || {}, {
      startsWith: categoria
    });
  }

  // Obtener nombres de cargos con empleados asignados
  const assignedEmpleados = await prisma.empleado.findMany({
    where: { eliminado: false },
    select: { cargo: true },
    distinct: ['cargo']
  });
  const assignedNames = assignedEmpleados.map(e => e.cargo).filter(Boolean);

  // Calcular conteos de tabStats para la vista actual
  const [totalBase, activeCount, inactiveCount, assignedCount] = await Promise.all([
    prisma.cargo.count({ where: baseWhere }),
    prisma.cargo.count({ where: { ...baseWhere, estado: true } }),
    prisma.cargo.count({ where: { ...baseWhere, estado: false } }),
    assignedNames.length > 0 
      ? prisma.cargo.count({ where: { ...baseWhere, nombre: { in: assignedNames } } })
      : 0
  ]);
  const unassignedCount = Math.max(0, totalBase - assignedCount);

  // Construir whereClause para la paginación aplicando statusFilter
  const whereClause: any = { ...baseWhere };
  if (statusFilter === 'active') whereClause.estado = true;
  if (statusFilter === 'inactive') whereClause.estado = false;
  if (statusFilter === 'assigned') {
    whereClause.nombre = { in: assignedNames };
  }
  if (statusFilter === 'unassigned') {
    whereClause.nombre = { notIn: assignedNames };
  }

  // 1. Obtener la página de datos (ultra-rápido: solo 'limit' registros)
  const cargos = await prisma.cargo.findMany({
    where: whereClause,
    orderBy: { fecha_actualizacion: 'desc' },
    skip,
    take: limit,
  });

  // 2. Obtener conteo total para la paginación de este filtro
  const total = await prisma.cargo.count({ where: whereClause });

  // 3. Obtener estadísticas globales desde caché en memoria si están vigentes
  let stats: Record<string, number> = {};
  if (cachedStats && (Date.now() - cachedStats.timestamp < STATS_TTL_MS)) {
    stats = cachedStats.stats;
  } else {
    const allNombres = await prisma.cargo.findMany({
      where: { eliminado: false },
      select: { nombre: true }
    });

    allNombres.forEach((c) => {
      if (!c.nombre) return;
      const firstWord = c.nombre.trim().split(/\s+/)[0].toUpperCase();
      if (firstWord) {
        stats[firstWord] = (stats[firstWord] || 0) + 1;
      }
    });

    cachedStats = { timestamp: Date.now(), stats };
  }

  // 4. Obtener conteo de empleados activos por cargo (solo para la página actual)
  const nombresPagina = cargos.map(c => c.nombre);
  const empleadosEnPagina = await prisma.empleado.groupBy({
    by: ['cargo'],
    where: { 
      eliminado: false,
      cargo: { in: nombresPagina }
    },
    _count: {
      id: true
    }
  });

  const counts: Record<string, number> = {};
  empleadosEnPagina.forEach((e) => {
    const c = e.cargo?.trim().toLowerCase();
    if (c) {
      counts[c] = e._count.id;
    }
  });

  const data = cargos.map((cargo) => ({
    ...cargo,
    empleados_count: counts[cargo.nombre.trim().toLowerCase()] || 0,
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

// Crear nueva disciplina / cargo
export const createCargo = catchAsync(async (req: Request, res: Response) => {
  const { nombre, descripcion, estado } = req.body;
  if (!nombre || !nombre.trim()) {
    return res.status(400).json({ error: 'El nombre de la disciplina o cargo es obligatorio.' });
  }

  if (descripcion && descripcion.trim().length > 100) {
    return res.status(400).json({ error: 'La descripción no puede superar los 100 caracteres.' });
  }

  const cleanNombre = nombre.trim().toLowerCase();
  if (cleanNombre.length < 3 || cleanNombre.length > 40) {
    return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres.' });
  }

  // Validar si ya existe en la base de datos
  const allCargos = await prisma.cargo.findMany();
  const existing = allCargos.find(
    (c) => c.nombre.trim().toLowerCase() === cleanNombre
  );

  if (existing && !existing.eliminado) {
    return res.status(400).json({ error: `La disciplina o cargo "${nombre.trim()}" ya está registrado.` });
  }

  if (existing && existing.eliminado) {
    const reactivated = await prisma.cargo.update({
      where: { id: existing.id },
      data: {
        nombre: cleanNombre,
        descripcion: descripcion ? descripcion.trim() : null,
        estado: estado !== undefined ? Boolean(estado) : true,
        eliminado: false,
      },
    });
    return res.status(201).json({ data: reactivated, message: 'Disciplina o cargo reactivado exitosamente.' });
  }

  const data = await prisma.cargo.create({
    data: {
      nombre: cleanNombre,
      descripcion: descripcion ? descripcion.trim() : null,
      estado: estado !== undefined ? Boolean(estado) : true,
    },
  });

  invalidateCargoStatsCache();
  res.status(201).json({ data });
});

// Actualizar disciplina / cargo
export const updateCargo = catchAsync(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { nombre, descripcion, estado } = req.body;

  const currentCargo = await prisma.cargo.findUnique({ where: { id } });
  if (!currentCargo) {
    return res.status(404).json({ error: 'La disciplina o cargo no existe.' });
  }

  if (!nombre || !nombre.trim()) {
    return res.status(400).json({ error: 'El nombre de la disciplina o cargo es obligatorio.' });
  }

  if (descripcion && descripcion.trim().length > 100) {
    return res.status(400).json({ error: 'La descripción no puede superar los 100 caracteres.' });
  }

  const cleanNombre = nombre.trim().toLowerCase();
  if (cleanNombre.length < 3 || cleanNombre.length > 40) {
    return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres.' });
  }

  // Validar duplicados en otros registros
  const allOtherCargos = await prisma.cargo.findMany({
    where: {
      id: { not: id },
      eliminado: false,
    },
  });
  const existing = allOtherCargos.find(
    (c) => c.nombre.trim().toLowerCase() === cleanNombre
  );

  if (existing) {
    return res.status(400).json({ error: `Ya existe otra disciplina o cargo registrado con el nombre "${nombre.trim()}".` });
  }

  // Validar si se intenta desactivar un cargo con empleados asignados
  if (estado !== undefined && !Boolean(estado)) {
    const empleadosAsignados = await prisma.empleado.count({
      where: { cargo: currentCargo?.nombre || cleanNombre, eliminado: false },
    });
    if (empleadosAsignados > 0) {
      return res.status(400).json({
        error: `No se puede desactivar el cargo "${nombre.trim()}" porque tiene ${empleadosAsignados} empleado(s) activo(s) asignado(s).`,
      });
    }
  }

  const data = await prisma.cargo.update({
    where: { id },
    data: {
      nombre: cleanNombre,
      descripcion: descripcion !== undefined ? (descripcion ? descripcion.trim() : null) : undefined,
      estado: estado !== undefined ? Boolean(estado) : undefined,
    },
  });

  // Si el nombre del cargo cambió, actualizar en cascada a los empleados que tenían el nombre antiguo
  if (currentCargo && currentCargo.nombre !== cleanNombre) {
    await prisma.empleado.updateMany({
      where: { cargo: currentCargo.nombre },
      data: { cargo: cleanNombre },
    });
  }

  res.json({ data });
});

// Eliminación lógica de cargo / especialidad
export const deleteCargo = catchAsync(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const cargo = await prisma.cargo.findUnique({ where: { id } });
  if (!cargo) {
    return res.status(404).json({ error: 'Cargo no encontrado.' });
  }

  // Verificar si hay empleados asignados antes de eliminar o permitir eliminación lógica
  const empleadosAsignados = await prisma.empleado.count({
    where: { cargo: cargo.nombre, eliminado: false },
  });

  if (empleadosAsignados > 0) {
    return res.status(400).json({
      error: `No se puede eliminar el cargo "${cargo.nombre}" porque tiene ${empleadosAsignados} empleado(s) activo(s) asignado(s). Reasigna su cargo antes de eliminarlo.`,
    });
  }

  const data = await prisma.cargo.update({
    where: { id },
    data: { eliminado: true },
  });

  res.json({ data, message: 'Cargo eliminado correctamente.' });
});
