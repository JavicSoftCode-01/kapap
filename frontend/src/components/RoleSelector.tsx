import React, { useMemo } from 'react';
import { Shield, Lock } from 'lucide-react';
import { USER_ROLES } from '../utils/constants';
import { EnterpriseSelect, type SelectOption } from './EnterpriseSelect';
import '../styles/components/RoleSelector.css';

interface RoleSelectorProps {
  currentRole: string;
  onSelectRole: (role: string) => void;
  isLocked?: boolean;
  lockTooltip?: string;
  id?: string;
}

export const RoleSelector: React.FC<RoleSelectorProps> = ({ 
  currentRole, 
  onSelectRole,
  isLocked = false,
  lockTooltip = 'Administrador Principal (Rol protegido e inmutable)',
  id,
}) => {
  const ROLES: SelectOption[] = useMemo(() => [
    { value: 'PENDIENTE', label: '-- Sin Rol (Pendiente) --', subtitle: 'Acceso bloqueado al sistema', icon: <Shield size={16} /> },
    { value: USER_ROLES.ADMIN, label: 'ADMIN (Acceso Total)', subtitle: 'Gestión total del sistema, finanzas y personal', icon: <Shield size={16} /> },
    { value: USER_ROLES.RECEPCION, label: 'RECEPCION (POS / Caja)', subtitle: 'Facturación, cobros, asistencia y alumnos', icon: <Shield size={16} /> },
  ], []);

  if (isLocked) {
    const selected = ROLES.find(r => r.value === currentRole) || ROLES[1];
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
                {selected.label}
              </span>
            </div>
          </div>
          <Lock size={14} className="role-selector-lock-icon" />
        </div>
      </div>
    );
  }

  return (
    <EnterpriseSelect
      id={id}
      options={ROLES}
      value={currentRole}
      onChange={(val) => onSelectRole(String(val))}
      placeholder="Seleccionar rol..."
      searchPlaceholder="Buscar rol de usuario..."
      defaultIcon={<Shield size={16} />}
      minDropdownWidth={260}
      maxDropdownHeight={240}
    />
  );
};
