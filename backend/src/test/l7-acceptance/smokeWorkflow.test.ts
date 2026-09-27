import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, type TestServerContext } from '../helpers/testServer';
import { createAuthHeaders } from '../helpers/testAuth';

describe('L7: Acceptance & E2E API Smoke Workflow', () => {
  let serverCtx: TestServerContext;

  before(async () => {
    serverCtx = await startTestServer();
  });

  it('Flujo Smoke 1: Healthcheck del sistema en línea', async () => {
    const res = await serverCtx.fetch('/api/v1/health');
    assert.equal(res.status, 200);
    const body: any = await res.json();
    assert.equal(body.status, 'ok');
  });

  it('Flujo Smoke 2: Consulta protegida del catálogo de productos con auth', async () => {
    const res = await serverCtx.fetch('/api/v1/productos', {
      headers: createAuthHeaders({ rol: 'SUPERADMIN' }),
    });
    assert.equal(res.status, 200);
    const body: any = await res.json();
    assert.ok(Array.isArray(body.data));
  });

  it('Flujo Smoke 3: Consulta protegida del catálogo de servicios y planes con horarios', async () => {
    const res = await serverCtx.fetch('/api/v1/servicios', {
      headers: createAuthHeaders({ rol: 'SUPERADMIN' }),
    });
    assert.equal(res.status, 200);
    const body: any = await res.json();
    assert.ok(Array.isArray(body.data));
  });

  after(async () => {
    await serverCtx.close();
  });
});
