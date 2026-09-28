import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { catchAsync } from '../utils/catchAsync';
import { crudFactory } from '../utils/crudFactory';
import { parseCalendarDate } from '../utils/dateUtils';
import prisma from '../db';

const productoCrud = crudFactory(prisma.producto);

export const getProductos = catchAsync(async (req: Request, res: Response) => {
  // Con 50k productos, un include anidado de 5 relaciones (marca, proveedor, categoria, presentacion, movimientos)
  // sobrepasa el límite de parámetros de SQLite (32766 variables).
  // Se optimiza limitando a los datos de presentación/marca/proveedor necesarios para el catálogo.
  const page = parseInt(req.query.page as string) || 0;
  const limit = parseInt(req.query.limit as string) || (page > 0 ? 50 : 0);

  const productos = await prisma.producto.findMany({ 
    where: { eliminado: false },
    ...(limit > 0 ? { skip: (page - 1) * limit, take: limit } : {}),
    select: {
      id: true,
      nombre: true,
      codigo_barras: true,
      marca_id: true,
      proveedor_id: true,
      categoria_id: true,
      presentacion_id: true,
      precio_costo: true,
      precio_1: true,
      precio_2: true,
      precio_3: true,
      precio_4: true,
      stock: true,
      stock_minimo: true,
      es_perecedero: true,
      fecha_vencimiento: true,
      estado: true,
      fecha_creacion: true,
      fecha_actualizacion: true,
      marca: { select: { id: true, nombre: true } },
      proveedor: { select: { id: true, nombre_empresa: true } },
      categoria: { select: { id: true, nombre: true } },
      presentacion: { select: { id: true, nombre: true } },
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
      let fechaTarget: Date | null = p.fecha_vencimiento ? new Date(p.fecha_vencimiento) : null;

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

function validateProductoData(body: any, isUpdate = false): string | null {
  const {
    nombre,
    codigo_barras,
    marca_id,
    proveedor_id,
    precio_costo,
    precio_1,
    precio_2,
    precio_3,
    precio_4,
    stock,
    stock_minimo,
    es_perecedero,
    fecha_vencimiento,
    lote,
  } = body;

  if (!isUpdate) {
    if (!nombre || !marca_id || !proveedor_id) {
      return 'Nombre, marca comercial y proveedor son obligatorios.';
    }
  }

  if (nombre !== undefined) {
    const trimmed = String(nombre).trim();
    if (trimmed.length < 3 || trimmed.length > 40) {
      return 'El nombre del producto debe tener entre 3 y 40 caracteres.';
    }
  }

  if (codigo_barras !== undefined && codigo_barras !== null && String(codigo_barras).trim() !== '') {
    const trimmedCode = String(codigo_barras).trim().toUpperCase();
    if (/^\d+$/.test(trimmedCode)) {
      if (trimmedCode.length < 8 || trimmedCode.length > 13) {
        return 'El código de barras numérico debe tener entre 8 y 13 dígitos.';
      }
    } else if (!/^[A-Z0-9\-_]{3,30}$/.test(trimmedCode)) {
      return 'El código/SKU debe tener entre 3 y 30 caracteres válidos (letras, números y símbolos - o _).';
    }
  }

  if (lote !== undefined && lote !== null && String(lote).trim() !== '') {
    const trimmedLote = String(lote).trim().toUpperCase();
    if (trimmedLote.length < 3 || trimmedLote.length > 30) {
      return 'El identificador de lote debe tener entre 3 y 30 caracteres.';
    }
    const pattern = /^[A-Z0-9]{2,15}(?:[-_][A-Z0-9]{1,15}){1,4}$/;
    if (!pattern.test(trimmedLote)) {
      return 'El lote debe tener una estructura válida separada por guiones (ej. LOTE-2026-A, PERCHA-1-A).';
    }
  }

  if (es_perecedero) {
    if (!fecha_vencimiento) {
      return 'La fecha de caducidad es obligatoria para productos perecederos.';
    }
    const hoyStr = new Date().toISOString().split('T')[0];
    const fechaStr = String(fecha_vencimiento).split('T')[0];
    if (fechaStr < hoyStr) {
      return 'La fecha de caducidad no puede ser anterior a la fecha actual.';
    }
  }

  if (!isUpdate && stock !== undefined) {
    const s = Number(stock);
    if (isNaN(s) || s < 0 || !Number.isInteger(s) || s > 100000) {
      return 'El stock inicial debe ser un número entero entre 0 y 100,000.';
    }
  }

  if (stock_minimo !== undefined) {
    const sm = Number(stock_minimo);
    if (isNaN(sm) || sm < 1 || !Number.isInteger(sm) || sm > 50000) {
      return 'El stock mínimo de alerta debe ser un número entero mayor o igual a 1.';
    }
  }

  if (precio_costo !== undefined && precio_1 !== undefined) {
    const costo = Number(precio_costo);
    const p1 = Number(precio_1);
    if (isNaN(costo) || costo <= 0) {
      return 'El precio de costo de compra debe ser mayor a 0.';
    }
    if (isNaN(p1) || p1 <= costo) {
      return 'El Precio 1 (PVP Mostrador) debe ser estrictamente mayor al costo de compra.';
    }
    const margenP1 = ((p1 - costo) / costo) * 100;
    if (margenP1 < 15) {
      return `El margen de ganancia de Precio 1 (${margenP1.toFixed(1)}%) debe ser de al menos el 15%.`;
    }
    if (margenP1 > 125) {
      return `El margen de ganancia de Precio 1 (${margenP1.toFixed(1)}%) no puede superar el 125%.`;
    }

    const tiers = [
      { name: 'Precio 2 (Mayorista)', val: precio_2 },
      { name: 'Precio 3 (Alumnos)', val: precio_3 },
      { name: 'Precio 4 (Instructores)', val: precio_4 },
    ];

    for (const tier of tiers) {
      if (tier.val !== undefined && tier.val !== null && Number(tier.val) > 0) {
        const val = Number(tier.val);
        if (val <= costo) {
          return `${tier.name} debe ser mayor al costo de compra.`;
        }
        if (val > p1) {
          return `${tier.name} no puede superar el Precio 1 (PVP Mostrador).`;
        }
        const m = ((val - costo) / costo) * 100;
        if (m < 5) {
          return `El margen de ${tier.name} (${m.toFixed(1)}%) debe ser de al menos el 5%.`;
        }
        if (m > 125) {
          return `El margen de ${tier.name} (${m.toFixed(1)}%) no puede superar el 125%.`;
        }
      }
    }
  }

  return null;
}

export const createProducto = catchAsync(async (req: AuthRequest, res: Response) => {
  const validationError = validateProductoData(req.body, false);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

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
  
  const cleanNombre = String(nombre).trim();
  const finalPresentacionId = presentacion_id ? Number(presentacion_id) : null;

  // Validación case-insensitive de unicidad compuesta: nombre + presentacion_id
  const targetLower = cleanNombre.toLowerCase();
  const existingProducts = await prisma.producto.findMany({
    where: {
      presentacion_id: finalPresentacionId,
      eliminado: false,
    },
    select: { id: true, nombre: true },
  });

  const duplicate = existingProducts.find((p) => p.nombre.trim().toLowerCase() === targetLower);
  if (duplicate) {
    return res.status(409).json({
      error: 'Ya existe un producto registrado con este nombre y esta misma presentación.',
    });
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

  const id = Number(req.params.id);
  const currentProd = await prisma.producto.findUnique({ where: { id } });
  if (!currentProd || currentProd.eliminado) {
    return res.status(404).json({ error: 'Producto no encontrado.' });
  }

  const validationError = validateProductoData(
    {
      precio_costo: precio_costo !== undefined ? precio_costo : currentProd.precio_costo,
      precio_1: precio_1 !== undefined ? precio_1 : currentProd.precio_1,
      ...req.body,
    },
    true
  );
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const cleanNombre = nombre !== undefined ? String(nombre).trim() : currentProd.nombre;
  const finalPresentacionId = presentacion_id !== undefined
    ? (presentacion_id ? Number(presentacion_id) : null)
    : currentProd.presentacion_id;

  // Validación case-insensitive de unicidad compuesta excluyendo el registro actual
  const targetLower = cleanNombre.toLowerCase();
  const otherProducts = await prisma.producto.findMany({
    where: {
      id: { not: id },
      presentacion_id: finalPresentacionId,
      eliminado: false,
    },
    select: { id: true, nombre: true },
  });

  const duplicate = otherProducts.find((p) => p.nombre.trim().toLowerCase() === targetLower);
  if (duplicate) {
    return res.status(409).json({
      error: 'Ya existe un producto registrado con este nombre y esta misma presentación.',
    });
  }

  const data = await prisma.producto.update({
    where: { id },
    data: {
      ...(nombre ? { nombre: cleanNombre } : {}),
      ...(codigo_barras !== undefined ? { codigo_barras: codigo_barras ? String(codigo_barras).trim() : null } : {}),
      ...(marca_id ? { marca_id: Number(marca_id) } : {}),
      ...(proveedor_id ? { proveedor_id: Number(proveedor_id) } : {}),
      ...(categoria_id !== undefined ? { categoria_id: categoria_id ? Number(categoria_id) : null } : {}),
      ...(presentacion_id !== undefined ? { presentacion_id: finalPresentacionId } : {}),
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
