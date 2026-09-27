import 'dotenv/config';
import './utils/patchExpressRouter';
import express from 'express';
import cors from 'cors';
import path from 'path';

// Prevención de caídas fatales del proceso ante excepciones no capturadas
process.on('uncaughtException', (err: any) => {
  console.error('\x1b[31m[UNCAUGHT EXCEPTION]\x1b[0m', err?.message || err);
  if (err?.stack) console.error(err.stack);
});

process.on('unhandledRejection', (reason: any) => {
  console.error('\x1b[31m[UNHANDLED REJECTION]\x1b[0m Razón:', reason);
});

// Middlewares & Utils
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { requestLogger } from './middlewares/logger.middleware';
import { antiSqlInjection } from './middlewares/antiSqlInjection.middleware';
import { handleApiError } from './utils/errorHandler';

// Rutas
import authRoutes from './routes/auth.routes';
import proveedoresRoutes from './routes/proveedores.routes';
import clientesRoutes from './routes/clientes.routes';
import marcasRoutes from './routes/marcas.routes';
import metodosPagoRoutes from './routes/metodospago.routes';
import productosRoutes from './routes/productos.routes';
import kardexRoutes from './routes/kardex.routes';
import serviciosRoutes from './routes/servicios.routes';
import cajasRoutes from './routes/cajas.routes';
import ventasRoutes from './routes/ventas.routes';
import empleadosRoutes from './routes/empleados.routes';
import nominaRoutes from './routes/nomina.routes';
import cargosRoutes from './routes/cargos.routes';
import reportesRoutes from './routes/reportes.routes';
import telemetryRoutes from './routes/telemetry.routes';
import auditoriaRoutes from './routes/auditoria.routes';
import uploadRoutes from './routes/upload.routes';
import modalidadesPagoRoutes from './routes/modalidadesPago.routes';
import categoriasRoutes from './routes/categorias.routes';
import presentacionesRoutes from './routes/presentaciones.routes';
import devolucionesRoutes from './routes/devoluciones.routes';
import notificacionesRoutes from './routes/notificaciones.routes';

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const ALLOWED_ORIGINS = [
  FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
].filter(Boolean);

// CORS — acepta peticiones del frontend dev (5173), preview (4173), variable de entorno y túneles ngrok
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || ALLOWED_ORIGINS.includes(origin) || origin.endsWith('.ngrok-free.dev') || origin.endsWith('.ngrok-free.app')) {
        callback(null, true);
      } else {
        callback(new Error('Bloqueado por política CORS'));
      }
    },
    credentials: true,
  })
);

app.use(express.json());

// Seguridad HTTP con Helmet
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" })); // Permite cargar recursos desde otros orígenes si es necesario

// Limitador de peticiones (Rate Limiting) - Protección DDoS básica (20k/min)
const globalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 20000, // límite de 20,000 peticiones por IP cada minuto
  message: { error: 'Demasiadas peticiones desde esta IP, por favor inténtelo de nuevo en un minuto.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(globalLimiter);

// Servir archivos estáticos subidos (comprobantes de transferencias, etc.)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Middleware: Logger de peticiones (antes de todo para capturar tiempos reales)
app.use(requestLogger);

// Middleware: Protección Anti-SQLi global
app.use(antiSqlInjection);

// Endpoints
app.use('/api/v1/auth',        authRoutes);
app.use('/api/v1/proveedores', proveedoresRoutes);
app.use('/api/v1/clientes',    clientesRoutes);
app.use('/api/v1/marcas',      marcasRoutes);
app.use('/api/v1/metodos-pago',metodosPagoRoutes);
app.use('/api/v1/productos',   productosRoutes);
app.use('/api/v1/kardex',      kardexRoutes);
app.use('/api/v1/servicios',   serviciosRoutes);
app.use('/api/v1/cajas',       cajasRoutes);
app.use('/api/v1/ventas',      ventasRoutes);
app.use('/api/v1/empleados',   empleadosRoutes);
app.use('/api/v1/nomina',      nominaRoutes);
app.use('/api/v1/cargos',      cargosRoutes);
app.use('/api/v1/reportes',    reportesRoutes);
app.use('/api/v1/telemetry',   telemetryRoutes);
app.use('/api/v1/auditoria',   auditoriaRoutes);
app.use('/api/v1/uploads',     uploadRoutes);
app.use('/api/v1/modalidades-pago', modalidadesPagoRoutes);
app.use('/api/v1/categorias',  categoriasRoutes);
app.use('/api/v1/presentaciones', presentacionesRoutes);
app.use('/api/v1/devoluciones', devolucionesRoutes);
app.use('/api/v1/notificaciones', notificacionesRoutes);

// Health Check
app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Middleware Global de Manejo de Errores
app.use((err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  handleApiError(err, req, res, err.status || 500);
});

export { app };

if (process.env.NODE_ENV !== 'test' && !process.argv.some((a) => a.includes('test'))) {
  app.listen(PORT, () => {
    console.log('\x1b[1m\x1b[36m');
    console.log('┌─────────────────────────────────────────────┐');
    console.log('│  🥋 KAPAP POS & ACADEMY — Servidor Activo  |');
    console.log('├─────────────────────────────────────────────┤');
    console.log(`│  Backend  →  http://localhost:${PORT}       │`);
    console.log(`│  Frontend →  ${FRONTEND_URL}                │`);
    console.log('├─────────────────────────────────────────────┤');
    console.log('│  Escuchando peticiones entrantes...         │');
    console.log('└─────────────────────────────────────────────┘');
    console.log('\x1b[0m');
  });
}
