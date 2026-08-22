import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';
import { handleApiError } from '../utils/errorHandler';
import { normalizeAndValidatePhone } from '../utils/phoneValidator';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';

const router = Router();
const empleadoCtrl = crudFactory(prisma.empleado);

router.use(authenticate);

// Listar empleados activos con historial de asistencias y pagos
router.get('/', async (req, res) => {
  try {
    const data = await prisma.empleado.findMany({
      where: { eliminado: false },
      include: {
        _count: {
          select: {
            asistencias: true,
            pagos: true,
          }
        },
        asistencias: {
          take: 5,
          orderBy: { fecha: 'desc' }
        }
      },
      orderBy: { fecha_creacion: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

router.get('/:id', empleadoCtrl.getById);

router.post('/', async (req, res) => {
  try {
    const { nombre, cedula, telefono, cargo, tipo_pago, salario_base } = req.body;
    if (!nombre || !cedula || !cargo || !tipo_pago || salario_base === undefined) {
      return res.status(400).json({ error: 'Nombre, cédula, cargo, modalidad de pago y salario son obligatorios.' });
    }

    if (!validateNombreCompleto(nombre)) {
      return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).' });
    }

    if (!validateCedulaEcuador(cedula)) {
      return res.status(400).json({ error: 'La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.' });
    }

    let normalizedPhone: string | null = null;
    if (telefono) {
      const phoneValidation = normalizeAndValidatePhone(telefono);
      if (phoneValidation.error) {
        return res.status(400).json({ error: phoneValidation.error });
      }
      normalizedPhone = phoneValidation.phone;
    }

    const data = await prisma.empleado.create({
      data: {
        nombre: nombre.trim(),
        cedula: cedula.trim(),
        telefono: normalizedPhone,
        cargo: cargo.trim(),
        tipo_pago,
        salario_base: Number(salario_base),
      }
    });
    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { nombre, cedula, telefono, cargo, tipo_pago, salario_base } = req.body;

    if (nombre && !validateNombreCompleto(nombre)) {
      return res.status(400).json({ error: 'El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).' });
    }

    if (cedula && !validateCedulaEcuador(cedula)) {
      return res.status(400).json({ error: 'La cédula ingresada no es válida. Debe tener 10 dígitos numéricos.' });
    }
    
    let normalizedPhone: string | null | undefined = undefined;
    if (telefono !== undefined) {
      if (telefono) {
        const phoneValidation = normalizeAndValidatePhone(telefono);
        if (phoneValidation.error) {
          return res.status(400).json({ error: phoneValidation.error });
        }
        normalizedPhone = phoneValidation.phone;
      } else {
        normalizedPhone = null;
      }
    }

    const data = await prisma.empleado.update({
      where: { id: Number(req.params.id) },
      data: {
        ...(nombre ? { nombre: nombre.trim() } : {}),
        ...(cedula ? { cedula: cedula.trim() } : {}),
        ...(normalizedPhone !== undefined ? { telefono: normalizedPhone } : {}),
        ...(cargo ? { cargo: cargo.trim() } : {}),
        ...(tipo_pago ? { tipo_pago } : {}),
        ...(salario_base !== undefined ? { salario_base: Number(salario_base) } : {}),
      }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

router.delete('/:id', empleadoCtrl.remove);

// Registrar asistencia
router.post('/:id/asistencia', async (req, res) => {
  try {
    const { hora_entrada, hora_salida, horas_trabajadas, observacion } = req.body;
    const data = await prisma.asistencia.create({
      data: {
        empleado_id: Number(req.params.id),
        hora_entrada: hora_entrada || null,
        hora_salida: hora_salida || null,
        horas_trabajadas: horas_trabajadas ? Number(horas_trabajadas) : 0,
        observacion: observacion ? observacion.trim() : null,
      }
    });
    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

// Obtener asistencias del empleado
router.get('/:id/asistencia', async (req, res) => {
  try {
    const data = await prisma.asistencia.findMany({
      where: { empleado_id: Number(req.params.id) },
      orderBy: { fecha: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

export default router;
