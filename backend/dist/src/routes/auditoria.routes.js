"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = __importDefault(require("../db"));
const errorHandler_1 = require("../utils/errorHandler");
const router = (0, express_1.Router)();
/**
 * GET /api/v1/auditoria
 * Retorna los logs de trazabilidad y eventos de seguridad y operación del sistema
 */
router.get('/', async (req, res) => {
    try {
        // 1. Obtener aperturas y cierres de caja
        const cajas = await db_1.default.caja.findMany({
            include: { usuario: { select: { username: true } } },
            orderBy: { fecha_creacion: 'desc' },
            take: 25,
        });
        // 2. Obtener ventas y pagos
        const ventas = await db_1.default.venta.findMany({
            include: {
                cliente: { select: { nombre: true } },
                caja: { include: { usuario: { select: { username: true } } } },
                pagos: { include: { metodo_pago: { select: { nombre: true } } } },
            },
            orderBy: { fecha_creacion: 'desc' },
            take: 25,
        });
        // 3. Obtener pagos de nómina
        const pagosNomina = await db_1.default.pagoEmpleado.findMany({
            include: { empleado: { select: { nombre: true, cargo: true } } },
            orderBy: { fecha_creacion: 'desc' },
            take: 20,
        });
        // 4. Obtener nuevos clientes / alumnos registrados
        const clientes = await db_1.default.cliente.findMany({
            orderBy: { fecha_creacion: 'desc' },
            take: 20,
        });
        // 5. Obtener cuentas de usuario
        const usuarios = await db_1.default.usuario.findMany({
            orderBy: { fecha_creacion: 'desc' },
            take: 20,
        });
        // Unificar y formatear eventos cronológicos de auditoría
        const eventos = [];
        // Formatear cajas
        cajas.forEach((c) => {
            eventos.push({
                id: `caja-open-${c.id}`,
                modulo: 'CAJA',
                accion: `Apertura de Turno de Caja #${c.id}`,
                detalle: `Fondo inicial registrado: $${Number(c.monto_inicial).toFixed(2)}`,
                usuario: c.usuario?.username ? `@${c.usuario.username}` : '@sistema',
                nivel: 'SUCCESS',
                fecha: c.fecha_apertura.toISOString(),
            });
            if (c.fecha_cierre) {
                eventos.push({
                    id: `caja-close-${c.id}`,
                    modulo: 'CAJA',
                    accion: `Cierre y Arqueo de Caja #${c.id}`,
                    detalle: `Turno finalizado y conciliado en base de datos`,
                    usuario: c.usuario?.username ? `@${c.usuario.username}` : '@sistema',
                    nivel: 'WARNING',
                    fecha: c.fecha_cierre.toISOString(),
                });
            }
        });
        // Formatear ventas
        ventas.forEach((v) => {
            const metodo = v.pagos[0]?.metodo_pago?.nombre || 'General';
            eventos.push({
                id: `venta-${v.id}`,
                modulo: 'VENTAS',
                accion: `Emisión de Venta / Recibo #${v.id}`,
                detalle: `Monto total: $${Number(v.total).toFixed(2)} (${metodo}) · Cliente: ${v.cliente?.nombre || 'Consumidor Final'}`,
                usuario: v.caja?.usuario?.username ? `@${v.caja.usuario.username}` : '@caja',
                nivel: 'SUCCESS',
                fecha: v.fecha_creacion.toISOString(),
            });
        });
        // Formatear nómina
        pagosNomina.forEach((p) => {
            eventos.push({
                id: `nomina-${p.id}`,
                modulo: 'NÓMINA',
                accion: `Liquidación de Nómina (${p.periodo})`,
                detalle: `Instructor: ${p.empleado.nombre} · Total: $${Number(p.total).toFixed(2)} [${p.estado}]`,
                usuario: '@administrador',
                nivel: p.estado === 'PAGADO' ? 'SUCCESS' : 'INFO',
                fecha: p.fecha_creacion.toISOString(),
            });
        });
        // Formatear alumnos
        clientes.forEach((cli) => {
            eventos.push({
                id: `cliente-${cli.id}`,
                modulo: 'ALUMNOS',
                accion: `Alta de Alumno en Directorio`,
                detalle: `${cli.nombre} (CI: ${cli.cedula})`,
                usuario: '@recepcion',
                nivel: 'INFO',
                fecha: cli.fecha_creacion.toISOString(),
            });
        });
        // Formatear usuarios
        usuarios.forEach((u) => {
            eventos.push({
                id: `user-${u.id}`,
                modulo: 'AUTENTICACIÓN',
                accion: `Cuenta de Usuario Registrada`,
                detalle: `@${u.username} con rol ${u.rol}`,
                usuario: `@${u.username}`,
                nivel: u.rol === 'ADMIN' ? 'CRITICAL' : 'INFO',
                fecha: u.fecha_creacion.toISOString(),
            });
        });
        // Ordenar cronológicamente (más recientes primero)
        eventos.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
        res.json({
            success: true,
            data: eventos,
            meta: {
                total_eventos: eventos.length,
                consultado_en: new Date().toISOString(),
            },
        });
    }
    catch (error) {
        (0, errorHandler_1.handleApiError)(error, req, res);
    }
});
exports.default = router;
