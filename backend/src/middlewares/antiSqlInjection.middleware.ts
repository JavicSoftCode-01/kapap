import { Request, Response, NextFunction } from 'express';
import { containsSqlInjection } from '../utils/security';
import { getClientIp } from '../utils/requestUtils';

export const antiSqlInjection = (req: Request, res: Response, next: NextFunction) => {
  // Inspecciona URL params, Query strings y Request Body
  const isMaliciousBody = req.body && containsSqlInjection(req.body);
  const isMaliciousQuery = req.query && containsSqlInjection(req.query);
  const isMaliciousParams = req.params && containsSqlInjection(req.params);

  if (isMaliciousBody || isMaliciousQuery || isMaliciousParams) {
    const clientIp = getClientIp(req);
    console.warn(`[SECURITY GUARD - SQLi BLOCKED] Intento de inyección detectado y bloqueado desde IP: ${clientIp} en ruta: ${req.method} ${req.originalUrl}`);

    return res.status(400).json({
      error: 'Petición bloqueada por contener patrones de inyección o caracteres no permitidos por seguridad.',
      code: 'SQLI_ATTEMPT_BLOCKED'
    });
  }

  next();
};
