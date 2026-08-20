import React, { useState } from 'react';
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
  Search,
  ShieldCheck,
} from 'lucide-react';
import { NotificationCenter } from './NotificationCenter';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/ToastContext';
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

export const MainLayout: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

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

        {/* Sidebar Footer User Pill */}
        <div className="sidebar-user-section">
          {!collapsed ? (
            <div className="sidebar-user-pill">
              <div className="user-avatar-circle">
                {user?.username?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="user-details">
                <span className="user-name">@{user?.username}</span>
                <span className="user-role-badge">
                  <ShieldCheck size={12} />
                  {user?.rol}
                </span>
              </div>
              <button
                className="user-logout-btn"
                onClick={handleLogout}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button
              className="user-logout-mini"
              onClick={handleLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut size={18} />
            </button>
          )}
        </div>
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
            <div className="topbar-search-mock">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Buscar (Ctrl + K)..."
                className="topbar-search-input"
                readOnly
              />
            </div>

            <NotificationCenter />

            <div className="topbar-status-indicator">
              <span className="status-pulse-dot"></span>
              <span>En Línea</span>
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
    </div>
  );
};
