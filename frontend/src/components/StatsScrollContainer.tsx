import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import '../styles/components/StatsScrollContainer.css';

export interface StatsScrollContainerProps {
  children: React.ReactNode;
  className?: string;
  scrollOffset?: number;
}

export const StatsScrollContainer: React.FC<StatsScrollContainerProps> = ({
  children,
  className = '',
  scrollOffset = 280,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;

    const { scrollLeft, scrollWidth, clientWidth } = el;
    // Margen de tolerancia de 3px para redondeo de subpíxeles
    setCanScrollLeft(scrollLeft > 3);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 3);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    checkScroll();

    // ResizeObserver para detectar cambios de tamaño (ej. al abrir/cerrar sidebar)
    const resizeObserver = new ResizeObserver(() => {
      checkScroll();
    });
    resizeObserver.observe(el);

    // MutationObserver para detectar cambios dinámicos en los hijos
    const mutationObserver = new MutationObserver(() => {
      checkScroll();
    });
    mutationObserver.observe(el, { childList: true, subtree: true });

    window.addEventListener('resize', checkScroll);

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll]);

  const handleScroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;

    el.scrollBy({
      left: direction === 'left' ? -scrollOffset : scrollOffset,
      behavior: 'smooth',
    });
  };

  return (
    <div className={`stats-scroll-wrapper ${className}`.trim()}>
      {/* Indicador de Desvanecimiento Izquierdo */}
      <div
        className={`stats-scroll-indicator stats-scroll-indicator--left ${
          canScrollLeft ? 'is-visible' : ''
        }`}
      >
        <button
          type="button"
          className="stats-scroll-arrow-btn"
          onClick={() => handleScroll('left')}
          title="Ver tarjetas anteriores"
          aria-label="Desplazar tarjetas a la izquierda"
          tabIndex={canScrollLeft ? 0 : -1}
        >
          <ChevronLeft size={16} />
        </button>
      </div>

      {/* Contenedor desplazable de tarjetas con máscara suave de desvanecimiento */}
      <div
        ref={scrollRef}
        className={`stats-scroll-track ${canScrollLeft ? 'has-mask-left' : ''} ${
          canScrollRight ? 'has-mask-right' : ''
        }`.trim()}
        onScroll={checkScroll}
      >
        {children}
      </div>

      {/* Indicador de Desvanecimiento Derecho */}
      <div
        className={`stats-scroll-indicator stats-scroll-indicator--right ${
          canScrollRight ? 'is-visible' : ''
        }`}
      >
        <button
          type="button"
          className="stats-scroll-arrow-btn"
          onClick={() => handleScroll('right')}
          title="Ver más tarjetas"
          aria-label="Desplazar tarjetas a la derecha"
          tabIndex={canScrollRight ? 0 : -1}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};
