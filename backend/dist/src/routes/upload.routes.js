"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
// Directorio físico de destino: backend/uploads/transacciones
const uploadDir = path_1.default.join(__dirname, '../../uploads/transacciones');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
// Configuración de Multer DiskStorage
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname).toLowerCase() || '.jpg';
        const uniqueName = `comprobante-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
        cb(null, uniqueName);
    },
});
// Filtro para aceptar únicamente imágenes
const fileFilter = (_req, file, cb) => {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error('Formato de archivo no válido. Solo se permiten imágenes (JPG, PNG, WEBP).'));
    }
};
const upload = (0, multer_1.default)({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024, // Máximo 10 MB
    },
});
// Endpoint para subir comprobante de transferencia
router.post('/comprobante', auth_middleware_1.authenticate, upload.single('comprobante'), (req, res) => {
    try {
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
    }
    catch (err) {
        res.status(500).json({ error: err.message || 'Error al procesar la subida del comprobante.' });
    }
});
exports.default = router;
