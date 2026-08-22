"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
// Colores ANSI para el log de navegación
const c = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    dim: '\x1b[2m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    gray: '\x1b[90m',
    yellow: '\x1b[33m',
    green: '\x1b[32m',
};
router.post('/navigate', (req, res) => {
    const { path, label, user } = req.body || {};
    const time = new Date().toLocaleTimeString('es-EC', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
        .replace('::ffff:', '').replace('::1', '127.0.0.1');
    const userInfo = user ? `${c.green}@${user}${c.reset}` : `${c.dim}(anónimo)${c.reset}`;
    const labelInfo = label ? ` ${c.yellow}[${label}]${c.reset}` : '';
    console.log(`${c.gray}[${time}]${c.reset} ` +
        `${c.magenta}${c.bold}🧭 VISTA ${c.reset} ` +
        `${c.cyan}${path || '/'}${c.reset}${labelInfo} ` +
        `  ${userInfo}` +
        `  ${c.dim}← ${ip}${c.reset}`);
    res.status(204).end();
});
exports.default = router;
