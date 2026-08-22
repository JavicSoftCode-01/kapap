"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleApiError = void 0;
// Colores ANSI para terminal
const c = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    dim: '\x1b[2m',
    red: '\x1b[31m',
    bgRed: '\x1b[41m',
    white: '\x1b[97m',
    yellow: '\x1b[33m',
    gray: '\x1b[90m',
    cyan: '\x1b[36m',
};
const handleApiError = (err, req, res, defaultStatus = 400) => {
    const time = new Date().toLocaleTimeString('es-EC', {
        hour12: true,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
        .replace('::ffff:', '')
        .replace('::1', '127.0.0.1');
    // 1. Log detallado y llamativo en la consola del BACKEND para el desarrollador
    console.log('\n' + c.red + c.bold + '┌─────────────────────────────────────────────────────────────┐');
    console.log(`│ ❌ ERROR TÉCNICO EN BACKEND [${time}] ← ${ip}`);
    console.log(`│ Ruta: ${c.white}${req.method} ${req.originalUrl}${c.red}`);
    if (req.body && Object.keys(req.body).length > 0) {
        console.log(`│ Body: ${c.yellow}${JSON.stringify(req.body, null, 2).replace(/\n/g, '\n│ ')}${c.red}`);
    }
    console.log('├─────────────────────────────────────────────────────────────┤');
    console.log(`│ Mensaje: ${c.white}${err.message || err}${c.red}`);
    if (err.code) {
        console.log(`│ Código BD (Prisma): ${c.yellow}${err.code}${c.red}`);
    }
    if (err.meta) {
        console.log(`│ Meta: ${c.gray}${JSON.stringify(err.meta)}${c.red}`);
    }
    if (err.stack) {
        const cleanStack = err.stack.split('\n').slice(0, 4).join('\n│   ');
        console.log(`│ Stack:\n│   ${c.gray}${cleanStack}${c.red}`);
    }
    console.log('└─────────────────────────────────────────────────────────────┘' + c.reset + '\n');
    // 2. Determinar mensaje limpio y amigable para el CLIENTE (Frontend / Toast)
    let friendlyMessage = 'Ocurrió un error al procesar la solicitud.';
    let statusCode = defaultStatus;
    if (err.name === 'ZodError' && err.errors) {
        friendlyMessage = err.errors.map((e) => e.message).join('. ');
        statusCode = 400;
    }
    else if (err.code === 'P2002') {
        // Unique constraint
        const target = err.meta?.target ? ` (${err.meta.target})` : '';
        friendlyMessage = `El registro ya existe en el sistema${target}.`;
        statusCode = 409;
    }
    else if (err.code === 'P2003') {
        // Foreign key constraint
        friendlyMessage = 'Uno de los elementos relacionados (producto, cliente o método de pago) no existe en la base de datos.';
        statusCode = 400;
    }
    else if (err.code === 'P2025') {
        // Record not found
        friendlyMessage = 'El registro solicitado no fue encontrado.';
        statusCode = 404;
    }
    else if (typeof err.message === 'string') {
        // Si es un error de negocio limpio (sin stack traces ni código)
        const isTechnical = /Prisma|invocation in|Foreign key|at Object|SyntaxError|Constraint|\\|\//i.test(err.message);
        if (!isTechnical && err.message.length < 150) {
            friendlyMessage = err.message;
        }
        else {
            friendlyMessage = 'No se pudo completar la operación. Por favor verifique los datos ingresados.';
        }
    }
    return res.status(statusCode).json({
        error: friendlyMessage,
    });
};
exports.handleApiError = handleApiError;
