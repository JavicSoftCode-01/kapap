import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, UserPlus, Shield, ChevronRight, CheckCheck, Sparkles } from 'lucide-react';
import { fetchApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { SEC_ROUTES } from '../utils/routeSecurity';
import './NotificationCenter.css';

interface UsuarioNotif {
  id: number;
  username: string;
  rol: string;
  fecha_creacion: string;
}

export const NotificationCenter: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [usuarios, setUsuarios] = useState<UsuarioNotif[]>([]);
  const [readIds, setReadIds] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('kapack_read_notifs') || '[]');
    } catch {
      return [];
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const response = await fetchApi('/auth/usuarios');
      // Filtramos para mostrar los usuarios registrados (excluyendo o priorizando los más recientes)
      setUsuarios(response.data || []);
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

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const unreadCount = usuarios.filter((u) => !readIds.includes(u.id)).length;

  const markAllAsRead = () => {
    const allIds = usuarios.map((u) => u.id);
    setReadIds(allIds);
    localStorage.setItem('kapack_read_notifs', JSON.stringify(allIds));
  };

  const handleNotificationClick = (userId: number) => {
    if (currentUser?.rol === 'ADMIN') {
      if (!readIds.includes(userId)) {
        const updated = [...readIds, userId];
        setReadIds(updated);
        localStorage.setItem('kapack_read_notifs', JSON.stringify(updated));
      }
      setIsOpen(false);
      navigate(SEC_ROUTES.EMPLEADOS, { state: { tab: 'usuarios' } });
    }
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
            ) : usuarios.length === 0 ? (
              <div className="notification-empty">
                <Sparkles size={24} className="empty-icon" />
                <p>No hay notificaciones pendientes</p>
              </div>
            ) : (
              usuarios.map((u) => {
                const isUnread = !readIds.includes(u.id);
                return (
                  <div
                    key={u.id}
                    className={`notification-item ${isUnread ? 'notification-item--unread' : ''}`}
                    onClick={() => handleNotificationClick(u.id)}
                  >
                    <div className="notification-item-icon">
                      <UserPlus size={16} />
                    </div>

                    <div className="notification-item-content">
                      <div className="notification-item-top">
                        <span className="notification-item-heading">
                          Nuevo usuario: <strong>@{u.username}</strong>
                        </span>
                        {isUnread && <span className="notification-unread-dot"></span>}
                      </div>

                      <p className="notification-item-desc">
                        {u.rol === 'PENDIENTE' ? (
                          <>
                            <span className="badge badge-warning" style={{ marginRight: '6px' }}>Sin Rol Asignado</span>
                            Requiere que el administrador le asigne un rol para habilitar su acceso.
                          </>
                        ) : (
                          <>
                            Rol activo: <span className="badge badge-info">{u.rol}</span>. Haz clic para modificar sus permisos.
                          </>
                        )}
                      </p>

                      <div className="notification-item-meta">
                        <span className="notification-time">
                          {new Date(u.fecha_creacion).toLocaleDateString('es-EC', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {currentUser?.rol === 'ADMIN' && (
                          <span className="notification-cta">
                            Asignar Rol <ChevronRight size={12} />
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
                  navigate(SEC_ROUTES.EMPLEADOS, { state: { tab: 'usuarios' } });
                }}
              >
                <Shield size={14} />
                <span>Ver todos los roles y usuarios</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
