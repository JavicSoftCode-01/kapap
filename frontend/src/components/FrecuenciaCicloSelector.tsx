import React, { useState, useRef, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronDown, CheckCircle2, Search, X, CalendarDays, CalendarRange } from 'lucide-react';
import './styles/FrecuenciaCicloSelector.css';

export interface FrecuenciaCicloOption {
  value: string;
  label: string;
  divisor: number;
  descripcion: string;
  icon: React.ReactNode;
}

export const FRECUENCIAS_CICLO: FrecuenciaCicloOption[] = [
  {
    value: 'MENSUAL',
    label: 'Mensual',
    divisor: 1,
    descripcion: 'Pago completo al término de cada mes',
    icon: <Calendar size={16} />,
  },
  {
    value: 'QUINCENAL',
    label: 'Quincenal',
    divisor: 2,
    descripcion: 'Dos pagos por mes, uno cada quincena',
    icon: <CalendarRange size={16} />,
  },
  {
    value: 'SEMANAL',
    label: 'Semanal',
    divisor: 4,
    descripcion: 'Cuatro pagos por mes, uno cada semana',
    icon: <CalendarDays size={16} />,
  },
];

interface FrecuenciaCicloSelectorProps {
  value: string;
  onChange: (frecuencia: string, divisor: number) => void;
  placeholder?: string;
}

export const FrecuenciaCicloSelector: React.FC<FrecuenciaCicloSelectorProps> = ({
  value,
  onChange,
  placeholder = 'Seleccionar modalidad de pago...',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [dropdownPosition, setDropdownPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({ left: 0, width: 320, maxHeight: 280 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current &&
        dropdownRef.current &&
        !triggerRef.current.contains(target) &&
        !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const updatePosition = () => {
      if (isOpen && triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const estimatedHeight = 260;
        const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;

        if (openUpward) {
          setDropdownPosition({
            bottom: window.innerHeight - rect.top + 6,
            left: rect.left,
            width: rect.width,
            maxHeight: Math.min(320, rect.top - 20),
          });
        } else {
          setDropdownPosition({
            top: rect.bottom + 6,
            left: rect.left,
            width: rect.width,
            maxHeight: Math.min(320, spaceBelow - 20),
          });
        }
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);
      updatePosition();
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  const selectedOption = useMemo(() => {
    if (!value) return null;
    const clean = value.trim().toUpperCase();
    return (
      FRECUENCIAS_CICLO.find((f) => f.value === clean || f.label.toUpperCase() === clean) ||
      FRECUENCIAS_CICLO.find((f) => clean.includes(f.value))
    );
  }, [value]);

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return FRECUENCIAS_CICLO;
    const term = searchTerm.toLowerCase().trim();
    return FRECUENCIAS_CICLO.filter(
      (f) =>
        f.label.toLowerCase().includes(term) ||
        f.value.toLowerCase().includes(term) ||
        f.descripcion.toLowerCase().includes(term)
    );
  }, [searchTerm]);

  return (
    <div className={`frecuencia-selector-container ${isOpen ? 'is-open' : ''}`}>
      <button
        ref={triggerRef}
        type="button"
        className={`frecuencia-selector-trigger ${isOpen ? 'frecuencia-selector-trigger--open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title="Seleccionar frecuencia de ciclo"
      >
        <div className="frecuencia-selector-trigger-left">
          <div className="frecuencia-selector-icon-box">
            {selectedOption ? selectedOption.icon : <Calendar size={16} />}
          </div>
          <div className="frecuencia-selector-trigger-details">
            <span
              className={`frecuencia-selector-trigger-name ${
                selectedOption ? 'frecuencia-selector-trigger-name--selected' : ''
              }`}
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
            {selectedOption && (
              <span className="frecuencia-selector-trigger-sub">
                {selectedOption.descripcion}
              </span>
            )}
          </div>
        </div>
        <ChevronDown
          size={16}
          className={`frecuencia-selector-chevron ${isOpen ? 'frecuencia-selector-chevron--rotated' : ''}`}
        />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className="frecuencia-selector-menu animate-scale-in"
            style={{
              top: dropdownPosition.top !== undefined ? `${dropdownPosition.top}px` : 'auto',
              bottom: dropdownPosition.bottom !== undefined ? `${dropdownPosition.bottom}px` : 'auto',
              left: `${dropdownPosition.left}px`,
              width: `${dropdownPosition.width}px`,
              maxHeight: `${dropdownPosition.maxHeight}px`,
            }}
          >
            <div className="frecuencia-selector-search-wrapper">
              <Search size={14} className="frecuencia-selector-search-icon" />
              <input
                type="text"
                placeholder="Buscar frecuencia (Mensual, Semanal...)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="frecuencia-selector-search-input"
                autoFocus
              />
              {searchTerm && (
                <button
                  type="button"
                  className="frecuencia-selector-search-clear"
                  onClick={() => setSearchTerm('')}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="frecuencia-selector-options-list">
              {filteredOptions.map((opt) => {
                const isSelected = selectedOption?.value === opt.value;

                return (
                  <div
                    key={opt.value}
                    className={`frecuencia-selector-option ${isSelected ? 'frecuencia-selector-option--selected' : ''}`}
                    onClick={() => {
                      onChange(opt.label, opt.divisor);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                  >
                    <div
                      className={`frecuencia-selector-avatar ${
                        isSelected ? 'frecuencia-selector-avatar--selected' : ''
                      }`}
                    >
                      {opt.icon}
                    </div>
                    <div className="frecuencia-selector-option-info">
                      <span className="frecuencia-selector-option-name">
                        {opt.label}
                      </span>
                      <span className="frecuencia-selector-option-meta">
                        {opt.descripcion}
                      </span>
                    </div>
                    <div className="frecuencia-selector-right-box">
                      {isSelected && (
                        <CheckCircle2 size={18} className="frecuencia-selector-check-icon" />
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredOptions.length === 0 && (
                <div className="frecuencia-selector-empty">
                  <span>No se encontró ninguna frecuencia con "{searchTerm}"</span>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
