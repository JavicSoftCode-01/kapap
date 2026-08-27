import { Request, Response } from 'express';
import { catchAsync } from './catchAsync';

export const crudFactory = (model: any) => {
  return {
    getAll: catchAsync(async (req: Request, res: Response) => {
      const data = await model.findMany({ where: { eliminado: false } });
      res.json({ data });
    }),
    
    getById: catchAsync(async (req: Request, res: Response) => {
      const data = await model.findUnique({ where: { id: Number(req.params.id) } });
      if (!data || data.eliminado) return res.status(404).json({ error: 'Registro no encontrado' });
      res.json({ data });
    }),
    
    create: catchAsync(async (req: Request, res: Response) => {
      const data = await model.create({ data: req.body });
      res.status(201).json({ data });
    }),
    
    update: catchAsync(async (req: Request, res: Response) => {
      const data = await model.update({
        where: { id: Number(req.params.id) },
        data: req.body
      });
      res.json({ data });
    }),
    
    remove: catchAsync(async (req: Request, res: Response) => {
      // Soft delete
      await model.update({
        where: { id: Number(req.params.id) },
        data: { eliminado: true }
      });
      res.json({ message: 'Eliminado correctamente' });
    })
  };
};
