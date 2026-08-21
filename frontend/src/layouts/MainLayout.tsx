import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  Package,
  Truck,
  Tag,
  ReceiptText,
  UserCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { TopbarSearch } from '../components/TopbarSearch';
import { CajaStatusBadge } from '../components/CajaStatusBadge';
import { NotificationCenter } from './NotificationCenter';
import { TopbarUserMenu } from '../components/TopbarUserMenu';
import { SEC_ROUTES } from '../utils/routeSecurity';
import './MainLayout.css';

interface NavItem {
  path: string;
  label: string;
  desc: string;
  icon: React.ElementType;
  roles?: string[];
}

interface NavGroup {
  category?: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      {
        path: SEC_ROUTES.DASHBOARD,
        label: 'Dashboard',
        desc: 'Métricas, KPIs y estado operativo',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    category: 'VENTAS & ALUMNOS',
    items: [
      {
        path: SEC_ROUTES.POS,
        label: 'Punto de Venta (POS)',
        desc: 'Cobro de ventas y caja activa',
        icon: ReceiptText,
      },
      {
        path: SEC_ROUTES.CLIENTES,
        label: 'Clientes & Membresías',
        desc: 'Directorio, planes y asistencias',
        icon: Users,
      },
      {
        path: SEC_ROUTES.SERVICIOS,
        label: 'Servicios & Planes',
        desc: 'Disciplinas, cupos y horarios',
        icon: Dumbbell,
      },
    ],
  },
  {
    category: 'CATÁLOGO & LOGÍSTICA',
    items: [
      {
        path: SEC_ROUTES.PRODUCTOS,
        label: 'Inventario (Kardex)',
        desc: 'Stock, costos y movimientos',
        icon: Package,
      },
      {
        path: SEC_ROUTES.PROVEEDORES,
        label: 'Proveedores',
        desc: 'Contactos y abastecimiento',
        icon: Truck,
      },
      {
        path: SEC_ROUTES.MARCAS,
        label: 'Marcas',
        desc: 'Líneas y firmas comerciales',
        icon: Tag,
      },
    ],
  },
  {
    category: 'ADMINISTRACIÓN',
    items: [
      {
        path: SEC_ROUTES.EMPLEADOS,
        label: 'RR.HH. & Nómina',
        desc: 'Staff, horas trabajadas y pagos',
        icon: UserCheck,
        roles: ['ADMIN'],
      },
    ],
  },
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

import { useAuthStore } from '../store/authStore';

export const MainLayout: React.FC = () => {
  const location = useLocation();
  const { user } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);

  const currentRouteMeta = ROUTE_TITLES[location.pathname] || {
    title: 'KAPAP',
    subtitle: 'Sistema de Gestión y Punto de Venta',
  };

  return (
    <div className={`main-layout ${collapsed ? 'main-layout--collapsed' : ''}`}>
      {/* Sidebar Lateral */}
      <aside className={`main-sidebar ${collapsed ? 'main-sidebar--collapsed' : ''}`}>
        {/* Brand Header */}
        <div className="sidebar-brand-header">
          {!collapsed ? (
            <div className="sidebar-brand-title">
              <div className="sidebar-brand-logo-icon">
                <img
                  src="/favicon.svg"
                  alt="Kapap"
                  width={40}
                  height={40}
                />
              </div>
              <div className="sidebar-brand-text">
                <span className="sidebar-brand-name">KAPAP</span>
                <span className="sidebar-brand-badge">POS & ACADEMY</span>
              </div>
            </div>
          ) : (
            <div className="sidebar-brand-mini">
              <div className="sidebar-brand-logo-icon">
                <img
                  src="/favicon.svg"
                  alt="Kapap"
                  width={40}
                  height={40}
                />
              </div>
            </div>
          )}
          <button
            type="button"
            className="sidebar-toggle-btn"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>

        {/* Navegación Principal Categorizada */}
        <nav className="sidebar-nav-list">
          {NAV_GROUPS.map((group, gIdx) => {
            const visibleItems = group.items.filter(
              (item) => !item.roles || (user && item.roles.includes(user.rol))
            );

            if (visibleItems.length === 0) return null;

            return (
              <div key={gIdx} className="sidebar-nav-group">
                {group.category && !collapsed && (
                  <div className="sidebar-nav-category-header">
                    <span className="sidebar-nav-category-title">{group.category}</span>
                    <div className="sidebar-nav-category-line" />
                  </div>
                )}
                {group.category && collapsed && (
                  <div className="sidebar-nav-category-divider-collapsed" />
                )}
                <div className="sidebar-nav-group-items">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) =>
                          `sidebar-nav-link ${isActive ? 'sidebar-nav-link--active' : ''}`
                        }
                        title={collapsed ? `${item.label} — ${item.desc}` : undefined}
                      >
                        <Icon size={20} className="sidebar-nav-icon" />
                        {!collapsed && (
                          <div className="sidebar-nav-text-container">
                            <span className="sidebar-nav-label">{item.label}</span>
                            <span className="sidebar-nav-desc">{item.desc}</span>
                          </div>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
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

          {/* Buscador Interactivo Centrado */}
          <div className="topbar-center-section">
            <TopbarSearch />
          </div>

          <div className="topbar-actions">
            {/* Widget de Estado de Caja en Vivo */}
            <CajaStatusBadge />

            {/* Centro de Notificaciones */}
            <NotificationCenter />

            {/* Perfil de Usuario Superior con Menú Desplegable */}
            <TopbarUserMenu />
          </div>
        </header>

        {/* Contenedor con Scroll Independiente para el Contenido de la Página */}
        <div className="main-content-scroll-container">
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
    </div>
  );
};
