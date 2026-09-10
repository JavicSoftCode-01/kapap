import React, { useState, useRef, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Award, ChevronDown, Search, X, CheckCircle2 } from 'lucide-react';
import './styles/CargoSelector.css';

export interface CargoItem {
  id: number;
  nombre: string;
  descripcion?: string | null;
  sueldo_base?: number; // Centavos enteros (Ej: 40000 = $400.00)
  estado?: boolean;
  empleados_count?: number;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
}

interface CargoSelectorProps {
  cargos: CargoItem[];
  selectedCargo: string;
  onSelectCargo: (cargoNombre: string, cargoObj?: CargoItem) => void;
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
    <div className={`cargo-selector-container ${isOpen ? 'is-open' : ''}`}>
      <button
        ref={triggerRef}
        type="button"
        className={`cargo-selector-trigger ${isOpen ? 'cargo-selector-trigger--open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title="Seleccionar disciplina o cargo"
      >
        <div className="cargo-selector-trigger-left">
          <div className="cargo-selector-icon-box">
            <Award size={16} />
          </div>
          <div className="cargo-selector-trigger-details">
            <span
              className={`cargo-selector-trigger-name ${
                selectedCargo ? 'cargo-selector-trigger-name--selected' : ''
              }`}
            >
              {selectedCargo || placeholder}
            </span>
            {selectedCargoObj?.descripcion && (
              <span className="cargo-selector-trigger-sub">
                {selectedCargoObj.descripcion}
              </span>
            )}
          </div>
        </div>
        {selectedCargoObj?.sueldo_base !== undefined && selectedCargoObj.sueldo_base > 0 && (
          <span className="cargo-selector-price-badge" title="Sueldo base mensual del cargo">
            ${(selectedCargoObj.sueldo_base / 100).toFixed(2)}
          </span>
        )}
        <ChevronDown
          size={16}
          className={`cargo-selector-chevron ${isOpen ? 'cargo-selector-chevron--rotated' : ''}`}
        />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className="cargo-selector-menu animate-scale-in"
            style={{
              top: dropdownPosition.top !== undefined ? `${dropdownPosition.top}px` : 'auto',
              bottom: dropdownPosition.bottom !== undefined ? `${dropdownPosition.bottom}px` : 'auto',
              left: `${dropdownPosition.left}px`,
              width: `${dropdownPosition.width}px`,
              maxHeight: `${dropdownPosition.maxHeight}px`,
            }}
          >
            <div className="cargo-selector-search-wrapper">
              <Search size={14} className="cargo-selector-search-icon" />
              <input
                type="text"
                placeholder="Buscar disciplina o cargo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="cargo-selector-search-input"
                autoFocus
              />
              {searchTerm && (
                <button
                  type="button"
                  className="cargo-selector-search-clear"
                  onClick={() => setSearchTerm('')}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="cargo-selector-options-list">
              {filteredCargos.map((cargo) => {
                const isSelected = selectedCargo.trim().toLowerCase() === cargo.nombre.trim().toLowerCase();
                const initial = cargo.nombre.trim().charAt(0).toUpperCase();
                const sueldoFormatted = cargo.sueldo_base !== undefined
                  ? `$${(cargo.sueldo_base / 100).toFixed(2)}`
                  : null;

                return (
                  <div
                    key={cargo.id}
                    className={`cargo-selector-option ${isSelected ? 'cargo-selector-option--selected' : ''}`}
                    onClick={() => {
                      onSelectCargo(cargo.nombre, cargo);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                  >
                    <div
                      className={`cargo-selector-avatar ${
                        isSelected ? 'cargo-selector-avatar--selected' : ''
                      }`}
                    >
                      {initial}
                    </div>
                    <div className="cargo-selector-option-info">
                      <span className="cargo-selector-option-name">
                        {cargo.nombre}
                      </span>
                      {cargo.descripcion && (
                        <span className="cargo-selector-option-meta">
                          {cargo.descripcion}
                        </span>
                      )}
                    </div>
                    <div className="cargo-selector-right-box">
                      {sueldoFormatted && (
                        <span
                          className={`cargo-selector-price-tag ${
                            isSelected ? 'cargo-selector-price-tag--selected' : ''
                          }`}
                          title="Sueldo base mensual del cargo"
                        >
                          {sueldoFormatted}
                        </span>
                      )}
                      {isSelected && (
                        <CheckCircle2 size={18} className="cargo-selector-check-icon" />
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredCargos.length === 0 && (
                <div className="cargo-selector-empty">
                  <span>No se encontró ninguna disciplina o cargo con "{searchTerm}"</span>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
