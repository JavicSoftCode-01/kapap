import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as kardexController from '../controllers/kardex.controller';

const router = Router();

router.use(authenticate);

// Registrar movimiento de Kardex (ENTRADA / SALIDA)
router.post('/', kardexController.createMovimiento);

// Listar todos los movimientos globales de Kardex
router.get('/', kardexController.getMovimientos);

// Listar movimientos de un producto específico
router.get('/:producto_id', kardexController.getMovimientosByProducto);

export default router;
