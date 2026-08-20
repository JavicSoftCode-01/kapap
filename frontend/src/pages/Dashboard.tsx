import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  TrendingUp,
  ShoppingCart,
  Users,
  UserCheck,
  DollarSign,
  AlertTriangle,
  ReceiptText,
  PlusCircle,
  Package,
  Wallet,
  ArrowUpRight,
  ShieldAlert,
  Clock,
  Sparkles,
} from 'lucide-react';
import { SEC_ROUTES } from '../utils/routeSecurity';
import './Dashboard.css';

interface Resumen {
  clientes: number;
  membresias_activas: number;
  ingresos_mes: number;
  ingresos_hoy: number;
  ventas_hoy_count: number;
  empleados: number;
  nomina_pendiente: number;
  stock_bajo: { id: number; nombre: string; stock: number }[];
}

interface KPICardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  accentColor: string;
  bgGradient: string;
  isCurrency?: boolean;
}

const KPICard: React.FC<KPICardProps> = ({
  label,
  value,
  sub,
  icon: Icon,
  accentColor,
  bgGradient,
}) => (
  <div className="kpi-card" style={{ '--kpi-accent': accentColor } as React.CSSProperties}>
    <div className="kpi-card-glow" style={{ background: bgGradient }}></div>
    <div className="kpi-card-inner">
      <div className="kpi-card-header">
        <span className="kpi-label">{label}</span>
        <div className="kpi-icon-wrapper" style={{ color: accentColor, background: `${accentColor}18` }}>
          <Icon size={20} />
        </div>
      </div>
      <div className="kpi-card-body">
        <span className="kpi-value">{value}</span>
        {sub && (
          <div className="kpi-sub-row">
            <span className="kpi-sub">{sub}</span>
          </div>
        )}
      </div>
    </div>
  </div>
);

export const Dashboard: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const resp = await fetchApi('/reportes/resumen');
        setResumen(resp.data);
      } catch (err: any) {
        showToast('No se pudo cargar el resumen de métricas', 'error');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="dashboard-page animate-fade-in">
      {/* Welcome Banner */}
      <section className="dashboard-hero-banner">
        <div className="hero-banner-content">
          <div className="hero-badge">
            <Sparkles size={14} />
            <span>Centro de Control Operativo</span>
          </div>
          <h2 className="hero-title">Estado General de la Academia</h2>
          <p className="hero-subtitle">
            Monitoreo en tiempo real de ingresos, ventas del día, alumnos activos y flujo de nómina.
          </p>
        </div>
        <div className="hero-quick-time">
          <Clock size={16} />
          <span>{new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </div>
      </section>

      {/* Main KPIs Section */}
      <section className="dashboard-section">
        <div className="section-header-row">
          <h3 className="section-title">Indicadores Clave de Rendimiento</h3>
        </div>

        {isLoading ? (
          <div className="kpi-grid">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="kpi-card skeleton-loading" style={{ minHeight: '140px' }}></div>
            ))}
          </div>
        ) : resumen ? (
          <div className="kpi-grid">
            {/* 1. Ingresos del Mes */}
            <KPICard
              label="Ingresos del Mes"
              value={`$${Number(resumen.ingresos_mes || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              sub="Ventas totales & suscripciones"
              icon={TrendingUp}
              accentColor="#FF6B00"
              bgGradient="radial-gradient(circle at 100% 0%, rgba(255, 107, 0, 0.25) 0%, transparent 60%)"
            />

            {/* 2. Ventas Hoy */}
            <KPICard
              label="Ventas Hoy"
              value={`$${Number(resumen.ingresos_hoy || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              sub={`${resumen.ventas_hoy_count} ${resumen.ventas_hoy_count === 1 ? 'transacción registrada' : 'transacciones registradas'}`}
              icon={ShoppingCart}
              accentColor="#10B981"
              bgGradient="radial-gradient(circle at 100% 0%, rgba(16, 185, 129, 0.25) 0%, transparent 60%)"
            />

            {/* 3. Membresías Activas */}
            <KPICard
              label="Membresías Activas"
              value={resumen.membresias_activas}
              sub="Alumnos con acceso vigente"
              icon={Users}
              accentColor="#38BDF8"
              bgGradient="radial-gradient(circle at 100% 0%, rgba(56, 189, 248, 0.25) 0%, transparent 60%)"
            />

            {/* 4. Total Clientes */}
            <KPICard
              label="Total Clientes / Alumnos"
              value={resumen.clientes}
              sub="Registrados en la base de datos"
              icon={Users}
              accentColor="#818CF8"
              bgGradient="radial-gradient(circle at 100% 0%, rgba(129, 140, 248, 0.2) 0%, transparent 60%)"
            />

            {/* 5. Staff / Instructores */}
            <KPICard
              label="Staff / Empleados"
              value={resumen.empleados}
              sub="Personal e instructores activos"
              icon={UserCheck}
              accentColor="#F59E0B"
              bgGradient="radial-gradient(circle at 100% 0%, rgba(245, 158, 11, 0.2) 0%, transparent 60%)"
            />

            {/* 6. Nómina Pendiente */}
            <KPICard
              label="Nómina Pendiente"
              value={`$${Number(resumen.nomina_pendiente || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              sub="Liquidaciones por pagar este mes"
              icon={DollarSign}
              accentColor="#F43F5E"
              bgGradient="radial-gradient(circle at 100% 0%, rgba(244, 63, 94, 0.2) 0%, transparent 60%)"
            />
          </div>
        ) : null}
      </section>

      {/* Quick Actions & Operational Grid */}
      <section className="dashboard-grid-two-cols">
        {/* Quick Actions Card */}
        <div className="dashboard-panel">
          <div className="panel-header">
            <div className="panel-header-title">
              <PlusCircle size={18} className="panel-header-icon" />
              <h4>Accesos Rápidos Operativos</h4>
            </div>
          </div>
          <div className="quick-actions-grid">
            <button
              className="quick-action-btn quick-action-btn--primary"
              onClick={() => navigate(SEC_ROUTES.POS)}
            >
              <div className="action-icon-circle">
                <ReceiptText size={20} />
              </div>
              <div className="action-text">
                <span className="action-title">Nueva Venta POS</span>
                <span className="action-desc">Cobrar productos o membresías</span>
              </div>
              <ArrowUpRight size={16} className="action-arrow" />
            </button>

            <button
              className="quick-action-btn"
              onClick={() => navigate(SEC_ROUTES.CLIENTES)}
            >
              <div className="action-icon-circle">
                <Users size={20} />
              </div>
              <div className="action-text">
                <span className="action-title">Directorio de Alumnos</span>
                <span className="action-desc">Membresías y asistencias</span>
              </div>
              <ArrowUpRight size={16} className="action-arrow" />
            </button>

            <button
              className="quick-action-btn"
              onClick={() => navigate(SEC_ROUTES.PRODUCTOS)}
            >
              <div className="action-icon-circle">
                <Package size={20} />
              </div>
              <div className="action-text">
                <span className="action-title">Inventario & Kardex</span>
                <span className="action-desc">Entradas, salidas y stock</span>
              </div>
              <ArrowUpRight size={16} className="action-arrow" />
            </button>

            <button
              className="quick-action-btn"
              onClick={() => navigate(SEC_ROUTES.POS)}
            >
              <div className="action-icon-circle">
                <Wallet size={20} />
              </div>
              <div className="action-text">
                <span className="action-title">Control de Caja</span>
                <span className="action-desc">Apertura, arqueo y cierre</span>
              </div>
              <ArrowUpRight size={16} className="action-arrow" />
            </button>
          </div>
        </div>

        {/* Stock Alert / Inventory Health */}
        <div className="dashboard-panel">
          <div className="panel-header">
            <div className="panel-header-title">
              <ShieldAlert size={18} className="panel-header-icon text-warning" />
              <h4>Estado de Inventario</h4>
            </div>
            {resumen && resumen.stock_bajo.length > 0 && (
              <span className="panel-badge-warning">{resumen.stock_bajo.length} alertas</span>
            )}
          </div>

          {resumen && resumen.stock_bajo.length > 0 ? (
            <div className="stock-alert-container">
              <div className="stock-bajo-list">
                {resumen.stock_bajo.map((p) => (
                  <div key={p.id} className="stock-bajo-item">
                    <div className="stock-item-info">
                      <span className="stock-item-name">{p.nombre}</span>
                      <span className="stock-item-sub">Stock crítico</span>
                    </div>
                    <span className="stock-badge-critical">{p.stock} disponibles</span>
                  </div>
                ))}
              </div>
              <button
                className="panel-view-all-btn"
                onClick={() => navigate(SEC_ROUTES.PRODUCTOS)}
              >
                <span>Reabastecer en Inventario</span>
                <ArrowUpRight size={15} />
              </button>
            </div>
          ) : (
            <div className="panel-empty-state">
              <div className="empty-state-icon">
                <Package size={28} />
              </div>
              <p className="empty-state-title">Inventario en Nivel Óptimo</p>
              <span className="empty-state-desc">No hay productos con alertas de stock mínimo actualmente.</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
