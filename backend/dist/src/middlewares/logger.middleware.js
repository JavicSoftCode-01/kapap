"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestLogger = void 0;
// Colores ANSI para la consola
const c = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    dim: '\x1b[2m',
    // Métodos HTTP
    GET: '\x1b[36m', // Cyan
    POST: '\x1b[32m', // Green
    PUT: '\x1b[33m', // Yellow
    PATCH: '\x1b[35m', // Magenta
    DELETE: '\x1b[31m', // Red
    // Status codes
    s2xx: '\x1b[32m', // Green  (2xx)
    s3xx: '\x1b[36m', // Cyan   (3xx)
    s4xx: '\x1b[33m', // Yellow (4xx)
    s5xx: '\x1b[31m', // Red    (5xx)
    // UI
    gray: '\x1b[90m',
    white: '\x1b[97m',
};
const statusColor = (status) => {
    if (status >= 500)
        return c.s5xx;
    if (status >= 400)
        return c.s4xx;
    if (status >= 300)
        return c.s3xx;
    return c.s2xx;
};
const methodColor = (method) => {
    return c[method] || c.white;
};
const padEnd = (str, len) => str.padEnd(len, ' ');
const requestLogger = (req, res, next) => {
    const start = Date.now();
    const time = new Date().toLocaleTimeString('es-EC', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    // IP del cliente
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
        .replace('::ffff:', '').replace('::1', '127.0.0.1');
    res.on('finish', () => {
        // Evita duplicar el log del endpoint de telemetría interna
        if (req.originalUrl.includes('/telemetry/navigate'))
            return;
        const ms = Date.now() - start;
        const method = padEnd(req.method, 7);
        const status = res.statusCode;
        const route = req.originalUrl;
        const sc = statusColor(status);
        const mc = methodColor(req.method);
        console.log(`${c.gray}[${time}]${c.reset} ` +
            `${mc}${c.bold}${method}${c.reset} ` +
            `${c.white}${route}${c.reset}` +
            `  ${sc}${c.bold}${status}${c.reset}` +
            `  ${c.gray}${ms}ms${c.reset}` +
            `  ${c.dim}← ${ip}${c.reset}`);
    });
    next();
};
exports.requestLogger = requestLogger;
