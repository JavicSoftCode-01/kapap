import React, { useState, useRef, useMemo } from 'react';
import {
  CreditCard,
  Building2,
  DollarSign,
  FileCheck,
  Layers,
  ChevronDown,
  Search,
  X,
  CheckCircle2,
} from 'lucide-react';
import { useClickOutside } from '../hooks';
import './styles/MetodoDesembolsoSelector.css';

export interface MetodoDesembolsoOption {
  id: string;
  nombre: string;
  descripcion: string;
}

export const METODOS_DESEMBOLSO: MetodoDesembolsoOption[] = [
  {
    id: 'EFECTIVO',
    nombre: 'Efectivo Administrativo',
    descripcion: 'Desembolso en dinero físico corporativo',
  },
  {
    id: 'TRANSFERENCIA',
    nombre: 'Transferencia Bancaria',
    descripcion: 'Canal bancario directo / Transferencia interbancaria',
  },
  {
    id: 'CHEQUE',
    nombre: 'Cheque Corporativo',
    descripcion: 'Emisión de cheque empresarial o de gerencia',
  },
  {
    id: 'OTRO',
    nombre: 'Otro Medio',
    descripcion: 'Cuentas corporativas, billeteras o plataformas',
  },
];

const getIconForMethod = (id: string, size = 16) => {
  switch (id) {
    case 'EFECTIVO':
      return <DollarSign size={size} />;
    case 'TRANSFERENCIA':
      return <Building2 size={size} />;
    case 'CHEQUE':
      return <FileCheck size={size} />;
    default:
      return <Layers size={size} />;
  }
};

interface MetodoDesembolsoSelectorProps {
  value: string;
  onChange: (val: string) => void;
  options?: MetodoDesembolsoOption[];
  placeholder?: string;
}

export const MetodoDesembolsoSelector: React.FC<MetodoDesembolsoSelectorProps> = ({
  value,
  onChange,
  options = METODOS_DESEMBOLSO,
  placeholder = 'Seleccionar Método de Pago',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useClickOutside(dropdownRef, () => setIsOpen(false), isOpen);

  const selectedOption = useMemo(() => {
    return options.find(
      (m) => m.id.toUpperCase() === (value || '').toUpperCase()
    );
  }, [options, value]);

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const term = searchTerm.toLowerCase().trim();
    return options.filter(
      (m) =>
        m.nombre.toLowerCase().includes(term) ||
        m.descripcion.toLowerCase().includes(term) ||
        m.id.toLowerCase().includes(term)
    );
  }, [options, searchTerm]);

  return (
    <div
      className={`metodo-selector-container ${isOpen ? 'is-open' : ''}`}
      ref={dropdownRef}
    >
      <button
        type="button"
        className={`metodo-selector-trigger ${isOpen ? 'metodo-selector-trigger--open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title="Seleccionar canal de desembolso"
      >
        <div className="metodo-selector-trigger-left">
          <div className="metodo-selector-icon-box">
            {selectedOption ? getIconForMethod(selectedOption.id, 16) : <CreditCard size={16} />}
          </div>
          <div className="metodo-selector-trigger-details">
            <span className="metodo-selector-trigger-name">
              {selectedOption ? selectedOption.nombre : placeholder}
            </span>
            {selectedOption && (
              <span className="metodo-selector-trigger-sub">
                {selectedOption.descripcion}
              </span>
            )}
          </div>
        </div>
        <ChevronDown
          size={16}
          className={`metodo-selector-chevron ${isOpen ? 'metodo-selector-chevron--rotated' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="metodo-selector-menu animate-scale-in">
          <div className="metodo-selector-search-wrapper">
            <Search size={14} className="metodo-selector-search-icon" />
            <input
              type="text"
              placeholder="Buscar canal de desembolso..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="metodo-selector-search-input"
              autoFocus
            />
            {searchTerm && (
              <button
                type="button"
                className="metodo-selector-search-clear"
                onClick={() => setSearchTerm('')}
                title="Limpiar búsqueda"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="metodo-selector-options-list">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const isSelected =
                  opt.id.toUpperCase() === (value || '').toUpperCase();
                return (
                  <div
                    key={opt.id}
                    className={`metodo-selector-option ${
                      isSelected ? 'metodo-selector-option--selected' : ''
                    }`}
                    onClick={() => {
                      onChange(opt.id);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                  >
                    <div
                      className={`metodo-selector-avatar ${
                        isSelected ? 'metodo-selector-avatar--selected' : ''
                      }`}
                    >
                      {getIconForMethod(opt.id, 16)}
                    </div>
                    <div className="metodo-selector-option-info">
                      <span className="metodo-selector-option-name">
                        {opt.nombre}
                      </span>
                      <span className="metodo-selector-option-desc">
                        {opt.descripcion}
                      </span>
                    </div>
                    {isSelected && (
                      <CheckCircle2 size={16} className="metodo-selector-check" />
                    )}
                  </div>
                );
              })
            ) : (
              <div className="metodo-selector-empty">
                No se encontraron canales de pago
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
