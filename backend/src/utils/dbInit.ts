import prisma from '../db';

/**
 * Inicializa valores por defecto críticos en la base de datos si no existen
 */
export async function initDatabaseDefaults() {
  try {
    // 1. Inicializar Métodos de Pago Unificados (POS & Nómina)
    const metodosDefecto = [
      {
        nombre: 'Efectivo',
        descripcion: 'Cobro en caja y desembolsos administrativos en efectivo',
        aplica_pos: true,
        aplica_nomina: true,
        calcula_vuelto: true,
        requiere_comprobante: false,
        requiere_imagen: false,
        requiere_referencia: false,
        estado: true,
        activo: true,
      },
      {
        nombre: 'Transferencia Bancaria',
        descripcion: 'Canal bancario directo / Transferencia interbancaria',
        aplica_pos: true,
        aplica_nomina: true,
        calcula_vuelto: false,
        requiere_comprobante: true,
        requiere_imagen: true,
        requiere_referencia: true,
        estado: true,
        activo: true,
      },
      {
        nombre: 'Cheque Corporativo',
        descripcion: 'Emisión de cheque empresarial o de gerencia',
        aplica_pos: false,
        aplica_nomina: true,
        calcula_vuelto: false,
        requiere_comprobante: true,
        requiere_imagen: true,
        requiere_referencia: true,
        estado: true,
        activo: true,
      },
      {
        nombre: 'Otro Medio',
        descripcion: 'Cuentas corporativas, billeteras o convenios institucionales',
        aplica_pos: true,
        aplica_nomina: true,
        calcula_vuelto: false,
        requiere_comprobante: false,
        requiere_imagen: false,
        requiere_referencia: true,
        estado: true,
        activo: true,
      },
    ];

    for (const m of metodosDefecto) {
      const existente = await prisma.metodoPago.findUnique({ where: { nombre: m.nombre } });
      if (!existente) {
        await prisma.metodoPago.create({ data: m });
      } else {
        await prisma.metodoPago.update({
          where: { id: existente.id },
          data: {
            descripcion: existente.descripcion || m.descripcion,
            aplica_pos: existente.aplica_pos !== undefined ? existente.aplica_pos : m.aplica_pos,
            aplica_nomina: existente.aplica_nomina !== undefined ? existente.aplica_nomina : m.aplica_nomina,
            requiere_imagen: m.requiere_imagen,
            requiere_referencia: m.requiere_referencia,
            calcula_vuelto: m.calcula_vuelto,
            estado: existente.estado !== false,
            activo: existente.activo !== false,
          },
        });
      }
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
