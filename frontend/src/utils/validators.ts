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

// Usuario: 3-20 caracteres, solo letras, números, punto y guion bajo
const USERNAME_REGEX = /^[a-zA-Z0-9._]{3,20}$/;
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
  if (trimmed.length > 20) {
    return { isValid: false, error: 'Máximo 20 caracteres' };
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
