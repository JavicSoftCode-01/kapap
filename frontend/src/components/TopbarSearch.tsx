import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  ReceiptText,
  Users,
  Dumbbell,
  Package,
  Truck,
  Tag,
  UserCheck,
  PlusCircle,
  X,
  ArrowRight,
} from 'lucide-react';
import { SEC_ROUTES } from '../utils/routeSecurity';
import './TopbarSearch.css';

interface SearchOption {
  id: string;
  title: string;
  category: 'MÓDULO' | 'ACCIÓN RÁPIDA';
  path: string;
  icon: React.ElementType;
  description: string;
}

const SEARCH_OPTIONS: SearchOption[] = [
  {
    id: 'dashboard',
    title: 'Dashboard General',
    category: 'MÓDULO',
    path: SEC_ROUTES.DASHBOARD,
    icon: LayoutDashboard,
    description: 'KPIs, métricas operativas e ingresos en tiempo real',
  },
  {
    id: 'pos',
    title: 'Punto de Venta (POS)',
    category: 'MÓDULO',
    path: SEC_ROUTES.POS,
    icon: ReceiptText,
    description: 'Cobro de ventas, membresías y control de caja',
  },
  {
    id: 'clientes',
    title: 'Clientes & Membresías',
    category: 'MÓDULO',
    path: SEC_ROUTES.CLIENTES,
    icon: Users,
    description: 'Directorio de alumnos, estados de cuota y horarios',
  },
  {
    id: 'servicios',
    title: 'Servicios & Planes',
    category: 'MÓDULO',
    path: SEC_ROUTES.SERVICIOS,
    icon: Dumbbell,
    description: 'Disciplinas marciales (Krav Maga, BJJ), planes y cupos',
  },
  {
    id: 'productos',
    title: 'Inventario (Kardex)',
    category: 'MÓDULO',
    path: SEC_ROUTES.PRODUCTOS,
    icon: Package,
    description: 'Control de existencias, costos, PVP y auditoría de stock',
  },
  {
    id: 'proveedores',
    title: 'Proveedores',
    category: 'MÓDULO',
    path: SEC_ROUTES.PROVEEDORES,
    icon: Truck,
    description: 'Directorio de empresas aliadas y distribuidores',
  },
  {
    id: 'marcas',
    title: 'Marcas Comerciales',
    category: 'MÓDULO',
    path: SEC_ROUTES.MARCAS,
    icon: Tag,
    description: 'Catálogo de marcas de equipamiento y uniformes',
  },
  {
    id: 'empleados',
    title: 'RR.HH. & Nómina',
    category: 'MÓDULO',
    path: SEC_ROUTES.EMPLEADOS,
    icon: UserCheck,
    description: 'Staff de instructores, horas de clase y liquidaciones',
  },
  {
    id: 'action-pos-venta',
    title: 'Registrar Nueva Venta en Caja',
    category: 'ACCIÓN RÁPIDA',
    path: SEC_ROUTES.POS,
    icon: PlusCircle,
    description: 'Abrir terminal de cobro POS',
  },
  {
    id: 'action-nuevo-alumno',
    title: 'Inscribir Nuevo Alumno',
    category: 'ACCIÓN RÁPIDA',
    path: SEC_ROUTES.CLIENTES,
    icon: Users,
    description: 'Alta de ficha en directorio de alumnos',
  },
  {
    id: 'action-nuevo-producto',
    title: 'Ingresar Producto al Inventario',
    category: 'ACCIÓN RÁPIDA',
    path: SEC_ROUTES.PRODUCTOS,
    icon: Package,
    description: 'Registrar artículo con precio de compra y PVP',
  },
];

export const TopbarSearch: React.FC = () => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const filteredOptions = SEARCH_OPTIONS.filter((opt) => {
    if (!query.trim()) return true;
    const term = query.toLowerCase().trim();
    return (
      opt.title.toLowerCase().includes(term) ||
      opt.description.toLowerCase().includes(term) ||
      opt.category.toLowerCase().includes(term)
    );
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (path: string) => {
    setIsOpen(false);
    setQuery('');
    navigate(path);
  };

  return (
    <div className="topbar-search-container" ref={containerRef}>
      <div className={`topbar-search-input-wrapper ${isOpen ? 'topbar-search-input-wrapper--active' : ''}`}>
        <Search size={16} className="topbar-search-icon" />
        <input
          type="text"
          placeholder="Buscar módulo, alumno o producto..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          className="topbar-search-field"
        />
        {query && (
          <button
            className="topbar-search-clear-btn"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
            }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="topbar-search-dropdown">
          <div className="search-dropdown-header">
            <span>Resultados encontrados ({filteredOptions.length})</span>
          </div>

          <div className="search-dropdown-list">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const Icon = opt.icon;
                return (
                  <div
                    key={opt.id}
                    className="search-dropdown-item"
                    onClick={() => handleSelect(opt.path)}
                  >
                    <div className="search-item-icon-box">
                      <Icon size={16} />
                    </div>
                    <div className="search-item-info">
                      <div className="search-item-title-row">
                        <span className="search-item-title">{opt.title}</span>
                        <span className="search-item-badge">{opt.category}</span>
                      </div>
                      <span className="search-item-desc">{opt.description}</span>
                    </div>
                    <ArrowRight size={14} className="search-item-arrow" />
                  </div>
                );
              })
            ) : (
              <div className="search-dropdown-empty">
                <span>No se encontraron coincidencias para "{query}"</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
