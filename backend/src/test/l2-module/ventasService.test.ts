import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { VentasService, type CreateVentaInput } from '../../services/ventas.service';
import { disconnectTestDb } from '../helpers/testDb';

describe('L2: Module Tests - VentasService (Reglas de Validación Aisladas)', () => {
  it('debe rechazar ventas sin items/detalles con status 400', async () => {
    const input: CreateVentaInput = {
      caja_id: 1,
      usuario_id: 1,
      detalles: [],
      pagos: [{ metodo_pago_id: 1, monto: 10 }],
    };

    await assert.rejects(
      async () => {
        await VentasService.processSale(input);
      },
      (err: any) => {
        assert.equal(err.status, 400);
        assert.match(err.message, /al menos un producto o servicio/i);
        return true;
      }
    );
  });

  it('debe rechazar ventas sin métodos de pago con status 400', async () => {
    const input: CreateVentaInput = {
      caja_id: 1,
      usuario_id: 1,
      detalles: [{ producto_id: 1, cantidad: 1, precio_unitario: 10 }],
      pagos: [],
    };

    await assert.rejects(
      async () => {
        await VentasService.processSale(input);
      },
      (err: any) => {
        assert.equal(err.status, 400);
        assert.match(err.message, /al menos un método de pago/i);
        return true;
      }
    );
  });

  it('debe rechazar venta de plan recurrente a consumidor final (sin cliente)', async () => {
    // Si se pasa un plan_id pero cliente_id es null
    const input: CreateVentaInput = {
      caja_id: 1,
      usuario_id: 1,
      cliente_id: null,
      tipo_venta: 'MEMBRESIA',
      detalles: [{ plan_id: 999999, cantidad: 1, precio_unitario: 50 }],
      pagos: [{ metodo_pago_id: 1, monto: 50 }],
    };

    await assert.rejects(
      async () => {
        await VentasService.processSale(input);
      },
      (err: any) => {
        assert.equal(err.status, 400);
        return true;
      }
    );
  });

  after(async () => {
    await disconnectTestDb();
  });
});
