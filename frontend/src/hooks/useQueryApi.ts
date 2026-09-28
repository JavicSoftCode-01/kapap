import { useQuery, useMutation, useQueryClient, type UseQueryOptions } from '@tanstack/react-query';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';

/**
 * Hook polimórfico de consulta basado en TanStack Query + fetchApi.
 * Proporciona caché automática, deduplicación de peticiones y tipado estricto.
 */
export function useQueryApi<T = any>(
  key: (string | number | boolean | undefined | null)[],
  endpoint: string,
  options?: Omit<UseQueryOptions<T, Error, T, any>, 'queryKey' | 'queryFn'>
) {
  return useQuery<T, Error>({
    queryKey: key,
    queryFn: async () => {
      const res = await fetchApi<any>(endpoint);
      return res.data !== undefined ? res.data : res;
    },
    ...options,
  });
}

/**
 * Hook polimórfico de mutación con invalidación declarativa de claves de caché.
 */
export function useMutationApi<TData = any, TVariables = any>(
  endpointOrFn: string | ((vars: TVariables) => { endpoint: string; method?: string; body?: any }),
  invalidateKeys?: (string | number)[][],
  successMessage?: string
) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  return useMutation<TData, Error, TVariables>({
    mutationFn: async (variables: TVariables) => {
      let endpoint = '';
      let method = 'POST';
      let body: any = variables;

      if (typeof endpointOrFn === 'string') {
        endpoint = endpointOrFn;
      } else {
        const config = endpointOrFn(variables);
        endpoint = config.endpoint;
        method = config.method || 'POST';
        body = config.body !== undefined ? config.body : variables;
      }

      const res = await fetchApi<any>(endpoint, {
        method,
        body: JSON.stringify(body),
      });

      return res.data !== undefined ? res.data : res;
    },
    onSuccess: () => {
      if (successMessage) {
        showToast(successMessage, 'success');
      }
      if (invalidateKeys && invalidateKeys.length > 0) {
        invalidateKeys.forEach((k) => queryClient.invalidateQueries({ queryKey: k }));
      }
    },
    onError: (err: Error) => {
      showToast(err.message || 'Error al procesar la operación', 'error');
    },
  });
}
