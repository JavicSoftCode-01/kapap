import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, type TestServerContext } from '../helpers/testServer';
import { createAuthHeaders } from '../helpers/testAuth';

describe('L6: Fullstack Connectivity & Latency Benchmark (Velocidad de Respuesta RTT)', () => {
  let server: TestServerContext;
  const LATENCY_AVG_THRESHOLD_MS = 50;
  const LATENCY_P95_THRESHOLD_MS = 100;

  before(async () => {
    server = await startTestServer();
  });

  const measureLatency = async (fn: () => Promise<Response>): Promise<number> => {
    const start = performance.now();
    const res = await fn();
    const duration = performance.now() - start;
    assert.ok(res.ok, `Petición debe ser exitosa, recibido status ${res.status}`);
    return duration;
  };

  it('benchmark de latencia: endpoint catálogo de productos (/api/v1/productos) < 50ms promedio', async () => {
    const headers = createAuthHeaders();

    // Warmup inicial para establecer pool de base de datos
    await server.fetch('/api/v1/productos', { headers });

    const samples: number[] = [];

    // Realizar 5 peticiones consecutivas simulando navegación activa del usuario
    for (let i = 0; i < 5; i++) {
      const ms = await measureLatency(() => server.fetch('/api/v1/productos', { headers }));
      samples.push(ms);
    }

    const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
    const max = Math.max(...samples);

    // Verificación de rendimiento
    assert.ok(
      avg < LATENCY_AVG_THRESHOLD_MS,
      `Latencia promedio ${avg.toFixed(2)}ms excede el umbral de ${LATENCY_AVG_THRESHOLD_MS}ms`
    );
    assert.ok(
      max < LATENCY_P95_THRESHOLD_MS,
      `Latencia máxima ${max.toFixed(2)}ms excede el umbral de ${LATENCY_P95_THRESHOLD_MS}ms`
    );
  });

  it('benchmark de concurrencia: ráfaga de 5 peticiones simultáneas sin saturación ni bloqueo', async () => {
    const headers = createAuthHeaders();
    const start = performance.now();

    const responses = await Promise.all([
      server.fetch('/api/v1/categorias', { headers }),
      server.fetch('/api/v1/marcas', { headers }),
      server.fetch('/api/v1/presentaciones', { headers }),
      server.fetch('/api/v1/proveedores', { headers }),
      server.fetch('/api/v1/productos', { headers }),
    ]);

    const totalDuration = performance.now() - start;

    for (const res of responses) {
      assert.equal(res.status, 200, `Respuesta simultánea debe ser 200, recibido ${res.status}`);
    }

    // La ráfaga concurrente debe resolverse fluidamente en menos de 200ms
    assert.ok(
      totalDuration < 200,
      `Ráfaga concurrente tomó ${totalDuration.toFixed(2)}ms, superando los 200ms aceptables`
    );
  });
});
