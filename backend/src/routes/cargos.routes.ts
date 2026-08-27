import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as cargosController from '../controllers/cargos.controller';

const router = Router();

router.use(authenticate);

// Listar cargos/especialidades con conteo de personal asignado
router.get('/', cargosController.getCargos);

// Crear nueva disciplina / cargo
router.post('/', cargosController.createCargo);

// Actualizar disciplina / cargo
router.put('/:id', cargosController.updateCargo);

// Eliminación lógica de cargo / especialidad
router.delete('/:id', cargosController.deleteCargo);

export default router;
