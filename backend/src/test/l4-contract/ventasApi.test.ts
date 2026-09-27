import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, type TestServerContext } from '../helpers/testServer';
import { createAuthHeaders } from '../helpers/testAuth';

describe('L4: Contract / API Tests - Ventas Endpoint Validation', () => {
  let serverCtx: TestServerContext;

  before(async () => {
    serverCtx = await startTestServer();
  });

  it('POST /api/v1/ventas sin body o payload vacío debe responder 400 Bad Request', async () => {
    const res = await serverCtx.fetch('/api/v1/ventas', {
      method: 'POST',
      headers: createAuthHeaders({ rol: 'SUPERADMIN' }),
      body: JSON.stringify({}),
    });

    assert.equal(res.status, 400);
    const body: any = await res.json();
    assert.ok(body.error);
  });

  it('POST /api/v1/ventas sin métodos de pago debe responder 400 con mensaje descriptivo', async () => {
    const res = await serverCtx.fetch('/api/v1/ventas', {
      method: 'POST',
      headers: createAuthHeaders({ rol: 'SUPERADMIN' }),
      body: JSON.stringify({
        caja_id: 1,
        detalles: [{ producto_id: 1, cantidad: 1, precio_unitario: 100 }],
        pagos: [],
      }),
    });

    assert.equal(res.status, 400);
    const body: any = await res.json();
    assert.match(body.error, /método de pago/i);
  });

  after(async () => {
    await serverCtx.close();
  });
});
