import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as marcasController from '../controllers/marcas.controller';

const router = Router();

router.use(authenticate);

// Listar marcas con contador de productos y lista de artículos asociados
router.get('/', marcasController.getMarcas);

router.get('/:id', marcasController.getMarcaById);
router.post('/', marcasController.createMarca);
router.put('/:id', marcasController.updateMarca);
router.delete('/:id', marcasController.deleteMarca);

export default router;
