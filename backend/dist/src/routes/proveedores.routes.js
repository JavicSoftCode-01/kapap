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
const validators_1 = require("../utils/validators");
const router = (0, express_1.Router)();
const proveedorCtrl = (0, crudFactory_1.crudFactory)(db_1.default.proveedor);
router.use(auth_middleware_1.authenticate);
// Listar proveedores incluyendo contador de productos suministrados
router.get('/', async (req, res) => {
    try {
        const data = await db_1.default.proveedor.findMany({
            where: { eliminado: false },
            include: {
                _count: {
                    select: { productos: { where: { eliminado: false } } }
                }
            },
            orderBy: { fecha_creacion: 'desc' }
        });
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
});
router.get('/:id', proveedorCtrl.getById);
router.post('/', async (req, res) => {
    try {
        const { ruc_cedula } = req.body;
        if (ruc_cedula && ruc_cedula.length === 10 && !(0, validators_1.validateCedulaEcuador)(ruc_cedula)) {
            return res.status(400).json({ error: 'La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.' });
        }
        // Para RUC (13 dígitos) se podría añadir validación después. 
        // Por ahora solo validamos si envían 10 dígitos asumiendo cédula,
        // o aplicamos si estrictamente requiere cédula.
        // El requerimiento dice: "en todo lo que tiene que ver cédula".
        // Si la regla aplica estricto a que solo sean 10 dígitos en ese campo de proveedores:
        // Pero es ruc_cedula. Voy a aplicar validación si intentan pasar 10 dígitos (cédula).
        // Llamar al factory manual
        const data = await db_1.default.proveedor.create({ data: req.body });
        res.status(201).json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
router.put('/:id', async (req, res) => {
    try {
        const { ruc_cedula } = req.body;
        if (ruc_cedula && ruc_cedula.length === 10 && !(0, validators_1.validateCedulaEcuador)(ruc_cedula)) {
            return res.status(400).json({ error: 'La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.' });
        }
        const data = await db_1.default.proveedor.update({
            where: { id: Number(req.params.id) },
            data: req.body
        });
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
});
router.delete('/:id', proveedorCtrl.remove);
exports.default = router;
