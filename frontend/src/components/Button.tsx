import React, { type ButtonHTMLAttributes } from 'react';
import { CheckCircle2 } from 'lucide-react';
import '../styles/components/Button.css';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'warning';
  isLoading?: boolean;
  icon?: React.ReactNode;
  loadingText?: string;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  isLoading = false, 
  icon,
  loadingText = 'Guardando...',
  className = '', 
  disabled,
  type = 'button',
  ...props 
}) => {
  // Por defecto, los botones de acción principal (submit) en formularios incluyen automáticamente el icono de check
  const defaultIcon = (variant === 'primary' && type === 'submit') ? <CheckCircle2 size={16} /> : null;
  const finalIcon = icon !== undefined ? icon : defaultIcon;

  return (
    <button 
      type={type}
      className={`btn btn-${variant} ${className}`} 
      disabled={isLoading || disabled}
      {...props}
    >
      {isLoading ? (
        <span className="btn-loading-wrapper">
          <span className="loader" aria-hidden="true" />
          <span>{loadingText}</span>
        </span>
      ) : (
        <>
          {finalIcon}
          {typeof children === 'string' ? <span>{children}</span> : children}
        </>
      )}
    </button>
  );
};
