const API_URL = 'http://localhost:3000/api/v1';

const sanitizeErrorMessage = (msg: string): string => {
  if (!msg) return 'Ocurrió un error inesperado al procesar la solicitud.';
  
  // Si contiene código técnico interno o rutas del sistema de archivos
  const isTechnical = /Prisma|invocation in|Foreign key|at Object|SyntaxError|Constraint|\\|\//i.test(msg);
  if (isTechnical) {
    return 'No se pudo completar la operación. Por favor verifique los datos o consulte al administrador.';
  }
  return msg;
};

export const fetchApi = async <T = any>(endpoint: string, options: RequestInit = {}): Promise<T> => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    let data: any = {};
    try {
      data = await response.json();
    } catch {
      // Si la respuesta no fue JSON
      data = {};
    }

    if (!response.ok) {
      const cleanError = sanitizeErrorMessage(data.error || `Error del servidor (${response.status})`);
      throw new Error(cleanError);
    }

    return data;
  } catch (err: any) {
    if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
      throw new Error('No se pudo establecer conexión con el servidor.');
    }
    throw new Error(sanitizeErrorMessage(err.message));
  }
};

export const uploadFileApi = async (endpoint: string, file: File, fieldName: string = 'file') => {
  const token = localStorage.getItem('token');
  const formData = new FormData();
  formData.append(fieldName, file);

  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData,
    });

    let data: any = {};
    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok) {
      const cleanError = sanitizeErrorMessage(data.error || `Error en la subida (${response.status})`);
      throw new Error(cleanError);
    }

    return data;
  } catch (err: any) {
    if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
      throw new Error('No se pudo establecer conexión con el servidor.');
    }
    throw new Error(sanitizeErrorMessage(err.message));
  }
};

