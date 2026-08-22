"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const db_1 = __importDefault(require("../db"));
const crudFactory_1 = require("../utils/crudFactory");
const errorHandler_1 = require("../utils/errorHandler");
const router = (0, express_1.Router)();
const servicioCtrl = (0, crudFactory_1.crudFactory)(db_1.default.servicio);
router.use(auth_middleware_1.authenticate);
// Override GET to include planes and horarios
router.get('/', async (req, res) => {
    try {
        const data = await db_1.default.servicio.findMany({
            where: { eliminado: false },
            include: {
                planes: { where: { eliminado: false } },
                horarios: { where: { eliminado: false } }
            },
            orderBy: { fecha_creacion: 'desc' }
        });
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
});
router.get('/:id', servicioCtrl.getById);
router.post('/', servicioCtrl.create);
router.put('/:id', servicioCtrl.update);
router.delete('/:id', servicioCtrl.remove);
// Endpoints for nested entities (Planes & Horarios)
router.post('/:id/planes', async (req, res) => {
    try {
        const { tipo_plan, precio, matricula } = req.body;
        if (!tipo_plan || precio === undefined) {
            return res.status(400).json({ error: 'El tipo de plan y el precio son obligatorios.' });
        }
        const data = await db_1.default.plan.create({
            data: {
                tipo_plan,
                precio: Number(precio),
                matricula: matricula ? Number(matricula) : null,
                servicio_id: Number(req.params.id)
            }
        });
        res.status(201).json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
router.delete('/planes/:planId', async (req, res) => {
    try {
        await db_1.default.plan.update({
            where: { id: Number(req.params.planId) },
            data: { eliminado: true }
        });
        res.json({ message: 'Plan eliminado correctamente' });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
router.post('/:id/horarios', async (req, res) => {
    try {
        const { dias, hora_inicio, hora_fin, cupo_maximo } = req.body;
        if (!dias || !hora_inicio || !hora_fin) {
            return res.status(400).json({ error: 'Los días y horarios de inicio/fin son obligatorios.' });
        }
        const data = await db_1.default.horario.create({
            data: {
                dias,
                hora_inicio,
                hora_fin,
                cupo_maximo: cupo_maximo ? Number(cupo_maximo) : 20,
                servicio_id: Number(req.params.id)
            }
        });
        res.status(201).json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
router.delete('/horarios/:horarioId', async (req, res) => {
    try {
        await db_1.default.horario.update({
            where: { id: Number(req.params.horarioId) },
            data: { eliminado: true }
        });
        res.json({ message: 'Horario eliminado correctamente' });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
exports.default = router;
