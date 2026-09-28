import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { catchAsync } from '../utils/catchAsync';
import prisma from '../db';

export const getCajaActiva = catchAsync(async (req: AuthRequest, res: Response) => {
  const usuario_id = req.user?.id;
  // Note: auth middleware ensures req.user exists, but keeping the check for safety if needed
  if (!usuario_id) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const caja = await prisma.caja.findFirst({
    where: {
      usuario_id,
      fecha_cierre: null,
      eliminado: false,
    },
    include: {
      usuario: { select: { username: true } },
      ventas: {
        where: { eliminado: false },
        include: { pagos: true, detalles: true },
      },
    },
  });

  res.json({ data: caja });
});

export const getEstadoActualCaja = catchAsync(async (req: AuthRequest, res: Response) => {
  const usuario_id = req.user?.id;
  if (!usuario_id) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  // Buscar la caja activa del usuario (o la especificada en query ?caja_id=)
  const queryCajaId = req.query.caja_id ? Number(req.query.caja_id) : undefined;

  const caja = await prisma.caja.findFirst({
    where: {
      ...(queryCajaId ? { id: queryCajaId } : { usuario_id, fecha_cierre: null }),
      eliminado: false,
    },
    include: {
      usuario: { select: { id: true, username: true } },
      ventas: {
        where: { eliminado: false },
        include: {
          pagos: {
            include: {
              metodo_pago: {
                select: {
                  id: true,
                  nombre: true,
                  calcula_vuelto: true,
                  permite_desembolso: true,
                  aplica_pos: true,
                },
              },
            },
          },
        },
      },
      movimientos: {
        where: { eliminado: false },
      },
    },
  });

  if (!caja) {
    return res.status(404).json({ error: 'No se encontró una sesión de caja activa.' });
  }

  // Agrupación de Pagos por MetodoPago
  const metodosMap = new Map<number, {
    metodo_pago_id: number;
    nombre_metodo: string;
    es_efectivo: boolean;
    cantidad_transacciones: number;
    monto_esperado: number;
  }>();

  for (const venta of caja.ventas) {
    for (const pago of venta.pagos) {
      const mp = pago.metodo_pago;
      if (!mp) continue;

      const esEfectivo = /^EFECTIV/i.test(mp.nombre) || /^(CASH|CAJA)(\b|_|\s|$)/i.test(mp.nombre);
      const current = metodosMap.get(mp.id) || {
        metodo_pago_id: mp.id,
        nombre_metodo: mp.nombre,
        es_efectivo: esEfectivo,
        cantidad_transacciones: 0,
        monto_esperado: 0,
      };

      current.cantidad_transacciones += 1;
      current.monto_esperado += Number(pago.monto);
      metodosMap.set(mp.id, current);
    }
  }

  // Convertir a array estructurado con redondeo a 2 decimales
  const metodos_pago = Array.from(metodosMap.values()).map((m) => ({
    metodo_pago_id: m.metodo_pago_id,
    nombre_metodo: m.nombre_metodo,
    es_efectivo: m.es_efectivo,
    cantidad_transacciones: m.cantidad_transacciones,
    monto_esperado: Number(m.monto_esperado.toFixed(2)),
  }));

  const totalEsperadoVentas = metodos_pago.reduce((acc, m) => acc + m.monto_esperado, 0);

  res.json({
    data: {
      caja_id: caja.id,
      monto_inicial: Number(caja.monto_inicial),
      cajero: caja.usuario?.username || 'Usuario',
      fecha_apertura: caja.fecha_apertura,
      metodos_pago,
      total_esperado_ventas: Number(totalEsperadoVentas.toFixed(2)),
    },
  });
});

export const getAllCajas = catchAsync(async (req: Request, res: Response) => {
  const data = await prisma.caja.findMany({
    orderBy: { fecha_creacion: 'desc' },
    include: { usuario: { select: { username: true } } }
  });
  res.json({ data });
});

export const abrirCaja = catchAsync(async (req: AuthRequest, res: Response) => {
  const { monto_inicial } = req.body;
  const usuario_id = req.user?.id;
  if (!usuario_id) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const monto = Number(monto_inicial);
  if (monto_inicial === undefined || monto < 0 || isNaN(monto)) {
    return res.status(400).json({ error: 'El monto inicial debe ser un número mayor o igual a 0.' });
  }

  const cajaAbierta = await prisma.caja.findFirst({
    where: { usuario_id, fecha_cierre: null, eliminado: false }
  });
  
  if (cajaAbierta) {
    return res.status(400).json({ error: 'Ya tienes una sesión de caja abierta activa.' });
  }

  const caja = await prisma.caja.create({
    data: {
      usuario_id,
      monto_inicial: monto
    }
  });

  res.status(201).json({ data: caja });
});

export const cerrarCaja = catchAsync(async (req: AuthRequest, res: Response) => {
  const cajaId = Number(req.params.id);
  const { auditoria_arqueo } = req.body || {};

  const cajaExistente = await prisma.caja.findUnique({
    where: { id: cajaId }
  });

  if (!cajaExistente) {
    return res.status(404).json({ error: 'Caja no encontrada.' });
  }

  const cajaActualizada = await prisma.$transaction(async (tx) => {
    // 1. Si se proporciona auditoría de arqueo, registrarla como respaldo inmutable
    if (auditoria_arqueo) {
      const detalleTexto = JSON.stringify(auditoria_arqueo);
      const motivoResumen = auditoria_arqueo.resumen
        ? `Arqueo Cierre: Físico $${Number(auditoria_arqueo.resumen.totalFisicoReal || 0).toFixed(2)} | Banco $${Number(auditoria_arqueo.resumen.totalDigitalReal || 0).toFixed(2)} | Descuadre Global: $${Number(auditoria_arqueo.resumen.descuadreGlobal || 0).toFixed(2)}`
        : `Arqueo Cierre de Caja #${cajaId}`;

      await tx.movimientoCaja.create({
        data: {
          caja_id: cajaId,
          tipo: 'ARQUEO_CIERRE',
          monto: Number(auditoria_arqueo.resumen?.descuadreGlobal || 0),
          motivo: `${motivoResumen} || AUDIT_JSON:${detalleTexto}`,
        }
      });
    }

    // 2. Cerrar la sesión de caja
    return tx.caja.update({
      where: { id: cajaId },
      data: { fecha_cierre: new Date() }
    });
  });

  res.json({ data: cajaActualizada });
});
