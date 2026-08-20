import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import prisma from '../db';
import { crudFactory } from '../utils/crudFactory';
import { handleApiError } from '../utils/errorHandler';

const router = Router();
const productoCtrl = crudFactory(prisma.producto);

router.use(authenticate);

// Listar productos con marcas y proveedores
router.get('/', async (req, res) => {
  try {
    const data = await prisma.producto.findMany({ 
      where: { eliminado: false },
      include: { marca: true, proveedor: true },
      orderBy: { fecha_creacion: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

router.get('/:id', productoCtrl.getById);

router.post('/', async (req, res) => {
  try {
    const { nombre, marca_id, proveedor_id, precio_compra, pvp, stock, stock_minimo, codigo_barras } = req.body;
    if (!nombre || !precio_compra || !pvp || !marca_id || !proveedor_id) {
      return res.status(400).json({ error: 'Nombre, marca, proveedor, costo de compra y PVP son obligatorios.' });
    }

    const data = await prisma.producto.create({
      data: {
        nombre,
        marca_id: Number(marca_id),
        proveedor_id: Number(proveedor_id),
        precio_compra: Number(precio_compra),
        pvp: Number(pvp),
        stock: stock ? Number(stock) : 0,
        stock_minimo: stock_minimo ? Number(stock_minimo) : 5,
        codigo_barras: codigo_barras || null,
      },
      include: { marca: true, proveedor: true }
    });

    res.status(201).json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { nombre, marca_id, proveedor_id, precio_compra, pvp, stock_minimo, codigo_barras } = req.body;
    const data = await prisma.producto.update({
      where: { id: Number(req.params.id) },
      data: {
        ...(nombre ? { nombre } : {}),
        ...(marca_id ? { marca_id: Number(marca_id) } : {}),
        ...(proveedor_id ? { proveedor_id: Number(proveedor_id) } : {}),
        ...(precio_compra !== undefined ? { precio_compra: Number(precio_compra) } : {}),
        ...(pvp !== undefined ? { pvp: Number(pvp) } : {}),
        ...(stock_minimo !== undefined ? { stock_minimo: Number(stock_minimo) } : {}),
        ...(codigo_barras !== undefined ? { codigo_barras } : {}),
      },
      include: { marca: true, proveedor: true }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

router.delete('/:id', productoCtrl.remove);

export default router;
