import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, LockOpen } from 'lucide-react';
import { fetchApi } from '../services/api';
import { SEC_ROUTES } from '../utils/routeSecurity';
import '../styles/components/CajaStatusBadge.css';

interface CajaActiva {
  id: number;
  monto_inicial: number | string;
  fecha_apertura: string;
}

export const CajaStatusBadge: React.FC = () => {
  const [cajaActiva, setCajaActiva] = useState<CajaActiva | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const checkCajaEstado = async () => {
    try {
      const resp = await fetchApi('/cajas/activa');
      setCajaActiva(resp.data || null);
    } catch {
      setCajaActiva(null);
    }
  };

  // Actualizar al cambiar de ruta
  useEffect(() => {
    checkCajaEstado();
  }, [location.pathname]);

  // Escuchar evento global para refrescar inmediatamente al abrir/cerrar caja
  useEffect(() => {
    const handleCajaChange = () => {
      checkCajaEstado();
    };
    window.addEventListener('caja-status-changed', handleCajaChange);
    return () => window.removeEventListener('caja-status-changed', handleCajaChange);
  }, []);

  if (cajaActiva) {
    return (
      <button
        type="button"
        className="topbar-caja-badge topbar-caja-badge--open"
        onClick={() => navigate(SEC_ROUTES.POS)}
        title={`Caja Abierta #${cajaActiva.id} · Turno activo ($${Number(cajaActiva.monto_inicial).toFixed(2)}) - Clic para ir al POS`}
      >
        <span className="caja-pulse-dot" />
        <LockOpen size={14} />
        <span className="caja-label-text">Caja Abierta</span>
        <span className="caja-id-tag">#{cajaActiva.id}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className="topbar-caja-badge topbar-caja-badge--closed"
      onClick={() => navigate(SEC_ROUTES.POS)}
      title="Caja cerrada - Clic para iniciar turno en POS"
    >
      <Lock size={14} />
      <span className="caja-label-text">Caja Cerrada</span>
    </button>
  );
};
