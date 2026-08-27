import { useEffect } from 'react';

/**
 * Hook para escuchar pulsaciones de teclas específicas (e.g. 'Escape', 'Enter').
 *
 * @param targetKey - Tecla a escuchar (e.g. 'Escape')
 * @param handler - Callback a ejecutar al presionar la tecla
 * @param enabled - Bandera para activar o desactivar la escucha (por defecto true)
 */
export function useKeyPress(
  targetKey: string,
  handler: (event: KeyboardEvent) => void,
  enabled: boolean = true
): void {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === targetKey) {
        handler(event);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [targetKey, handler, enabled]);
}
