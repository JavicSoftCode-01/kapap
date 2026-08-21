import { crudFactory } from '../utils/crudFactory';
import prisma from '../db';

const metodoPagoCtrl = crudFactory(prisma.metodoPago);

export const getAllMetodosPago = metodoPagoCtrl.getAll;
export const getMetodoPagoById = metodoPagoCtrl.getById;
export const createMetodoPago = metodoPagoCtrl.create;
export const updateMetodoPago = metodoPagoCtrl.update;
export const deleteMetodoPago = metodoPagoCtrl.remove;
