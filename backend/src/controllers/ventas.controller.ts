import { Request, Response } from 'express';
import { VentaService } from '../services/ventas.service';
import { handleApiError } from '../utils/errorHandler';

const ventaService = new VentaService();

export const createVenta = async (req: Request, res: Response) => {
  try {
    const data = await ventaService.createVenta(req.body);
    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

export const getVentas = async (req: Request, res: Response) => {
  try {
    const data = await ventaService.getAll();
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
};
