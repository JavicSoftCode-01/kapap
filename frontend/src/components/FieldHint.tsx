import React from 'react';
import { Info } from 'lucide-react';
import './styles/FieldHint.css';

export interface FieldHintProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export const FieldHint: React.FC<FieldHintProps> = ({
  children,
  icon,
  className = '',
}) => {
  return (
    <div className={`field-hint-card ${className}`.trim()}>
      <span className="field-hint-icon">
        {icon || <Info size={16} />}
      </span>
      <span>{children}</span>
    </div>
  );
};
