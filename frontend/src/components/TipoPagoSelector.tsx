import React, { useState, useEffect, useRef, useMemo } from 'react';
import { CreditCard, ChevronDown, CheckCircle2, Search, X } from 'lucide-react';

export interface ModalidadPagoItem {
  id: number;
  nombre: string;
  descripcion?: string | null;
  valor_defecto: number | string;
  estado: boolean;
}

interface TipoPagoSelectorProps {
  modalidades: ModalidadPagoItem[];
  value: string; // The nombre of the Modalidad
  onChange: (val: string) => void;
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
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Use only active modalities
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
    <div
      className="custom-client-dropdown-container"
      ref={dropdownRef}
      style={{ width: '100%', position: 'relative', zIndex: isOpen ? 60 : 1 }}
    >
      <button
        type="button"
        className={`custom-client-trigger ${isOpen ? 'custom-client-trigger--open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title="Seleccionar modalidad de pago"
        style={{
          background: 'var(--color-bg-main)',
          minHeight: '44px',
        }}
      >
        <div className="custom-client-trigger-left" style={{ minWidth: 0 }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--color-primary-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-primary)',
              flexShrink: 0,
            }}
          >
            <CreditCard size={16} />
          </div>
          <div className="custom-client-trigger-details" style={{ minWidth: 0 }}>
            <span
              className="custom-client-trigger-name"
              style={{
                color: selectedOption ? 'var(--color-text-main)' : 'var(--color-text-dim)',
                fontWeight: selectedOption ? 700 : 500,
                textTransform: selectedOption ? 'uppercase' : 'none',
              }}
            >
              {selectedOption ? selectedOption.nombre : placeholder}
            </span>
            {selectedOption?.descripcion && (
              <span className="custom-client-trigger-sub">
                {selectedOption.descripcion}
              </span>
            )}
          </div>
        </div>
        <ChevronDown
          size={16}
          className={`custom-client-chevron ${isOpen ? 'custom-client-chevron--rotated' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          className="custom-client-menu animate-scale-in"
          style={{
            zIndex: 130,
            minWidth: '100%',
            width: '100%',
          }}
        >
          <div className="custom-client-search-wrapper">
            <Search size={14} className="custom-client-search-icon" />
            <input
              type="text"
              placeholder="Buscar modalidad de pago..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="custom-client-search-input"
              autoFocus
            />
            {searchTerm && (
              <button
                type="button"
                className="custom-client-search-clear"
                onClick={() => setSearchTerm('')}
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div
            className="custom-client-options-list"
            style={{
              maxHeight: '180px',
              overflowY: 'auto',
              padding: '0.35rem',
            }}
          >
            {filteredModalidades.length > 0 ? (
              filteredModalidades.map((op) => {
                const isSelected =
                  value.trim().toLowerCase() === op.nombre.trim().toLowerCase();
                const initial = op.nombre.trim().charAt(0).toUpperCase();

                return (
                  <div
                    key={op.id}
                    className={`custom-client-option ${isSelected ? 'custom-client-option--selected' : ''}`}
                    onClick={() => {
                      onChange(op.nombre);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                  >
                    <div
                      className="custom-client-avatar"
                      style={{
                        background: isSelected
                          ? 'linear-gradient(135deg, var(--color-primary) 0%, #EA580C 100%)'
                          : 'linear-gradient(135deg, rgba(255, 107, 0, 0.2) 0%, rgba(245, 158, 11, 0.15) 100%)',
                        color: isSelected ? '#FFFFFF' : 'var(--color-primary)',
                        border: isSelected ? 'none' : '1px solid rgba(255, 107, 0, 0.3)',
                      }}
                    >
                      {initial}
                    </div>
                    <div className="custom-client-option-info" style={{ minWidth: 0, flex: 1 }}>
                      <span
                        className="custom-client-option-name"
                        style={{
                          color: 'var(--color-text-main)',
                          textTransform: 'uppercase',
                        }}
                      >
                        {op.nombre}
                      </span>
                      {op.descripcion && (
                        <span className="custom-client-option-meta">
                          {op.descripcion}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem',
                        marginLeft: 'auto',
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.85rem',
                          fontWeight: 700,
                          color: isSelected ? 'var(--color-primary)' : 'var(--color-text-main)',
                          background: isSelected ? 'rgba(255, 107, 0, 0.12)' : 'rgba(255, 255, 255, 0.04)',
                          padding: '0.2rem 0.5rem',
                          borderRadius: 'var(--radius-md)',
                          border: isSelected
                            ? '1px solid rgba(255, 107, 0, 0.3)'
                            : '1px solid var(--color-border)',
                          letterSpacing: '0.01em',
                          fontFamily: 'var(--font-mono, monospace)',
                        }}
                      >
                        ${Number(op.valor_defecto).toFixed(2)}
                      </span>
                      {isSelected && (
                        <CheckCircle2 size={18} className="custom-client-check-icon" />
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="custom-client-empty">
                <span>No se encontró ninguna modalidad de pago con "{searchTerm}"</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
