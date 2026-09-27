import React from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';
import '../styles/components/Toast.css';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  message: string;
  type: ToastType;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
  const getIcon = () => {
    switch (type) {
      case 'success': return <CheckCircle className="toast-icon text-success" size={20} />;
      case 'error': return <AlertCircle className="toast-icon text-error" size={20} />;
      case 'warning': return <AlertCircle className="toast-icon text-warning" size={20} />;
      case 'info': return <Info className="toast-icon text-info" size={20} />;
    }
  };

  return (
    <div className={`toast toast-${type}`}>
      {getIcon()}
      <span className="toast-message">{message}</span>
      <button className="toast-close" onClick={onClose} aria-label="Close">
        <X size={16} />
      </button>
    </div>
  );
};
