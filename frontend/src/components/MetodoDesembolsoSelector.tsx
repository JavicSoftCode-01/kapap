import React, { useState, useRef, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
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
import { fetchApi } from '../services/api';
import './styles/MetodoDesembolsoSelector.css';

export interface MetodoDesembolsoOption {
  id: string;
  nombre: string;
  descripcion: string;
  requiere_imagen?: boolean;
  requiere_comprobante?: boolean;
  requiere_referencia?: boolean;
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

const getIconForMethod = (idOrName: string, size = 16) => {
  const u = (idOrName || '').toLowerCase();
  if (u.includes('efectivo') || u.includes('caja')) return <DollarSign size={size} />;
  if (u.includes('transferencia') || u.includes('banco') || u.includes('interbanc')) return <Building2 size={size} />;
  if (u.includes('cheque')) return <FileCheck size={size} />;
  if (u.includes('tarjeta') || u.includes('debito') || u.includes('credito')) return <CreditCard size={size} />;
  return <Layers size={size} />;
};

interface MetodoDesembolsoSelectorProps {
  value: string;
  onChange: (val: string, option?: MetodoDesembolsoOption) => void;
  options?: MetodoDesembolsoOption[];
  placeholder?: string;
}

export const MetodoDesembolsoSelector: React.FC<MetodoDesembolsoSelectorProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Seleccionar Método de Pago',
}) => {
  const [dynamicOptions, setDynamicOptions] = useState<MetodoDesembolsoOption[]>([]);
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

  // Carga de métodos de pago activos para nómina
  const fetchMetodos = async () => {
    try {
      const res: any = await fetchApi('/metodos-pago?all=true&scope=nomina');
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped: MetodoDesembolsoOption[] = res.data.map((m: any) => ({
          id: m.nombre,
          nombre: m.nombre,
          descripcion: m.descripcion || 'Medio de pago autorizado para nómina',
          requiere_imagen: Boolean(m.requiere_imagen ?? m.requiere_comprobante),
          requiere_comprobante: Boolean(m.requiere_imagen ?? m.requiere_comprobante),
          requiere_referencia: Boolean(m.requiere_referencia),
        }));
        setDynamicOptions(mapped);
      } else {
        setDynamicOptions(METODOS_DESEMBOLSO);
      }
    } catch (e) {
      setDynamicOptions(METODOS_DESEMBOLSO);
    }
  };

  useEffect(() => {
    if (!options) {
      fetchMetodos();
      const onCatalogosUpdated = () => fetchMetodos();
      window.addEventListener('rrhh_catalogos_updated', onCatalogosUpdated);
      return () => window.removeEventListener('rrhh_catalogos_updated', onCatalogosUpdated);
    }
  }, [options]);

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
        const estimatedHeight = 250;
        const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;

        if (openUpward) {
          setDropdownPosition({
            bottom: window.innerHeight - rect.top + 6,
            left: rect.left,
            width: rect.width,
            maxHeight: Math.min(300, rect.top - 20),
          });
        } else {
          setDropdownPosition({
            top: rect.bottom + 6,
            left: rect.left,
            width: rect.width,
            maxHeight: Math.min(300, spaceBelow - 20),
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

  const effectiveOptions = useMemo(() => {
    if (options && options.length > 0) return options;
    return dynamicOptions.length > 0 ? dynamicOptions : METODOS_DESEMBOLSO;
  }, [options, dynamicOptions]);

  const selectedOption = useMemo(() => {
    const cleanVal = (value || '').trim().toUpperCase();
    return effectiveOptions.find(
      (m) =>
        m.id.toUpperCase() === cleanVal ||
        m.nombre.trim().toUpperCase() === cleanVal ||
        (cleanVal === 'EFECTIVO' && m.nombre.toLowerCase().includes('efectivo')) ||
        (cleanVal === 'TRANSFERENCIA' && m.nombre.toLowerCase().includes('transferencia')) ||
        (cleanVal === 'CHEQUE' && m.nombre.toLowerCase().includes('cheque')) ||
        (cleanVal === 'OTRO' && m.nombre.toLowerCase().includes('otro'))
    );
  }, [effectiveOptions, value]);

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return effectiveOptions;
    const term = searchTerm.toLowerCase().trim();
    return effectiveOptions.filter(
      (m) =>
        m.nombre.toLowerCase().includes(term) ||
        m.descripcion.toLowerCase().includes(term) ||
        m.id.toLowerCase().includes(term)
    );
  }, [effectiveOptions, searchTerm]);

  return (
    <div className={`metodo-selector-container ${isOpen ? 'is-open' : ''}`}>
      <button
        ref={triggerRef}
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

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className="metodo-selector-menu animate-scale-in"
            style={{
              top: dropdownPosition.top !== undefined ? `${dropdownPosition.top}px` : 'auto',
              bottom: dropdownPosition.bottom !== undefined ? `${dropdownPosition.bottom}px` : 'auto',
              left: `${dropdownPosition.left}px`,
              width: `${dropdownPosition.width}px`,
              maxHeight: `${dropdownPosition.maxHeight}px`,
            }}
          >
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
                        onChange(opt.id, opt);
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
          </div>,
          document.body
        )}
    </div>
  );
};
