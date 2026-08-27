import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Shield, CheckCircle2, Lock } from 'lucide-react';
import { USER_ROLES } from '../utils/constants';
import './styles/RoleSelector.css';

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
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 260 });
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
        setDropdownPosition({
          top: rect.bottom + 6,
          left: rect.left,
          width: 260,
        });
      }
    };

    if (showDropdown) {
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
      <div className="role-selector-container">
        <div
          className="role-selector-trigger role-selector-trigger--locked"
          title={lockTooltip}
        >
          <div className="role-selector-trigger-left">
            <Shield size={16} className="role-selector-trigger-icon" />
            <div className="role-selector-trigger-details">
              <span className="role-selector-trigger-name role-selector-trigger-name--locked">
                {selectedRoleData.label}
              </span>
            </div>
          </div>
          <Lock size={14} className="role-selector-lock-icon" />
        </div>
      </div>
    );
  }

  return (
    <div className="role-selector-container">
      <button
        ref={triggerRef}
        type="button"
        className={`role-selector-trigger ${showDropdown ? 'role-selector-trigger--open' : ''} ${isPending ? 'role-selector-trigger--pending' : ''}`}
        onClick={() => setShowDropdown(!showDropdown)}
        title="Cambiar Rol de Usuario"
      >
        <div className="role-selector-trigger-left">
          <Shield
            size={16}
            className={`role-selector-trigger-icon ${isPending ? 'role-selector-trigger-icon--pending' : ''}`}
          />
          <div className="role-selector-trigger-details">
            <span className="role-selector-trigger-name">
              {selectedRoleData.label}
            </span>
          </div>
        </div>
        <ChevronDown
          size={14}
          className={`role-selector-chevron ${showDropdown ? 'role-selector-chevron--rotated' : ''}`}
        />
      </button>

      {showDropdown && createPortal(
        <div 
          ref={dropdownRef} 
          className="role-selector-menu" 
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: `${dropdownPosition.width}px`,
          }}
        >
          <div className="role-selector-options-list">
            {ROLES.map((role) => {
              const isSelected = currentRole === role.value;
              const isRolePending = role.value === 'PENDIENTE';
              
              return (
                <div
                  key={role.value}
                  className={`role-selector-option ${isSelected ? 'role-selector-option--selected' : ''}`}
                  onClick={() => {
                    onSelectRole(role.value);
                    setShowDropdown(false);
                  }}
                >
                  <div className="role-selector-option-info">
                    <span
                      className={`role-selector-option-name ${
                        isRolePending ? 'role-selector-option-name--pending' : ''
                      }`}
                    >
                      {role.label}
                    </span>
                    <span className="role-selector-option-meta">
                      {role.desc}
                    </span>
                  </div>
                  {isSelected && (
                    <CheckCircle2 size={16} className="role-selector-check-icon" />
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
