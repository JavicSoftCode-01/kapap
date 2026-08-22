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
const phoneValidator_1 = require("../utils/phoneValidator");
const validators_1 = require("../utils/validators");
const router = (0, express_1.Router)();
const empleadoCtrl = (0, crudFactory_1.crudFactory)(db_1.default.empleado);
router.use(auth_middleware_1.authenticate);
// Listar empleados activos con historial de asistencias y pagos
router.get('/', async (req, res) => {
    try {
        const data = await db_1.default.empleado.findMany({
            where: { eliminado: false },
            include: {
                _count: {
                    select: {
                        asistencias: true,
                        pagos: true,
                    }
                },
                asistencias: {
                    take: 5,
                    orderBy: { fecha: 'desc' }
                }
            },
            orderBy: { nombre: 'asc' }
        });
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
});
router.get('/:id', empleadoCtrl.getById);
router.post('/', async (req, res) => {
    try {
        const { nombre, cedula, telefono, cargo, tipo_pago, salario_base } = req.body;
        if (!nombre || !cedula || !cargo || !tipo_pago || salario_base === undefined) {
            return res.status(400).json({ error: 'Nombre, cédula, cargo, modalidad de pago y salario son obligatorios.' });
        }
        if (!(0, validators_1.validateNombreCompleto)(nombre)) {
            return res.status(400).json({ error: 'El nombre es inválido. Máximo 40 caracteres, solo letras y espacios.' });
        }
        if (!(0, validators_1.validateCedulaEcuador)(cedula)) {
            return res.status(400).json({ error: 'La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.' });
        }
        let normalizedPhone = null;
        if (telefono) {
            const phoneValidation = (0, phoneValidator_1.normalizeAndValidatePhone)(telefono);
            if (phoneValidation.error) {
                return res.status(400).json({ error: phoneValidation.error });
            }
            normalizedPhone = phoneValidation.phone;
        }
        const data = await db_1.default.empleado.create({
            data: {
                nombre: nombre.trim(),
                cedula: cedula.trim(),
                telefono: normalizedPhone,
                cargo: cargo.trim(),
                tipo_pago,
                salario_base: Number(salario_base),
            }
        });
        res.status(201).json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
router.put('/:id', async (req, res) => {
    try {
        const { nombre, cedula, telefono, cargo, tipo_pago, salario_base } = req.body;
        if (nombre && !(0, validators_1.validateNombreCompleto)(nombre)) {
            return res.status(400).json({ error: 'El nombre es inválido. Máximo 40 caracteres, solo letras y espacios.' });
        }
        if (cedula && !(0, validators_1.validateCedulaEcuador)(cedula)) {
            return res.status(400).json({ error: 'La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.' });
        }
        let normalizedPhone = undefined;
        if (telefono !== undefined) {
            if (telefono) {
                const phoneValidation = (0, phoneValidator_1.normalizeAndValidatePhone)(telefono);
                if (phoneValidation.error) {
                    return res.status(400).json({ error: phoneValidation.error });
                }
                normalizedPhone = phoneValidation.phone;
            }
            else {
                normalizedPhone = null;
            }
        }
        const data = await db_1.default.empleado.update({
            where: { id: Number(req.params.id) },
            data: {
                ...(nombre ? { nombre: nombre.trim() } : {}),
                ...(cedula ? { cedula: cedula.trim() } : {}),
                ...(normalizedPhone !== undefined ? { telefono: normalizedPhone } : {}),
                ...(cargo ? { cargo: cargo.trim() } : {}),
                ...(tipo_pago ? { tipo_pago } : {}),
                ...(salario_base !== undefined ? { salario_base: Number(salario_base) } : {}),
            }
        });
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
router.delete('/:id', empleadoCtrl.remove);
// Registrar asistencia
router.post('/:id/asistencia', async (req, res) => {
    try {
        const { hora_entrada, hora_salida, horas_trabajadas, observacion } = req.body;
        const data = await db_1.default.asistencia.create({
            data: {
                empleado_id: Number(req.params.id),
                hora_entrada: hora_entrada || null,
                hora_salida: hora_salida || null,
                horas_trabajadas: horas_trabajadas ? Number(horas_trabajadas) : 0,
                observacion: observacion ? observacion.trim() : null,
            }
        });
        res.status(201).json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
// Obtener asistencias del empleado
router.get('/:id/asistencia', async (req, res) => {
    try {
        const data = await db_1.default.asistencia.findMany({
            where: { empleado_id: Number(req.params.id) },
            orderBy: { fecha: 'desc' }
        });
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
});
exports.default = router;
