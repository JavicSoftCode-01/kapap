import prisma from '../../src/db';

async function cleanDuplicatesAndNormalize() {
  console.log('Limpiando duplicados y normalizando todos los cargos a minúsculas...');

  const allCargos = await prisma.cargo.findMany({
    orderBy: { id: 'asc' }
  });

  const seen = new Set<string>();
  let deletedCount = 0;
  let normalizedCount = 0;

  for (const c of allCargos) {
    const lower = c.nombre.trim().toLowerCase();
    
    if (seen.has(lower)) {
      // Es un duplicado -> eliminar
      await prisma.cargo.delete({
        where: { id: c.id }
      });
      deletedCount++;
    } else {
      seen.add(lower);
      if (c.nombre !== lower) {
        await prisma.cargo.update({
          where: { id: c.id },
          data: { nombre: lower }
        });
        normalizedCount++;
      }
    }
  }

  console.log(`Limpieza terminada. Eliminados duplicados: ${deletedCount}, Normalizados a minúsculas: ${normalizedCount}, Registros únicos finales: ${seen.size}`);
}

cleanDuplicatesAndNormalize()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
