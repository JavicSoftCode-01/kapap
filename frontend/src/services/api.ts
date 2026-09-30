import { STORAGE_KEYS } from '../utils/constants';
import { useAuthStore } from '../store/authStore';
import { SEC_ROUTES } from '../utils/routeSecurity';

const API_URL = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' ? '/api/v1' : 'http://localhost:3000/api/v1');

// ─── Helpers privados ─────────────────────────────────────────────────────────

/** Devuelve un mensaje de error limpio, sin detalles técnicos internos. */
const sanitizeErrorMessage = (msg: string): string => {
  if (!msg) return 'Ocurrió un error inesperado al procesar la solicitud.';
  const isTechnical = /Prisma|invocation in|Foreign key|at Object|SyntaxError|Constraint|\\|\//i.test(msg);
  return isTechnical
    ? 'No se pudo completar la operación. Por favor verifique los datos o consulte al administrador.'
    : msg;
};

/** Intenta parsear el body de la respuesta como JSON; devuelve {} si falla. */
const parseJsonSafe = async (response: Response): Promise<any> => {
  try {
    return await response.json();
  } catch {
    return {};
  }
};

/** Construye los headers de autenticación Bearer leyendo el token del storage. */
const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/** Gestiona respuestas 401 revocando sesión expirada de forma automática. */
const handleAuthFailure = (endpoint: string): void => {
  if (endpoint.includes('/auth/login') || endpoint.includes('/auth/register')) {
    return;
  }
  useAuthStore.getState().logout();
  localStorage.setItem(
    'auth_flash_message',
    'Tu sesión ha expirado o no es válida. Por favor inicia sesión nuevamente.'
  );
  if (typeof window !== 'undefined' && !window.location.pathname.includes('/auth/')) {
    window.location.href = SEC_ROUTES.LOGIN;
  }
};

/**
 * Valida el objeto Response. Lanza un Error con mensaje limpio si el status
 * no es 2xx.
 */
const assertOk = (response: Response, data: any, fallbackMsg: string, endpoint = ''): void => {
  if (response.status === 401) {
    handleAuthFailure(endpoint);
  }
  if (!response.ok) {
    const errorObj = new Error(sanitizeErrorMessage(data.error || fallbackMsg)) as any;
    errorObj.status = response.status;
    errorObj.data = data;
    throw errorObj;
  }
};

/**
 * Intercepta errores de red (TypeError "Failed to fetch") y los convierte en
 * mensajes amigables; re-lanza el resto como errores saneados.
 */
const handleNetworkError = (err: any): never => {
  if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
    throw new Error('No se pudo establecer conexión con el servidor.');
  }
  const cleanMsg = sanitizeErrorMessage(err.message);
  const errorObj = new Error(cleanMsg) as any;
  if (err.status) errorObj.status = err.status;
  if (err.data) errorObj.data = err.data;
  throw errorObj;
};

// ─── API pública ──────────────────────────────────────────────────────────────

/**
 * Realiza una petición JSON autenticada al backend.
 * @param endpoint  Ruta relativa, ej. `'/productos'`
 * @param options   Opciones extra de `fetch` (method, body, headers, …)
 */
export const fetchApi = async <T = any>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> => {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
    ...options.headers,
  };

  try {
    const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
    const data = await parseJsonSafe(response);
    assertOk(response, data, `Error del servidor (${response.status})`, endpoint);
    return data;
  } catch (err: any) {
    return handleNetworkError(err);
  }
};

/**
 * Sube un archivo al backend mediante `multipart/form-data`.
 * @param endpoint  Ruta relativa, ej. `'/uploads/comprobante'`
 * @param file      Archivo a subir
 * @param fieldName Nombre del campo en el form (por defecto `'file'`)
 */
export const uploadFileApi = async (
  endpoint: string,
  file: File,
  fieldName = 'file',
  extraFields?: Record<string, string>
): Promise<any> => {
  const formData = new FormData();
  formData.append(fieldName, file);
  if (extraFields) {
    for (const [key, value] of Object.entries(extraFields)) {
      if (value !== undefined && value !== null) {
        formData.append(key, String(value));
      }
    }
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData,
    });
    const data = await parseJsonSafe(response);
    assertOk(response, data, `Error en la subida (${response.status})`, endpoint);
    return data;
  } catch (err: any) {
    return handleNetworkError(err);
  }
};
