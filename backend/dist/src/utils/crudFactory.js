"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.crudFactory = void 0;
const errorHandler_1 = require("./errorHandler");
const crudFactory = (model) => {
    return {
        getAll: async (req, res) => {
            try {
                const data = await model.findMany({ where: { eliminado: false } });
                res.json({ data });
            }
            catch (err) {
                (0, errorHandler_1.handleApiError)(err, req, res, 500);
            }
        },
        getById: async (req, res) => {
            try {
                const data = await model.findUnique({ where: { id: Number(req.params.id) } });
                if (!data || data.eliminado)
                    return res.status(404).json({ error: 'Registro no encontrado' });
                res.json({ data });
            }
            catch (err) {
                (0, errorHandler_1.handleApiError)(err, req, res, 500);
            }
        },
        create: async (req, res) => {
            try {
                const data = await model.create({ data: req.body });
                res.status(201).json({ data });
            }
            catch (err) {
                (0, errorHandler_1.handleApiError)(err, req, res, 400);
            }
        },
        update: async (req, res) => {
            try {
                const data = await model.update({
                    where: { id: Number(req.params.id) },
                    data: req.body
                });
                res.json({ data });
            }
            catch (err) {
                (0, errorHandler_1.handleApiError)(err, req, res, 400);
            }
        },
        remove: async (req, res) => {
            try {
                // Soft delete
                await model.update({
                    where: { id: Number(req.params.id) },
                    data: { eliminado: true }
                });
                res.json({ message: 'Eliminado correctamente' });
            }
            catch (err) {
                (0, errorHandler_1.handleApiError)(err, req, res, 400);
            }
        }
    };
};
exports.crudFactory = crudFactory;
