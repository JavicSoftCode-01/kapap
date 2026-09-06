import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, UserPlus, Shield, ChevronRight, CheckCheck, Sparkles, DollarSign, Clock } from 'lucide-react';
import { fetchApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useClickOutside, useLocalStorage } from '../hooks';
import { SEC_ROUTES } from '../utils/routeSecurity';
import './styles/NotificationCenter.css';

interface UsuarioNotif {
  id: number;
  username: string;
  rol: string;
  fecha_creacion: string;
}

interface AlertaNominaNotif {
  id: string;
  empleado_id: number;
  empleado_nombre: string;
  cedula: string;
  cargo: string;
  tipo_pago: string;
  periodo: string;
  monto_pendiente: number;
  dias_atraso: number;
  fecha_limite: string;
  motivo: string;
  descripcion: string;
  fecha_referencia: string;
}

interface UnifiedNotification {
  id: string;
  type: 'USUARIO' | 'NOMINA';
  title: string;
  subtitle: string;
  badgeText?: string;
  badgeClass?: string;
  amount?: string;
  timestamp: string;
  rawDate: Date;
  ctaText: string;
  ctaClass?: string;
  onClick: () => void;
}

const DEFAULT_READ_NOTIFS: string[] = [];

export const NotificationCenter: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [usuarios, setUsuarios] = useState<UsuarioNotif[]>([]);
  const [alertasNomina, setAlertasNomina] = useState<AlertaNominaNotif[]>([]);
  const [readIds, setReadIds] = useLocalStorage<string[]>('kapack_read_notifs', DEFAULT_READ_NOTIFS);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const [resUsers, resNomina] = await Promise.allSettled([
        fetchApi('/auth/usuarios'),
        fetchApi('/nomina/alertas-pendientes'),
      ]);

      if (resUsers.status === 'fulfilled' && resUsers.value?.data) {
        setUsuarios(resUsers.value.data);
      }
      if (resNomina.status === 'fulfilled' && resNomina.value?.data) {
        setAlertasNomina(resNomina.value.data);
      }
    } catch (err) {
      console.error('Error cargando notificaciones:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadNotifications();
    }
  }, [currentUser]);

  useClickOutside(dropdownRef, () => setIsOpen(false), isOpen);

  // Unificar notificaciones para presentación coherente
  const unifiedNotifications: UnifiedNotification[] = [
    ...alertasNomina.map((a) => {
      const notifId = `nomina-${a.id}`;
      return {
        id: notifId,
        type: 'NOMINA' as const,
        title: `Pendiente de pago: ${a.empleado_nombre}`,
        subtitle: `${a.periodo} • ${a.descripcion}`,
        badgeText: a.tipo_pago,
        badgeClass: 'notification-badge-payroll',
        amount: `$${Number(a.monto_pendiente).toFixed(2)}`,
        timestamp: a.dias_atraso > 0 ? `Vencido hace ${a.dias_atraso}d` : 'Fecha de corte cumplida',
        rawDate: new Date(a.fecha_referencia || Date.now()),
        ctaText: 'Pagar Nómina',
        ctaClass: 'notification-cta--payroll',
        onClick: () => {
          if (!readIds.includes(notifId)) {
            setReadIds((prev) => [...prev, notifId]);
          }
          setIsOpen(false);
          navigate(SEC_ROUTES.EMPLEADOS, {
            state: {
              tab: 'nomina',
              empleadoId: a.empleado_id,
              autoOpenPago: true,
            },
          });
        },
      };
    }),
    ...usuarios.map((u) => {
      const notifId = `user-${u.id}`;
      return {
        id: notifId,
        type: 'USUARIO' as const,
        title: `Nuevo usuario: @${u.username}`,
        subtitle:
          u.rol === 'PENDIENTE'
            ? 'Sin rol asignado. Requiere asignación de permisos.'
            : `Rol activo: ${u.rol}. Clic para modificar permisos.`,
        badgeText: u.rol === 'PENDIENTE' ? 'Sin Rol' : u.rol,
        badgeClass: u.rol === 'PENDIENTE' ? 'badge-warning' : 'badge-info',
        timestamp: new Date(u.fecha_creacion).toLocaleDateString('es-EC', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        rawDate: new Date(u.fecha_creacion),
        ctaText: 'Asignar Rol',
        onClick: () => {
          if (!readIds.includes(notifId)) {
            setReadIds((prev) => [...prev, notifId]);
          }
          setIsOpen(false);
          navigate(SEC_ROUTES.EMPLEADOS, { state: { tab: 'roles' } });
        },
      };
    }),
  ];

  // Ordenar por fecha descendente
  unifiedNotifications.sort((a, b) => b.rawDate.getTime() - a.rawDate.getTime());

  const unreadCount = unifiedNotifications.filter((n) => !readIds.includes(n.id)).length;

  const markAllAsRead = () => {
    const allIds = unifiedNotifications.map((n) => n.id);
    setReadIds(allIds);
  };

  return (
    <div className="notification-center-container" ref={dropdownRef}>
      <button
        type="button"
        className={`topbar-icon-btn ${isOpen ? 'topbar-icon-btn--active' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title="Centro de Notificaciones"
        aria-label="Abrir notificaciones"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="notification-badge-count">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown animate-scale-in">
          {/* Header */}
          <div className="notification-header">
            <div className="notification-header-title">
              <h4>Notificaciones</h4>
              {unreadCount > 0 ? (
                <span className="badge badge-primary">{unreadCount} nuevas</span>
              ) : (
                <span className="badge badge-success">Al día</span>
              )}
            </div>
            {unreadCount > 0 && currentUser?.rol === 'ADMIN' && (
              <button
                type="button"
                className="notification-mark-all-btn"
                onClick={markAllAsRead}
                title="Marcar todas como leídas"
              >
                <CheckCheck size={14} />
                <span>Leídas</span>
              </button>
            )}
          </div>

          {/* List */}
          <div className="notification-list">
            {isLoading ? (
              <div className="notification-loading">
                <p>Cargando avisos...</p>
              </div>
            ) : unifiedNotifications.length === 0 ? (
              <div className="notification-empty">
                <Sparkles size={24} className="empty-icon" />
                <p>No hay notificaciones pendientes</p>
              </div>
            ) : (
              unifiedNotifications.map((item) => {
                const isUnread = !readIds.includes(item.id);
                const isPayroll = item.type === 'NOMINA';

                return (
                  <div
                    key={item.id}
                    className={`notification-item ${isUnread ? 'notification-item--unread' : ''}`}
                    onClick={item.onClick}
                  >
                    <div
                      className={`notification-item-icon ${
                        isPayroll ? 'notification-item-icon--payroll' : ''
                      }`}
                    >
                      {isPayroll ? <DollarSign size={16} /> : <UserPlus size={16} />}
                    </div>

                    <div className="notification-item-content">
                      <div className="notification-item-top">
                        <span className="notification-item-heading">{item.title}</span>
                        {isUnread && <span className="notification-unread-dot" />}
                      </div>

                      <p className="notification-item-desc">
                        {item.badgeText && (
                          <span className={`badge ${item.badgeClass || ''} notification-badge-gap`}>
                            {item.badgeText}
                          </span>
                        )}
                        {item.subtitle}
                        {item.amount && (
                          <>
                            {' '}
                            • Pendiente:{' '}
                            <span className="notification-item-amount">{item.amount}</span>
                          </>
                        )}
                      </p>

                      <div className="notification-item-meta">
                        <span className="notification-time">
                          <Clock size={11} style={{ display: 'inline', marginRight: 4 }} />
                          {item.timestamp}
                        </span>
                        {currentUser?.rol === 'ADMIN' && (
                          <span className={`notification-cta ${item.ctaClass || ''}`}>
                            {item.ctaText} <ChevronRight size={12} />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {currentUser?.rol === 'ADMIN' && (
            <div className="notification-footer">
              <button
                type="button"
                className="notification-footer-btn"
                onClick={() => {
                  setIsOpen(false);
                  navigate(SEC_ROUTES.EMPLEADOS, { state: { tab: 'roles' } });
                }}
              >
                <Shield size={14} />
                <span>Ver todos los roles y accesos</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
