import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Users, ChevronDown, Search, X, CheckCircle2 } from 'lucide-react';

interface Cliente {
  id: number;
  nombre: string;
  cedula: string;
  telefono: string;
}

interface ClientSelectorProps {
  clientes: Cliente[];
  selectedCliente: Cliente | null;
  onSelectCliente: (cliente: Cliente | null) => void;
}

export const ClientSelector: React.FC<ClientSelectorProps> = ({ clientes, selectedCliente, onSelectCliente }) => {
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [clientSearchTerm, setClientSearchTerm] = useState('');
  const clientDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        clientDropdownRef.current &&
        !clientDropdownRef.current.contains(event.target as Node)
      ) {
        setShowClientDropdown(false);
      }
    };
    if (showClientDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showClientDropdown]);

  const filteredDropdownClientes = useMemo(() => {
    if (!clientSearchTerm.trim()) return clientes;
    const term = clientSearchTerm.toLowerCase().trim();
    return clientes.filter(
      (c) =>
        c.nombre.toLowerCase().includes(term) ||
        (c.cedula && c.cedula.includes(term)) ||
        (c.telefono && c.telefono.includes(term))
    );
  }, [clientes, clientSearchTerm]);

  return (
    <div className="custom-client-dropdown-container" ref={clientDropdownRef}>
      <button
        type="button"
        className={`custom-client-trigger ${showClientDropdown ? 'custom-client-trigger--open' : ''}`}
        onClick={() => setShowClientDropdown(!showClientDropdown)}
        title="Seleccionar cliente o alumno"
      >
        <div className="custom-client-trigger-left">
          <Users size={18} className="custom-client-trigger-icon" />
          <div className="custom-client-trigger-details">
            <span className="custom-client-trigger-name">
              {selectedCliente ? selectedCliente.nombre : 'Consumidor Final'}
            </span>
            <span className="custom-client-trigger-sub">
              {selectedCliente
                ? `CI: ${selectedCliente.cedula} ${selectedCliente.telefono ? `· Tel: ${selectedCliente.telefono}` : ''}`
                : 'Venta Mostrador (General)'}
            </span>
          </div>
        </div>
        <ChevronDown
          size={16}
          className={`custom-client-chevron ${showClientDropdown ? 'custom-client-chevron--rotated' : ''}`}
        />
      </button>

      {showClientDropdown && (
        <div className="custom-client-menu">
          <div className="custom-client-search-wrapper">
            <Search size={14} className="custom-client-search-icon" />
            <input
              type="text"
              placeholder="Buscar por nombre - cédula - teléfono..."
              value={clientSearchTerm}
              onChange={(e) => setClientSearchTerm(e.target.value)}
              className="custom-client-search-input"
              autoFocus
            />
            {clientSearchTerm && (
              <button
                type="button"
                className="custom-client-search-clear"
                onClick={() => setClientSearchTerm('')}
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="custom-client-options-list">
            <div
              className={`custom-client-option ${!selectedCliente ? 'custom-client-option--selected' : ''}`}
              onClick={() => {
                onSelectCliente(null);
                setShowClientDropdown(false);
                setClientSearchTerm('');
              }}
            >
              <div className="custom-client-avatar custom-client-avatar--cf">
                CF
              </div>
              <div className="custom-client-option-info">
                <span className="custom-client-option-name">Consumidor Final</span>
                <span className="custom-client-option-meta">Venta mostrador sin registro</span>
              </div>
              {!selectedCliente && (
                <CheckCircle2 size={16} className="custom-client-check-icon" />
              )}
            </div>

            {filteredDropdownClientes.map((c) => {
              const isSelected = selectedCliente?.id === c.id;
              const initial = c.nombre.trim().charAt(0).toUpperCase();
              return (
                <div
                  key={c.id}
                  className={`custom-client-option ${isSelected ? 'custom-client-option--selected' : ''}`}
                  onClick={() => {
                    onSelectCliente(c);
                    setShowClientDropdown(false);
                    setClientSearchTerm('');
                  }}
                >
                  <div className="custom-client-avatar">
                    {initial}
                  </div>
                  <div className="custom-client-option-info">
                    <span className="custom-client-option-name">{c.nombre}</span>
                    <span className="custom-client-option-meta">
                      CI: {c.cedula} {c.telefono ? `· Tel: ${c.telefono}` : ''}
                    </span>
                  </div>
                  {isSelected && (
                    <CheckCircle2 size={16} className="custom-client-check-icon" />
                  )}
                </div>
              );
            })}

            {filteredDropdownClientes.length === 0 && (
              <div className="custom-client-empty">
                <span>No se encontró ningún alumno con "{clientSearchTerm}"</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
