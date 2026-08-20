import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  Package,
  Truck,
  Tag,
  ReceiptText,
  UserCheck,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Lock,
  LockOpen,
  ChevronDown,
  ShieldAlert,
} from 'lucide-react';
import { NotificationCenter } from './NotificationCenter';
import { TopbarSearch } from '../components/TopbarSearch';
import { AuditoriaModal } from '../components/AuditoriaModal';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/ToastContext';
import { fetchApi } from '../services/api';
import { SEC_ROUTES } from '../utils/routeSecurity';
import './MainLayout.css';

interface NavItem {
  path: string;
  label: string;
  icon: React.ElementType;
  roles?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { path: SEC_ROUTES.DASHBOARD,   label: 'Dashboard',             icon: LayoutDashboard },
  { path: SEC_ROUTES.POS,         label: 'Punto de Venta (POS)',  icon: ReceiptText },
  { path: SEC_ROUTES.CLIENTES,    label: 'Clientes & Membresías', icon: Users },
  { path: SEC_ROUTES.SERVICIOS,   label: 'Servicios & Planes',    icon: Dumbbell },
  { path: SEC_ROUTES.PRODUCTOS,   label: 'Inventario (Kardex)',   icon: Package },
  { path: SEC_ROUTES.PROVEEDORES, label: 'Proveedores',           icon: Truck },
  { path: SEC_ROUTES.MARCAS,      label: 'Marcas',                icon: Tag },
  { path: SEC_ROUTES.EMPLEADOS,   label: 'RR.HH. & Nómina',       icon: UserCheck, roles: ['ADMIN', 'GERENTE'] },
];

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  [SEC_ROUTES.DASHBOARD]:   { title: 'Dashboard General', subtitle: 'Métricas, KPIs y estado operativo en tiempo real' },
  [SEC_ROUTES.POS]:         { title: 'Punto de Venta (POS)', subtitle: 'Cobro de ventas, membresías y gestión de caja' },
  [SEC_ROUTES.CLIENTES]:    { title: 'Clientes & Membresías', subtitle: 'Directorio de alumnos, estados de membresía y asistencia' },
  [SEC_ROUTES.SERVICIOS]:   { title: 'Servicios & Planes', subtitle: 'Configuración de disciplinas, planes y cupos por clase' },
  [SEC_ROUTES.PRODUCTOS]:   { title: 'Inventario (Kardex)', subtitle: 'Control de existencias, costos, precios y movimientos' },
  [SEC_ROUTES.PROVEEDORES]: { title: 'Proveedores', subtitle: 'Registro de empresas y contactos de abastecimiento' },
  [SEC_ROUTES.MARCAS]:      { title: 'Marcas', subtitle: 'Marcas comerciales asociadas a productos' },
  [SEC_ROUTES.EMPLEADOS]:   { title: 'RR.HH. & Nómina', subtitle: 'Staff de instructores, control de horas y liquidación de nómina' },
};

interface CajaActiva {
  id: number;
  monto_inicial: number | string;
  fecha_apertura: string;
}

export const MainLayout: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  // Estados de Caja & Modales
  const [cajaActiva, setCajaActiva] = useState<CajaActiva | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [showAuditoriaModal, setShowAuditoriaModal] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Consultar estado de caja activo
  const checkCajaEstado = async () => {
    try {
      const resp = await fetchApi('/cajas/activa');
      setCajaActiva(resp.data || null);
    } catch {
      setCajaActiva(null);
    }
  };

  useEffect(() => {
    checkCajaEstado();
  }, [location.pathname]);

  // Click outside para cerrar menú de usuario
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    const username = user?.username ? `@${user.username}` : 'Usuario';
    logout();
    navigate(SEC_ROUTES.LOGIN, { replace: true });
    showToast(`Sesión cerrada correctamente. ¡Hasta pronto, ${username}!`, 'info');
  };

  const currentRouteMeta = ROUTE_TITLES[location.pathname] || {
    title: 'KAPAP',
    subtitle: 'Sistema de Gestión y Seguridad',
  };

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user?.rol ?? '')
  );

  return (
    <div className="main-layout">
      {/* Sidebar Navigation */}
      <aside className={`main-sidebar ${collapsed ? 'main-sidebar--collapsed' : ''}`}>
        <div className="sidebar-brand-header">
          {!collapsed ? (
            <div className="sidebar-brand-title">
              <div className="sidebar-brand-logo-icon">
                <img src="/favicon.svg" alt="KAPAP Logo" width="36" height="36" />
              </div>
              <div className="sidebar-brand-text">
                <span className="sidebar-brand-name">KAPAP</span>
                <span className="sidebar-brand-badge">POS & ACADEMY</span>
              </div>
            </div>
          ) : (
            <div className="sidebar-brand-mini" title="KAPAP POS & ACADEMY">
              <img src="/favicon.svg" alt="KAPAP Logo" width="30" height="30" />
            </div>
          )}
          <button
            className="sidebar-toggle-btn"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expandir menú' : 'Colapsar menú'}
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav className="sidebar-nav-list">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `sidebar-nav-link ${isActive ? 'sidebar-nav-link--active' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon size={20} className="sidebar-nav-icon" />
                {!collapsed && <span className="sidebar-nav-text">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="main-viewport">
        {/* Top Navbar */}
        <header className="main-topbar">
          <div className="topbar-title-section">
            <h1 className="topbar-page-title">{currentRouteMeta.title}</h1>
            <p className="topbar-page-subtitle">{currentRouteMeta.subtitle}</p>
          </div>

          <div className="topbar-actions">
            {/* Buscador Interactivo */}
            <TopbarSearch />

            {/* Centro de Notificaciones */}
            <NotificationCenter />

            {/* Widget de Estado de Caja en Vivo */}
            {cajaActiva ? (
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
            ) : (
              <button
                type="button"
                className="topbar-caja-badge topbar-caja-badge--closed"
                onClick={() => navigate(SEC_ROUTES.POS)}
                title="Caja cerrada - Clic para iniciar turno en POS"
              >
                <Lock size={14} />
                <span className="caja-label-text">Caja Cerrada</span>
              </button>
            )}

            {/* Perfil de Usuario Superior con Menú Desplegable */}
            <div className="topbar-user-menu-container" ref={userMenuRef}>
              <button
                type="button"
                className={`topbar-user-btn ${userMenuOpen ? 'topbar-user-btn--active' : ''}`}
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-label="Menú de perfil"
                title={`Usuario @${user?.username} (${user?.rol})`}
              >
                <div className="topbar-user-avatar">
                  {user?.username?.charAt(0).toUpperCase() || 'J'}
                </div>
                <div className="topbar-user-info">
                  <span className="topbar-user-name">@{user?.username}</span>
                  <span className="topbar-user-role">{user?.rol}</span>
                </div>
                <ChevronDown
                  size={14}
                  className={`topbar-user-chevron ${userMenuOpen ? 'topbar-user-chevron--open' : ''}`}
                />
              </button>

              {userMenuOpen && (
                <div className="topbar-user-dropdown animate-scale-in">
                  <div className="user-dropdown-header">
                    <div className="user-dropdown-avatar">
                      {user?.username?.charAt(0).toUpperCase() || 'J'}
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
                    <button
                      type="button"
                      className="user-dropdown-item"
                      onClick={() => {
                        setUserMenuOpen(false);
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

                    <button
                      type="button"
                      className="user-dropdown-item user-dropdown-item--logout"
                      onClick={() => {
                        setUserMenuOpen(false);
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
          </div>
        </header>

        {/* Page Viewport con Transición Fluida Unificada */}
        <main className="main-page-content">
          <div key={location.pathname} className="main-page-route-transition">
            <Outlet />
          </div>
        </main>

        {/* Global Footer */}
        <footer className="main-viewport-footer">
          <span>© {new Date().getFullYear()} JSC JavicSoftCode - Todos los derechos reservados.</span>
        </footer>
      </div>

      {/* Modal de Auditoría del Sistema */}
      <AuditoriaModal
        isOpen={showAuditoriaModal}
        onClose={() => setShowAuditoriaModal(false)}
      />
    </div>
  );
};
