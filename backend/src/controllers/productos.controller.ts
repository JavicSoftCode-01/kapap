import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { catchAsync } from '../utils/catchAsync';
import { crudFactory } from '../utils/crudFactory';
import { parseCalendarDate } from '../utils/dateUtils';
import prisma from '../db';

const productoCrud = crudFactory(prisma.producto);

export const getProductos = catchAsync(async (req: Request, res: Response) => {
  const productos = await prisma.producto.findMany({ 
    where: { eliminado: false },
    include: {
      marca: true,
      proveedor: true,
      categoria: true,
      presentacion: true,
      movimientos: {
        orderBy: { fecha_creacion: 'desc' },
        take: 5
      }
    },
    orderBy: { fecha_creacion: 'desc' }
  });

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  let totalAlertaStock = 0;
  let totalAlertaCaducidad = 0;

  const data = productos.map((p) => {
    // 1. Alerta de Stock: stock actual <= stock_minimo
    const alerta_stock = p.stock <= (p.stock_minimo ?? 5);
    if (alerta_stock) totalAlertaStock++;

    // 2. Alerta de Caducidad: para productos perecederos, si expira en <= 5 días
    let alerta_caducidad = false;
    let fecha_proxima_caducidad: string | null = null;
    let dias_para_caducar: number | null = null;

    if (p.es_perecedero) {
      // Buscar la fecha de caducidad más relevante (del producto o del último lote/movimiento)
      let fechaTarget: Date | null = p.fecha_vencimiento ? new Date(p.fecha_vencimiento) : null;
      
      const movConCaducidad = p.movimientos.find(m => m.fecha_caducidad);
      if (movConCaducidad?.fecha_caducidad) {
        const movDate = new Date(movConCaducidad.fecha_caducidad);
        if (!fechaTarget || movDate < fechaTarget) {
          fechaTarget = movDate;
        }
      }

      if (fechaTarget && !isNaN(fechaTarget.getTime())) {
        fecha_proxima_caducidad = fechaTarget.toISOString();
        const diffTime = fechaTarget.getTime() - hoy.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        dias_para_caducar = diffDays;
        if (diffDays <= 5) {
          alerta_caducidad = true;
          totalAlertaCaducidad++;
        }
      }
    }

    return {
      ...p,
      alerta_stock,
      alerta_caducidad,
      dias_para_caducar,
      fecha_proxima_caducidad
    };
  });

  res.json({ 
    data,
    meta: {
      total: data.length,
      alerta_stock_count: totalAlertaStock,
      alerta_caducidad_count: totalAlertaCaducidad
    }
  });
});

export const getProductoById = catchAsync(async (req: Request, res: Response) => {
  const p = await prisma.producto.findUnique({
    where: { id: Number(req.params.id) },
    include: {
      marca: true,
      proveedor: true,
      categoria: true,
      presentacion: true,
      movimientos: {
        include: { usuario: { select: { username: true } } },
        orderBy: { fecha_creacion: 'desc' }
      }
    }
  });

  if (!p || p.eliminado) {
    return res.status(404).json({ error: 'Producto no encontrado' });
  }

  res.json({ data: p });
});

export const createProducto = catchAsync(async (req: AuthRequest, res: Response) => {
  const {
    nombre,
    codigo_barras,
    marca_id,
    proveedor_id,
    categoria_id,
    presentacion_id,
    precio_costo,
    precio_1,
    precio_2,
    precio_3,
    precio_4,
    stock,
    stock_minimo,
    es_perecedero,
    fecha_vencimiento,
    lote
  } = req.body;
  
  if (!nombre || !marca_id || !proveedor_id) {
    return res.status(400).json({ error: 'Nombre, marca y proveedor son obligatorios.' });
  }

  const usuario_id = req.user?.id || 1;
  const initialStock = stock ? Number(stock) : 0;
  const fechaCaducidadParsed = parseCalendarDate(fecha_vencimiento);

  // Ejecución atómica en transacción
  const result = await prisma.$transaction(async (tx) => {
    const nuevoProducto = await tx.producto.create({
      data: {
        nombre: String(nombre).trim(),
        codigo_barras: codigo_barras ? String(codigo_barras).trim() : null,
        marca_id: Number(marca_id),
        proveedor_id: Number(proveedor_id),
        categoria_id: categoria_id ? Number(categoria_id) : null,
        presentacion_id: presentacion_id ? Number(presentacion_id) : null,
        precio_costo: precio_costo !== undefined ? Math.round(Number(precio_costo)) : 0,
        precio_1: precio_1 !== undefined ? Math.round(Number(precio_1)) : 0,
        precio_2: precio_2 !== undefined ? Math.round(Number(precio_2)) : 0,
        precio_3: precio_3 !== undefined ? Math.round(Number(precio_3)) : 0,
        precio_4: precio_4 !== undefined ? Math.round(Number(precio_4)) : 0,
        stock: initialStock,
        stock_minimo: stock_minimo !== undefined ? Number(stock_minimo) : 5,
        es_perecedero: Boolean(es_perecedero),
        fecha_vencimiento: fechaCaducidadParsed,
      },
      include: {
        marca: true,
        proveedor: true,
        categoria: true,
        presentacion: true
      }
    });

    // Si hay stock inicial, registrar automáticamente el movimiento inmutable en Kardex
    if (initialStock > 0) {
      await tx.movimientoInventario.create({
        data: {
          producto_id: nuevoProducto.id,
          tipo: 'ENTRADA',
          cantidad: initialStock,
          motivo: 'Stock Inicial',
          lote: lote ? String(lote).trim() : (es_perecedero ? 'LOTE-INICIAL' : null),
          fecha_caducidad: fechaCaducidadParsed,
          usuario_id,
        }
      });
    }

    return nuevoProducto;
  });

  res.status(201).json({ data: result });
});

export const updateProducto = catchAsync(async (req: Request, res: Response) => {
  const {
    nombre,
    codigo_barras,
    marca_id,
    proveedor_id,
    categoria_id,
    presentacion_id,
    precio_costo,
    precio_1,
    precio_2,
    precio_3,
    precio_4,
    stock,
    stock_minimo,
    es_perecedero,
    fecha_vencimiento
  } = req.body;

  const data = await prisma.producto.update({
    where: { id: Number(req.params.id) },
    data: {
      ...(nombre ? { nombre: String(nombre).trim() } : {}),
      ...(codigo_barras !== undefined ? { codigo_barras: codigo_barras ? String(codigo_barras).trim() : null } : {}),
      ...(marca_id ? { marca_id: Number(marca_id) } : {}),
      ...(proveedor_id ? { proveedor_id: Number(proveedor_id) } : {}),
      ...(categoria_id !== undefined ? { categoria_id: categoria_id ? Number(categoria_id) : null } : {}),
      ...(presentacion_id !== undefined ? { presentacion_id: presentacion_id ? Number(presentacion_id) : null } : {}),
      ...(precio_costo !== undefined ? { precio_costo: Math.round(Number(precio_costo)) } : {}),
      ...(precio_1 !== undefined ? { precio_1: Math.round(Number(precio_1)) } : {}),
      ...(precio_2 !== undefined ? { precio_2: Math.round(Number(precio_2)) } : {}),
      ...(precio_3 !== undefined ? { precio_3: Math.round(Number(precio_3)) } : {}),
      ...(precio_4 !== undefined ? { precio_4: Math.round(Number(precio_4)) } : {}),
      ...(stock !== undefined ? { stock: Number(stock) } : {}),
      ...(stock_minimo !== undefined ? { stock_minimo: Number(stock_minimo) } : {}),
      ...(es_perecedero !== undefined ? { es_perecedero: Boolean(es_perecedero) } : {}),
      ...(fecha_vencimiento !== undefined ? { fecha_vencimiento: parseCalendarDate(fecha_vencimiento) } : {}),
      ...(req.body.estado !== undefined ? { estado: Boolean(req.body.estado) } : {}),
    },
    include: {
      marca: true,
      proveedor: true,
      categoria: true,
      presentacion: true
    }
  });

  res.json({ data });
});

export const deleteProducto = productoCrud.remove;
