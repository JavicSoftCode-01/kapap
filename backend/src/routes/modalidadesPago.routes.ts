import { Router } from 'express';

const router = Router();

/**
 * DEPRECADO: El catálogo de ModalidadPago fue eliminado.
 * Las frecuencias de pago son ahora estáticas en el modelo Empleado.
 * Valores: MENSUAL | QUINCENAL | SEMANAL | POR_HORA
 */
const gone = (_req: any, res: any) =>
  res.status(410).json({ error: 'Este endpoint fue eliminado. Las frecuencias de pago son ahora estáticas.' });

router.get('/', gone);
router.post('/', gone);
router.put('/:id', gone);
router.delete('/:id', gone);

export default router;

