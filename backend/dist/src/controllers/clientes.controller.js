"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateMembresiaStatus = exports.assignMembresia = exports.deleteCliente = exports.updateCliente = exports.createCliente = exports.getClienteById = exports.getClientes = void 0;
const clientes_service_1 = require("../services/clientes.service");
const errorHandler_1 = require("../utils/errorHandler");
const crudFactory_1 = require("../utils/crudFactory");
const db_1 = __importDefault(require("../db"));
const clienteService = new clientes_service_1.ClienteService();
const clienteCrud = (0, crudFactory_1.crudFactory)(db_1.default.cliente);
const getClientes = async (req, res) => {
    try {
        const data = await clienteService.getAll();
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 500);
    }
};
exports.getClientes = getClientes;
exports.getClienteById = clienteCrud.getById;
const createCliente = async (req, res) => {
    try {
        const data = await clienteService.create(req.body);
        res.status(201).json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.createCliente = createCliente;
const updateCliente = async (req, res) => {
    try {
        const data = await clienteService.update(Number(req.params.id), req.body);
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.updateCliente = updateCliente;
exports.deleteCliente = clienteCrud.remove;
const assignMembresia = async (req, res) => {
    try {
        const { plan_id, horario_id, fecha_inicio, meses_duracion } = req.body;
        const data = await clienteService.assignMembresia(Number(req.params.id), plan_id, horario_id, fecha_inicio, meses_duracion);
        res.status(201).json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.assignMembresia = assignMembresia;
const updateMembresiaStatus = async (req, res) => {
    try {
        const data = await clienteService.updateMembresiaStatus(Number(req.params.membresiaId), req.body.estado);
        res.json({ data });
    }
    catch (err) {
        (0, errorHandler_1.handleApiError)(err, req, res, 400);
    }
};
exports.updateMembresiaStatus = updateMembresiaStatus;
