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

    // 2. Inicializar Modalidades de Pago si la tabla está vacía
    const countModalidades = await prisma.modalidadPago.count();
    if (countModalidades === 0) {
      console.log('⚡ Inicializando modalidades de pago por defecto...');
      await prisma.modalidadPago.createMany({
        data: [
          { nombre: 'Sueldo Fijo Mensual', descripcion: 'Salario recurrente por mes', valor_defecto: 450.00 },
          { nombre: 'Pago por Hora de Clase', descripcion: 'Tarifa calculada según horas laboradas', valor_defecto: 2.81 },
        ],
      });
    }
  } catch (error) {
    console.error('⚠️ Error al inicializar datos por defecto:', error);
  }
}
