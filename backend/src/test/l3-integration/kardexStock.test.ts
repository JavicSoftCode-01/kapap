import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../../db';
import { disconnectTestDb } from '../helpers/testDb';

describe('L3: Integration Tests - Kardex y Transacciones de Stock (PostgreSQL)', () => {
  let marcaId: number;
  let proveedorId: number;
  let productoId: number;
  let usuarioId: number;

  before(async () => {
    // Buscar o crear usuario base
    const user = await prisma.usuario.findFirst() ||
      await prisma.usuario.create({
        data: {
          username: `testuser_${Date.now()}`,
          password_hash: 'Password123!',
          rol: 'SUPERADMIN',
        },
      });
    usuarioId = user.id;

    // Buscar o crear marca base
    const marca = await prisma.marca.findFirst({ where: { eliminado: false } }) ||
      await prisma.marca.create({ data: { nombre: `MARCA_TEST_${Date.now()}` } });
    marcaId = marca.id;

    // Buscar o crear proveedor base
    const prov = await prisma.proveedor.findFirst({ where: { eliminado: false } }) ||
      await prisma.proveedor.create({
        data: {
          nombre_empresa: `PROV_TEST_${Date.now()}`,
          nombre_proveedor: 'Contacto Test',
          telefono_empresa: '0999999999',
          ubicacion_empresa: 'Quito, Ecuador',
        },
      });
    proveedorId = prov.id;
  });

  it('debe registrar un producto con stock inicial transaccional', async () => {
    const prod = await prisma.producto.create({
      data: {
        nombre: `PROD_TEST_${Date.now()}`,
        marca_id: marcaId,
        proveedor_id: proveedorId,
        precio_costo: 500,
        precio_1: 1000,
        stock: 50,
      },
    });

    assert.ok(prod.id > 0);
    assert.equal(prod.stock, 50);
    productoId = prod.id;
  });

  it('debe registrar un movimiento Kardex de AJUSTE_MERMA y actualizar stock atómicamente', async () => {
    assert.ok(productoId);
    assert.ok(usuarioId);

    // Transacción ACID para decrementar stock y registrar MovimientoInventario
    const cantidadADescontar = 5;
    const [updatedProd, kardex] = await prisma.$transaction([
      prisma.producto.update({
        where: { id: productoId },
        data: { stock: { decrement: cantidadADescontar } },
      }),
      prisma.movimientoInventario.create({
        data: {
          producto_id: productoId,
          usuario_id: usuarioId,
          tipo: 'AJUSTE_MERMA',
          cantidad: cantidadADescontar,
          motivo: 'Ajuste de prueba L3 por deterioro',
        },
      }),
    ]);

    assert.equal(updatedProd.stock, 45); // 50 - 5 = 45
    assert.equal(kardex.tipo, 'AJUSTE_MERMA');
    assert.equal(kardex.cantidad, 5);
  });

  it('debe consultar el historial Kardex vinculado al producto', async () => {
    const movimientos = await prisma.movimientoInventario.findMany({
      where: { producto_id: productoId },
    });

    assert.equal(movimientos.length, 1);
    assert.equal(movimientos[0].tipo, 'AJUSTE_MERMA');
  });

  after(async () => {
    if (productoId) {
      await prisma.movimientoInventario.deleteMany({ where: { producto_id: productoId } }).catch(() => {});
      await prisma.producto.delete({ where: { id: productoId } }).catch(() => {});
    }
    await disconnectTestDb();
  });
});
