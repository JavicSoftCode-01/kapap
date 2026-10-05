import { getTodayEcuadorString } from './formatters';

export interface PasswordValidationResult {
  isValid: boolean;
  score: number; // 0 to 4
  feedback: string;
  error: string | null;
  errors: string[];
}

export interface UsernameValidationResult {
  isValid: boolean;
  error: string | null;
}

// Patrones avanzados para detección de inyección SQL y vectores maliciosos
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

export const containsSqlInjection = (input: string): boolean => {
  if (!input) return false;
  return SQL_INJECTION_PATTERNS.some((pattern) => pattern.test(input));
};

// Usuario: 3-40 caracteres, solo letras, números, punto y guion bajo
const USERNAME_REGEX = /^[a-zA-Z0-9._]{3,40}$/;
// Rechaza si INICIA con punto o guion bajo o los tiene consecutivos
const USERNAME_INVALID_PATTERN = /^[._]|[._]{2,}|[._]$/;

export const validateUsername = (username: string): UsernameValidationResult => {
  const trimmed = username.trim();

  if (!trimmed) {
    return { isValid: false, error: 'El usuario es obligatorio' };
  }
  if (containsSqlInjection(trimmed)) {
    return { isValid: false, error: 'Se detectaron caracteres o patrones no permitidos por seguridad' };
  }
  if (trimmed.length < 3) {
    return { isValid: false, error: 'Mínimo 3 caracteres' };
  }
  if (trimmed.length > 40) {
    return { isValid: false, error: 'Máximo 40 caracteres' };
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return {
      isValid: false,
      error: 'Solo se permiten letras, números, punto (.) y guion bajo (_). Sin espacios ni caracteres especiales.',
    };
  }
  if (USERNAME_INVALID_PATTERN.test(trimmed)) {
    return {
      isValid: false,
      error: 'No puede iniciar, terminar ni tener puntos o guiones bajos consecutivos',
    };
  }

  return { isValid: true, error: null };
};

export const validatePassword = (password: string): PasswordValidationResult => {
  if (!password) {
    return { isValid: false, score: 0, feedback: 'Ingresa una contraseña', error: null, errors: [] };
  }

  if (containsSqlInjection(password)) {
    return {
      isValid: false,
      score: 0,
      feedback: 'Insegura',
      error: 'Patrón de caracteres no permitido por seguridad',
      errors: ['Patrón de caracteres no permitido por seguridad'],
    };
  }

  const hasMinLength = password.length >= 8;
  const hasMaxLength = password.length <= 20;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);

  let errorMessage: string | null = null;

  if (!hasMinLength) {
    errorMessage = 'Mínimo 8 caracteres';
  } else if (!hasMaxLength) {
    errorMessage = 'Máximo 20 caracteres';
  } else {
    // Si la longitud es válida (8-20), detectar qué combinaciones de requisitos faltan
    const missing: string[] = [];
    if (!hasUpper) missing.push('una mayúscula');
    if (!hasLower) missing.push('una minúscula');
    if (!hasNumber) missing.push('un número');

    if (missing.length === 3) {
      errorMessage = 'Falta al menos una mayúscula, una minúscula y un número';
    } else if (missing.length === 2) {
      errorMessage = `Falta al menos ${missing[0]} y ${missing[1]}`;
    } else if (missing.length === 1) {
      errorMessage = `Falta al menos ${missing[0]}`;
    }
  }

  // Cálculo de nivel de seguridad para la barra interactiva
  let score = 0;
  if (hasMinLength && hasMaxLength) score++;
  if (hasUpper && hasLower) score++;
  if (hasNumber) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  let feedback = 'Muy débil';
  if (score === 2) feedback = 'Aceptable';
  if (score === 3) feedback = 'Buena';
  if (score === 4) feedback = 'Excelente';

  const isValid = hasMinLength && hasMaxLength && hasUpper && hasLower && hasNumber;
  const errors = errorMessage ? [errorMessage] : [];

  return { isValid, score, feedback, error: errorMessage, errors };
};

export const validateCedulaEcuador = (cedula: string): boolean => {
  if (!cedula || cedula.length !== 10) return false;
  if (!/^\d{10}$/.test(cedula)) return false;

  const provincia = parseInt(cedula.substring(0, 2), 10);
  if (provincia < 1 || provincia > 24) return false;

  const tercerDigito = parseInt(cedula.charAt(2), 10);
  if (tercerDigito >= 6) return false;

  const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  let suma = 0;

  for (let i = 0; i < 9; i++) {
    let valor = parseInt(cedula.charAt(i), 10) * coeficientes[i];
    if (valor >= 10) valor -= 9;
    suma += valor;
  }

  const digitoVerificador = parseInt(cedula.charAt(9), 10);
  const residuo = suma % 10;
  const resultado = residuo === 0 ? 0 : 10 - residuo;

  return resultado === digitoVerificador;
};

export const validateEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export const validateEmailStrict = (email: string): boolean => {
  if (!email) return false;
  const trimmed = email.trim();
  if (trimmed.length > 100) return false;
  // username@domain.extensión reconocida (mínimo 2 letras en TLD)
  const strictEmailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!strictEmailRegex.test(trimmed)) return false;
  // Evitar dobles puntos en dominio o arrobas múltiples
  if (trimmed.includes('..') || trimmed.split('@').length !== 2) return false;
  return true;
};

export const validateNombreCompleto = (nombre: string): boolean => {
  if (!nombre) return false;
  const trimmed = nombre.trim();
  // Mínimo 3 caracteres, máximo 40 caracteres
  if (trimmed.length < 3 || trimmed.length > 40) return false;
  // Solo letras (incluyendo acentos y ñ) y espacios.
  // Permite de 1 a 4 palabras (0 a 3 espacios intermedios).
  const regex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ]+(?: [a-zA-ZáéíóúÁÉÍÓÚñÑ]+){0,3}$/;
  return regex.test(trimmed);
};

// Polimorfismo RUC / Cédula Ecuatoriana:
// - Si tiene 10 dígitos: valida cédula base 10 ecuatoriana.
// - Si tiene 13 dígitos: valida primero que los 10 primeros correspondan a cédula base 10 válida y que los 3 últimos sean '001'.
export const validateRucCedulaEcuador = (doc: string): boolean => {
  if (!doc) return false;
  const clean = doc.trim();
  if (!/^\d{10}$|^\d{13}$/.test(clean)) return false;

  const cedulaPart = clean.substring(0, 10);
  if (!validateCedulaEcuador(cedulaPart)) return false;

  if (clean.length === 13) {
    const sucursal = clean.substring(10);
    if (sucursal !== '001') return false;
  }

  return true;
};

// Razón Social / Nombre de Empresa:
// Mínimo 3 caracteres y máximo 80 caracteres.
// Permite letras, números, espacios y los símbolos: . , ; - _ + / " &
export const validateRazonSocial = (nombre: string): boolean => {
  if (!nombre) return false;
  const trimmed = nombre.trim();
  if (trimmed.length < 3 || trimmed.length > 80) return false;
  const regex = /^[a-zA-Z0-9áéíóúÁÉÍÓÚüÜñÑ\s.,;\-_+\/"'&]+$/;
  return regex.test(trimmed);
};

// Validación estándar para Textarea / Descripción: hasta 150 caracteres
export const validateDescripcionTextarea = (desc?: string | null, max = 150): boolean => {
  if (!desc) return true;
  return desc.trim().length <= max;
};

// ==========================================
// VALIDACIONES PARA CATÁLOGO DE PRODUCTOS
// ==========================================

export const validateProductoNombre = (nombre: string): { isValid: boolean; error: string | null } => {
  if (!nombre) return { isValid: false, error: 'El nombre del producto es obligatorio.' };
  const trimmed = nombre.trim();
  if (trimmed.length < 3) {
    return { isValid: false, error: 'El nombre del producto debe tener al menos 3 caracteres.' };
  }
  if (trimmed.length > 40) {
    return { isValid: false, error: 'El nombre del producto no puede exceder los 40 caracteres.' };
  }
  const regex = /^[a-zA-Z0-9áéíóúÁÉÍÓÚüÜñÑ\s.,;\-_+\/"'&]+$/;
  if (!regex.test(trimmed)) {
    return { isValid: false, error: 'El nombre contiene caracteres especiales no admitidos.' };
  }
  return { isValid: true, error: null };
};

export const validateCodigoBarrasSku = (code?: string | null): { isValid: boolean; error: string | null } => {
  if (!code || !code.trim()) return { isValid: true, error: null }; // Opcional
  const trimmed = code.trim().toUpperCase();

  // Si son solo dígitos: estándar numérico (8 a 13 dígitos)
  if (/^\d+$/.test(trimmed)) {
    if (trimmed.length < 8 || trimmed.length > 13) {
      return { isValid: false, error: 'El código de barras numérico debe tener entre 8 y 13 dígitos.' };
    }
    return { isValid: true, error: null };
  }

  // Si es un SKU alfanumérico con letras, números, guiones y subguiones
  if (!/^[A-Z0-9\-_]{3,30}$/.test(trimmed)) {
    return {
      isValid: false,
      error: 'El código/SKU debe tener entre 3 y 30 caracteres válidos (números, letras y símbolos - o _).',
    };
  }
  return { isValid: true, error: null };
};

export const validateLoteEstructurado = (lote?: string | null): { isValid: boolean; error: string | null } => {
  if (!lote || !lote.trim()) return { isValid: true, error: null }; // Opcional
  const trimmed = lote.trim().toUpperCase();
  if (trimmed.length < 3 || trimmed.length > 30) {
    return { isValid: false, error: 'El identificador de lote debe tener entre 3 y 30 caracteres.' };
  }
  // Formato estructurado tipo LOTE-2026-A, PERCHA-1-A, CONT-2026-B
  const pattern = /^[A-Z0-9]{2,15}(?:[-_][A-Z0-9]{1,15}){1,4}$/;
  if (!pattern.test(trimmed)) {
    return {
      isValid: false,
      error: 'Formato de lote no válido. Usa una estructura separada por guiones (ej. LOTE-2026-A, PERCHA-1-FILA-2).',
    };
  }
  return { isValid: true, error: null };
};

export const validateFechaNoPasada = (fechaStr?: string | null): { isValid: boolean; error: string | null } => {
  if (!fechaStr) return { isValid: false, error: 'La fecha de caducidad es obligatoria para productos perecederos.' };
  const hoyStr = getTodayEcuadorString();
  if (fechaStr < hoyStr) {
    return { isValid: false, error: 'La fecha de caducidad no puede ser anterior a la fecha actual.' };
  }
  return { isValid: true, error: null };
};

export const validatePreciosYMargen = (
  costoStr: string,
  p1Str: string,
  p2Str?: string,
  p3Str?: string,
  p4Str?: string
): { isValid: boolean; error: string | null } => {
  const costo = parseFloat(costoStr);
  if (isNaN(costo) || costo <= 0) {
    return { isValid: false, error: 'El precio de costo de compra debe ser un valor mayor a $0.00.' };
  }

  const p1 = parseFloat(p1Str);
  if (isNaN(p1) || p1 <= 0) {
    return { isValid: false, error: 'El Precio 1 (PVP Mostrador) es obligatorio y debe ser mayor a $0.00.' };
  }

  if (p1 <= costo) {
    return { isValid: false, error: `El Precio 1 ($${p1.toFixed(2)}) no puede ser menor o igual al costo de compra ($${costo.toFixed(2)}).` };
  }

  // Margen P1: Mínimo 15%, máximo 125%
  const margenP1 = ((p1 - costo) / costo) * 100;
  if (margenP1 < 15) {
    const minP1 = (costo * 1.15).toFixed(2);
    return {
      isValid: false,
      error: `El margen de ganancia de Precio 1 (${margenP1.toFixed(1)}%) es inferior al mínimo permitido (15%). El precio debe ser al menos $${minP1}.`,
    };
  }
  if (margenP1 > 125) {
    const maxP1 = (costo * 2.25).toFixed(2);
    return {
      isValid: false,
      error: `El margen de ganancia de Precio 1 (${margenP1.toFixed(1)}%) supera el tope máximo permitido (125%). El precio máximo permitido es $${maxP1}.`,
    };
  }

  // Validaciones para precios complementarios (P2, P3, P4)
  const complementarios = [
    { label: 'Precio 2 (Mayorista)', val: p2Str },
    { label: 'Precio 3 (Alumnos)', val: p3Str },
    { label: 'Precio 4 (Instructores)', val: p4Str },
  ];

  for (const item of complementarios) {
    if (item.val && item.val.trim() !== '') {
      const p = parseFloat(item.val);
      if (isNaN(p) || p <= 0) {
        return { isValid: false, error: `El ${item.label} debe ser un valor numérico válido mayor a $0.00.` };
      }
      if (p <= costo) {
        return { isValid: false, error: `El ${item.label} ($${p.toFixed(2)}) debe ser mayor al costo de compra ($${costo.toFixed(2)}).` };
      }
      if (p > p1) {
        return { isValid: false, error: `El ${item.label} ($${p.toFixed(2)}) no puede superar el PVP Mostrador Precio 1 ($${p1.toFixed(2)}).` };
      }
      const margen = ((p - costo) / costo) * 100;
      if (margen < 5) {
        return { isValid: false, error: `El margen del ${item.label} (${margen.toFixed(1)}%) debe dejar al menos el 5% de utilidad.` };
      }
      if (margen > 125) {
        return { isValid: false, error: `El margen del ${item.label} (${margen.toFixed(1)}%) supera el tope máximo del 125%.` };
      }
    }
  }

  return { isValid: true, error: null };
};



