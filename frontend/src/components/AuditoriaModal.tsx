import React, { useEffect, useState, useMemo } from 'react';
import {
  ShieldAlert,
  Search,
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
import { Modal } from './Modal';
import { Button } from './Button';
import '../styles/components/AuditoriaModal.css';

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

const nivelIcon = (nivel: AuditoriaEvento['nivel']) => {
  if (nivel === 'SUCCESS') return <CheckCircle2 size={12} />;
  if (nivel === 'WARNING') return <AlertTriangle size={12} />;
  if (nivel === 'CRITICAL') return <Flame size={12} />;
  return <Info size={12} />;
};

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
    } catch {
      showToast('Error al consultar logs de auditoría', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setSelectedModulo('TODOS');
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="860px"
      icon={<ShieldAlert size={20} />}
      title="Auditoría & Seguridad del Sistema"
      headerActions={
        <button
          className="audit-refresh-btn"
          onClick={loadAuditoria}
          disabled={isLoading}
          title="Actualizar eventos"
        >
          <RefreshCw size={15} className={isLoading ? 'audit-spin' : ''} />
          <span>Refrescar</span>
        </button>
      }
      footer={
        <div className="audit-footer">
          <span className="audit-footer-count">
            Mostrando <strong>{filteredEventos.length}</strong> de{' '}
            <strong>{eventos.length}</strong> eventos
          </span>
          <Button variant="secondary" onClick={onClose}>
            Cerrar Panel
          </Button>
        </div>
      }
    >
      {/* Toolbar: Búsqueda + Filtros de módulo */}
      <div className="audit-toolbar">
        <div className="audit-search-box">
          <Search size={16} className="audit-search-icon" />
          <input
            type="text"
            placeholder="Buscar por acción, detalle o usuario..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="audit-search-input"
            autoFocus
          />
        </div>

        <div className="audit-module-pills">
          {['TODOS', 'AUTENTICACIÓN', 'CAJA', 'VENTAS', 'NÓMINA', 'ALUMNOS'].map((mod) => (
            <button
              key={mod}
              className={`filter-pill-btn ${selectedModulo === mod ? 'filter-pill-btn--active' : ''}`}
              onClick={() => setSelectedModulo(mod)}
            >
              {mod}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de eventos */}
      <div className="audit-events-list">
        {isLoading ? (
          <div className="audit-state-center">
            <RefreshCw size={28} className="audit-spin audit-spin--primary" />
            <span>Consultando registros de auditoría...</span>
          </div>
        ) : filteredEventos.length > 0 ? (
          filteredEventos.map((ev) => {
            const dateObj = new Date(ev.fecha);
            const timeStr = dateObj.toLocaleTimeString('es-EC', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
            const dateStr = dateObj.toLocaleDateString('es-EC', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            });

            return (
              <div key={ev.id} className={`audit-event-row audit-event-row--${ev.nivel.toLowerCase()}`}>
                <div className="audit-event-main">
                  <div className="audit-event-meta">
                    <span className={`audit-nivel-badge audit-nivel-badge--${ev.nivel.toLowerCase()}`}>
                      {nivelIcon(ev.nivel)}
                      <span>{ev.modulo}</span>
                    </span>
                    <span className="audit-event-date">
                      <Clock size={11} />
                      {dateStr} · {timeStr}
                    </span>
                  </div>
                  <div className="audit-event-action">{ev.accion}</div>
                  <div className="audit-event-detail">{ev.detalle}</div>
                </div>

                <div className="audit-event-user">
                  <User size={12} />
                  <span>@{ev.usuario ? ev.usuario.replace(/^@+/, '') : 'sistema'}</span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="audit-state-center">
            <Filter size={32} className="audit-state-icon" />
            <h4 className="audit-state-title">No se encontraron eventos</h4>
            <p className="audit-state-desc">
              Prueba ajustando el término de búsqueda o seleccionando otro filtro de módulo.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};
