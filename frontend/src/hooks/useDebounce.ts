import { useState, useEffect } from 'react';

/**
 * Hook para retrasar la actualización de un valor hasta que haya pasado un tiempo sin cambios.
 *
 * @param value - Valor reactivo de entrada (e.g. término de búsqueda)
 * @param delayMs - Tiempo de espera en milisegundos (por defecto 300ms)
 * @returns El valor debounced
 */
export function useDebounce<T>(value: T, delayMs: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
