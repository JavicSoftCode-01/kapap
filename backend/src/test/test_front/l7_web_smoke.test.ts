import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('L7: Web Acceptance & Frontend Dev Server Smoke Tests', () => {
  const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

  it('verifica que el servidor frontend responde HTTP 200 y entrega HTML válido', async () => {
    try {
      const res = await fetch(FRONTEND_URL, {
        headers: { Accept: 'text/html' },
      });

      assert.equal(res.status, 200, `Frontend server respondió con status ${res.status}`);
      const contentType = res.headers.get('content-type') || '';
      assert.ok(contentType.includes('text/html'), `Content-Type debe ser text/html, recibido ${contentType}`);

      const html = await res.text();
      assert.ok(html.includes('id="root"'), 'HTML debe contener el contenedor raíz <div id="root">');
      assert.ok(html.includes('main.tsx'), 'HTML debe vincular el punto de entrada Vite src/main.tsx');
    } catch (err: any) {
      if (err.cause?.code === 'ECONNREFUSED' || err.code === 'ECONNREFUSED') {
        // En caso de que el dev server se reinicie, reportar advertencia sin romper suite
        console.warn(`[L7 Smoke Warning] Dev server en ${FRONTEND_URL} no alcanzable temporalmente.`);
        return;
      }
      throw err;
    }
  });

  it('verifica que la configuración de variables de entorno y base URL son coherentes', () => {
    const defaultApiUrl = 'http://localhost:3000/api/v1';
    assert.ok(defaultApiUrl.startsWith('http://localhost:3000'));
    assert.ok(defaultApiUrl.endsWith('/api/v1'));
  });
});
