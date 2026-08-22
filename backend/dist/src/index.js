"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const proveedores_routes_1 = __importDefault(require("./routes/proveedores.routes"));
const clientes_routes_1 = __importDefault(require("./routes/clientes.routes"));
const marcas_routes_1 = __importDefault(require("./routes/marcas.routes"));
const metodospago_routes_1 = __importDefault(require("./routes/metodospago.routes"));
const productos_routes_1 = __importDefault(require("./routes/productos.routes"));
const kardex_routes_1 = __importDefault(require("./routes/kardex.routes"));
const servicios_routes_1 = __importDefault(require("./routes/servicios.routes"));
const cajas_routes_1 = __importDefault(require("./routes/cajas.routes"));
const ventas_routes_1 = __importDefault(require("./routes/ventas.routes"));
const empleados_routes_1 = __importDefault(require("./routes/empleados.routes"));
const nomina_routes_1 = __importDefault(require("./routes/nomina.routes"));
const cargos_routes_1 = __importDefault(require("./routes/cargos.routes"));
const reportes_routes_1 = __importDefault(require("./routes/reportes.routes"));
const telemetry_routes_1 = __importDefault(require("./routes/telemetry.routes"));
const auditoria_routes_1 = __importDefault(require("./routes/auditoria.routes"));
const upload_routes_1 = __importDefault(require("./routes/upload.routes"));
const modalidadesPago_routes_1 = __importDefault(require("./routes/modalidadesPago.routes"));
const path_1 = __importDefault(require("path"));
const logger_middleware_1 = require("./middlewares/logger.middleware");
const antiSqlInjection_middleware_1 = require("./middlewares/antiSqlInjection.middleware");
// CORS — solo acepta peticiones del frontend configurado en .env
app.use((0, cors_1.default)({ origin: FRONTEND_URL, credentials: true }));
app.use(express_1.default.json());
// Servir archivos estáticos subidos (comprobantes de transferencias, etc.)
app.use('/uploads', express_1.default.static(path_1.default.join(__dirname, '../uploads')));
// Middleware: Logger de peticiones (antes de todo para capturar tiempos reales)
app.use(logger_middleware_1.requestLogger);
// Middleware: Protección Anti-SQLi global
app.use(antiSqlInjection_middleware_1.antiSqlInjection);
app.use('/api/v1/auth', auth_routes_1.default);
app.use('/api/v1/proveedores', proveedores_routes_1.default);
app.use('/api/v1/clientes', clientes_routes_1.default);
app.use('/api/v1/marcas', marcas_routes_1.default);
app.use('/api/v1/metodos-pago', metodospago_routes_1.default);
app.use('/api/v1/productos', productos_routes_1.default);
app.use('/api/v1/kardex', kardex_routes_1.default);
app.use('/api/v1/servicios', servicios_routes_1.default);
app.use('/api/v1/cajas', cajas_routes_1.default);
app.use('/api/v1/ventas', ventas_routes_1.default);
app.use('/api/v1/empleados', empleados_routes_1.default);
app.use('/api/v1/nomina', nomina_routes_1.default);
app.use('/api/v1/cargos', cargos_routes_1.default);
app.use('/api/v1/reportes', reportes_routes_1.default);
app.use('/api/v1/telemetry', telemetry_routes_1.default);
app.use('/api/v1/auditoria', auditoria_routes_1.default);
app.use('/api/v1/uploads', upload_routes_1.default);
app.use('/api/v1/modalidades-pago', modalidadesPago_routes_1.default);
const errorHandler_1 = require("./utils/errorHandler");
app.use((err, req, res, _next) => {
    (0, errorHandler_1.handleApiError)(err, req, res, err.status || 500);
});
app.get('/api/v1/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
const dbInit_1 = require("./utils/dbInit");
app.listen(PORT, async () => {
    await (0, dbInit_1.initDatabaseDefaults)();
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
