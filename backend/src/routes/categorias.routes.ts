import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as categoriasController from '../controllers/categorias.controller';

const router = Router();

router.use(authenticate);

router.get('/', categoriasController.getCategorias);
router.get('/:id', categoriasController.getCategoriaById);
router.post('/', categoriasController.createCategoria);
router.put('/:id', categoriasController.updateCategoria);
router.delete('/:id', categoriasController.deleteCategoria);

export default router;
