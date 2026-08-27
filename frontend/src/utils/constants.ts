export const USER_ROLES = {
  ADMIN: 'ADMIN',
  RECEPCION: 'RECEPCION',
} as const;

export type UserRole = keyof typeof USER_ROLES;

export const APP_CONFIG = {
  NAME: 'KAPACK',
  SUBTITLE: 'Sistema de Gestión y POS para Academias',
  VERSION: '1.0.0',
  CURRENCY: 'USD',
  LOW_STOCK_THRESHOLD: 5,
};

export const PAYMENT_METHODS = [
  { id: 1, name: 'Efectivo', requiresVoucher: false, calculatesChange: true },
  { id: 2, name: 'Transferencia Bancaria', requiresVoucher: true, calculatesChange: false },
  { id: 3, name: 'Tarjeta Débito/Crédito', requiresVoucher: true, calculatesChange: false },
  { id: 4, name: 'Deuna / QR', requiresVoucher: true, calculatesChange: false },
];

/** Claves de localStorage usadas en toda la aplicación */
export const STORAGE_KEYS = {
  TOKEN: 'token',
  USER: 'kapack_user',
} as const;
