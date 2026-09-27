import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, type TestServerContext } from '../helpers/testServer';
import { createAuthHeaders } from '../helpers/testAuth';

describe('L4: Contract / API Tests - Health, Seguridad y Autenticación', () => {
  let serverCtx: TestServerContext;

  before(async () => {
    serverCtx = await startTestServer();
  });

  it('GET /api/v1/health debe responder 200 OK con payload estándar', async () => {
    const res = await serverCtx.fetch('/api/v1/health');
    assert.equal(res.status, 200);

    const body: any = await res.json();
    assert.equal(body.status, 'ok');
    assert.ok(body.timestamp);
  });

  it('GET /api/v1/productos sin Bearer token debe rechazar con 401 Unauthorized', async () => {
    const res = await serverCtx.fetch('/api/v1/productos');
    assert.equal(res.status, 401);

    const body: any = await res.json();
    assert.ok(body.error);
  });

  it('GET /api/v1/productos con token JWT válido debe retornar 200 y contrato de datos', async () => {
    const res = await serverCtx.fetch('/api/v1/productos', {
      headers: createAuthHeaders({ rol: 'SUPERADMIN' }),
    });
    assert.equal(res.status, 200);

    const body: any = await res.json();
    assert.ok(Array.isArray(body.data));
    assert.ok(body.meta);
  });

  after(async () => {
    await serverCtx.close();
  });
});
