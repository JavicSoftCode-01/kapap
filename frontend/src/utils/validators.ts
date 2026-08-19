export interface PasswordValidationResult {
  isValid: boolean;
  score: number; // 0 to 4
  feedback: string;
}

export const validatePassword = (password: string): PasswordValidationResult => {
  if (!password) {
    return { isValid: false, score: 0, feedback: 'Ingresa una contraseña' };
  }

  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) || /[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  let feedback = 'Muy débil';
  if (score === 2) feedback = 'Aceptable';
  if (score === 3) feedback = 'Buena';
  if (score === 4) feedback = 'Excelente';

  return {
    isValid: password.length >= 6,
    score,
    feedback,
  };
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
