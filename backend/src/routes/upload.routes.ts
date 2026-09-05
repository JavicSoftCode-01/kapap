import { Router, Request } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticate } from '../middlewares/auth.middleware';
import * as uploadController from '../controllers/upload.controller';

const router = Router();

// Directorio físico base de transacciones: backend/uploads/transacciones
const baseUploadDir = path.join(__dirname, '../../uploads/transacciones');
const posUploadDir = path.join(baseUploadDir, 'pos');
const nominaUploadDir = path.join(baseUploadDir, 'nomina');

if (!fs.existsSync(posUploadDir)) {
  fs.mkdirSync(posUploadDir, { recursive: true });
}
if (!fs.existsSync(nominaUploadDir)) {
  fs.mkdirSync(nominaUploadDir, { recursive: true });
}

// Función para sanitizar cadenas a formato seguro para nombres de archivo
const sanitizeName = (val: any, fallback: string): string => {
  if (!val || typeof val !== 'string') return fallback;
  const cleaned = val
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Eliminar tildes y diacríticos
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
};

// Formato de fecha y hora local: YYYY-MM-DD_HH-mm
const getFormattedTimestamp = (): string => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const datePart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const timePart = `${pad(now.getHours())}-${pad(now.getMinutes())}`;
  return `${datePart}_${timePart}`;
};

// Configuración de Multer DiskStorage
const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const modulo = String(req.body?.modulo || req.query?.modulo || 'pos').toLowerCase();
    const dest = modulo === 'nomina' ? nominaUploadDir : posUploadDir;
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const modulo = String(req.body?.modulo || req.query?.modulo || 'pos').toLowerCase();
    const timestamp = getFormattedTimestamp();

    if (modulo === 'nomina') {
      // Formato nómina: empleador_[nombre]_[metodo]_[fecha_hora]
      const personaRaw = req.body?.persona || req.query?.persona || req.body?.empleado || 'empleado';
      const metodoRaw = req.body?.metodo || req.query?.metodo || req.body?.metodo_pago || 'efectivo';
      const persona = sanitizeName(personaRaw, 'empleado');
      const metodo = sanitizeName(metodoRaw, 'efectivo');
      
      let finalName = `empleador_${persona}_${metodo}_${timestamp}${ext}`;
      const targetPath = path.join(nominaUploadDir, finalName);
      if (fs.existsSync(targetPath)) {
        finalName = `empleador_${persona}_${metodo}_${timestamp}-${new Date().getSeconds()}${ext}`;
      }
      cb(null, finalName);
    } else {
      // Formato POS: cliente_[nombre]_[metodo]_[fecha_hora]
      const personaRaw = req.body?.persona || req.query?.persona || req.body?.cliente || 'consumidor_final';
      const metodoRaw = req.body?.metodo || req.query?.metodo || req.body?.metodo_pago || 'efectivo';
      const persona = sanitizeName(personaRaw, 'consumidor_final');
      const metodo = sanitizeName(metodoRaw, 'efectivo');

      let finalName = `cliente_${persona}_${metodo}_${timestamp}${ext}`;
      const targetPath = path.join(posUploadDir, finalName);
      if (fs.existsSync(targetPath)) {
        finalName = `cliente_${persona}_${metodo}_${timestamp}-${new Date().getSeconds()}${ext}`;
      }
      cb(null, finalName);
    }
  },
});

// Filtro para aceptar únicamente imágenes
const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Formato de archivo no válido. Solo se permiten imágenes (JPG, PNG, WEBP).'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // Máximo 10 MB
  },
});

// Endpoint para subir comprobante de transacciones (POS y Nómina)
router.post(
  '/comprobante',
  authenticate,
  upload.single('comprobante'),
  uploadController.uploadComprobante
);

export default router;
