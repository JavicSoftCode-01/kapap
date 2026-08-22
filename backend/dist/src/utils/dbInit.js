"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initDatabaseDefaults = initDatabaseDefaults;
const db_1 = __importDefault(require("../db"));
/**
 * Inicializa valores por defecto críticos en la base de datos si no existen
 */
async function initDatabaseDefaults() {
    try {
        // 1. Inicializar Métodos de Pago si la tabla está vacía
        const countMetodos = await db_1.default.metodoPago.count();
        if (countMetodos === 0) {
            console.log('⚡ Inicializando métodos de pago por defecto en la base de datos...');
            await db_1.default.metodoPago.createMany({
                data: [
                    { nombre: 'Efectivo', calcula_vuelto: true },
                    { nombre: 'Transferencia Bancaria', requiere_comprobante: true, calcula_vuelto: false },
                ],
            });
        }
        else {
            // Desactivar tarjetas si existían previamente
            await db_1.default.metodoPago.updateMany({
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
        const countModalidades = await db_1.default.modalidadPago.count();
        if (countModalidades === 0) {
            console.log('⚡ Inicializando modalidades de pago por defecto...');
            await db_1.default.modalidadPago.createMany({
                data: [
                    { nombre: 'Sueldo Fijo Mensual', descripcion: 'Salario recurrente por mes', valor_defecto: 450.00 },
                    { nombre: 'Pago por Hora de Clase', descripcion: 'Tarifa calculada según horas laboradas', valor_defecto: 2.81 },
                ],
            });
        }
    }
    catch (error) {
        console.error('⚠️ Error al inicializar datos por defecto:', error);
    }
}
