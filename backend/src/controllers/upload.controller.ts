import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';

// Endpoint para subir comprobante de transferencia
export const uploadComprobante = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se ha proporcionado ninguna imagen de comprobante.' });
  }

  const relativeUrl = `/uploads/transacciones/${req.file.filename}`;
  res.status(201).json({
    data: {
      url: relativeUrl,
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
    },
  });
});
