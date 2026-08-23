import React, { useState, useEffect, useRef } from 'react';
import { CreditCard, WalletCards, ChevronDown, CheckCircle2 } from 'lucide-react';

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
  const activeModalidades = modalidades.filter(m => m.estado);
  const selectedOption = activeModalidades.find((m) => m.nombre === value);

  return (
    <div
      className="custom-client-dropdown-container"
      ref={dropdownRef}
      style={{ width: '100%', position: 'relative', zIndex: isOpen ? 50 : 1 }}
    >
      <button
        type="button"
        className={`custom-client-trigger ${isOpen ? 'custom-client-trigger--open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title="Seleccionar modalidad de pago"
        style={{
          background: 'var(--color-bg-main)',
          minHeight: '46px',
        }}
      >
        <div className="custom-client-trigger-left" style={{ minWidth: 0 }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: 'var(--radius-lg)',
              background: selectedOption ? 'var(--color-primary-subtle)' : 'rgba(255, 255, 255, 0.05)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: selectedOption ? 'var(--color-primary)' : 'var(--color-text-dim)',
              flexShrink: 0,
            }}
          >
            {selectedOption ? <CreditCard size={16} /> : <WalletCards size={16} />}
          </div>
          <div className="custom-client-trigger-details" style={{ minWidth: 0 }}>
            <span
              className="custom-client-trigger-name"
              style={{
                color: selectedOption ? 'var(--color-text-main)' : 'var(--color-text-dim)',
                fontWeight: selectedOption ? 700 : 500,
                fontSize: '0.885rem',
              }}
            >
              {selectedOption ? selectedOption.nombre : placeholder}
            </span>
            <span className="custom-client-trigger-sub" style={{ fontSize: '0.75rem' }}>
              {selectedOption ? selectedOption.descripcion || 'Modalidad de pago' : 'Selecciona la modalidad'}
            </span>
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
          <div className="custom-client-options-list" style={{ maxHeight: '180px', overflowY: 'auto', padding: '0.4rem' }}>
            {activeModalidades.length > 0 ? (
              activeModalidades.map((op) => {
                const isSelected = op.nombre === value;
                return (
                  <div
                    key={op.id}
                    className={`custom-client-option ${isSelected ? 'custom-client-option--selected' : ''}`}
                    onClick={() => {
                      onChange(op.nombre);
                      setIsOpen(false);
                    }}
                    style={{
                      padding: '0.65rem 0.85rem',
                      gap: '0.75rem',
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
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <CreditCard size={16} />
                    </div>
                    <div className="custom-client-option-info" style={{ minWidth: 0 }}>
                      <span
                        className="custom-client-option-name"
                        style={{
                          color: 'var(--color-text-main)',
                          fontSize: '0.875rem',
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {op.nombre}
                      </span>
                      <span
                        className="custom-client-option-sub"
                        style={{
                          color: 'var(--color-text-dim)',
                          fontSize: '0.75rem',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {op.descripcion || `Base: $${Number(op.valor_defecto).toFixed(2)}`}
                      </span>
                    </div>
                    {isSelected && (
                      <CheckCircle2
                        size={16}
                        style={{
                          color: 'var(--color-primary)',
                          marginLeft: 'auto',
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </div>
                );
              })
            ) : (
              <div style={{ padding: '0.8rem', textAlign: 'center', color: 'var(--color-text-dim)', fontSize: '0.85rem' }}>
                No hay modalidades de pago registradas.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
