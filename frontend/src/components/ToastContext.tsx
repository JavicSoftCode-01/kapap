import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';

import { Toast } from './Toast';
import type { ToastType } from './Toast';
import '../styles/components/Toast.css';

interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextProps {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextProps | undefined>(undefined);

const TOAST_DURATION_MS = 5000; // Exactamente 5 segundos de duración

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const activeMessagesRef = useRef<Set<string>>(new Set());

  const removeToast = useCallback((id: string, message: string) => {
    activeMessagesRef.current.delete(message);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const cleanMessage = message.trim();
    if (!cleanMessage) return;

    // Bloqueo inteligente: si este mismo mensaje ya está mostrándose, no creamos duplicados
    if (activeMessagesRef.current.has(cleanMessage)) {
      return;
    }

    const id = Math.random().toString(36).substring(2, 9);
    activeMessagesRef.current.add(cleanMessage);

    // Limitamos a máximo 2 toasts simultáneos en pantalla para no saturar la UI
    setToasts((prev) => {
      const filtered = prev.length >= 2 ? prev.slice(prev.length - 1) : prev;
      return [...filtered, { id, message: cleanMessage, type }];
    });

    // Auto-cierre estricto a los 5 segundos
    setTimeout(() => {
      removeToast(id, cleanMessage);
    }, TOAST_DURATION_MS);
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-container">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            onClose={() => removeToast(toast.id, toast.message)}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
