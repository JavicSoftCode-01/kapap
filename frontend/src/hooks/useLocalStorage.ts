import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Hook para sincronizar estado de React con localStorage de forma reactiva y segura.
 * Previene bucles infinitos memorizando referencias y sincronizando eventos de storage.
 *
 * @param key - Clave en localStorage
 * @param initialValue - Valor inicial por defecto si la clave no existe
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((val: T) => T)) => void] {
  // Referencia estable a initialValue para evitar re-renders cuando se pasa [] o {} inline
  const initialValueRef = useRef<T>(initialValue);
  useEffect(() => {
    initialValueRef.current = initialValue;
  }, [initialValue]);

  // Función pura para leer localStorage de forma segura
  const readValue = useCallback((): T => {
    if (typeof window === 'undefined') {
      return initialValueRef.current;
    }

    try {
      const item = window.localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initialValueRef.current;
    } catch (error) {
      console.warn(`Error leyendo localStorage key "${key}":`, error);
      return initialValueRef.current;
    }
  }, [key]);

  const [storedValue, setStoredValue] = useState<T>(() => readValue());

  // Sincronizar únicamente si la clave 'key' cambia
  useEffect(() => {
    setStoredValue(readValue());
  }, [key, readValue]);

  // Setter seguro con actualización funcional
  const setValue = useCallback(
    (value: T | ((val: T) => T)) => {
      if (typeof window === 'undefined') {
        console.warn(`Intento de guardar en localStorage key "${key}" en entorno sin window.`);
        return;
      }

      try {
        setStoredValue((currentStored) => {
          const newValue = value instanceof Function ? value(currentStored) : value;
          window.localStorage.setItem(key, JSON.stringify(newValue));
          window.dispatchEvent(new Event('local-storage-change'));
          return newValue;
        });
      } catch (error) {
        console.warn(`Error guardando en localStorage key "${key}":`, error);
      }
    },
    [key]
  );

  // Escuchar cambios de storage (cross-tab y local)
  useEffect(() => {
    const handleStorageChange = () => {
      setStoredValue(readValue());
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('local-storage-change', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('local-storage-change', handleStorageChange);
    };
  }, [readValue]);

  return [storedValue, setValue];
}
