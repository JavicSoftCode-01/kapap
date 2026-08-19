import { Router } from 'express';
import { authenticate, AuthRequest } from '../middlewares/auth.middleware';
import prisma from '../db';

const router = Router();

router.use(authenticate);

router.post('/', async (req: AuthRequest, res) => {
  try {
    const { producto_id, tipo, cantidad, motivo } = req.body;
    const usuario_id = req.user?.id;

    if (!usuario_id) return res.status(401).json({ error: 'Unauthorized' });

    // Transaction to ensure stock is updated with the movement
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.producto.findUnique({ where: { id: producto_id } });
      if (!product) throw new Error('Producto no encontrado');

      let nuevoStock = product.stock;
      if (tipo === 'ENTRADA') nuevoStock += cantidad;
      else if (tipo === 'SALIDA') nuevoStock -= cantidad;
      else throw new Error('Tipo de movimiento inválido');

      if (nuevoStock < 0) throw new Error('Stock insuficiente');

      const movimiento = await tx.movimientoInventario.create({
        data: {
          producto_id,
          tipo,
          cantidad,
          motivo,
          usuario_id,
        }
      });

      const updatedProduct = await tx.producto.update({
        where: { id: producto_id },
        data: { stock: nuevoStock }
      });

      return { movimiento, stock: updatedProduct.stock };
    });

    res.json({ data: result });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/:producto_id', async (req, res) => {
  try {
    const data = await prisma.movimientoInventario.findMany({
      where: { producto_id: Number(req.params.producto_id) },
      include: { usuario: { select: { username: true } } },
      orderBy: { fecha_creacion: 'desc' }
    });
    res.json({ data });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
