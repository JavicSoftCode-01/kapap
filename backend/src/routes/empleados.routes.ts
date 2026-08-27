import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as empleadosController from '../controllers/empleados.controller';

const router = Router();

router.use(authenticate);

// Listar empleados activos
router.get('/', empleadosController.getEmpleados);

router.get('/:id', empleadosController.getEmpleadoById);

router.post('/', empleadosController.createEmpleado);

router.put('/:id', empleadosController.updateEmpleado);

router.delete('/:id', empleadosController.deleteEmpleado);

// Registrar asistencia
router.post('/:id/asistencia', empleadosController.createAsistencia);

// Obtener asistencias del empleado
router.get('/:id/asistencia', empleadosController.getAsistencias);

export default router;
