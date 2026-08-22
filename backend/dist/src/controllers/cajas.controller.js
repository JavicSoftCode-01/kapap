"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cerrarCaja = exports.abrirCaja = exports.getAllCajas = exports.getCajaActiva = void 0;
const cajas_service_1 = require("../services/cajas.service");
const errorHandler_1 = require("../utils/errorHandler");
const cajasService = new cajas_service_1.CajasService();
const getCajaActiva = async (req, res) => {
    try {
        const usuario_id = req.user?.id;
        if (!usuario_id)
            return res.status(401).json({ error: 'No autorizado' });
        const caja = await cajasService.getCajaActiva(usuario_id);
        res.json({ data: caja });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
};
exports.getCajaActiva = getCajaActiva;
const getAllCajas = async (req, res) => {
    try {
        const data = await cajasService.getAll();
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
};
exports.getAllCajas = getAllCajas;
const abrirCaja = async (req, res) => {
    try {
        const { monto_inicial } = req.body;
        const usuario_id = req.user?.id;
        if (!usuario_id)
            return res.status(401).json({ error: 'No autorizado' });
        const caja = await cajasService.abrirCaja(usuario_id, Number(monto_inicial));
        res.status(201).json({ data: caja });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.abrirCaja = abrirCaja;
const cerrarCaja = async (req, res) => {
    try {
        const caja = await cajasService.cerrarCaja(Number(req.params.id));
        res.json({ data: caja });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.cerrarCaja = cerrarCaja;
