"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteMetodoPago = exports.updateMetodoPago = exports.createMetodoPago = exports.getMetodoPagoById = exports.getAllMetodosPago = void 0;
const crudFactory_1 = require("../utils/crudFactory");
const db_1 = __importDefault(require("../db"));
const metodoPagoCtrl = (0, crudFactory_1.crudFactory)(db_1.default.metodoPago);
exports.getAllMetodosPago = metodoPagoCtrl.getAll;
exports.getMetodoPagoById = metodoPagoCtrl.getById;
exports.createMetodoPago = metodoPagoCtrl.create;
exports.updateMetodoPago = metodoPagoCtrl.update;
exports.deleteMetodoPago = metodoPagoCtrl.remove;
