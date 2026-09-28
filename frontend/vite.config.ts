import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Carga variables del .env del frontend si existe, o usa defaults
  const env = loadEnv(mode, process.cwd(), '');
  const port = parseInt(env.VITE_PORT || '5173', 10);

  return {
    plugins: [react()],
    server: {
      port,
      strictPort: true, // Falla si el puerto está ocupado en vez de buscar otro
      allowedHosts: true, // Permite túneles de ngrok sin bloqueo de Host
      proxy: {
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
        },
        '/uploads': {
          target: 'http://localhost:3000',
          changeOrigin: true,
        },
      },
    },
    build: {
      sourcemap: false, // Ocultar código fuente en producción
    },
  };
})
