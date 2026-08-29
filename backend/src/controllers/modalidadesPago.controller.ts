import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

// Helper para normalizar categoría en el servidor
const normalizeModalidadCategory = (nombre: string): string => {
  const upper = nombre.trim().toUpperCase();
  if (/^(POR\s+)?HORAS?(\b|_|\s|$)/i.test(upper)) return 'POR HORA';
  if (/^DIARI[OA]S?(\b|_|\s|$)/i.test(upper)) return 'DIARIO';
  if (/^SEMANAL(ES)?(\b|_|\s|$)/i.test(upper)) return 'SEMANAL';
  if (/^QUINCENAL(ES)?(\b|_|\s|$)/i.test(upper)) return 'QUINCENAL';
  if (/^MENSUAL(ES)?(\b|_|\s|$)/i.test(upper)) return 'MENSUAL';
  if (/^PAGO\s+(POR\s+)?HORAS?(\b|_|\s|$)/i.test(upper)) return 'POR HORA';
  return upper.split(/\s+/)[0];
};

// Caché en memoria para estadísticas de modalidades (evita escaneos repetitivos de 10,000 filas)
let cachedModalidadesStats: { timestamp: number; stats: Record<string, number> } | null = null;
const STATS_TTL_MS = 10 * 60 * 1000; // 10 minutos

export const invalidateModalidadesStatsCache = () => {
  cachedModalidadesStats = null;
};

// Obtener todas las modalidades (no eliminadas) con paginación
export const getModalidades = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const search = (req.query.search as string || '').trim().toLowerCase();
  const statusFilter = req.query.status as string || 'all';
  const categoria = (req.query.categoria as string || '').toUpperCase();

  const skip = (page - 1) * limit;

  // 1. Estadísticas globales desde caché en memoria si están vigentes
  let stats: Record<string, number> = {};
  if (cachedModalidadesStats && (Date.now() - cachedModalidadesStats.timestamp < STATS_TTL_MS)) {
    stats = cachedModalidadesStats.stats;
  } else {
    const todasModalidades = await prisma.modalidadPago.findMany({
      where: { eliminado: false },
      select: { nombre: true, estado: true }
    });

    todasModalidades.forEach((m) => {
      const cat = normalizeModalidadCategory(m.nombre);
      stats[cat] = (stats[cat] || 0) + 1;
    });

    cachedModalidadesStats = { timestamp: Date.now(), stats };
  }

  // 2. Filtros para la paginación
  const whereClause: any = { eliminado: false };
  
  if (categoria) {
    if (categoria === 'POR HORA') {
      whereClause.OR = [
        { nombre: { startsWith: 'POR HORA' } },
        { nombre: { startsWith: 'HORA' } },
        { nombre: { startsWith: 'PAGO POR HORA' } },
        { nombre: { startsWith: 'PAGO HORA' } },
      ];
    } else if (categoria === 'DIARIO') {
      whereClause.OR = [
        { nombre: { startsWith: 'DIARIO' } },
        { nombre: { startsWith: 'DIARIA' } },
      ];
    } else if (categoria === 'SEMANAL') {
      whereClause.nombre = { startsWith: 'SEMANAL' };
    } else if (categoria === 'QUINCENAL') {
      whereClause.nombre = { startsWith: 'QUINCENAL' };
    } else if (categoria === 'MENSUAL') {
      whereClause.nombre = { startsWith: 'MENSUAL' };
    } else {
      whereClause.nombre = { startsWith: categoria };
    }
  }
  
  if (search) {
    if (whereClause.nombre) {
      whereClause.nombre = { ...whereClause.nombre, contains: search };
    } else {
      whereClause.nombre = { contains: search };
    }
  }
  
  if (statusFilter === 'active') whereClause.estado = true;
  if (statusFilter === 'inactive') whereClause.estado = false;

  // 3. Obtener página y conteo total
  const modalidades = await prisma.modalidadPago.findMany({
    where: whereClause,
    orderBy: { fecha_actualizacion: 'desc' },
    skip,
    take: limit,
  });

  const total = await prisma.modalidadPago.count({ where: whereClause });

  // 4. Conteo de empleados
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

  // Filtros post-DB de asignados
  let finalData = data;
  if (statusFilter === 'assigned') {
    finalData = finalData.filter(m => m.empleados_count > 0);
  } else if (statusFilter === 'unassigned') {
    finalData = finalData.filter(m => m.empleados_count === 0);
  }

  res.json({ 
    data: finalData,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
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

  res.json({ message: 'Modalidad creada exitosamente', data: nuevaModalidad });
});

// Actualizar modalidad
export const updateModalidad = catchAsync(async (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);
  const { nombre, descripcion, valor_defecto, estado } = req.body;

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
    const modalidad = await prisma.modalidadPago.findUnique({ where: { id } });
    if (modalidad) {
      const empleadosAsignados = await prisma.empleado.findMany({
        where: { eliminado: false },
      });

      const hasEmpleados = empleadosAsignados.some(
        (e) => e.tipo_pago?.trim().toLowerCase() === modalidad.nombre.trim().toLowerCase()
      );

      if (hasEmpleados) {
        return res.status(400).json({
          error: `No se puede desactivar la modalidad "${modalidad.nombre}" porque tiene personal asignado.`,
        });
      }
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

  res.json({ message: 'Modalidad eliminada exitosamente' });
});
