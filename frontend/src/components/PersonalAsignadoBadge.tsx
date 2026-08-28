import React from 'react';
import { Users } from 'lucide-react';
import './styles/PersonalAsignadoBadge.css';

export interface PersonalAsignadoBadgeProps {
  count: number;
  onClick?: () => void;
  title?: string;
  className?: string;
}

export const PersonalAsignadoBadge: React.FC<PersonalAsignadoBadgeProps> = ({
  count,
  onClick,
  title,
  className = '',
}) => {
  const hasAssigned = count > 0;

  const handleClick = (e: React.MouseEvent) => {
    if (!hasAssigned || !onClick) return;
    e.stopPropagation(); // Evita abrir el modal general de la fila de la tabla
    onClick();
  };

  return (
    <button
      type="button"
      className={`personal-asignado-badge ${
        hasAssigned ? 'personal-asignado-badge--active' : 'personal-asignado-badge--neutral'
      } ${className}`.trim()}
      onClick={handleClick}
      disabled={!hasAssigned}
      title={title || (hasAssigned ? 'Ver personal asignado' : 'Sin personal asignado')}
      data-prevent-row-click="true"
    >
      <span className="personal-asignado-badge-icon">
        <Users size={16} />
      </span>
      <span>{count} asignado(s)</span>
    </button>
  );
};
