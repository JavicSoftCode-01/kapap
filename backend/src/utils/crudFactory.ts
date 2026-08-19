import { Request, Response } from 'express';

export const crudFactory = (model: any) => {
  return {
    getAll: async (req: Request, res: Response) => {
      try {
        const data = await model.findMany({ where: { eliminado: false } });
        res.json({ data });
      } catch (err: any) {
        res.status(500).json({ error: err.message });
      }
    },
    getById: async (req: Request, res: Response) => {
      try {
        const data = await model.findUnique({ where: { id: Number(req.params.id) } });
        if (!data || data.eliminado) return res.status(404).json({ error: 'Not found' });
        res.json({ data });
      } catch (err: any) {
        res.status(500).json({ error: err.message });
      }
    },
    create: async (req: Request, res: Response) => {
      try {
        const data = await model.create({ data: req.body });
        res.status(201).json({ data });
      } catch (err: any) {
        res.status(400).json({ error: err.message });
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
        res.status(400).json({ error: err.message });
      }
    },
    remove: async (req: Request, res: Response) => {
      try {
        // Soft delete
        await model.update({
          where: { id: Number(req.params.id) },
          data: { eliminado: true }
        });
        res.json({ message: 'Deleted successfully' });
      } catch (err: any) {
        res.status(400).json({ error: err.message });
      }
    }
  };
};
