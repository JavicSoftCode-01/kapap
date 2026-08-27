import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as proveedoresController from '../controllers/proveedores.controller';

const router = Router();

router.use(authenticate);

// Listar proveedores incluyendo contador de productos suministrados
router.get('/', proveedoresController.getProveedores);
router.get('/:id', proveedoresController.getProveedorById);
router.post('/', proveedoresController.createProveedor);
router.put('/:id', proveedoresController.updateProveedor);
router.delete('/:id', proveedoresController.deleteProveedor);

export default router;
