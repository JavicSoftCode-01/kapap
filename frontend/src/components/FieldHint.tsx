import React from 'react';
import { Info } from 'lucide-react';
import '../styles/components/FieldHint.css';

export interface FieldHintProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  variant?: 'card' | 'inline';
  intent?: 'info' | 'warning' | 'error' | 'success' | 'entrada';
  className?: string;
  prefix?: string;
}

export const FieldHint: React.FC<FieldHintProps> = ({
  children,
  icon,
  variant = 'card',
  intent = 'info',
  className = '',
  prefix,
}) => {
  return (
    <div className={`field-hint-${variant} field-hint--${intent} ${className}`.trim()}>
      <span className="field-hint-icon">
        {icon || <Info size={variant === 'inline' ? 14 : 16} />}
      </span>
      <div className="field-hint-content">
        {prefix && <strong className="field-hint-prefix">{prefix}</strong>}
        <span>{children}</span>
      </div>
    </div>
  );
};
