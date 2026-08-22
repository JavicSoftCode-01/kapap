"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.antiSqlInjection = void 0;
// Patrones regex para detectar vectores de Inyección SQL y comandos destructivos
const SQL_INJECTION_PATTERNS = [
    /(\%27)|(\')|(\-\-)|(\%23)|(#)/i,
    /((\%3D)|(=))[^\n]*((\%27)|(\')|(\-\-)|(\%3B)|(;))/i,
    /\w*((\%27)|(\'))(\s)*((\%6F)|o|(\%4F))((\%72)|r|(\%52))/i,
    /((\%27)|(\'))?(\s)*(union|select|insert|update|delete|drop|truncate|alter|create|exec|execute|cast|declare)\s+/i,
    /union(\s)+select/i,
    /or(\s)+(\d+)(\s)*=(\s)*(\d+)/i,
    /or(\s)+['"]\w*['"](\s)*=(\s)*['"]\w*['"]/i,
    /\/\*.*?\*\//i,
    /benchmark\s*\(|sleep\s*\(/i,
    /xp_cmdshell|information_schema/i,
];
const containsSqlInjection = (value) => {
    if (typeof value === 'string') {
        return SQL_INJECTION_PATTERNS.some((pattern) => pattern.test(value));
    }
    if (typeof value === 'object' && value !== null) {
        return Object.values(value).some((v) => containsSqlInjection(v));
    }
    return false;
};
const antiSqlInjection = (req, res, next) => {
    // Inspecciona URL params, Query strings y Request Body
    const isMaliciousBody = req.body && containsSqlInjection(req.body);
    const isMaliciousQuery = req.query && containsSqlInjection(req.query);
    const isMaliciousParams = req.params && containsSqlInjection(req.params);
    if (isMaliciousBody || isMaliciousQuery || isMaliciousParams) {
        const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
        console.warn(`[SECURITY GUARD - SQLi BLOCKED] Intento de inyección detectado y bloqueado desde IP: ${clientIp} en ruta: ${req.method} ${req.originalUrl}`);
        return res.status(400).json({
            error: 'Petición bloqueada por contener patrones de inyección o caracteres no permitidos por seguridad.',
            code: 'SQLI_ATTEMPT_BLOCKED'
        });
    }
    next();
};
exports.antiSqlInjection = antiSqlInjection;
