import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';
import { handleApiError } from '../utils/errorHandler';
import { validateCedulaEcuador } from '../utils/validators';


const router = Router();
const proveedorCtrl = crudFactory(prisma.proveedor);

router.use(authenticate);

// Listar proveedores incluyendo contador de productos suministrados
router.get('/', async (req, res) => {
  try {
    const data = await prisma.proveedor.findMany({
      where: { eliminado: false },
      include: {
        _count: {
          select: { productos: { where: { eliminado: false } } }
        }
      },
      orderBy: { fecha_creacion: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

router.get('/:id', proveedorCtrl.getById);
router.post('/', async (req, res) => {
  try {
    const { ruc_cedula } = req.body;
    if (ruc_cedula && ruc_cedula.length === 10 && !validateCedulaEcuador(ruc_cedula)) {
      return res.status(400).json({ error: 'La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.' });
    }
    // Para RUC (13 dígitos) se podría añadir validación después. 
    // Por ahora solo validamos si envían 10 dígitos asumiendo cédula,
    // o aplicamos si estrictamente requiere cédula.
    // El requerimiento dice: "en todo lo que tiene que ver cédula".
    
    // Si la regla aplica estricto a que solo sean 10 dígitos en ese campo de proveedores:
    // Pero es ruc_cedula. Voy a aplicar validación si intentan pasar 10 dígitos (cédula).
    
    // Llamar al factory manual
    const data = await prisma.proveedor.create({ data: req.body });
    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { ruc_cedula } = req.body;
    if (ruc_cedula && ruc_cedula.length === 10 && !validateCedulaEcuador(ruc_cedula)) {
      return res.status(400).json({ error: 'La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.' });
    }
    const data = await prisma.proveedor.update({
      where: { id: Number(req.params.id) },
      data: req.body
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

router.delete('/:id', proveedorCtrl.remove);

export default router;
