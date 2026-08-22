"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteProducto = exports.updateProducto = exports.createProducto = exports.getProductoById = exports.getProductos = void 0;
const productos_service_1 = require("../services/productos.service");
const errorHandler_1 = require("../utils/errorHandler");
const crudFactory_1 = require("../utils/crudFactory");
const db_1 = __importDefault(require("../db"));
const productoService = new productos_service_1.ProductoService();
const productoCrud = (0, crudFactory_1.crudFactory)(db_1.default.producto);
const getProductos = async (req, res) => {
    try {
        const data = await productoService.getAll();
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
};
exports.getProductos = getProductos;
exports.getProductoById = productoCrud.getById;
const createProducto = async (req, res) => {
    try {
        const data = await productoService.create(req.body);
        res.status(201).json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.createProducto = createProducto;
const updateProducto = async (req, res) => {
    try {
        const data = await productoService.update(Number(req.params.id), req.body);
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.updateProducto = updateProducto;
exports.deleteProducto = productoCrud.remove;
