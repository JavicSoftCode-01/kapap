import React, { useState, useRef, useMemo } from 'react';
import { CreditCard, ChevronDown, CheckCircle2, Search, X } from 'lucide-react';
import { useClickOutside } from '../hooks';
import './styles/TipoPagoSelector.css';

export interface ModalidadPagoItem {
  id: number;
  nombre: string;
  descripcion?: string | null;
  valor_defecto: number | string;
  estado: boolean;
}

interface TipoPagoSelectorProps {
  modalidades: ModalidadPagoItem[];
  value: string;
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

  useClickOutside(dropdownRef, () => setIsOpen(false), isOpen);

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
      className={`tipo-pago-selector-container ${isOpen ? 'is-open' : ''}`}
      ref={dropdownRef}
    >
      <button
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

      {isOpen && (
        <div className="tipo-pago-selector-menu animate-scale-in">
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
                      onChange(op.nombre);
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
                      <span
                        className={`tipo-pago-selector-price-tag ${
                          isSelected ? 'tipo-pago-selector-price-tag--selected' : ''
                        }`}
                      >
                        ${Number(op.valor_defecto).toFixed(2)}
                      </span>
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
        </div>
      )}
    </div>
  );
};
