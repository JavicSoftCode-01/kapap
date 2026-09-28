import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string()
    .min(3, 'El usuario debe tener al menos 3 caracteres')
    .max(40, 'El usuario no puede superar los 40 caracteres')
    .regex(/^[a-zA-Z0-9._]+$/, 'El usuario solo puede contener letras, números, punto (.) y guion bajo (_)')
    .refine((u) => !/^[._]|[._]$/.test(u), 'No puede iniciar ni terminar con punto o guion bajo')
    .refine((u) => !/[._]{2,}/.test(u), 'No puede tener puntos o guiones bajos consecutivos'),
  password: z.string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(20, 'La contraseña no puede superar los 20 caracteres')
    .regex(/[A-Z]/, 'La contraseña debe tener al menos una letra mayúscula')
    .regex(/[a-z]/, 'La contraseña debe tener al menos una letra minúscula')
    .regex(/[0-9]/, 'La contraseña debe tener al menos un número'),
});

export const loginSchema = z.object({
  username: z.string()
    .min(3, 'El usuario debe tener al menos 3 caracteres')
    .max(40, 'El usuario no puede superar los 40 caracteres')
    .regex(/^[a-zA-Z0-9._]+$/, 'El usuario contiene caracteres no permitidos'),
  password: z.string()
    .min(1, 'La contraseña es requerida')
    .max(50, 'Longitud de contraseña no permitida')
});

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

export const validateCedulaEcuador = (cedula: string): boolean => {
  if (!cedula) return false;
  const trimmed = cedula.trim();
  if (trimmed.length !== 10) return false;
  if (!/^\d{10}$/.test(trimmed)) return false;

  const provincia = parseInt(trimmed.substring(0, 2), 10);
  if (provincia < 1 || provincia > 24) return false;

  const tercerDigito = parseInt(trimmed.charAt(2), 10);
  if (tercerDigito >= 6) return false;

  const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  let suma = 0;

  for (let i = 0; i < 9; i++) {
    let valor = parseInt(trimmed.charAt(i), 10) * coeficientes[i];
    if (valor >= 10) valor -= 9;
    suma += valor;
  }

  const digitoVerificador = parseInt(trimmed.charAt(9), 10);
  const residuo = suma % 10;
  const resultado = residuo === 0 ? 0 : 10 - residuo;

  return resultado === digitoVerificador;
};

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

// Validación de campo Descripción / Textarea: máximo 150 caracteres
export const validateDescripcionTextarea = (desc?: string | null, max = 150): boolean => {
  if (!desc) return true;
  return desc.trim().length <= max;
};


