import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { AuthCard } from '../features/auth/AuthCard';
import { useToast } from '../components/ToastContext';

export const Login: React.FC = () => {
  const location = useLocation();
  const { showToast } = useToast();

  useEffect(() => {
    // 1. Revisar mensaje flash en localStorage (inmune a redirecciones o limpiezas de sesión)
    const flashMsg = localStorage.getItem('auth_flash_message');
    if (flashMsg) {
      localStorage.removeItem('auth_flash_message');
      showToast(flashMsg, 'warning');
      return;
    }

    // 2. Revisar por location.state
    const state = location.state as { reason?: string; message?: string } | null;
    if (state?.reason === 'revoked' || state?.message) {
      showToast(state.message || 'Tu acceso ha sido revocado. Tu cuenta ha quedado en estado pendiente de aprobación.', 'warning');
      window.history.replaceState({}, document.title);
    }
  }, [location.state, showToast]);

  return (
    <AuthLayout>
      <AuthCard />
    </AuthLayout>
  );
};
