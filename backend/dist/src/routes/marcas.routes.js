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
const router = (0, express_1.Router)();
const marcaCtrl = (0, crudFactory_1.crudFactory)(db_1.default.marca);
router.use(auth_middleware_1.authenticate);
// Listar marcas con contador de productos y lista de artículos asociados
router.get('/', async (req, res) => {
    try {
        const data = await db_1.default.marca.findMany({
            where: { eliminado: false },
            include: {
                _count: {
                    select: { productos: { where: { eliminado: false } } }
                },
                productos: {
                    where: { eliminado: false },
                    select: { id: true, nombre: true, stock: true, pvp: true }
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
router.get('/:id', marcaCtrl.getById);
router.post('/', marcaCtrl.create);
router.put('/:id', marcaCtrl.update);
router.delete('/:id', marcaCtrl.remove);
exports.default = router;
