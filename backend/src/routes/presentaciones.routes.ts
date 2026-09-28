import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as presentacionesController from '../controllers/presentaciones.controller';

const router = Router();

router.use(authenticate);

router.get('/', presentacionesController.getPresentaciones);
router.get('/:id', presentacionesController.getPresentacionById);
router.post('/', presentacionesController.createPresentacion);
router.put('/:id', presentacionesController.updatePresentacion);
router.delete('/:id', presentacionesController.deletePresentacion);

export default router;
