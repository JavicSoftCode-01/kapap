import { Request, Response } from 'express';
import { handleApiError } from './errorHandler';

export const crudFactory = (model: any) => {
  return {
    getAll: async (req: Request, res: Response) => {
      try {
        const data = await model.findMany({ where: { eliminado: false } });
        res.json({ data });
      } catch (err: any) {
        handleApiError(err, req, res, 500);
      }
    },
    getById: async (req: Request, res: Response) => {
      try {
        const data = await model.findUnique({ where: { id: Number(req.params.id) } });
        if (!data || data.eliminado) return res.status(404).json({ error: 'Registro no encontrado' });
        res.json({ data });
      } catch (err: any) {
        handleApiError(err, req, res, 500);
      }
    },
    create: async (req: Request, res: Response) => {
      try {
        const data = await model.create({ data: req.body });
        res.status(201).json({ data });
      } catch (err: any) {
        handleApiError(err, req, res, 400);
      }
    },
    update: async (req: Request, res: Response) => {
      try {
        const data = await model.update({
          where: { id: Number(req.params.id) },
          data: req.body
        });
        res.json({ data });
      } catch (err: any) {
        handleApiError(err, req, res, 400);
      }
    },
    remove: async (req: Request, res: Response) => {
      try {
        // Soft delete
        await model.update({
          where: { id: Number(req.params.id) },
          data: { eliminado: true }
        });
        res.json({ message: 'Eliminado correctamente' });
      } catch (err: any) {
        handleApiError(err, req, res, 400);
      }
    }
  };
};
