import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { handleApiError } from '../utils/errorHandler';

const router = Router();

router.use(authenticate);

// Listar cargos/especialidades con conteo de personal asignado
router.get('/', async (req, res) => {
  try {
    const cargos = await prisma.cargo.findMany({
      where: { eliminado: false },
      orderBy: { fecha_actualizacion: 'desc' },
    });

    // Obtener conteo de empleados activos por cargo
    const empleados = await prisma.empleado.findMany({
      where: { eliminado: false },
      select: { cargo: true },
    });

    const counts: Record<string, number> = {};
    empleados.forEach((e) => {
      const c = e.cargo?.trim().toLowerCase();
      if (c) {
        counts[c] = (counts[c] || 0) + 1;
      }
    });

    const data = cargos.map((cargo) => ({
      ...cargo,
      empleados_count: counts[cargo.nombre.trim().toLowerCase()] || 0,
    }));

    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

// Crear nueva disciplina / cargo
router.post('/', async (req, res) => {
  try {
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

    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

// Actualizar disciplina / cargo
router.put('/:id', async (req, res) => {
  try {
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
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

// Eliminación lógica de cargo / especialidad
router.delete('/:id', async (req, res) => {
  try {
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
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

export default router;
