import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';

const router = Router();

router.use(authenticate);

// Generar pago (nómina) para un empleado en un período
router.post('/', async (req, res) => {
  try {
    const { empleado_id, periodo, bonos, deducciones } = req.body;

    const empleado = await prisma.empleado.findUnique({ where: { id: empleado_id } });
    if (!empleado) return res.status(404).json({ error: 'Empleado no encontrado' });

    let monto_base = Number(empleado.salario_base);
    let horas: number | null = null;

    // Si es por hora, calcular con las horas del período
    if (empleado.tipo_pago === 'POR_HORA') {
      const periodoDate = new Date(`${periodo}-01`);
      const mes_siguiente = new Date(periodoDate.getFullYear(), periodoDate.getMonth() + 1, 1);

      const asistencias = await prisma.asistencia.findMany({
        where: {
          empleado_id,
          fecha: { gte: periodoDate, lt: mes_siguiente }
        }
      });

      horas = asistencias.reduce((acc: number, a: { horas_trabajadas: any }) => acc + Number(a.horas_trabajadas), 0);
      monto_base = (horas as number) * Number(empleado.salario_base);
    }

    const bonos_n = Number(bonos || 0);
    const deducciones_n = Number(deducciones || 0);
    const total = monto_base + bonos_n - deducciones_n;

    const data = await prisma.pagoEmpleado.create({
      data: {
        empleado_id,
        periodo,
        horas,
        monto_base,
        bonos: bonos_n,
        deducciones: deducciones_n,
        total
      }
    });

    res.status(201).json({ data });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Marcar pago como realizado
router.patch('/:id/pagar', async (req, res) => {
  try {
    const data = await prisma.pagoEmpleado.update({
      where: { id: Number(req.params.id) },
      data: { estado: 'PAGADO', fecha_pago: new Date() }
    });
    res.json({ data });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Listar nómina
router.get('/', async (req, res) => {
  try {
    const { periodo } = req.query;
    const data = await prisma.pagoEmpleado.findMany({
      where: periodo ? { periodo: String(periodo) } : {},
      include: { empleado: { select: { nombre: true, cargo: true } } },
      orderBy: { fecha_creacion: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
