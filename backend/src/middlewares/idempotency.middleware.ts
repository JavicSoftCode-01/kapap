import { Request, Response, NextFunction } from 'express';

interface CacheEntry {
  status: number;
  body: any;
  timestamp: number;
}

// Almacén en memoria de claves de idempotencia con expiración (5 minutos)
const idempotencyStore = new Map<string, CacheEntry>();
const processingKeys = new Set<string>();

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos

// Limpieza periódica de claves expiradas cada 2 minutos
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of idempotencyStore.entries()) {
    if (now - entry.timestamp > CACHE_TTL_MS) {
      idempotencyStore.delete(key);
    }
  }
}, 2 * 60 * 1000);
cleanupInterval.unref();

/**
 * Middleware de Idempotencia para prevenir duplicados en cobros y desembolsos
 * Lee el header `x-idempotency-key` o `idempotency-key`.
 */
export const requireIdempotency = (req: Request, res: Response, next: NextFunction) => {
  const rawKey = req.headers['x-idempotency-key'] || req.headers['idempotency-key'];
  const key = Array.isArray(rawKey) ? rawKey[0] : rawKey;

  // Si no se envía clave, permitimos continuar (o generamos una basada en el usuario y cuerpo si se requiere)
  if (!key || typeof key !== 'string' || key.trim() === '') {
    return next();
  }

  const cleanKey = key.trim();

  // 1. Si ya se está procesando actualmente la misma petición idéntica en vuelo
  if (processingKeys.has(cleanKey)) {
    return res.status(409).json({
      error: 'Esta transacción ya se está procesando actualmente. Por favor espera unos segundos.',
      is_duplicate: true,
    });
  }

  // 2. Si ya fue completada exitosamente o guardada en caché reciente
  const cached = idempotencyStore.get(cleanKey);
  if (cached) {
    // Si la respuesta fue 2xx o 4xx resuelta, retornamos la respuesta idéntica
    return res.status(cached.status).json(cached.body);
  }

  // Marcar como en proceso
  processingKeys.add(cleanKey);

  // Interceptar res.json para guardar la respuesta en la memoria de idempotencia
  const originalJson = res.json.bind(res);
  res.json = (body: any) => {
    processingKeys.delete(cleanKey);
    // Guardar en caché si fue procesada
    idempotencyStore.set(cleanKey, {
      status: res.statusCode || 200,
      body,
      timestamp: Date.now(),
    });
    return originalJson(body);
  };

  // En caso de que ocurra un error o termine la petición
  res.on('finish', () => {
    processingKeys.delete(cleanKey);
  });
  res.on('close', () => {
    processingKeys.delete(cleanKey);
  });

  next();
};
