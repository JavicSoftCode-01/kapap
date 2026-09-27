import React, { type TextareaHTMLAttributes, type ReactNode } from 'react';
import '../styles/components/Textarea.css';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  error?: string;
  icon?: ReactNode;
  showCount?: boolean;
  optional?: boolean;
  requiredAsterisk?: boolean;
  containerClassName?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  icon,
  showCount = false,
  optional = false,
  requiredAsterisk = false,
  maxLength,
  value,
  id,
  className = '',
  containerClassName = '',
  rows = 3,
  ...props
}) => {
  const textareaId = id || (typeof label === 'string' ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  const currentLength = typeof value === 'string' ? value.length : 0;
  const showRequiredStar = requiredAsterisk || (!optional && props.required);

  return (
    <div className={`custom-textarea-group ${containerClassName}`}>
      {(label || showCount) && (
        <div className="custom-textarea-header">
          {label && (
            <label htmlFor={textareaId} className="custom-textarea-label">
              {label}
              {showRequiredStar && typeof label === 'string' && (
                <span className="text-error" style={{ color: 'var(--color-error, #ef4444)', marginLeft: '4px', fontWeight: 700 }}>*</span>
              )}
              {optional && <span className="custom-textarea-optional"> (Opcional)</span>}
            </label>
          )}
          {showCount && maxLength && (
            <span className={`custom-textarea-counter ${currentLength >= maxLength ? 'is-max' : ''}`}>
              {currentLength} / {maxLength}
            </span>
          )}
        </div>
      )}

      <div className={`custom-textarea-wrapper ${icon ? 'has-icon' : ''} ${error ? 'has-error' : ''}`}>
        {icon && <div className="custom-textarea-icon">{icon}</div>}
        <textarea
          id={textareaId}
          rows={rows}
          value={value}
          maxLength={maxLength}
          className={`custom-textarea ${className}`}
          {...props}
        />
      </div>

      {error && <span className="custom-textarea-error-msg">{error}</span>}
    </div>
  );
};
