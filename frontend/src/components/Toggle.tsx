import React from 'react';
import '../styles/components/Toggle.css';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  title?: string;
  onDisabledClick?: () => void;
}

export const Toggle: React.FC<ToggleProps> = ({ checked, onChange, disabled = false, title, onDisabledClick }) => {
  return (
    <div className="custom-toggle-container" title={title}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title || (checked ? 'Estado: Activo' : 'Estado: Inactivo')}
        disabled={disabled}
        className={`custom-toggle-btn ${checked ? 'is-active' : ''} ${disabled ? 'is-disabled' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) {
            onChange(!checked);
          } else if (onDisabledClick) {
            onDisabledClick();
          }
        }}
      >
        <span className="custom-toggle-thumb" />
      </button>
    </div>
  );
};
