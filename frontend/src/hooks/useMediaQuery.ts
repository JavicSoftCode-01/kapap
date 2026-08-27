import { useState, useEffect } from 'react';

/**
 * Hook para evaluar media queries de CSS de forma reactiva en componentes React.
 *
 * @param query - Media query CSS (e.g. '(max-width: 768px)')
 * @returns boolean indicando si la media query coincide
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const media = window.matchMedia(query);
    const listener = (event: MediaQueryListEvent) => setMatches(event.matches);

    // Modern matchMedia API support with fallback
    if (media.addEventListener) {
      media.addEventListener('change', listener);
    } else {
      (media as any).addListener(listener);
    }

    return () => {
      if (media.removeEventListener) {
        media.removeEventListener('change', listener);
      } else {
        (media as any).removeListener(listener);
      }
    };
  }, [query]);

  return matches;
}
