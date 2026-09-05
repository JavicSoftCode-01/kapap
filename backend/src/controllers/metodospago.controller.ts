import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

// Caché en memoria para estadísticas de métodos de pago
let cachedMetodosStats: {
  timestamp: number;
  stats: { total: number; active: number; inactive: number; total_pos: number; total_nomina: number };
} | null = null;
const STATS_TTL_MS = 10 * 60 * 1000; // 10 minutos

export const invalidateMetodosPagoStatsCache = () => {
  cachedMetodosStats = null;
};

// Obtener métodos de pago con soporte de paginación, filtros o lista completa para selects
export const getAllMetodosPago = catchAsync(async (req: Request, res: Response) => {
  const scope = (req.query.scope as string || '').toLowerCase(); // 'pos' | 'nomina' | ''

  // 1. Si se solicita all=true (consumo para selects en POS o Nómina)
  if (req.query.all === 'true') {
    const whereClause: any = {
      eliminado: false,
      OR: [{ estado: true }, { activo: true }],
    };

    if (scope === 'pos') {
      whereClause.aplica_pos = true;
    } else if (scope === 'nomina') {
      whereClause.aplica_nomina = true;
    }

    const data = await prisma.metodoPago.findMany({
      where: whereClause,
      orderBy: { nombre: 'asc' },
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        aplica_pos: true,
        aplica_nomina: true,
        requiere_comprobante: true,
        requiere_imagen: true,
        requiere_referencia: true,
        calcula_vuelto: true,
        estado: true,
      },
    });

    return res.json({ data });
  }

  // 2. Consulta paginada para la tabla administrativa en Parámetros RR.HH.
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const search = (req.query.search as string || '').trim().toLowerCase();
  const statusFilter = req.query.status as string || 'all'; // 'all' | 'active' | 'inactive'
  const skip = (page - 1) * limit;

  // Estadísticas globales (usando caché si está vigente)
  let tabStats = { total: 0, active: 0, inactive: 0, total_pos: 0, total_nomina: 0 };
  if (cachedMetodosStats && Date.now() - cachedMetodosStats.timestamp < STATS_TTL_MS) {
    tabStats = cachedMetodosStats.stats;
  } else {
    const [total, active, inactive, total_pos, total_nomina] = await Promise.all([
      prisma.metodoPago.count({ where: { eliminado: false } }),
      prisma.metodoPago.count({ where: { eliminado: false, estado: true } }),
      prisma.metodoPago.count({ where: { eliminado: false, estado: false } }),
      prisma.metodoPago.count({ where: { eliminado: false, estado: true, aplica_pos: true } }),
      prisma.metodoPago.count({ where: { eliminado: false, estado: true, aplica_nomina: true } }),
    ]);

    tabStats = { total, active, inactive, total_pos, total_nomina };
    cachedMetodosStats = { timestamp: Date.now(), stats: tabStats };
  }

  // Cláusula de filtrado para la página actual
  const whereClause: any = { eliminado: false };

  if (search) {
    whereClause.OR = [
      { nombre: { contains: search } },
      { descripcion: { contains: search } },
    ];
  }

  if (statusFilter === 'active') {
    whereClause.estado = true;
  } else if (statusFilter === 'inactive') {
    whereClause.estado = false;
  }

  if (scope === 'pos') {
    whereClause.aplica_pos = true;
  } else if (scope === 'nomina') {
    whereClause.aplica_nomina = true;
  }

  const [data, totalItems] = await Promise.all([
    prisma.metodoPago.findMany({
      where: whereClause,
      orderBy: { fecha_actualizacion: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        aplica_pos: true,
        aplica_nomina: true,
        requiere_comprobante: true,
        requiere_imagen: true,
        requiere_referencia: true,
        calcula_vuelto: true,
        estado: true,
        fecha_creacion: true,
        fecha_actualizacion: true,
      },
    }),
    prisma.metodoPago.count({ where: whereClause }),
  ]);

  const stats: Record<string, number> = {
    'Total': tabStats.total,
    'Activos': tabStats.active,
    'Inactivos': tabStats.inactive,
    'Nómina': tabStats.total_nomina,
    'POS': tabStats.total_pos,
  };

  return res.json({
    data,
    meta: {
      total: totalItems,
      page,
      limit,
      totalPages: Math.ceil(totalItems / limit) || 1,
      tabStats: {
        total: tabStats.total,
        active: tabStats.active,
        inactive: tabStats.inactive,
        assigned: 0,
        unassigned: 0,
      },
    },
    pagination: {
      total: totalItems,
      page,
      limit,
      totalPages: Math.ceil(totalItems / limit) || 1,
    },
    tabStats,
    stats,
  });
});

// Obtener un método de pago por ID
export const getMetodoPagoById = catchAsync(async (req: Request, res: Response) => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId as string, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'ID de método de pago inválido.' });
  }

  const metodo = await prisma.metodoPago.findFirst({
    where: { id, eliminado: false },
  });

  if (!metodo) {
    return res.status(404).json({ error: 'Método de pago no encontrado.' });
  }

  return res.json({ data: metodo });
});

// Crear un nuevo método de pago
export const createMetodoPago = catchAsync(async (req: Request, res: Response) => {
  const { nombre, descripcion, aplica_pos, aplica_nomina, requiere_comprobante, requiere_imagen, requiere_referencia, calcula_vuelto } = req.body;

  const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';
  if (cleanNombre.length < 3 || cleanNombre.length > 50) {
    return res.status(400).json({
      error: 'El nombre del método de pago debe tener entre 3 y 50 caracteres.',
    });
  }

  // Verificar duplicados case-insensitive
  const existente = await prisma.metodoPago.findFirst({
    where: {
      nombre: { equals: cleanNombre },
      eliminado: false,
    },
  });

  if (existente) {
    return res.status(400).json({
      error: `Ya existe un método de pago registrado con el nombre "${cleanNombre}".`,
    });
  }

  const isEfectivo = /efectivo|cash|caja/i.test(cleanNombre);
  const requiresImage = Boolean(requiere_imagen !== undefined ? requiere_imagen : requiere_comprobante);
  const requiresRef = Boolean(requiere_referencia);

  const nuevo = await prisma.metodoPago.create({
    data: {
      nombre: cleanNombre,
      descripcion: typeof descripcion === 'string' ? descripcion.trim() : null,
      aplica_pos: aplica_pos !== undefined ? Boolean(aplica_pos) : true,
      aplica_nomina: aplica_nomina !== undefined ? Boolean(aplica_nomina) : true,
      requiere_comprobante: requiresImage,
      requiere_imagen: requiresImage,
      requiere_referencia: requiresRef,
      calcula_vuelto: isEfectivo ? true : Boolean(calcula_vuelto),
      estado: true,
      activo: true,
      eliminado: false,
    },
  });

  invalidateMetodosPagoStatsCache();
  return res.status(201).json({ data: nuevo });
});

// Actualizar un método de pago
export const updateMetodoPago = catchAsync(async (req: Request, res: Response) => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId as string, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'ID de método de pago inválido.' });
  }

  const existente = await prisma.metodoPago.findFirst({
    where: { id, eliminado: false },
  });

  if (!existente) {
    return res.status(404).json({ error: 'Método de pago no encontrado.' });
  }

  const { nombre, descripcion, aplica_pos, aplica_nomina, requiere_comprobante, requiere_imagen, requiere_referencia, calcula_vuelto, estado } = req.body;

  const dataToUpdate: any = {};
  let currentNombre = existente.nombre;

  if (nombre !== undefined) {
    const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';
    if (cleanNombre.length < 3 || cleanNombre.length > 50) {
      return res.status(400).json({
        error: 'El nombre del método de pago debe tener entre 3 y 50 caracteres.',
      });
    }

    const duplicado = await prisma.metodoPago.findFirst({
      where: {
        nombre: { equals: cleanNombre },
        id: { not: id },
        eliminado: false,
      },
    });

    if (duplicado) {
      return res.status(400).json({
        error: `Ya existe otro método de pago registrado con el nombre "${cleanNombre}".`,
      });
    }

    dataToUpdate.nombre = cleanNombre;
    currentNombre = cleanNombre;
  }

  if (descripcion !== undefined) {
    dataToUpdate.descripcion = typeof descripcion === 'string' ? descripcion.trim() : null;
  }

  if (aplica_pos !== undefined) {
    dataToUpdate.aplica_pos = Boolean(aplica_pos);
  }

  if (aplica_nomina !== undefined) {
    dataToUpdate.aplica_nomina = Boolean(aplica_nomina);
  }

  if (requiere_imagen !== undefined) {
    const val = Boolean(requiere_imagen);
    dataToUpdate.requiere_imagen = val;
    dataToUpdate.requiere_comprobante = val;
  } else if (requiere_comprobante !== undefined) {
    const val = Boolean(requiere_comprobante);
    dataToUpdate.requiere_comprobante = val;
    dataToUpdate.requiere_imagen = val;
  }

  if (requiere_referencia !== undefined) {
    dataToUpdate.requiere_referencia = Boolean(requiere_referencia);
  }

  const isEfectivo = /efectivo|cash|caja/i.test(currentNombre);
  if (isEfectivo) {
    dataToUpdate.calcula_vuelto = true;
  } else if (calcula_vuelto !== undefined) {
    dataToUpdate.calcula_vuelto = Boolean(calcula_vuelto);
  }

  if (estado !== undefined) {
    const nuevoEstado = Boolean(estado);
    dataToUpdate.estado = nuevoEstado;
    dataToUpdate.activo = nuevoEstado;
  }

  const actualizado = await prisma.metodoPago.update({
    where: { id },
    data: dataToUpdate,
  });

  invalidateMetodosPagoStatsCache();
  return res.json({ data: actualizado });
});

// Eliminación lógica de un método de pago
export const deleteMetodoPago = catchAsync(async (req: Request, res: Response) => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId as string, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'ID de método de pago inválido.' });
  }

  const existente = await prisma.metodoPago.findFirst({
    where: { id, eliminado: false },
  });

  if (!existente) {
    return res.status(404).json({ error: 'Método de pago no encontrado.' });
  }

  await prisma.metodoPago.update({
    where: { id },
    data: {
      eliminado: true,
      estado: false,
      activo: false,
    },
  });

  invalidateMetodosPagoStatsCache();
  return res.json({ message: 'Método de pago eliminado exitosamente.' });
});
