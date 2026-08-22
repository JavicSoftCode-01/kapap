"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClienteService = void 0;
const db_1 = __importDefault(require("../db"));
const validators_1 = require("../utils/validators");
class ClienteService {
    async getAll() {
        return await db_1.default.cliente.findMany({
            where: { eliminado: false },
            include: {
                membresias: {
                    where: { eliminado: false },
                    include: {
                        plan: {
                            include: { servicio: true }
                        },
                        horario: true
                    },
                    orderBy: { fecha_creacion: 'desc' }
                },
                _count: {
                    select: { ventas: { where: { eliminado: false } } }
                }
            },
            orderBy: { fecha_creacion: 'desc' }
        });
    }
    async create(data) {
        if (!data.nombre || !data.cedula || !data.telefono) {
            throw new Error('Nombre, cédula y teléfono son campos obligatorios.');
        }
        if (!(0, validators_1.validateNombreCompleto)(data.nombre)) {
            throw new Error('El nombre es inválido. Máximo 40 caracteres, solo letras y espacios.');
        }
        if (!(0, validators_1.validateCedulaEcuador)(data.cedula)) {
            throw new Error('La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.');
        }
        return await db_1.default.cliente.create({
            data: {
                nombre: data.nombre.trim(),
                cedula: data.cedula.trim(),
                telefono: data.telefono.trim(),
            },
            include: {
                membresias: {
                    include: { plan: { include: { servicio: true } }, horario: true }
                }
            }
        });
    }
    async update(id, data) {
        if (data.nombre && !(0, validators_1.validateNombreCompleto)(data.nombre)) {
            throw new Error('El nombre es inválido. Máximo 40 caracteres, solo letras y espacios.');
        }
        if (data.cedula && !(0, validators_1.validateCedulaEcuador)(data.cedula)) {
            throw new Error('La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.');
        }
        return await db_1.default.cliente.update({
            where: { id },
            data: {
                ...(data.nombre ? { nombre: data.nombre.trim() } : {}),
                ...(data.cedula ? { cedula: data.cedula.trim() } : {}),
                ...(data.telefono ? { telefono: data.telefono.trim() } : {}),
            },
            include: {
                membresias: {
                    include: { plan: { include: { servicio: true } }, horario: true }
                }
            }
        });
    }
    async assignMembresia(cliente_id, plan_id, horario_id, fecha_inicio, meses_duracion) {
        if (!plan_id) {
            throw new Error('Debes seleccionar un plan de membresía.');
        }
        const start = fecha_inicio ? new Date(fecha_inicio) : new Date();
        const end = new Date(start);
        const duracionMeses = Number(meses_duracion) || 1;
        end.setMonth(end.getMonth() + duracionMeses);
        return await db_1.default.membresia.create({
            data: {
                cliente_id,
                plan_id: Number(plan_id),
                horario_id: horario_id ? Number(horario_id) : null,
                fecha_inicio: start,
                fecha_fin: end,
                estado: 'ACTIVA',
            },
            include: {
                plan: { include: { servicio: true } },
                horario: true,
            }
        });
    }
    async updateMembresiaStatus(membresiaId, estado) {
        return await db_1.default.membresia.update({
            where: { id: membresiaId },
            data: { estado },
            include: { plan: { include: { servicio: true } }, horario: true }
        });
    }
}
exports.ClienteService = ClienteService;
