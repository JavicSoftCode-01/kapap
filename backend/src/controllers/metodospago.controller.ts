import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

// Helper para clasificar la familia de método de pago (EFECTIVO, DEPÓSITO, TRANSFERENCIA, CHEQUE, VALE, PAGARÉ, OTRO MEDIO, etc.)
const getMetodoPagoFamily = (nombre: string): string => {
  const upper = nombre.trim().toUpperCase();
  if (/^EFECTIV/i.test(upper) || /^(CASH|CAJA)(\b|_|\s|$)/i.test(upper)) return 'EFECTIVO';
  if (/^DEP[OÓ]SIT/i.test(upper)) return 'DEPÓSITO';
  if (/^TRANSF/i.test(upper)) return 'TRANSFERENCIA';
  if (/^CHEQ/i.test(upper)) return 'CHEQUE';
  if (/^VALE/i.test(upper)) return 'VALE';
  if (/^PAGAR[EÉ]/i.test(upper)) return 'PAGARÉ';
  if (/^OTR[OA]/i.test(upper)) return 'OTRO MEDIO';
  // Primera palabra para cualquier método personalizado
  return upper.split(/\s+/)[0];
};

// Caché en memoria para estadísticas de métodos de pago
let cachedMetodosStats: {
  timestamp: number;
  stats: Record<string, number>;
  tabStats: { total: number; active: number; inactive: number; total_pos: number; total_nomina: number };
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
        permite_desembolso: true,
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
  const categoria = (req.query.categoria as string || '').toUpperCase();
  const skip = (page - 1) * limit;

  // Estadísticas globales agrupadas por familias dinámicas
  let stats: Record<string, number> = {};
  let tabStats = { total: 0, active: 0, inactive: 0, total_pos: 0, total_nomina: 0 };

  if (cachedMetodosStats && Date.now() - cachedMetodosStats.timestamp < STATS_TTL_MS) {
    stats = cachedMetodosStats.stats;
    tabStats = cachedMetodosStats.tabStats;
  } else {
    const [todosMetodos, total, active, inactive, total_pos, total_nomina] = await Promise.all([
      prisma.metodoPago.findMany({
        where: { eliminado: false },
        orderBy: { id: 'asc' },
        select: { nombre: true, estado: true },
      }),
      prisma.metodoPago.count({ where: { eliminado: false } }),
      prisma.metodoPago.count({ where: { eliminado: false, estado: true } }),
      prisma.metodoPago.count({ where: { eliminado: false, estado: false } }),
      prisma.metodoPago.count({ where: { eliminado: false, estado: true, aplica_pos: true } }),
      prisma.metodoPago.count({ where: { eliminado: false, estado: true, aplica_nomina: true } }),
    ]);

    const familyCounts: Record<string, number> = {};
    todosMetodos.forEach((m) => {
      const family = getMetodoPagoFamily(m.nombre);
      familyCounts[family] = (familyCounts[family] || 0) + 1;
    });

    stats = familyCounts;
    tabStats = { total, active, inactive, total_pos, total_nomina };
    cachedMetodosStats = { timestamp: Date.now(), stats, tabStats };
  }

  // Cláusula de filtrado para la página actual
  const whereClause: any = { eliminado: false };

  if (categoria) {
    const catUpper = categoria.trim().toUpperCase();
    if (catUpper === 'EFECTIVO' || catUpper.startsWith('EFECTIV')) {
      whereClause.OR = [
        { nombre: { startsWith: 'EFECTIV' } },
        { nombre: { startsWith: 'Efectiv' } },
        { nombre: { startsWith: 'efectiv' } },
        { nombre: { startsWith: 'CASH' } },
        { nombre: { startsWith: 'Cash' } },
      ];
    } else if (catUpper === 'DEPÓSITO' || catUpper === 'DEPOSITO' || catUpper.startsWith('DEP')) {
      whereClause.OR = [
        { nombre: { startsWith: 'DEPÓSIT' } },
        { nombre: { startsWith: 'DEPOSIT' } },
        { nombre: { startsWith: 'Depósit' } },
        { nombre: { startsWith: 'Deposit' } },
      ];
    } else if (catUpper === 'TRANSFERENCIA' || catUpper.startsWith('TRANSF')) {
      whereClause.OR = [
        { nombre: { startsWith: 'TRANSFERENCIA' } },
        { nombre: { startsWith: 'Transferencia' } },
        { nombre: { startsWith: 'transferencia' } },
      ];
    } else if (catUpper === 'CHEQUE' || catUpper.startsWith('CHEQ')) {
      whereClause.OR = [
        { nombre: { startsWith: 'CHEQUE' } },
        { nombre: { startsWith: 'Cheque' } },
        { nombre: { startsWith: 'cheque' } },
      ];
    } else if (catUpper === 'VALE' || catUpper.startsWith('VALE')) {
      whereClause.OR = [
        { nombre: { startsWith: 'VALE' } },
        { nombre: { startsWith: 'Vale' } },
        { nombre: { startsWith: 'vale' } },
      ];
    } else if (catUpper === 'PAGARÉ' || catUpper === 'PAGARE' || catUpper.startsWith('PAGAR')) {
      whereClause.OR = [
        { nombre: { startsWith: 'PAGARÉ' } },
        { nombre: { startsWith: 'PAGARE' } },
        { nombre: { startsWith: 'Pagaré' } },
        { nombre: { startsWith: 'Pagare' } },
      ];
    } else if (catUpper === 'OTRO MEDIO' || catUpper === 'OTRO' || catUpper === 'OTROS') {
      whereClause.OR = [
        { nombre: { startsWith: 'OTRO' } },
        { nombre: { startsWith: 'Otro' } },
        { nombre: { startsWith: 'OTRA' } },
        { nombre: { startsWith: 'Otra' } },
      ];
    } else {
      whereClause.nombre = { startsWith: categoria };
    }
  }

  if (search) {
    if (whereClause.nombre) {
      whereClause.AND = [
        { nombre: whereClause.nombre },
        { nombre: { contains: search } }
      ];
      delete whereClause.nombre;
    } else if (whereClause.OR) {
      whereClause.AND = [
        { OR: whereClause.OR },
        { nombre: { contains: search } }
      ];
      delete whereClause.OR;
    } else {
      whereClause.nombre = { contains: search };
    }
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

  const [data, totalItems, filteredActive, filteredInactive] = await Promise.all([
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
        permite_desembolso: true,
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
    prisma.metodoPago.count({ where: { ...whereClause, estado: true } }),
    prisma.metodoPago.count({ where: { ...whereClause, estado: false } }),
  ]);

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
        unassigned: tabStats.total,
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
  const { nombre, descripcion, aplica_pos, aplica_nomina, permite_desembolso, requiere_comprobante, requiere_imagen, requiere_referencia, calcula_vuelto } = req.body;

  const cleanNombre = typeof nombre === 'string' ? nombre.trim() : '';
  if (cleanNombre.length < 3 || cleanNombre.length > 50) {
    return res.status(400).json({
      error: 'El nombre del método de pago debe tener entre 3 y 50 caracteres.',
    });
  }

  if (descripcion && typeof descripcion === 'string' && descripcion.trim().length > 150) {
    return res.status(400).json({
      error: 'La descripción no puede superar los 150 caracteres.',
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
  const isPos = aplica_pos !== undefined ? Boolean(aplica_pos) : true;
  const canRefund = isPos && Boolean(permite_desembolso);
  const requiresImage = Boolean(requiere_imagen !== undefined ? requiere_imagen : requiere_comprobante);
  const requiresRef = Boolean(requiere_referencia);

  const nuevo = await prisma.metodoPago.create({
    data: {
      nombre: cleanNombre,
      descripcion: typeof descripcion === 'string' ? descripcion.trim() : null,
      aplica_pos: isPos,
      aplica_nomina: aplica_nomina !== undefined ? Boolean(aplica_nomina) : true,
      permite_desembolso: canRefund,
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

  const { nombre, descripcion, aplica_pos, aplica_nomina, permite_desembolso, requiere_comprobante, requiere_imagen, requiere_referencia, calcula_vuelto, estado } = req.body;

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
    if (descripcion && typeof descripcion === 'string' && descripcion.trim().length > 150) {
      return res.status(400).json({
        error: 'La descripción no puede superar los 150 caracteres.',
      });
    }
    dataToUpdate.descripcion = typeof descripcion === 'string' ? descripcion.trim() : null;
  }

  const newAplicaPos = aplica_pos !== undefined ? Boolean(aplica_pos) : existente.aplica_pos;
  if (aplica_pos !== undefined) {
    dataToUpdate.aplica_pos = newAplicaPos;
  }

  if (permite_desembolso !== undefined) {
    // Solo puede ser true si aplica_pos está activado
    dataToUpdate.permite_desembolso = newAplicaPos ? Boolean(permite_desembolso) : false;
  } else if (aplica_pos !== undefined && !newAplicaPos) {
    // Si se desactiva aplica_pos y no se pasó permite_desembolso, forzarlo a false
    dataToUpdate.permite_desembolso = false;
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
