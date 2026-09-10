import React, { useState, useRef, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CreditCard, ChevronDown, CheckCircle2, Search, X } from 'lucide-react';
import './styles/TipoPagoSelector.css';

export interface ModalidadPagoItem {
  id: number;
  nombre: string;
  descripcion?: string | null;
  divisor?: number;
  valor_defecto?: number | string;
  estado: boolean;
}

interface TipoPagoSelectorProps {
  modalidades: ModalidadPagoItem[];
  value: string;
  onChange: (val: string, modObj?: ModalidadPagoItem) => void;
  placeholder?: string;
}

export const TipoPagoSelector: React.FC<TipoPagoSelectorProps> = ({
  modalidades,
  value,
  onChange,
  placeholder = 'Elegir Modalidad de Pago',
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

  const activeModalidades = useMemo(() => {
    return modalidades.filter(
      (m) => m.estado !== false || m.nombre.trim().toLowerCase() === value.trim().toLowerCase()
    );
  }, [modalidades, value]);

  const selectedOption = useMemo(() => {
    return activeModalidades.find(
      (m) => m.nombre.trim().toLowerCase() === value.trim().toLowerCase()
    );
  }, [activeModalidades, value]);

  const filteredModalidades = useMemo(() => {
    if (!searchTerm.trim()) return activeModalidades;
    const term = searchTerm.toLowerCase().trim();
    return activeModalidades.filter(
      (m) =>
        m.nombre.toLowerCase().includes(term) ||
        (m.descripcion && m.descripcion.toLowerCase().includes(term))
    );
  }, [activeModalidades, searchTerm]);

  return (
    <div className={`tipo-pago-selector-container ${isOpen ? 'is-open' : ''}`}>
      <button
        ref={triggerRef}
        type="button"
        className={`tipo-pago-selector-trigger ${isOpen ? 'tipo-pago-selector-trigger--open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title="Seleccionar modalidad de pago"
      >
        <div className="tipo-pago-selector-trigger-left">
          <div className="tipo-pago-selector-icon-box">
            <CreditCard size={16} />
          </div>
          <div className="tipo-pago-selector-trigger-details">
            <span
              className={`tipo-pago-selector-trigger-name ${
                selectedOption ? 'tipo-pago-selector-trigger-name--selected' : ''
              }`}
            >
              {selectedOption ? selectedOption.nombre : placeholder}
            </span>
            {selectedOption?.descripcion && (
              <span className="tipo-pago-selector-trigger-sub">
                {selectedOption.descripcion}
              </span>
            )}
          </div>
        </div>
        <ChevronDown
          size={16}
          className={`tipo-pago-selector-chevron ${isOpen ? 'tipo-pago-selector-chevron--rotated' : ''}`}
        />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className="tipo-pago-selector-menu animate-scale-in"
            style={{
              top: dropdownPosition.top !== undefined ? `${dropdownPosition.top}px` : 'auto',
              bottom: dropdownPosition.bottom !== undefined ? `${dropdownPosition.bottom}px` : 'auto',
              left: `${dropdownPosition.left}px`,
              width: `${dropdownPosition.width}px`,
              maxHeight: `${dropdownPosition.maxHeight}px`,
            }}
          >
            <div className="tipo-pago-selector-search-wrapper">
              <Search size={14} className="tipo-pago-selector-search-icon" />
              <input
                type="text"
                placeholder="Buscar modalidad de pago..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="tipo-pago-selector-search-input"
                autoFocus
              />
              {searchTerm && (
                <button
                  type="button"
                  className="tipo-pago-selector-search-clear"
                  onClick={() => setSearchTerm('')}
                  title="Limpiar búsqueda"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="tipo-pago-selector-options-list">
              {filteredModalidades.length > 0 ? (
                filteredModalidades.map((op) => {
                  const isSelected =
                    value.trim().toLowerCase() === op.nombre.trim().toLowerCase();
                  const initial = op.nombre.trim().charAt(0).toUpperCase();

                  return (
                    <div
                      key={op.id}
                      className={`tipo-pago-selector-option ${isSelected ? 'tipo-pago-selector-option--selected' : ''}`}
                      onClick={() => {
                        onChange(op.nombre, op);
                        setIsOpen(false);
                        setSearchTerm('');
                      }}
                    >
                      <div
                        className={`tipo-pago-selector-avatar ${
                          isSelected ? 'tipo-pago-selector-avatar--selected' : ''
                        }`}
                      >
                        {initial}
                      </div>
                      <div className="tipo-pago-selector-option-info">
                        <span className="tipo-pago-selector-option-name">
                          {op.nombre}
                        </span>
                        {op.descripcion && (
                          <span className="tipo-pago-selector-option-meta">
                            {op.descripcion}
                          </span>
                        )}
                      </div>
                      <div className="tipo-pago-selector-right-box">
                        {op.divisor && (
                          <span
                            className={`tipo-pago-selector-price-tag ${
                              isSelected ? 'tipo-pago-selector-price-tag--selected' : ''
                            }`}
                            title={`Divisor: ${op.divisor}`}
                          >
                            ÷{op.divisor}
                          </span>
                        )}
                        {isSelected && (
                          <CheckCircle2 size={18} className="tipo-pago-selector-check-icon" />
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="tipo-pago-selector-empty">
                  <span>No se encontró ninguna modalidad de pago con "{searchTerm}"</span>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
