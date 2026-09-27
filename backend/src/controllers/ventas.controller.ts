import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { catchAsync } from '../utils/catchAsync';
import { VentasService } from '../services/ventas.service';

/**
 * Controlador HTTP de Ventas (Delgado / SRP).
 * Delega la lógica de negocio, validaciones y persistencia transaccional a VentasService.
 */
export const createVenta = catchAsync(async (req: AuthRequest, res: Response) => {
  const result = await VentasService.processSale({
    ...req.body,
    usuario_id: req.user?.id || 1,
  });

  res.status(201).json({ data: result });
});

export const getVentas = catchAsync(async (req: Request, res: Response) => {
  const result = await VentasService.getVentasList(req.query);
  res.json(result);
});
