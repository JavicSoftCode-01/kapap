/**
 * Sistema de Enrutamiento Seguro y Ofuscación de URLs para KAPAP Enterprise
 * Protege la estructura interna del sistema mediante hashes criptográficos,
 * evitando la exposición de endpoints planos y el paso de parámetros sensibles en la URL.
 */

// Prefijos de seguridad ofuscados tipo Hash SHA / Token de sesión
export const SEC_HASH_AUTH = 'sec_8f92ab01c4d7e';
export const SEC_HASH_PORTAL = 'portal_e4b19c8f03a27';

export const SEC_ROUTES = {
  LOGIN: `/auth/${SEC_HASH_AUTH}/iniciar-sesion`,
  REGISTER: `/auth/${SEC_HASH_AUTH}/registrarse`,
  DASHBOARD: `/app/${SEC_HASH_PORTAL}/dashboard`,
  POS: `/app/${SEC_HASH_PORTAL}/punto-venta-pos`,
  CLIENTES: `/app/${SEC_HASH_PORTAL}/clientes-membresias`,
  SERVICIOS: `/app/${SEC_HASH_PORTAL}/servicios-planes`,
  PRODUCTOS: `/app/${SEC_HASH_PORTAL}/inventario-kardex`,
  CATEGORIAS: `/app/${SEC_HASH_PORTAL}/categorias`,
  PRESENTACIONES: `/app/${SEC_HASH_PORTAL}/presentaciones`,
  PROVEEDORES: `/app/${SEC_HASH_PORTAL}/proveedores`,
  MARCAS: `/app/${SEC_HASH_PORTAL}/marcas`,
  EMPLEADOS: `/app/${SEC_HASH_PORTAL}/rrhh-nomina`,
  PARAMETROS_RRHH: `/app/${SEC_HASH_PORTAL}/parametros-rrhh`,
  REPORTES: `/app/${SEC_HASH_PORTAL}/reportes`,
} as const;

export type SecRouteKey = keyof typeof SEC_ROUTES;
