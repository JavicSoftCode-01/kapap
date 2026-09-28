import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import '../styles/components/Modal.css';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string | React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  headerActions?: React.ReactNode;
  maxWidth?: string;
  className?: string;
  closeOnOverlayClick?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  icon,
  children,
  footer,
  headerActions,
  maxWidth = '520px',
  className = '',
  closeOnOverlayClick = false,
}) => {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
      document.body.style.overflow = 'hidden';
    } else if (shouldRender) {
      setIsClosing(true);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
      }, 160);
      return () => clearTimeout(timer);
    }
  }, [isOpen, shouldRender]);

  useEffect(() => {
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  if (!shouldRender) return null;

  const handleClose = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    onClose();
  };

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && closeOnOverlayClick) {
      handleClose(e);
    }
  };

  return createPortal(
    <div 
      className={`pos-modal-overlay ${isClosing ? 'is-closing' : ''} ${className}`}
      onClick={handleOverlayClick}
      aria-modal="true"
      role="dialog"
    >
      <div 
        className={`pos-modal-card w-full ${isClosing ? 'is-closing' : ''}`}
        style={{ maxWidth }}
      >
        <div className="pos-modal-header">
          <div className="pos-modal-title-wrapper">
            {icon && <span className="modal-icon-wrapper">{icon}</span>}
            {typeof title === 'string' ? (
              <h3 className="pos-modal-title">{title}</h3>
            ) : (
              title
            )}
          </div>
          <div className="flex-align-center gap-md">
            {headerActions}
            <button
              className="pos-modal-close-btn"
              type="button"
              onClick={handleClose}
              aria-label="Cerrar modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="pos-modal-body flex-col gap-xl">
          {children}
        </div>

        {footer && (
          <div className="pos-modal-footer mt-xl">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
