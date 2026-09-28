import React, { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { fetchApi } from '../services/api';
import { SEC_ROUTES } from '../utils/routeSecurity';

export const AuthSessionSync: React.FC = () => {
  const { isAuthenticated, token, user, syncUser, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const isSyncing = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || !token) return;

    const verifySession = async () => {
      if (isSyncing.current) return;
      isSyncing.current = true;

      try {
        const res = await fetchApi<{ data: { user: { id: number; username: string; rol: string }; token: string } }>('/auth/me');
        if (res?.data?.user) {
          const liveUser = res.data.user;
          const liveToken = res.data.token;

          // Si el rol en la base de datos es distinto al que tenemos en el estado local
          if (!user || user.rol !== liveUser.rol || user.id !== liveUser.id) {
            // Si el rol pasó a ser PENDIENTE, cerrar sesión de inmediato
            if (liveUser.rol === 'PENDIENTE') {
              logout();
              localStorage.setItem(
                'auth_flash_message',
                'Tu cuenta ha sido colocada en estado pendiente por un administrador. Acceso revocado.'
              );
              navigate(SEC_ROUTES.LOGIN, { replace: true });
              return;
            }

            syncUser(liveUser, liveToken);
          }
        }
      } catch (err: any) {
        // Ignorar caídas de conexión temporales de red
        if (err.message?.includes('conexión') || err.message?.includes('Failed to fetch')) {
          return;
        }
        // Si el token expiró, es inválido o el usuario ya no existe
        logout();
        localStorage.setItem(
          'auth_flash_message',
          'Tu sesión ha expirado o ya no es válida. Por favor inicia sesión nuevamente.'
        );
        navigate(SEC_ROUTES.LOGIN, { replace: true });
      } finally {
        isSyncing.current = false;
      }
    };

    verifySession();
  }, [location.pathname, isAuthenticated, token]);

  return null;
};
