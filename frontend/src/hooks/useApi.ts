import { useState, useEffect, useCallback } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';

export interface UseApiOptions<T> {
  autoFetch?: boolean;
  initialData?: T;
  onSuccess?: (data: T) => void;
  onError?: (err: Error) => void;
}

export interface UseApiReturn<T> {
  data: T | undefined;
  isLoading: boolean;
  error: string | null;
  refetch: (overrideEndpoint?: string, requestOptions?: RequestInit) => Promise<T>;
  mutate: React.Dispatch<React.SetStateAction<T | undefined>>;
}

/**
 * Hook para consumir endpoints REST con manejo de loading, error y toast automático.
 *
 * @param endpoint - Ruta del endpoint relativo (e.g. '/clientes')
 * @param options - Opciones de configuración (autoFetch, initialData, onSuccess, onError)
 */
export function useApi<T>(endpoint: string, options: UseApiOptions<T> = {}): UseApiReturn<T> {
  const { autoFetch = true, initialData, onSuccess, onError } = options;
  const [data, setData] = useState<T | undefined>(initialData);
  const [isLoading, setIsLoading] = useState<boolean>(autoFetch);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();

  const execute = useCallback(
    async (overrideEndpoint?: string, requestOptions?: RequestInit): Promise<T> => {
      setIsLoading(true);
      setError(null);
      try {
        const url = overrideEndpoint || endpoint;
        const res = await fetchApi<any>(url, requestOptions);
        const resultData = res.data ?? res;
        setData(resultData);
        if (onSuccess) onSuccess(resultData);
        return resultData as T;
      } catch (err: any) {
        const message = err.message || 'Error al procesar la solicitud';
        setError(message);
        showToast(message, 'error');
        if (onError) onError(err);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [endpoint, onSuccess, onError, showToast]
  );

  useEffect(() => {
    if (autoFetch) {
      execute();
    }
  }, [autoFetch, execute]);

  return {
    data,
    isLoading,
    error,
    refetch: execute,
    mutate: setData,
  };
}
