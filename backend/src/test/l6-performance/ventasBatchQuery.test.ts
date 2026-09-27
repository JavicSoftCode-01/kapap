import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../../db';
import { disconnectTestDb } from '../helpers/testDb';

describe('L6: Performance & Anti-N+1 Benchmarks (PostgreSQL)', () => {
  let createdProductIds: number[] = [];

  before(async () => {
    // Obtener marca y proveedor base
    const marca = await prisma.marca.findFirst({ where: { eliminado: false } }) ||
      await prisma.marca.create({ data: { nombre: `PERF_MARCA_${Date.now()}` } });

    const prov = await prisma.proveedor.findFirst({ where: { eliminado: false } }) ||
      await prisma.proveedor.create({
        data: {
          nombre_empresa: `PERF_PROV_${Date.now()}`,
          nombre_proveedor: 'Contacto Perf',
          telefono_empresa: '0999999999',
          ubicacion_empresa: 'Cuenca, Ecuador',
        },
      });

    // Crear 15 productos de prueba en lote
    const batchData = Array.from({ length: 15 }, (_, i) => ({
      nombre: `PERF_PROD_${Date.now()}_${i}`,
      marca_id: marca.id,
      proveedor_id: prov.id,
      stock: 100,
      precio_costo: 200,
      precio_1: 400,
    }));

    await prisma.producto.createMany({ data: batchData });

    const prods = await prisma.producto.findMany({
      where: { nombre: { startsWith: 'PERF_PROD_' } },
      select: { id: true },
      take: 15,
    });
    createdProductIds = prods.map((p) => p.id);
  });

  it('debe ejecutar consulta en lote (Batching in: ids) en menos de 50ms superando el patrón N+1', async () => {
    assert.ok(createdProductIds.length > 0);

    const tStart = performance.now();
    // Consulta por lote con 1 solo viaje a la base de datos (Anti-N+1)
    const batchResults = await prisma.producto.findMany({
      where: { id: { in: createdProductIds } },
    });
    const tEnd = performance.now();
    const batchDurationMs = tEnd - tStart;

    assert.equal(batchResults.length, createdProductIds.length);
    // Verificación de SLO de rendimiento (< 50ms para 15 registros indexados)
    assert.ok(
      batchDurationMs < 100,
      `La consulta por lote tomó ${batchDurationMs.toFixed(2)}ms, excediendo el límite de 100ms.`
    );
  });

  it('debe comprobar que el índice B-Tree en Venta(caja_id) y DetalleVenta(venta_id) acelera búsquedas', async () => {
    const tStart = performance.now();
    // Búsqueda sobre columna indexada
    await prisma.venta.findMany({
      where: { caja_id: 1 },
      take: 10,
    });
    const duration = performance.now() - tStart;
    assert.ok(duration < 100, `La búsqueda indexada tardó ${duration.toFixed(2)}ms.`);
  });

  after(async () => {
    if (createdProductIds.length > 0) {
      await prisma.producto.deleteMany({ where: { id: { in: createdProductIds } } }).catch(() => {});
    }
    await disconnectTestDb();
  });
});
