import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { Pagination } from '../components/Pagination';
import {
  TrendingUp,
  ShoppingCart,
  Users,
  UserCheck,
  DollarSign,
  ReceiptText,
  PlusCircle,
  Package,
  Wallet,
  ArrowUpRight,
  ShieldAlert,
  Clock,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { SEC_ROUTES } from '../utils/routeSecurity';
import '../styles/features/Dashboard.css';

interface ProductoAlerta {
  id: number;
  nombre: string;
  stock: number;
  stock_minimo: number;
  es_perecedero: boolean;
  alerta_stock?: boolean;
  alerta_caducidad?: boolean;
  dias_para_caducar?: number | null;
  fecha_proxima_caducidad?: string | null;
}

interface Resumen {
  clientes: number;
  membresias_activas: number;
  ingresos_mes: number;
  ingresos_hoy: number;
  ventas_hoy_count: number;
  empleados: number;
  nomina_pendiente: number;
  nomina_pagada_mes?: number;
  balance_operativo?: number;
  stock_bajo: { id: number; nombre: string; stock: number }[];
}

interface KPICardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  variant: 'primary' | 'cyan' | 'amber' | 'emerald' | 'purple' | 'rose';
  isCurrency?: boolean;
}

const KPICard: React.FC<KPICardProps> = ({
  label,
  value,
  sub,
  icon: Icon,
  variant,
  isCurrency = false,
}) => (
  <div className={`kpi-card kpi-card--${variant}`}>
    <div className="kpi-card-glow" />
    <div className="kpi-card-inner">
      <div className="kpi-card-header">
        <span className="kpi-label">{label}</span>
        <div className="kpi-icon-wrapper">
          <Icon size={20} />
        </div>
      </div>
      <div className="kpi-card-body">
        <span className="kpi-value">
          {isCurrency ? `$${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : Number(value || 0).toLocaleString()}
        </span>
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
  const [alertasInventario, setAlertasInventario] = useState<ProductoAlerta[]>([]);
  const [totalAlertasStock, setTotalAlertasStock] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [loadingStock, setLoadingStock] = useState<boolean>(false);

  // Cargar resumen de métricas principales
  useEffect(() => {
    const loadResumen = async () => {
      try {
        const resp = await fetchApi('/reportes/resumen');
        if (resp?.data) {
          setResumen(resp.data);
        }
      } catch (err: any) {
        showToast('No se pudo cargar el resumen de métricas', 'error');
      }
    };
    loadResumen();
  }, []);

  // Cargar inventario crítico paginado (20 registros por página directamente desde backend optimizado)
  const fetchStockPaginado = async (page: number) => {
    setLoadingStock(true);
    try {
      const resp = await fetchApi(`/notificaciones/alertas-stock?limit=20&page=${page}`);
      if (resp?.data) {
        setAlertasInventario(resp.data);
        setTotalAlertasStock(resp.total || 0);
      }
    } catch (err) {
      console.error('Error cargando alertas de stock paginadas:', err);
    } finally {
      setLoadingStock(false);
    }
  };

  useEffect(() => {
    fetchStockPaginado(currentPage);
  }, [currentPage]);

  return (
    <div className="dashboard-page">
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
        {(() => {
          const r = resumen || {
            ingresos_mes: 0,
            ingresos_hoy: 0,
            ventas_hoy_count: 0,
            membresias_activas: 0,
            clientes: 0,
            empleados: 0,
            nomina_pendiente: 0,
            nomina_pagada_mes: 0,
            balance_operativo: 0,
          };
          return (
            <div className="kpi-grid">
              {/* 1. Ingresos del Mes */}
              <KPICard
                label="Ingresos del Mes"
                value={r.ingresos_mes}
                isCurrency
                sub="Ventas totales & suscripciones"
                icon={TrendingUp}
                variant="primary"
              />

              {/* 2. Ventas Hoy */}
              <KPICard
                label="Ventas Hoy"
                value={r.ingresos_hoy}
                isCurrency
                sub={`${r.ventas_hoy_count} ${r.ventas_hoy_count === 1 ? 'transacción registrada' : 'transacciones registradas'}`}
                icon={ShoppingCart}
                variant="emerald"
              />

              {/* 3. Membresías Activas */}
              <KPICard
                label="Membresías Activas"
                value={r.membresias_activas}
                sub="Alumnos con acceso vigente"
                icon={Users}
                variant="cyan"
              />

              {/* 4. Total Clientes */}
              <KPICard
                label="Total Clientes / Alumnos"
                value={r.clientes}
                sub="Registrados en la base de datos"
                icon={Users}
                variant="purple"
              />

              {/* 5. Staff / Instructores */}
              <KPICard
                label="Staff / Empleados"
                value={r.empleados}
                sub="Personal e instructores activos"
                icon={UserCheck}
                variant="amber"
              />

              {/* 6. Nómina Pagada del Mes */}
              <KPICard
                label="Nómina Pagada (Mes)"
                value={r.nomina_pagada_mes || 0}
                isCurrency
                sub="Desembolsos realizados al staff"
                icon={Wallet}
                variant="cyan"
              />

              {/* 7. Nómina Pendiente */}
              <KPICard
                label="Nómina Pendiente"
                value={r.nomina_pendiente}
                isCurrency
                sub="Saldos adeudados por pagar"
                icon={DollarSign}
                variant="rose"
              />

              {/* 8. Balance Operativo Neto */}
              <KPICard
                label="Balance Operativo (Mes)"
                value={r.balance_operativo || 0}
                isCurrency
                sub="Ingresos Mes - Nómina Pagada"
                icon={ReceiptText}
                variant={Number(r.balance_operativo || 0) >= 0 ? 'emerald' : 'rose'}
              />
            </div>
          );
        })()}
      </section>

      {/* Quick Actions & Operational Grid */}
      <section className="dashboard-grid-two-cols">
        {/* Quick Actions Card */}
        <div className="dashboard-panel dashboard-panel--actions">
          <div className="panel-header">
            <div className="panel-header-title">
              <PlusCircle size={18} className="panel-header-icon" />
              <h4>Accesos Rápidos Operativos</h4>
            </div>
            <span className="panel-badge-info">Gestión Diaria</span>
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

          {/* Resumen operativo complementario para equilibrar altura del panel */}
          <div className="panel-operational-stats">
            <div className="op-stat-item">
              <span className="op-stat-label">Ventas Hoy</span>
              <span className="op-stat-value">{resumen?.ventas_hoy_count ?? 0}</span>
            </div>
            <div className="op-stat-divider" />
            <div className="op-stat-item">
              <span className="op-stat-label">Membresías Activas</span>
              <span className="op-stat-value">{resumen?.membresias_activas ?? 0}</span>
            </div>
            <div className="op-stat-divider" />
            <div className="op-stat-item">
              <span className="op-stat-label">Total Alumnos</span>
              <span className="op-stat-value">{Number(resumen?.clientes ?? 0).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Stock Alert / Inventory Health con Paginación de 20 en 20 */}
        <div className="dashboard-panel">
          <div className="panel-header">
            <div className="panel-header-title">
              <ShieldAlert size={18} className="panel-header-icon text-warning" />
              <h4>Estado de Inventario</h4>
            </div>
            {totalAlertasStock > 0 && (
              <span className="panel-badge-warning">{totalAlertasStock.toLocaleString()} alertas</span>
            )}
          </div>

          {loadingStock ? (
            <div className="panel-loading-state">
              <RefreshCw size={24} className="spin-animate" />
              <span>Consultando productos críticos...</span>
            </div>
          ) : alertasInventario.length > 0 ? (
            <div className="stock-alert-container">
              <div className="stock-bajo-list">
                {alertasInventario.map((p) => {
                  const esCaducidad = Boolean(p.alerta_caducidad);
                  const esStockCritico = Boolean(p.alerta_stock);
                  return (
                    <div key={p.id} className="stock-bajo-item">
                      <div className="stock-item-info">
                        <span className="stock-item-name">{p.nombre}</span>
                        <span className="stock-item-sub">
                          {esCaducidad && p.dias_para_caducar !== undefined && p.dias_para_caducar !== null
                            ? p.dias_para_caducar <= 0
                              ? '¡Producto caducado!'
                              : `Caduca en ${p.dias_para_caducar} días`
                            : `Mínimo: ${p.stock_minimo} uds`}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                        {esStockCritico && (
                          <span className="stock-badge-critical">
                            {p.stock} disponibles
                          </span>
                        )}
                        {esCaducidad && (
                          <span
                            className="stock-badge-critical"
                            style={{
                              background: 'rgba(245, 158, 11, 0.15)',
                              color: '#F59E0B',
                              borderColor: 'rgba(245, 158, 11, 0.3)',
                            }}
                          >
                            Por Caducar
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Paginador integrado de maximo 20 registros por pagina */}
              {totalAlertasStock > 20 && (
                <div className="stock-panel-pagination">
                  <Pagination
                    currentPage={currentPage}
                    totalItems={totalAlertasStock}
                    itemsPerPage={20}
                    onPageChange={(p) => setCurrentPage(p)}
                    itemLabel="alertas"
                  />
                </div>
              )}

              <button
                className="panel-view-all-btn"
                onClick={() => navigate(SEC_ROUTES.PRODUCTOS, { state: { filterStock: 'LOW_STOCK' } })}
              >
                <span>Gestionar Todo en Inventario & Kardex</span>
                <ArrowUpRight size={15} />
              </button>
            </div>
          ) : (
            <div className="panel-empty-state">
              <div className="empty-state-icon">
                <Package size={28} />
              </div>
              <p className="empty-state-title">Inventario en Nivel Óptimo</p>
              <span className="empty-state-desc">No hay productos con alertas de stock mínimo o caducidad actualmente.</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
