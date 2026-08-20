import React, { useEffect, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  ShieldAlert,
  Search,
  X,
  RefreshCw,
  Clock,
  User,
  CheckCircle2,
  AlertTriangle,
  Info,
  Flame,
  Filter,
} from 'lucide-react';
import { fetchApi } from '../services/api';
import { useToast } from './ToastContext';
import './AuditoriaModal.css';

interface AuditoriaEvento {
  id: string;
  modulo: 'AUTENTICACIÓN' | 'CAJA' | 'VENTAS' | 'NÓMINA' | 'ALUMNOS' | 'SISTEMA';
  accion: string;
  detalle: string;
  usuario: string;
  nivel: 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL';
  fecha: string;
}

interface AuditoriaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuditoriaModal: React.FC<AuditoriaModalProps> = ({ isOpen, onClose }) => {
  const { showToast } = useToast();
  const [eventos, setEventos] = useState<AuditoriaEvento[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModulo, setSelectedModulo] = useState<string>('TODOS');

  const loadAuditoria = async () => {
    setIsLoading(true);
    try {
      const resp = await fetchApi('/auditoria');
      setEventos(resp.data || []);
    } catch (err: any) {
      showToast('Error al consultar logs de auditoría', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadAuditoria();
    }
  }, [isOpen]);

  const filteredEventos = useMemo(() => {
    return eventos.filter((ev) => {
      const matchModulo = selectedModulo === 'TODOS' || ev.modulo === selectedModulo;
      const term = searchTerm.toLowerCase().trim();
      const matchText =
        !term ||
        ev.accion.toLowerCase().includes(term) ||
        ev.detalle.toLowerCase().includes(term) ||
        ev.usuario.toLowerCase().includes(term);
      return matchModulo && matchText;
    });
  }, [eventos, selectedModulo, searchTerm]);

  if (!isOpen) return null;

  return createPortal(
    <div className="auditoria-modal-overlay" onClick={onClose}>
      <div className="auditoria-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="auditoria-modal-header">
          <div className="auditoria-header-title-group">
            <div className="auditoria-icon-orb">
              <ShieldAlert size={22} />
            </div>
            <div>
              <h2 className="auditoria-modal-title">Auditoría & Seguridad del Sistema</h2>
              <p className="auditoria-modal-subtitle">
                Registro inmutable de trazabilidad de acciones, sesiones de caja, ventas y eventos de usuarios
              </p>
            </div>
          </div>

          <div className="auditoria-header-actions">
            <button
              className="btn-auditoria-refresh"
              onClick={loadAuditoria}
              disabled={isLoading}
              title="Actualizar eventos"
            >
              <RefreshCw size={16} className={isLoading ? 'spin-icon' : ''} />
              <span>Refrescar</span>
            </button>
            <button className="auditoria-modal-close" onClick={onClose} title="Cerrar (Esc)">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Toolbar & Filters */}
        <div className="auditoria-modal-toolbar">
          <div className="auditoria-search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Buscar por acción, detalle o usuario..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="auditoria-search-input"
              autoFocus
            />
          </div>

          <div className="auditoria-modulo-pills">
            {['TODOS', 'AUTENTICACIÓN', 'CAJA', 'VENTAS', 'NÓMINA', 'ALUMNOS'].map((mod) => (
              <button
                key={mod}
                className={`modulo-pill-btn ${selectedModulo === mod ? 'modulo-pill-btn--active' : ''}`}
                onClick={() => setSelectedModulo(mod)}
              >
                {mod}
              </button>
            ))}
          </div>
        </div>

        {/* List of Audit Events */}
        <div className="auditoria-events-container">
          {isLoading ? (
            <div className="auditoria-loading-state">
              <RefreshCw size={28} className="spin-icon" style={{ color: 'var(--color-primary)' }} />
              <span>Consultando registros de auditoría...</span>
            </div>
          ) : filteredEventos.length > 0 ? (
            <div className="auditoria-events-list">
              {filteredEventos.map((ev) => {
                const dateObj = new Date(ev.fecha);
                const timeStr = dateObj.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                const dateStr = dateObj.toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' });

                return (
                  <div key={ev.id} className={`auditoria-event-row auditoria-event-row--${ev.nivel.toLowerCase()}`}>
                    <div className="event-meta-col">
                      <span className={`event-level-badge event-level-badge--${ev.nivel.toLowerCase()}`}>
                        {ev.nivel === 'SUCCESS' && <CheckCircle2 size={12} />}
                        {ev.nivel === 'WARNING' && <AlertTriangle size={12} />}
                        {ev.nivel === 'CRITICAL' && <Flame size={12} />}
                        {ev.nivel === 'INFO' && <Info size={12} />}
                        <span>{ev.modulo}</span>
                      </span>
                      <span className="event-time-stamp">
                        <Clock size={11} />
                        {dateStr} · {timeStr}
                      </span>
                    </div>

                    <div className="event-content-col">
                      <span className="event-action-title">{ev.accion}</span>
                      <span className="event-detail-desc">{ev.detalle}</span>
                    </div>

                    <div className="event-user-col">
                      <span className="event-user-pill">
                        <User size={12} />
                        {ev.usuario}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="auditoria-empty-state">
              <Filter size={32} style={{ color: 'var(--color-text-dim)' }} />
              <h4>No se encontraron eventos de auditoría</h4>
              <p>Prueba ajustando el término de búsqueda o seleccionando otro filtro de módulo.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="auditoria-modal-footer">
          <span className="auditoria-footer-count">
            Total de eventos mostrados: <strong>{filteredEventos.length}</strong>
          </span>
          <button className="btn-close-auditoria" onClick={onClose}>
            Cerrar Panel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
