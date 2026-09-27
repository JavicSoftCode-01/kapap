import { app } from '../../index';
import type { Server } from 'http';

let sharedServer: Server | null = null;
let sharedBaseUrl = '';

export interface TestServerContext {
  baseUrl: string;
  close: () => Promise<void>;
  fetch: (path: string, init?: RequestInit) => Promise<Response>;
}

export async function startTestServer(): Promise<TestServerContext> {
  if (!sharedServer) {
    await new Promise<void>((resolve) => {
      sharedServer = app.listen(0, () => {
        const address = sharedServer!.address();
        const port = typeof address === 'object' && address ? address.port : 0;
        sharedBaseUrl = `http://localhost:${port}`;
        resolve();
      });
    });
    // unref() asegura que el socket no bloquee el cierre del proceso al terminar los tests
    sharedServer?.unref();
  }

  const customFetch = (path: string, init: RequestInit = {}) => {
    const url = path.startsWith('http') ? path : `${sharedBaseUrl}${path}`;
    const headers = new Headers(init.headers || {});
    return fetch(url, { ...init, headers });
  };

  return {
    baseUrl: sharedBaseUrl,
    fetch: customFetch,
    close: async () => {
      // Servidor unref'd: no requiere cierre manual bloqueante
    },
  };
}
