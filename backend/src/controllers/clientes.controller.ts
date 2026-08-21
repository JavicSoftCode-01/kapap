import { Request, Response } from 'express';
import { ClienteService } from '../services/clientes.service';
import { handleApiError } from '../utils/errorHandler';
import { crudFactory } from '../utils/crudFactory';
import prisma from '../db';

const clienteService = new ClienteService();
const clienteCrud = crudFactory(prisma.cliente);

export const getClientes = async (req: Request, res: Response) => {
  try {
    const data = await clienteService.getAll();
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
};

export const getClienteById = clienteCrud.getById;

export const createCliente = async (req: Request, res: Response) => {
  try {
    const data = await clienteService.create(req.body);
    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

export const updateCliente = async (req: Request, res: Response) => {
  try {
    const data = await clienteService.update(Number(req.params.id), req.body);
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

export const deleteCliente = clienteCrud.remove;

export const assignMembresia = async (req: Request, res: Response) => {
  try {
    const { plan_id, horario_id, fecha_inicio, meses_duracion } = req.body;
    const data = await clienteService.assignMembresia(
      Number(req.params.id),
      plan_id,
      horario_id,
      fecha_inicio,
      meses_duracion
    );
    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

export const updateMembresiaStatus = async (req: Request, res: Response) => {
  try {
    const data = await clienteService.updateMembresiaStatus(
      Number(req.params.membresiaId),
      req.body.estado
    );
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};
