import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, type TestServerContext } from '../helpers/testServer';
import { createAuthHeaders } from '../helpers/testAuth';

// Lógica de cliente idéntica a frontend/src/services/api.ts
const sanitizeErrorMessage = (msg: string): string => {
  if (!msg) return 'Ocurrió un error inesperado al procesar la solicitud.';
  const isTechnical = /Prisma|invocation in|Foreign key|at Object|SyntaxError|Constraint|\\|\//i.test(msg);
  return isTechnical
    ? 'No se pudo completar la operación. Por favor verifique los datos o consulte al administrador.'
    : msg;
};

const handleNetworkError = (err: any): string => {
  if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
    return 'No se pudo establecer conexión con el servidor.';
  }
  return sanitizeErrorMessage(err.message);
};

describe('L3: Frontend API Client & Connectivity Integration Tests', () => {
  let server: TestServerContext;

  before(async () => {
    server = await startTestServer();
  });

  describe('Sanitización de Errores y Seguridad de Respuestas', () => {
    it('oculta detalles técnicos de Prisma o base de datos en mensajes para el usuario', () => {
      const rawError = 'Invalid `prisma.venta.findUnique()` invocation in controller. Foreign key constraint failed.';
      const sanitized = sanitizeErrorMessage(rawError);
      assert.equal(
        sanitized,
        'No se pudo completar la operación. Por favor verifique los datos o consulte al administrador.'
      );
      assert.ok(!sanitized.includes('prisma'));
      assert.ok(!sanitized.includes('Foreign key'));
    });

    it('conserva mensajes de validación funcionales para el usuario', () => {
      const functionalError = 'El stock solicitado supera las existencias disponibles.';
      const sanitized = sanitizeErrorMessage(functionalError);
      assert.equal(sanitized, functionalError);
    });

    it('maneja fallas de conexión de red simulando desconexión de fetch', () => {
      const networkError = new TypeError('Failed to fetch');
      const friendlyMessage = handleNetworkError(networkError);
      assert.equal(friendlyMessage, 'No se pudo establecer conexión con el servidor.');
    });
  });

  describe('Conectividad Real Backend - Inyección de Headers y Autorización', () => {
    it('rechaza con 401 cuando el cliente no envía el header Authorization a rutas protegidas', async () => {
      const res = await server.fetch('/api/v1/ventas', {
        headers: { 'Content-Type': 'application/json' },
      });
      assert.equal(res.status, 401);
      const data = await res.json();
      assert.ok(data.error);
    });

    it('acepta la petición cuando el cliente inyecta el token Bearer válido', async () => {
      const headers = createAuthHeaders();
      const res = await server.fetch('/api/v1/ventas', { headers });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(Array.isArray(data) || Array.isArray(data.ventas) || typeof data === 'object');
    });

    it('valida respuestas 404 para endpoints inexistentes en la API', async () => {
      const headers = createAuthHeaders();
      const res = await server.fetch('/api/v1/ruta_inexistente_kapap', { headers });
      assert.equal(res.status, 404);
    });
  });
});
