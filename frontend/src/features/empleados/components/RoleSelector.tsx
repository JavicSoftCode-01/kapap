import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Shield, CheckCircle2, Lock } from 'lucide-react';
import { USER_ROLES } from '../../../utils/constants';

interface RoleSelectorProps {
  currentRole: string;
  onSelectRole: (role: string) => void;
  isLocked?: boolean;
  lockTooltip?: string;
}

export const RoleSelector: React.FC<RoleSelectorProps> = ({ 
  currentRole, 
  onSelectRole,
  isLocked = false,
  lockTooltip = 'Administrador Principal (Rol protegido e inmutable)'
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [dropdownStyles, setDropdownStyles] = useState<React.CSSProperties>({});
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
        setShowDropdown(false);
      }
    };

    const updatePosition = () => {
      if (showDropdown && triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect();
        setDropdownStyles({
          position: 'fixed',
          top: rect.bottom + 6,
          left: rect.left,
          width: '260px',
          zIndex: 9999,
        });
      }
    };

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);
      updatePosition(); // Initial position calculation
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [showDropdown]);

  const ROLES = [
    { value: 'PENDIENTE', label: '-- Sin Rol (Pendiente) --', desc: 'Acceso bloqueado' },
    { value: USER_ROLES.ADMIN, label: 'ADMIN (Acceso Total)', desc: 'Gestión total del sistema' },
    { value: USER_ROLES.RECEPCION, label: 'RECEPCION (POS / Caja)', desc: 'Facturación y alumnos' },
  ];

  const selectedRoleData = ROLES.find((r) => r.value === currentRole) || ROLES[0];
  const isPending = currentRole === 'PENDIENTE';

  if (isLocked) {
    return (
      <div className="custom-client-dropdown-container" style={{ width: '220px' }}>
        <div
          className="custom-client-trigger custom-client-trigger--locked"
          title={lockTooltip}
          style={{
            borderColor: 'rgba(255, 107, 0, 0.35)',
            background: 'rgba(255, 107, 0, 0.08)',
            padding: '0.4rem 0.75rem',
            height: 'auto',
            cursor: 'default',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid rgba(255, 107, 0, 0.35)',
          }}
        >
          <div className="custom-client-trigger-left" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield size={16} className="custom-client-trigger-icon" style={{ color: 'var(--color-primary)' }} />
            <div className="custom-client-trigger-details">
              <span className="custom-client-trigger-name" style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                {selectedRoleData.label}
              </span>
            </div>
          </div>
          <Lock size={14} style={{ color: 'var(--color-primary)', opacity: 0.9, flexShrink: 0 }} />
        </div>
      </div>
    );
  }

  return (
    <div className="custom-client-dropdown-container" style={{ width: '220px' }}>
      <button
        ref={triggerRef}
        type="button"
        className={`custom-client-trigger ${showDropdown ? 'custom-client-trigger--open' : ''}`}
        onClick={() => setShowDropdown(!showDropdown)}
        title="Cambiar Rol de Usuario"
        style={{ borderColor: isPending ? 'var(--color-warning)' : 'var(--color-border)', padding: '0.4rem 0.75rem', height: 'auto' }}
      >
        <div className="custom-client-trigger-left">
          <Shield size={16} className="custom-client-trigger-icon" style={{ color: isPending ? 'var(--color-warning)' : 'var(--color-primary)' }} />
          <div className="custom-client-trigger-details">
            <span className="custom-client-trigger-name" style={{ fontSize: '0.825rem' }}>
              {selectedRoleData.label}
            </span>
          </div>
        </div>
        <ChevronDown
          size={14}
          className={`custom-client-chevron ${showDropdown ? 'custom-client-chevron--rotated' : ''}`}
        />
      </button>

      {showDropdown && createPortal(
        <div 
          ref={dropdownRef} 
          className="custom-client-menu" 
          style={dropdownStyles}
        >
          <div className="custom-client-options-list" style={{ maxHeight: 'none' }}>
            {ROLES.map((role) => {
              const isSelected = currentRole === role.value;
              const isRolePending = role.value === 'PENDIENTE';
              
              return (
                <div
                  key={role.value}
                  className={`custom-client-option ${isSelected ? 'custom-client-option--selected' : ''}`}
                  onClick={() => {
                    onSelectRole(role.value);
                    setShowDropdown(false);
                  }}
                  style={{ padding: '0.5rem' }}
                >
                  <div className="custom-client-option-info" style={{ marginLeft: 0 }}>
                    <span className="custom-client-option-name" style={{ color: isRolePending ? 'var(--color-warning)' : 'inherit', fontSize: '0.85rem' }}>
                      {role.label}
                    </span>
                    <span className="custom-client-option-meta" style={{ fontSize: '0.75rem' }}>
                      {role.desc}
                    </span>
                  </div>
                  {isSelected && (
                    <CheckCircle2 size={16} className="custom-client-check-icon" />
                  )}
                </div>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
