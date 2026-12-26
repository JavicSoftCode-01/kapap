import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as serviciosController from '../controllers/servicios.controller';

const router = Router();

router.use(authenticate);

// Override GET to include planes and horarios
router.get('/', serviciosController.getServicios);

// Traspaso y consulta de alumnos (antes de /:id para evitar colisión de ruta)
router.post('/traspasar-alumnos', serviciosController.traspasarAlumnos);
router.get('/docentes/:instructorId/alumnos', serviciosController.getAlumnosPorDocente);
router.get('/horarios/:horarioId/alumnos', serviciosController.getAlumnosPorHorario);

router.get('/:id', serviciosController.getServicioById);
router.post('/', serviciosController.createServicio);
router.put('/:id', serviciosController.updateServicio);
router.delete('/:id', serviciosController.deleteServicio);

// Endpoints for nested entities (Planes & Horarios)
router.post('/:id/planes', serviciosController.createPlan);
router.delete('/planes/:planId', serviciosController.deletePlan);

router.post('/:id/horarios', serviciosController.createHorario);
router.put('/:id/horarios', serviciosController.updateHorarios);
router.delete('/horarios/:horarioId', serviciosController.deleteHorario);

export default router;
