"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getVentas = exports.createVenta = void 0;
const ventas_service_1 = require("../services/ventas.service");
const errorHandler_1 = require("../utils/errorHandler");
const ventaService = new ventas_service_1.VentaService();
const createVenta = async (req, res) => {
    try {
        const data = await ventaService.createVenta(req.body);
        res.status(201).json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.createVenta = createVenta;
const getVentas = async (req, res) => {
    try {
        const data = await ventaService.getAll();
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
};
exports.getVentas = getVentas;
