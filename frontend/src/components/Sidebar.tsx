import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import './Sidebar.css';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  roles?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { path: '/',            label: 'Dashboard',   icon: '📊' },
  { path: '/clientes',    label: 'Clientes',     icon: '👥' },
  { path: '/servicios',   label: 'Servicios',    icon: '🥋' },
  { path: '/productos',   label: 'Inventario',   icon: '📦' },
  { path: '/proveedores', label: 'Proveedores',  icon: '🚚' },
  { path: '/marcas',      label: 'Marcas',       icon: '🏷️' },
  { path: '/pos',         label: 'POS / Caja',   icon: '🧾' },
  { path: '/empleados',   label: 'RR.HH. & Nómina', icon: '👔', roles: ['ADMIN'] },
  { path: '/parametros-rrhh', label: 'Parámetros RR.HH.', icon: '⚙️', roles: ['ADMIN'] },
];

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user?.rol ?? '')
  );

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
      <div className="sidebar-brand">
        {!collapsed && (
          <span className="sidebar-logo">
            <span className="sidebar-logo-k">K</span>APACK
          </span>
        )}
        <button
          className="sidebar-toggle"
          onClick={() => setCollapsed((c) => !c)}
          aria-label="Toggle sidebar"
        >
          {collapsed ? '→' : '←'}
        </button>
      </div>

      <nav className="sidebar-nav">
        {visibleItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `sidebar-item ${isActive ? 'sidebar-item--active' : ''}`
            }
          >
            <span className="sidebar-icon">{item.icon}</span>
            {!collapsed && <span className="sidebar-label">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        {!collapsed && (
          <div className="sidebar-user-info">
            <span className="sidebar-username">{user?.username}</span>
            <span className="sidebar-role">{user?.rol}</span>
          </div>
        )}
        <button className="sidebar-logout" onClick={handleLogout} title="Cerrar sesión">
          🚪
        </button>
      </div>
    </aside>
  );
};
