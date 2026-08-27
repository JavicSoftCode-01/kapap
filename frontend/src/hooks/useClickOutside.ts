import { useEffect, type RefObject } from 'react';

/**
 * Hook para detectar clics fuera de uno o múltiples elementos referenciados.
 *
 * @param ref - Referencia única o arreglo de referencias a elementos DOM
 * @param handler - Función callback a ejecutar cuando se detecta un clic fuera
 * @param enabled - Bandera para activar o desactivar el listener (por defecto true)
 */
export function useClickOutside(
  ref: RefObject<HTMLElement | null> | Array<RefObject<HTMLElement | null>>,
  handler: (event: MouseEvent | TouchEvent) => void,
  enabled: boolean = true
): void {
  useEffect(() => {
    if (!enabled) return;

    const listener = (event: MouseEvent | TouchEvent) => {
      const refs = Array.isArray(ref) ? ref : [ref];
      const target = event.target as Node;

      // Si el clic ocurrió dentro de cualquiera de los elementos referenciados, ignorar
      const isInside = refs.some((r) => r.current && r.current.contains(target));
      if (isInside) return;

      handler(event);
    };

    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);

    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler, enabled]);
}
