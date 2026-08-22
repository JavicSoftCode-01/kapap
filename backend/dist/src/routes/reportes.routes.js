"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const db_1 = __importDefault(require("../db"));
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticate);
// Resumen del dashboard gerencial
router.get('/resumen', async (_req, res) => {
    try {
        const hoy = new Date();
        const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        const inicioSemana = new Date(hoy);
        inicioSemana.setDate(hoy.getDate() - hoy.getDay());
        const [totalClientes, membresiasActivas, ventasMes, stockBajo, empleadosActivos, ventasHoy, nominaPendiente] = await Promise.all([
            db_1.default.cliente.count({ where: { eliminado: false } }),
            db_1.default.membresia.count({ where: { estado: 'ACTIVA', eliminado: false } }),
            db_1.default.venta.aggregate({
                _sum: { total: true },
                where: {
                    eliminado: false,
                    fecha_creacion: { gte: inicioMes }
                }
            }),
            db_1.default.producto.findMany({
                where: { eliminado: false, stock: { lte: 5 } },
                select: { id: true, nombre: true, stock: true }
            }),
            db_1.default.empleado.count({ where: { eliminado: false } }),
            db_1.default.venta.aggregate({
                _sum: { total: true },
                _count: true,
                where: {
                    eliminado: false,
                    fecha_creacion: {
                        gte: new Date(hoy.setHours(0, 0, 0, 0)),
                        lte: new Date(hoy.setHours(23, 59, 59, 999))
                    }
                }
            }),
            db_1.default.pagoEmpleado.aggregate({
                _sum: { total: true },
                where: { estado: 'PENDIENTE' }
            })
        ]);
        res.json({
            data: {
                clientes: totalClientes,
                membresias_activas: membresiasActivas,
                ingresos_mes: ventasMes._sum.total ?? 0,
                ingresos_hoy: ventasHoy._sum.total ?? 0,
                ventas_hoy_count: ventasHoy._count,
                empleados: empleadosActivos,
                stock_bajo: stockBajo,
                nomina_pendiente: nominaPendiente._sum.total ?? 0
            }
        });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// Ventas agrupadas por día (últimos 30 días)
router.get('/ventas-recientes', async (_req, res) => {
    try {
        const hace30dias = new Date();
        hace30dias.setDate(hace30dias.getDate() - 30);
        const ventas = await db_1.default.venta.findMany({
            where: { eliminado: false, fecha_creacion: { gte: hace30dias } },
            select: { total: true, fecha_creacion: true, tipo_venta: true },
            orderBy: { fecha_creacion: 'asc' }
        });
        res.json({ data: ventas });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
exports.default = router;
