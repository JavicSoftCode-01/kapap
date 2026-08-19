export interface PasswordValidationResult {
  isValid: boolean;
  score: number; // 0 to 4
  feedback: string;
  errors: string[];
}

export interface UsernameValidationResult {
  isValid: boolean;
  error: string | null;
}

// Usuario: 3-20 caracteres, solo letras, números, punto y guion bajo
const USERNAME_REGEX = /^[a-zA-Z0-9._]{3,20}$/;
// Rechaza si INICIA con punto o guion bajo o los tiene consecutivos
const USERNAME_INVALID_PATTERN = /^[._]|[._]{2,}|[._]$/;

export const validateUsername = (username: string): UsernameValidationResult => {
  const trimmed = username.trim();

  if (!trimmed) {
    return { isValid: false, error: 'El usuario es obligatorio' };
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
    return { isValid: false, score: 0, feedback: 'Ingresa una contraseña', errors: [] };
  }

  const errors: string[] = [];

  if (password.length < 8) errors.push('Mínimo 8 caracteres');
  if (password.length > 12) errors.push('Máximo 12 caracteres');
  if (!/[A-Z]/.test(password)) errors.push('Al menos una mayúscula');
  if (!/[a-z]/.test(password)) errors.push('Al menos una minúscula');
  if (!/[0-9]/.test(password)) errors.push('Al menos un número');

  let score = 0;
  if (password.length >= 8 && password.length <= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  let feedback = 'Muy débil';
  if (score === 2) feedback = 'Aceptable';
  if (score === 3) feedback = 'Buena';
  if (score === 4) feedback = 'Excelente';

  const isValid = errors.length === 0;

  return { isValid, score, feedback, errors };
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
