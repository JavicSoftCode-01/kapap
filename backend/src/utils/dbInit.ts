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
          { nombre: 'Efectivo', calcula_vuelto: true },
          { nombre: 'Transferencia Bancaria', requiere_comprobante: true, calcula_vuelto: false },
        ],
      });
    } else {
      // Desactivar tarjetas si existían previamente
      await prisma.metodoPago.updateMany({
        where: {
          nombre: {
            contains: 'Tarjeta',
          },
        },
        data: {
          activo: false,
          eliminado: true,
        },
      });
    }
  } catch (error) {
    console.error('⚠️ Error al inicializar datos por defecto:', error);
  }
}
