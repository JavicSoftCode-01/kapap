import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as cajasController from '../controllers/cajas.controller';

const router = Router();

router.use(authenticate);

// Obtener la caja activa del usuario actual
router.get('/activa', cajasController.getCajaActiva);

// Listar todas las cajas
router.get('/', cajasController.getAllCajas);

// Apertura de caja
router.post('/apertura', cajasController.abrirCaja);

// Cierre de caja
router.post('/:id/cierre', cajasController.cerrarCaja);

export default router;

