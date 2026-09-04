import express from 'express';

// Métodos HTTP soportados por Express
const HTTP_METHODS = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head', 'all'] as const;

/**
 * Fallback para cuando un controlador es undefined/null o no es una función.
 * En lugar de crashear el servidor completo con TypeError, responde 500 para esa ruta
 * y permite que el resto del backend siga funcionando al 100%.
 */
const createFallbackHandler = (method: string) => {
  return (req: any, res: any) => {
    console.error(`\x1b[31m[ROUTER ERROR]\x1b[0m El controlador para la ruta ${req.method} ${req.originalUrl || req.url} no está definido (es undefined).`);
    res.status(500).json({
      error: 'Servicio temporalmente no disponible. Por favor, intenta nuevamente.',
    });
  };
};

// 1. Parchear Route.prototype para cada método HTTP
const RoutePrototype = (express as any).Route?.prototype;
if (RoutePrototype) {
  HTTP_METHODS.forEach((method) => {
    const originalMethod = RoutePrototype[method];
    if (typeof originalMethod === 'function') {
      RoutePrototype[method] = function (...args: any[]) {
        const sanitizedArgs = args.map((arg) => {
          if (typeof arg !== 'function') {
            console.warn(`\x1b[33m[ROUTER SHIELD]\x1b[0m Se detectó un controlador inválido (${typeof arg}) al registrar ruta '${method.toUpperCase()}'. Se asignó manejador de error 500 seguro.`);
            return createFallbackHandler(method);
          }
          return arg;
        });
        return originalMethod.apply(this, sanitizedArgs);
      };
    }
  });
}

// 2. Parchear Router.prototype.use para middlewares
const RouterPrototype = (express as any).Router?.prototype || (express as any).Router;
if (RouterPrototype && typeof RouterPrototype.use === 'function') {
  const originalUse = RouterPrototype.use;
  RouterPrototype.use = function (...args: any[]) {
    const sanitizedArgs = args.map((arg) => {
      // Si es un path string/regex o un Router válido con handle/use, se mantiene
      if (typeof arg === 'string' || arg instanceof RegExp || Array.isArray(arg) || (arg && typeof arg.handle === 'function')) {
        return arg;
      }
      if (typeof arg !== 'function') {
        console.warn(`\x1b[33m[ROUTER SHIELD]\x1b[0m Se detectó un middleware inválido (${typeof arg}). Se asignó manejador seguro.`);
        return (req: any, res: any, next: any) => next();
      }
      return arg;
    });
    return originalUse.apply(this, sanitizedArgs);
  };
}

export const isRouterShieldActive = true;
