import { Request, Response } from 'express';
import { c } from '../utils/consoleColors';
import { getClientIp } from '../utils/requestUtils';

export const navigate = (req: Request, res: Response) => {
  const { path, label, user } = req.body || {};
  const time = new Date().toLocaleTimeString('es-EC', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const ip = getClientIp(req);

  const userInfo = user ? `${c.green}@${user}${c.reset}` : `${c.dim}(anónimo)${c.reset}`;
  const labelInfo = label ? ` ${c.yellow}[${label}]${c.reset}` : '';

  console.log(
    `${c.gray}[${time}]${c.reset} ` +
    `${c.magenta}${c.bold}🧭 VISTA ${c.reset} ` +
    `${c.cyan}${path || '/'}${c.reset}${labelInfo} ` +
    `  ${userInfo}` +
    `  ${c.dim}← ${ip}${c.reset}`
  );

  res.status(204).end();
};
