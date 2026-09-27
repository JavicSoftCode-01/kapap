import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../../db';
import { disconnectTestDb } from '../helpers/testDb';

describe('L3: Integration Tests - Catálogos & B-Tree Indexes (PostgreSQL)', () => {
  const TEST_NAME = `TEST_CAT_${Date.now()}`;
  let createdId: number | null = null;

  it('debe crear una categoría de prueba y persistir en PostgreSQL', async () => {
    const cat = await prisma.categoria.create({
      data: {
        nombre: TEST_NAME,
        descripcion: 'Categoría para test de integración L3',
        estado: true,
      },
    });

    assert.ok(cat.id > 0);
    assert.equal(cat.nombre, TEST_NAME);
    createdId = cat.id;
  });

  it('debe encontrar la categoría usando búsqueda indexada case-insensitive (mode: insensitive)', async () => {
    assert.ok(createdId);
    const found = await prisma.categoria.findFirst({
      where: {
        nombre: { equals: TEST_NAME.toLowerCase(), mode: 'insensitive' },
        eliminado: false,
      },
    });

    assert.notEqual(found, null);
    assert.equal(found?.id, createdId);
  });

  it('debe aplicar soft-delete (eliminado: true) preservando trazabilidad', async () => {
    assert.ok(createdId);
    const updated = await prisma.categoria.update({
      where: { id: createdId },
      data: { eliminado: true },
    });

    assert.equal(updated.eliminado, true);

    const activeQuery = await prisma.categoria.findFirst({
      where: { id: createdId, eliminado: false },
    });
    assert.equal(activeQuery, null);
  });

  after(async () => {
    // Limpieza física del registro de prueba
    if (createdId) {
      await prisma.categoria.delete({ where: { id: createdId } }).catch(() => {});
    }
    await disconnectTestDb();
  });
});
