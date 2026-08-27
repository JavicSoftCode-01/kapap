import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { fetchApi } from '../services/api';
import { SEC_ROUTES } from '../utils/routeSecurity';

const ROUTE_LABELS: Record<string, string> = {
  [SEC_ROUTES.LOGIN]: 'Iniciar Sesión',
  [SEC_ROUTES.REGISTER]: 'Registrarse',
  [SEC_ROUTES.DASHBOARD]: 'Dashboard',
  [SEC_ROUTES.POS]: 'Punto de Venta (POS)',
  [SEC_ROUTES.CLIENTES]: 'Clientes & Membresías',
  [SEC_ROUTES.SERVICIOS]: 'Servicios & Planes',
  [SEC_ROUTES.PRODUCTOS]: 'Inventario (Kardex)',
  [SEC_ROUTES.PROVEEDORES]: 'Proveedores',
  [SEC_ROUTES.MARCAS]: 'Marcas',
  [SEC_ROUTES.EMPLEADOS]: 'RR.HH. & Nómina',
};

export const NavigationTracker: React.FC = () => {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const lastTracked = useRef<string>('');

  useEffect(() => {
    const currentPath = location.pathname;
    // Evita duplicar el log si es la misma ruta consecutiva
    if (lastTracked.current === currentPath) return;
    lastTracked.current = currentPath;

    const label = ROUTE_LABELS[currentPath] || 'Página';

    // Enviar de forma asíncrona no bloqueante al backend usando fetchApi
    fetchApi('/telemetry/navigate', {
      method: 'POST',
      body: JSON.stringify({
        path: currentPath,
        label,
        user: user?.username || undefined,
      }),
    }).catch(() => {});
  }, [location.pathname, user?.username]);

  return null;
};
