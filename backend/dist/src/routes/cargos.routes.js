"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const db_1 = __importDefault(require("../db"));
const errorHandler_1 = require("../utils/errorHandler");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticate);
// Listar cargos/especialidades con conteo de personal asignado
router.get('/', async (req, res) => {
    try {
        const cargos = await db_1.default.cargo.findMany({
            where: { eliminado: false },
            orderBy: { fecha_creacion: 'desc' },
        });
        // Obtener conteo de empleados activos por cargo
        const empleados = await db_1.default.empleado.findMany({
            where: { eliminado: false },
            select: { cargo: true },
        });
        const counts = {};
        empleados.forEach((e) => {
            const c = e.cargo?.trim();
            if (c) {
                counts[c] = (counts[c] || 0) + 1;
            }
        });
        const data = cargos.map((cargo) => ({
            ...cargo,
            empleados_count: counts[cargo.nombre.trim()] || 0,
        }));
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
});
// Crear nueva disciplina / cargo
router.post('/', async (req, res) => {
    try {
        const { nombre, descripcion } = req.body;
        if (!nombre || !nombre.trim()) {
            return res.status(400).json({ error: 'El nombre de la disciplina o cargo es obligatorio.' });
        }
        if (descripcion && descripcion.trim().length > 100) {
            return res.status(400).json({ error: 'La descripción no puede superar los 100 caracteres.' });
        }
        const cleanNombre = nombre.trim();
        // Validar si ya existe
        const existing = await db_1.default.cargo.findFirst({
            where: {
                nombre: {
                    equals: cleanNombre,
                },
                eliminado: false,
            },
        });
        if (existing) {
            return res.status(400).json({ error: `La disciplina o cargo "${cleanNombre}" ya está registrado.` });
        }
        const data = await db_1.default.cargo.create({
            data: {
                nombre: cleanNombre,
                descripcion: descripcion ? descripcion.trim() : null,
            },
        });
        res.status(201).json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
// Actualizar disciplina / cargo
router.put('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { nombre, descripcion } = req.body;
        if (!nombre || !nombre.trim()) {
            return res.status(400).json({ error: 'El nombre de la disciplina o cargo es obligatorio.' });
        }
        if (descripcion && descripcion.trim().length > 100) {
            return res.status(400).json({ error: 'La descripción no puede superar los 100 caracteres.' });
        }
        const cleanNombre = nombre.trim();
        // Validar duplicados en otros registros
        const existing = await db_1.default.cargo.findFirst({
            where: {
                nombre: cleanNombre,
                id: { not: id },
                eliminado: false,
            },
        });
        if (existing) {
            return res.status(400).json({ error: `Ya existe otra disciplina o cargo registrado con el nombre "${cleanNombre}".` });
        }
        // Obtener cargo actual
        const currentCargo = await db_1.default.cargo.findUnique({ where: { id } });
        const data = await db_1.default.cargo.update({
            where: { id },
            data: {
                nombre: cleanNombre,
                descripcion: descripcion !== undefined ? (descripcion ? descripcion.trim() : null) : undefined,
            },
        });
        // Si el nombre del cargo cambió, actualizar en cascada a los empleados que tenían el nombre antiguo
        if (currentCargo && currentCargo.nombre !== cleanNombre) {
            await db_1.default.empleado.updateMany({
                where: { cargo: currentCargo.nombre },
                data: { cargo: cleanNombre },
            });
        }
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
// Eliminación lógica de cargo / especialidad
router.delete('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        const cargo = await db_1.default.cargo.findUnique({ where: { id } });
        if (!cargo) {
            return res.status(404).json({ error: 'Cargo no encontrado.' });
        }
        // Verificar si hay empleados asignados antes de eliminar o permitir eliminación lógica
        const empleadosAsignados = await db_1.default.empleado.count({
            where: { cargo: cargo.nombre, eliminado: false },
        });
        if (empleadosAsignados > 0) {
            return res.status(400).json({
                error: `No se puede eliminar el cargo "${cargo.nombre}" porque tiene ${empleadosAsignados} empleado(s) activo(s) asignado(s). Reasigna su cargo antes de eliminarlo.`,
            });
        }
        const data = await db_1.default.cargo.update({
            where: { id },
            data: { eliminado: true },
        });
        res.json({ data, message: 'Cargo eliminado correctamente.' });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
exports.default = router;
