"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
// Obtener todas las modalidades (no eliminadas)
router.get('/', async (req, res) => {
    try {
        const modalidades = await prisma.modalidadPago.findMany({
            where: { eliminado: false },
            orderBy: { fecha_creacion: 'asc' },
        });
        res.json({ data: modalidades });
    }
    catch (error) {
        res.status(500).json({ error: 'Error al obtener modalidades de pago' });
    }
});
// Crear nueva modalidad
router.post('/', async (req, res) => {
    try {
        const { nombre, descripcion, valor_defecto, estado } = req.body;
        if (!nombre) {
            return res.status(400).json({ error: 'El nombre es requerido' });
        }
        const existe = await prisma.modalidadPago.findUnique({
            where: { nombre },
        });
        if (existe && !existe.eliminado) {
            return res.status(400).json({ error: 'Ya existe una modalidad con ese nombre' });
        }
        // Si existía pero estaba eliminado lógicamente, reactivamos
        if (existe && existe.eliminado) {
            const modalidadReactivada = await prisma.modalidadPago.update({
                where: { id: existe.id },
                data: {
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
                nombre,
                descripcion,
                valor_defecto: valor_defecto || 0,
                estado: estado !== undefined ? estado : true,
            },
        });
        res.json({ message: 'Modalidad creada exitosamente', data: nuevaModalidad });
    }
    catch (error) {
        res.status(500).json({ error: 'Error al crear la modalidad de pago' });
    }
});
// Actualizar modalidad
router.put('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { nombre, descripcion, valor_defecto, estado } = req.body;
        if (nombre) {
            const existe = await prisma.modalidadPago.findFirst({
                where: { nombre, NOT: { id } },
            });
            if (existe && !existe.eliminado) {
                return res.status(400).json({ error: 'Ya existe otra modalidad con ese nombre' });
            }
        }
        const modalidadActualizada = await prisma.modalidadPago.update({
            where: { id },
            data: {
                nombre,
                descripcion,
                valor_defecto,
                estado,
            },
        });
        res.json({ message: 'Modalidad actualizada', data: modalidadActualizada });
    }
    catch (error) {
        res.status(500).json({ error: 'Error al actualizar modalidad' });
    }
});
// Eliminación lógica
router.delete('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        await prisma.modalidadPago.update({
            where: { id },
            data: { eliminado: true, estado: false },
        });
        res.json({ message: 'Modalidad eliminada correctamente' });
    }
    catch (error) {
        res.status(500).json({ error: 'Error al eliminar modalidad' });
    }
});
exports.default = router;
