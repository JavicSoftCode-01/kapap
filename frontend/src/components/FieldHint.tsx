import React from 'react';
import { Info } from 'lucide-react';
import './styles/FieldHint.css';

export interface FieldHintProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  variant?: 'card' | 'inline';
  className?: string;
}

export const FieldHint: React.FC<FieldHintProps> = ({
  children,
  icon,
  variant = 'card',
  className = '',
}) => {
  return (
    <div className={`field-hint-${variant} ${className}`.trim()}>
      <span className="field-hint-icon">
        {icon || <Info size={variant === 'inline' ? 14 : 16} />}
      </span>
      <span>{children}</span>
    </div>
  );
};
