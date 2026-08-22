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
// Generar pago (nómina) para un empleado en un período
router.post('/', async (req, res) => {
    try {
        const { empleado_id, periodo, bonos, deducciones } = req.body;
        const empleado = await db_1.default.empleado.findUnique({ where: { id: Number(empleado_id) } });
        if (!empleado)
            return res.status(404).json({ error: 'Empleado no encontrado' });
        let monto_base = Number(empleado.salario_base);
        let horas = null;
        // Si es por hora, calcular con las horas del período
        if (empleado.tipo_pago === 'POR_HORA') {
            const periodoDate = new Date(`${periodo}-01`);
            const mes_siguiente = new Date(periodoDate.getFullYear(), periodoDate.getMonth() + 1, 1);
            const asistencias = await db_1.default.asistencia.findMany({
                where: {
                    empleado_id: Number(empleado_id),
                    fecha: { gte: periodoDate, lt: mes_siguiente }
                }
            });
            horas = asistencias.reduce((acc, a) => acc + Number(a.horas_trabajadas), 0);
            monto_base = horas * Number(empleado.salario_base);
        }
        const bonos_n = Number(bonos || 0);
        const deducciones_n = Number(deducciones || 0);
        const total = monto_base + bonos_n - deducciones_n;
        const data = await db_1.default.pagoEmpleado.create({
            data: {
                empleado_id: Number(empleado_id),
                periodo,
                horas,
                monto_base,
                bonos: bonos_n,
                deducciones: deducciones_n,
                total
            },
            include: {
                empleado: { select: { nombre: true, cargo: true } }
            }
        });
        res.status(201).json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
// Marcar pago como realizado
router.patch('/:id/pagar', async (req, res) => {
    try {
        const data = await db_1.default.pagoEmpleado.update({
            where: { id: Number(req.params.id) },
            data: { estado: 'PAGADO', fecha_pago: new Date() },
            include: { empleado: { select: { nombre: true, cargo: true } } }
        });
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
// Listar nómina
router.get('/', async (req, res) => {
    try {
        const { periodo } = req.query;
        const data = await db_1.default.pagoEmpleado.findMany({
            where: {
                ...(periodo ? { periodo: String(periodo) } : {}),
            },
            include: { empleado: { select: { nombre: true, cargo: true, tipo_pago: true } } },
            orderBy: { fecha_creacion: 'desc' }
        });
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
});
exports.default = router;
