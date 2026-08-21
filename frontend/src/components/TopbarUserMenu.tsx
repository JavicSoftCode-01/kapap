import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ShieldCheck,
  ShieldAlert,
  LogOut,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useToast } from './ToastContext';
import { AuditoriaModal } from './AuditoriaModal';
import { SEC_ROUTES } from '../utils/routeSecurity';
import './TopbarUserMenu.css';

export const TopbarUserMenu: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [showAuditoriaModal, setShowAuditoriaModal] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Cerrar al hacer clic fuera del dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    showToast('Has cerrado sesión correctamente', 'info');
    navigate(SEC_ROUTES.LOGIN);
  };

  const initialLetter = user?.username?.charAt(0).toUpperCase() || 'J';

  return (
    <>
      <div className="topbar-user-menu-container" ref={menuRef}>
        <button
          type="button"
          className={`topbar-user-btn ${isOpen ? 'topbar-user-btn--active' : ''}`}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="Menú de perfil"
          aria-expanded={isOpen}
          title={`Usuario @${user?.username} (${user?.rol})`}
        >
          <div className="topbar-user-avatar">
            {initialLetter}
          </div>
          <div className="topbar-user-info">
            <span className="topbar-user-name">@{user?.username}</span>
            <span className="topbar-user-role">{user?.rol}</span>
          </div>
          <ChevronDown
            size={14}
            className={`topbar-user-chevron ${isOpen ? 'topbar-user-chevron--open' : ''}`}
          />
        </button>

        {isOpen && (
          <div className="topbar-user-dropdown animate-scale-in">
            <div className="user-dropdown-header">
              <div className="user-dropdown-avatar">
                {initialLetter}
              </div>
              <div className="user-dropdown-meta">
                <span className="user-dropdown-username">@{user?.username}</span>
                <span className="user-dropdown-badge">
                  <ShieldCheck size={12} />
                  {user?.rol}
                </span>
              </div>
            </div>

            <div className="user-dropdown-divider" />

            <div className="user-dropdown-items">
              {user?.rol === 'ADMIN' && (
                <button
                  type="button"
                  className="user-dropdown-item"
                  onClick={() => {
                    setIsOpen(false);
                    setShowAuditoriaModal(true);
                  }}
                >
                  <div className="user-dropdown-icon-box">
                    <ShieldAlert size={16} />
                  </div>
                  <div className="user-dropdown-item-text">
                    <span className="user-dropdown-item-title">AUDITORÍA</span>
                    <span className="user-dropdown-item-desc">Trazabilidad y logs de acciones del sistema</span>
                  </div>
                </button>
              )}

              <button
                type="button"
                className="user-dropdown-item user-dropdown-item--logout"
                onClick={() => {
                  setIsOpen(false);
                  handleLogout();
                }}
              >
                <div className="user-dropdown-icon-box user-dropdown-icon-box--logout">
                  <LogOut size={16} />
                </div>
                <div className="user-dropdown-item-text">
                  <span className="user-dropdown-item-title">CERRAR SESIÓN</span>
                  <span className="user-dropdown-item-desc">Salir del sistema administrativo</span>
                </div>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Auditoría del Sistema */}
      <AuditoriaModal
        isOpen={showAuditoriaModal}
        onClose={() => setShowAuditoriaModal(false)}
      />
    </>
  );
};
