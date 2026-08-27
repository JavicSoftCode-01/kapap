import React, { useState, useRef, useMemo } from 'react';
import { Award, ChevronDown, Search, X, CheckCircle2 } from 'lucide-react';
import { useClickOutside } from '../hooks';
import './styles/CargoSelector.css';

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

  useClickOutside(dropdownRef, () => setIsOpen(false), isOpen);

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
      className={`cargo-selector-container ${isOpen ? 'is-open' : ''}`}
      ref={dropdownRef}
    >
      <button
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
        <ChevronDown
          size={16}
          className={`cargo-selector-chevron ${isOpen ? 'cargo-selector-chevron--rotated' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="cargo-selector-menu animate-scale-in">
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

              return (
                <div
                  key={cargo.id}
                  className={`cargo-selector-option ${isSelected ? 'cargo-selector-option--selected' : ''}`}
                  onClick={() => {
                    onSelectCargo(cargo.nombre);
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
                  {isSelected && (
                    <CheckCircle2 size={18} className="cargo-selector-check-icon" />
                  )}
                </div>
              );
            })}

            {filteredCargos.length === 0 && (
              <div className="cargo-selector-empty">
                <span>No se encontró ninguna disciplina o cargo con "{searchTerm}"</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
