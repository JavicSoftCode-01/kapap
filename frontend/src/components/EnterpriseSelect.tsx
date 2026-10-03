import React, { useState, useRef, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search, X, CheckCircle2 } from 'lucide-react';
import '../styles/components/EnterpriseSelect.css';

export interface SelectOption<T = any> {
  value: string | number;
  label: string;
  subtitle?: string;
  badge?: string;
  badgeSuffix?: string;
  icon?: React.ReactNode;
  data?: T;
  disabled?: boolean;
}

export interface EnterpriseSelectProps<T = any> {
  options: SelectOption<T>[];
  value: string | number | null | undefined;
  onChange: (value: string | number, option?: SelectOption<T>) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  defaultIcon?: React.ReactNode;
  disabled?: boolean;
  clearable?: boolean;
  onClear?: () => void;
  className?: string;
  minDropdownWidth?: number;
  maxDropdownHeight?: number;
  emptyText?: string;
  id?: string;
}

export function EnterpriseSelect<T = any>({
  options,
  value,
  onChange,
  placeholder = 'Seleccionar opción...',
  searchPlaceholder = 'Buscar en la lista...',
  defaultIcon,
  disabled = false,
  clearable = false,
  onClear,
  className = '',
  minDropdownWidth = 320,
  maxDropdownHeight = 280,
  emptyText = 'No se encontraron resultados',
  id,
}: EnterpriseSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [dropdownPosition, setDropdownPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({ left: 0, width: minDropdownWidth, maxHeight: maxDropdownHeight });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Buscar la opción actualmente seleccionada
  const selectedOption = useMemo(() => {
    if (value === null || value === undefined || value === '') return null;
    const strVal = String(value).trim().toLowerCase();
    return (
      options.find((opt) => String(opt.value) === String(value)) ||
      options.find((opt) => String(opt.value).trim().toLowerCase() === strVal) ||
      null
    );
  }, [options, value]);

  // Manejador de click fuera del portal y del trigger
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
        const estimatedHeight = maxDropdownHeight;
        const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;

        setDropdownPosition({
          top: openUpward ? undefined : rect.bottom + 6,
          bottom: openUpward ? window.innerHeight - rect.top + 6 : undefined,
          left: rect.left,
          width: Math.max(rect.width, minDropdownWidth),
          maxHeight: openUpward
            ? Math.min(rect.top - 16, maxDropdownHeight)
            : Math.min(spaceBelow - 16, maxDropdownHeight),
        });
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
  }, [isOpen, minDropdownWidth, maxDropdownHeight]);

  // Filtrar opciones
  const filteredOptions = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return options;
    return options.filter((opt) => {
      const labelMatch = opt.label.toLowerCase().includes(term);
      const subMatch = opt.subtitle ? opt.subtitle.toLowerCase().includes(term) : false;
      const badgeMatch = opt.badge ? opt.badge.toLowerCase().includes(term) : false;
      return labelMatch || subMatch || badgeMatch;
    });
  }, [options, searchTerm]);

  const handleSelect = (opt: SelectOption<T>) => {
    if (opt.disabled) return;
    onChange(opt.value, opt);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onClear) {
      onClear();
    } else {
      onChange('' as any);
    }
    setIsOpen(false);
    setSearchTerm('');
  };

  return (
    <div className={`enterprise-select-container ${isOpen ? 'is-open' : ''} ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        disabled={disabled}
        className={`enterprise-select-trigger ${isOpen ? 'enterprise-select-trigger--open' : ''}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <div className="enterprise-select-trigger-left">
          {(selectedOption?.icon || defaultIcon) && (
            <div className="enterprise-select-icon-box">
              {selectedOption?.icon || defaultIcon}
            </div>
          )}

          <div className="enterprise-select-trigger-details">
            <span
              className={`enterprise-select-trigger-label ${
                !selectedOption ? 'enterprise-select-trigger-label--placeholder' : ''
              }`}
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
            {selectedOption?.subtitle && (
              <span className="enterprise-select-trigger-sub">
                {selectedOption.subtitle}
              </span>
            )}
          </div>
        </div>

        <div className="enterprise-select-trigger-right">
          {selectedOption?.badgeSuffix && (
            <span className="enterprise-select-trigger-badge-suffix">
              {selectedOption.badgeSuffix}
            </span>
          )}
          {selectedOption?.badge && (
            <span className="enterprise-select-trigger-badge">
              {selectedOption.badge}
            </span>
          )}

          {clearable && selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={0}
              className="enterprise-select-search-clear"
              onClick={handleClear}
              title="Limpiar selección"
            >
              <X size={15} />
            </span>
          )}

          <ChevronDown
            size={16}
            className={`enterprise-select-chevron ${
              isOpen ? 'enterprise-select-chevron--rotated' : ''
            }`}
          />
        </div>
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className="enterprise-select-menu"
            style={{
              top: dropdownPosition.top !== undefined ? `${dropdownPosition.top}px` : undefined,
              bottom: dropdownPosition.bottom !== undefined ? `${dropdownPosition.bottom}px` : undefined,
              left: `${dropdownPosition.left}px`,
              width: `${dropdownPosition.width}px`,
              maxHeight: `${dropdownPosition.maxHeight}px`,
            }}
          >
            {/* Input de búsqueda */}
            <div className="enterprise-select-search-wrapper">
              <Search size={15} className="enterprise-select-search-icon" />
              <input
                type="text"
                className="enterprise-select-search-input"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoFocus
              />
              {searchTerm && (
                <button
                  type="button"
                  className="enterprise-select-search-clear"
                  onClick={() => setSearchTerm('')}
                  title="Borrar búsqueda"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Lista de opciones */}
            <div className="enterprise-select-options-list">
              {filteredOptions.length === 0 ? (
                <div className="enterprise-select-empty">{emptyText}</div>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected = selectedOption?.value === opt.value;
                  return (
                    <div
                      key={String(opt.value)}
                      className={`enterprise-select-option ${
                        isSelected ? 'enterprise-select-option--selected' : ''
                      } ${opt.disabled ? 'enterprise-select-option--disabled' : ''}`}
                      onClick={() => handleSelect(opt)}
                    >
                      {opt.icon && (
                        <div className="enterprise-select-option-icon">{opt.icon}</div>
                      )}

                      <div className="enterprise-select-option-info">
                        <span className="enterprise-select-option-title">{opt.label}</span>
                        {opt.subtitle && (
                          <span className="enterprise-select-option-sub">{opt.subtitle}</span>
                        )}
                      </div>

                      {opt.badgeSuffix && (
                        <span className="enterprise-select-option-badge-suffix">
                          {opt.badgeSuffix}
                        </span>
                      )}
                      {opt.badge && (
                        <span
                          className={`enterprise-select-option-badge ${
                            isSelected ? 'enterprise-select-option-badge--primary' : ''
                          }`}
                        >
                          {opt.badge}
                        </span>
                      )}

                      {isSelected && (
                        <CheckCircle2 size={16} className="enterprise-select-check-icon" />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
