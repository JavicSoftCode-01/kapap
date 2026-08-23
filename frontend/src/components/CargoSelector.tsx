import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Award, ChevronDown, Search, X, CheckCircle2 } from 'lucide-react';

export interface CargoItem {
  id: number;
  nombre: string;
  descripcion?: string | null;
  estado?: boolean;
  empleados_count?: number;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
}

interface CargoSelectorProps {
  cargos: CargoItem[];
  selectedCargo: string;
  onSelectCargo: (cargoNombre: string) => void;
  placeholder?: string;
}

export const CargoSelector: React.FC<CargoSelectorProps> = ({
  cargos,
  selectedCargo,
  onSelectCargo,
  placeholder = 'Seleccionar Disciplina o Cargo...',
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

  const selectedCargoObj = useMemo(() => {
    return cargos.find((c) => c.nombre.trim().toLowerCase() === selectedCargo.trim().toLowerCase());
  }, [cargos, selectedCargo]);

  const availableCargos = useMemo(() => {
    return cargos.filter(
      (c) => c.estado !== false || c.nombre.trim().toLowerCase() === selectedCargo.trim().toLowerCase()
    );
  }, [cargos, selectedCargo]);

  const filteredCargos = useMemo(() => {
    if (!searchTerm.trim()) return availableCargos;
    const term = searchTerm.toLowerCase().trim();
    return availableCargos.filter(
      (c) =>
        c.nombre.toLowerCase().includes(term) ||
        (c.descripcion && c.descripcion.toLowerCase().includes(term))
    );
  }, [availableCargos, searchTerm]);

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
        title="Seleccionar disciplina o cargo"
        style={{
          background: 'var(--color-bg-main)',
          minHeight: '44px',
        }}
      >
        <div className="custom-client-trigger-left">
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
            <Award size={16} />
          </div>
          <div className="custom-client-trigger-details">
            <span
              className="custom-client-trigger-name"
              style={{
                color: selectedCargo ? 'var(--color-text-main)' : 'var(--color-text-dim)',
                fontWeight: selectedCargo ? 700 : 500,
                textTransform: selectedCargo ? 'uppercase' : 'none',
              }}
            >
              {selectedCargo || placeholder}
            </span>
            {selectedCargoObj?.descripcion && (
              <span className="custom-client-trigger-sub">
                {selectedCargoObj.descripcion}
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
        <div className="custom-client-menu animate-scale-in" style={{ zIndex: 120 }}>
          <div className="custom-client-search-wrapper">
            <Search size={14} className="custom-client-search-icon" />
            <input
              type="text"
              placeholder="Buscar disciplina o cargo..."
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

          <div className="custom-client-options-list" style={{ maxHeight: '180px', overflowY: 'auto' }}>
            {filteredCargos.map((cargo) => {
              const isSelected = selectedCargo.trim().toLowerCase() === cargo.nombre.trim().toLowerCase();
              const initial = cargo.nombre.trim().charAt(0).toUpperCase();

              return (
                <div
                  key={cargo.id}
                  className={`custom-client-option ${isSelected ? 'custom-client-option--selected' : ''}`}
                  onClick={() => {
                    onSelectCargo(cargo.nombre);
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
                  <div className="custom-client-option-info">
                    <span className="custom-client-option-name" style={{ color: 'var(--color-text-main)', textTransform: 'uppercase' }}>
                      {cargo.nombre}
                    </span>
                    {cargo.descripcion && (
                      <span className="custom-client-option-meta">
                        {cargo.descripcion}
                      </span>
                    )}
                  </div>
                  {isSelected && (
                    <CheckCircle2 size={18} className="custom-client-check-icon" />
                  )}
                </div>
              );
            })}

            {filteredCargos.length === 0 && (
              <div className="custom-client-empty">
                <span>No se encontró ninguna disciplina o cargo con "{searchTerm}"</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
