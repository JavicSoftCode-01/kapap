import prisma from '../db';

/**
 * Inicializa valores por defecto críticos en la base de datos si no existen
 */
export async function initDatabaseDefaults() {
  try {
    // 1. Inicializar Métodos de Pago si la tabla está vacía
    const countMetodos = await prisma.metodoPago.count();
    if (countMetodos === 0) {
      console.log('⚡ Inicializando métodos de pago por defecto en la base de datos...');
      await prisma.metodoPago.createMany({
        data: [
          { nombre: 'Efectivo' },
          { nombre: 'Transferencia Bancaria' },
          { nombre: 'Tarjeta de Débito / Crédito' },
        ],
      });
    }
  } catch (error) {
    console.error('⚠️ Error al inicializar datos por defecto:', error);
  }
}
