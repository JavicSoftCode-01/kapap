import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { TopbarSearch } from '../components/TopbarSearch';
import { CajaStatusBadge } from '../components/CajaStatusBadge';
import { NotificationCenter } from './NotificationCenter';
import { TopbarUserMenu } from '../components/TopbarUserMenu';
import { NAV_GROUPS, ROUTE_TITLES } from '../utils';
import '../styles/layouts/MainLayout.css';

export const MainLayout: React.FC = () => {
  const location = useLocation();
  const { user } = useAuthStore();
  const currentRouteMeta = ROUTE_TITLES[location.pathname] || {
    title: 'KAPAP',
    subtitle: 'Sistema de Gestión y Punto de Venta',
  };

  return (
    <div className="main-layout">
      {/* Sidebar Lateral */}
      <aside className="main-sidebar">
        {/* Brand Header */}
        <div className="sidebar-brand-header">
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
                {group.category && (
                  <div className="sidebar-nav-category-header">
                    <span 
                      className="sidebar-nav-category-title" 
                      data-abbr={group.category.substring(0, 4)} 
                      data-full={group.category}
                    ></span>
                    <div className="sidebar-nav-category-line" />
                  </div>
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
                        title={`${item.label} — ${item.desc}`}
                      >
                        <Icon size={24} className="sidebar-nav-icon" />
                        <div className="sidebar-nav-text-container">
                          <span className="sidebar-nav-label">{item.label}</span>
                          <span className="sidebar-nav-desc">{item.desc}</span>
                        </div>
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
