import { Request, Response, NextFunction } from 'express';
import { c } from '../utils/consoleColors';
import { getClientIp } from '../utils/requestUtils';

const statusColor = (status: number): string => {
  if (status >= 500) return c.s5xx;
  if (status >= 400) return c.s4xx;
  if (status >= 300) return c.s3xx;
  return c.s2xx;
};

const methodColor = (method: string): string => {
  return (c as any)[method] || c.white;
};

const padEnd = (str: string, len: number) => str.padEnd(len, ' ');

export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  const time = new Date().toLocaleTimeString('es-EC', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // IP del cliente
  const ip = getClientIp(req);

  res.on('finish', () => {
    // Evita duplicar el log del endpoint de telemetría interna
    if (req.originalUrl.includes('/telemetry/navigate')) return;

    const ms      = Date.now() - start;
    const method  = padEnd(req.method, 7);
    const status  = res.statusCode;
    const route   = req.originalUrl;
    const sc      = statusColor(status);
    const mc      = methodColor(req.method);

    console.log(
      `${c.gray}[${time}]${c.reset} ` +
      `${mc}${c.bold}${method}${c.reset} ` +
      `${c.white}${route}${c.reset}` +
      `  ${sc}${c.bold}${status}${c.reset}` +
      `  ${c.gray}${ms}ms${c.reset}` +
      `  ${c.dim}← ${ip}${c.reset}`
    );
  });

  next();
};
