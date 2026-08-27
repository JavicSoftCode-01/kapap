import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

// Obtener todas las modalidades (no eliminadas)
export const getModalidades = catchAsync(async (req: Request, res: Response) => {
  const modalidades = await prisma.modalidadPago.findMany({
    where: { eliminado: false },
    orderBy: { fecha_actualizacion: 'desc' },
  });

  const empleados = await prisma.empleado.findMany({
    where: { eliminado: false },
    select: { tipo_pago: true },
  });

  const counts: Record<string, number> = {};
  empleados.forEach((e) => {
    const tp = e.tipo_pago?.trim().toLowerCase();
    if (tp) {
      counts[tp] = (counts[tp] || 0) + 1;
    }
  });

  const data = modalidades.map((mod) => ({
    ...mod,
    empleados_count: counts[mod.nombre.trim().toLowerCase()] || 0,
  }));

  res.json({ data });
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
