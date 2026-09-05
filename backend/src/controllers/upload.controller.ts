import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';

// Endpoint para subir comprobante de transferencia
export const uploadComprobante = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se ha proporcionado ninguna imagen de comprobante.' });
  }

  const modulo = String(req.body?.modulo || req.query?.modulo || 'pos').toLowerCase() === 'nomina' ? 'nomina' : 'pos';
  const relativeUrl = `/uploads/transacciones/${modulo}/${req.file.filename}`;
  res.status(201).json({
    data: {
      url: relativeUrl,
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
    },
  });
});
