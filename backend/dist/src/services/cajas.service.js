"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CajasService = void 0;
const db_1 = __importDefault(require("../db"));
class CajasService {
    async getCajaActiva(usuario_id) {
        return await db_1.default.caja.findFirst({
            where: {
                usuario_id,
                fecha_cierre: null,
                eliminado: false,
            },
            include: {
                usuario: { select: { username: true } },
                ventas: {
                    where: { eliminado: false },
                    include: { pagos: true, detalles: true },
                },
            },
        });
    }
    async getAll() {
        return await db_1.default.caja.findMany({
            orderBy: { fecha_creacion: 'desc' },
            include: { usuario: { select: { username: true } } }
        });
    }
    async abrirCaja(usuario_id, monto_inicial) {
        if (monto_inicial === undefined || monto_inicial < 0) {
            throw new Error('El monto inicial debe ser un número mayor o igual a 0.');
        }
        const cajaAbierta = await db_1.default.caja.findFirst({
            where: { usuario_id, fecha_cierre: null, eliminado: false }
        });
        if (cajaAbierta) {
            throw new Error('Ya tienes una sesión de caja abierta activa.');
        }
        return await db_1.default.caja.create({
            data: {
                usuario_id,
                monto_inicial
            }
        });
    }
    async cerrarCaja(caja_id) {
        return await db_1.default.caja.update({
            where: { id: caja_id },
            data: { fecha_cierre: new Date() }
        });
    }
}
exports.CajasService = CajasService;
