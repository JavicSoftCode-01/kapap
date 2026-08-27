import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as modalidadesPagoController from '../controllers/modalidadesPago.controller';

const router = Router();

// Todas las rutas de catálogo suelen estar protegidas en el backend
router.use(authenticate);

// Obtener todas las modalidades
router.get('/', modalidadesPagoController.getModalidades);

// Crear nueva modalidad
router.post('/', modalidadesPagoController.createModalidad);

// Actualizar modalidad
router.put('/:id', modalidadesPagoController.updateModalidad);

// Eliminar (Soft Delete)
router.delete('/:id', modalidadesPagoController.deleteModalidad);

export default router;
