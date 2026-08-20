import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { SEC_ROUTES } from '../utils/routeSecurity';

const ROUTE_LABELS: Record<string, string> = {
  [SEC_ROUTES.LOGIN]: 'Iniciar Sesión',
  [SEC_ROUTES.REGISTER]: 'Crear Cuenta (Registro)',
  [SEC_ROUTES.DASHBOARD]: 'Dashboard / Métricas',
  [SEC_ROUTES.POS]: 'Punto de Venta (POS)',
  [SEC_ROUTES.CLIENTES]: 'Clientes & Alumnos',
  [SEC_ROUTES.SERVICIOS]: 'Membresías & Planes',
  [SEC_ROUTES.PRODUCTOS]: 'Inventario & Kardex',
  [SEC_ROUTES.PROVEEDORES]: 'Proveedores',
  [SEC_ROUTES.MARCAS]: 'Marcas',
  [SEC_ROUTES.EMPLEADOS]: 'Personal & Nómina',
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
    const payload = JSON.stringify({
      path: currentPath,
      label,
      user: user?.username || undefined,
    });

    // Enviar de forma asíncrona no bloqueante al backend
    try {
      fetch('http://localhost:3000/api/v1/telemetry/navigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      }).catch(() => {});
    } catch {
      // Silencioso en caso de desconexión momentánea
    }
  }, [location.pathname, user?.username]);

  return null;
};
