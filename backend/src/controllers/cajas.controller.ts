import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { CajasService } from '../services/cajas.service';
import { handleApiError } from '../utils/errorHandler';

const cajasService = new CajasService();

export const getCajaActiva = async (req: AuthRequest, res: Response) => {
  try {
    const usuario_id = req.user?.id;
    if (!usuario_id) return res.status(401).json({ error: 'No autorizado' });

    const caja = await cajasService.getCajaActiva(usuario_id);
    res.json({ data: caja });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
};

export const getAllCajas = async (req: Request, res: Response) => {
  try {
    const data = await cajasService.getAll();
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
};

export const abrirCaja = async (req: AuthRequest, res: Response) => {
  try {
    const { monto_inicial } = req.body;
    const usuario_id = req.user?.id;
    if (!usuario_id) return res.status(401).json({ error: 'No autorizado' });

    const caja = await cajasService.abrirCaja(usuario_id, Number(monto_inicial));
    res.status(201).json({ data: caja });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};

export const cerrarCaja = async (req: Request, res: Response) => {
  try {
    const caja = await cajasService.cerrarCaja(Number(req.params.id));
    res.json({ data: caja });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
};
