import { Router } from 'express';
import { authenticate, AuthRequest } from '../middlewares/auth.middleware';
import prisma from '../db';
import { handleApiError } from '../utils/errorHandler';

const router = Router();

router.use(authenticate);

// Registrar movimiento de Kardex (ENTRADA / SALIDA)
router.post('/', async (req: AuthRequest, res) => {
  try {
    const { producto_id, tipo, cantidad, motivo } = req.body;
    const usuario_id = req.user?.id;

    if (!usuario_id) return res.status(401).json({ error: 'No autorizado' });
    if (!producto_id || !tipo || !cantidad || Number(cantidad) <= 0) {
      return res.status(400).json({ error: 'Todos los campos son obligatorios y la cantidad debe ser mayor a 0.' });
    }

    // Transaction to ensure stock is updated with the movement
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.producto.findUnique({ where: { id: Number(producto_id) } });
      if (!product) throw new Error('Producto no encontrado en inventario');

      const cant = Number(cantidad);
      let nuevoStock = product.stock;
      if (tipo === 'ENTRADA') nuevoStock += cant;
      else if (tipo === 'SALIDA') nuevoStock -= cant;
      else throw new Error('Tipo de movimiento inválido (debe ser ENTRADA o SALIDA)');

      if (nuevoStock < 0) {
        throw new Error(`Stock insuficiente. Stock actual: ${product.stock}, intentas retirar: ${cant}`);
      }

      const movimiento = await tx.movimientoInventario.create({
        data: {
          producto_id: Number(producto_id),
          tipo,
          cantidad: cant,
          motivo: motivo || (tipo === 'ENTRADA' ? 'Reabastecimiento de inventario' : 'Ajuste / Salida manual'),
          usuario_id,
        },
        include: {
          producto: { select: { nombre: true } },
          usuario: { select: { username: true } },
        }
      });

      const updatedProduct = await tx.producto.update({
        where: { id: Number(producto_id) },
        data: { stock: nuevoStock }
      });

      return { movimiento, stock: updatedProduct.stock };
    });

    res.status(201).json({ data: result });
  } catch (err: any) {
    handleApiError(err, req, res, 400);
  }
});

// Listar todos los movimientos globales de Kardex
router.get('/', async (req, res) => {
  try {
    const data = await prisma.movimientoInventario.findMany({
      include: {
        producto: { select: { id: true, nombre: true } },
        usuario: { select: { id: true, username: true } },
      },
      orderBy: { fecha_creacion: 'desc' },
      take: 100,
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

// Listar movimientos de un producto específico
router.get('/:producto_id', async (req, res) => {
  try {
    const data = await prisma.movimientoInventario.findMany({
      where: { producto_id: Number(req.params.producto_id) },
      include: {
        producto: { select: { id: true, nombre: true } },
        usuario: { select: { username: true } }
      },
      orderBy: { fecha_creacion: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    handleApiError(err, req, res, 500);
  }
});

export default router;
