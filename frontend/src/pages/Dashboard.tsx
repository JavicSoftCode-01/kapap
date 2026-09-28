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
  ReceiptText,
  Package,
  Wallet,
  ArrowUpRight,
  ShieldAlert,
  Clock,
  Sparkles,
  RefreshCw,
  Dumbbell,
  BarChart3,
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
  ingresos_academia_mes?: number;
  ingresos_tienda_mes?: number;
  ingresos_hoy: number;
  ventas_hoy_count: number;
  empleados: number;
  nomina_pendiente: number;
  nomina_pagada_mes?: number;
  balance_operativo?: number;
  stock_bajo: { id: number; nombre: string; stock: number }[];
  comparativa_mensual?: Array<{
    mes: string;
    academia: number;
    tienda: number;
    total: number;
  }>;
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
          {isCurrency
            ? `$${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : Number(value || 0).toLocaleString()}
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
  const [totalCaducidad, setTotalCaducidad] = useState<number>(0);
  const [totalStockBajo, setTotalStockBajo] = useState<number>(0);
  const [tabAlerta, setTabAlerta] = useState<'ALL' | 'CADUCIDAD' | 'STOCK'>('ALL');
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
  }, [showToast]);

  // Cargar inventario crítico paginado y segmentado (20 registros por página)
  const fetchStockPaginado = async (page: number, tipo: 'ALL' | 'CADUCIDAD' | 'STOCK') => {
    setLoadingStock(true);
    try {
      const resp = await fetchApi(`/notificaciones/alertas-stock?limit=20&page=${page}&tipo=${tipo}`);
      if (resp?.data) {
        setAlertasInventario(resp.data);
        setTotalAlertasStock(resp.total || 0);
        if (resp.total_caducidad !== undefined) setTotalCaducidad(resp.total_caducidad);
        if (resp.total_stock_bajo !== undefined) setTotalStockBajo(resp.total_stock_bajo);
      }
    } catch (err) {
      console.error('Error cargando alertas de stock paginadas:', err);
    } finally {
      setLoadingStock(false);
    }
  };

  useEffect(() => {
    fetchStockPaginado(currentPage, tabAlerta);
  }, [currentPage, tabAlerta]);

  const r = resumen || {
    clientes: 0,
    membresias_activas: 0,
    ingresos_mes: 0,
    ingresos_academia_mes: 0,
    ingresos_tienda_mes: 0,
    ingresos_hoy: 0,
    ventas_hoy_count: 0,
    empleados: 0,
    nomina_pendiente: 0,
    nomina_pagada_mes: 0,
    balance_operativo: 0,
    stock_bajo: [],
    comparativa_mensual: [],
  };

  return (
    <div className="dashboard-page">
      {/* Welcome Banner */}
      <section className="dashboard-hero-banner">
        <div className="hero-banner-content">
          <div className="hero-badge">
            <Sparkles size={14} />
            <span>Centro de Control Operativo</span>
          </div>
          <h2 className="hero-title">Panel Ejecutivo de la Academia</h2>
          <p className="hero-subtitle">
            Flujos financieros en tiempo real, rendimiento operativo, comparativa mensual y control de inventario.
          </p>
        </div>
        <div className="hero-quick-time">
          <Clock size={16} />
          <span>{new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </div>
      </section>

      {/* 1. Flujos Financieros Principales (4 Tarjetas Clave) */}
      <section className="dashboard-section">
        <div className="section-header-row">
          <h3 className="section-title">Flujos Financieros del Mes</h3>
          <span className="panel-badge-info" style={{ textTransform: 'capitalize' }}>
            {new Date().toLocaleDateString('es-EC', { month: 'long', year: 'numeric' })}
          </span>
        </div>
        <div className="kpi-grid">
          {/* Membresías Academia */}
          <KPICard
            label="Membresías Academia"
            value={r.ingresos_academia_mes ?? 0}
            isCurrency
            sub={`${r.membresias_activas} alumnos con acceso vigente`}
            icon={Dumbbell}
            variant="primary"
          />

          {/* Ventas Tienda / Retail */}
          <KPICard
            label="Ventas Tienda / Retail"
            value={r.ingresos_tienda_mes ?? 0}
            isCurrency
            sub="Ropa, accesorios y suplementos"
            icon={ShoppingCart}
            variant="emerald"
          />

          {/* Desembolsos de Nómina */}
          <KPICard
            label="Desembolsos Nómina"
            value={r.nomina_pagada_mes ?? 0}
            isCurrency
            sub={`Pendiente por pagar: $${Number(r.nomina_pendiente || 0).toFixed(2)}`}
            icon={Wallet}
            variant="amber"
          />

          {/* Margen Operativo Neto */}
          <KPICard
            label="Margen Operativo Neto"
            value={r.balance_operativo ?? 0}
            isCurrency
            sub="Total Ventas - Nómina Pagada"
            icon={ReceiptText}
            variant={Number(r.balance_operativo ?? 0) >= 0 ? 'emerald' : 'rose'}
          />
        </div>
      </section>

      {/* 2. Métricas Operativas Complementarias */}
      <section className="dashboard-section">
        <div className="section-header-row">
          <h3 className="section-title">Indicadores Operativos y de Personal</h3>
        </div>
        <div className="kpi-grid">
          <KPICard
            label="Ingresos Totales (Mes)"
            value={r.ingresos_mes}
            isCurrency
            sub="Ventas globales consolidadas"
            icon={TrendingUp}
            variant="cyan"
          />
          <KPICard
            label="Ventas Registradas Hoy"
            value={r.ingresos_hoy}
            isCurrency
            sub={`${r.ventas_hoy_count} ${r.ventas_hoy_count === 1 ? 'transacción registrada' : 'transacciones registradas'}`}
            icon={ShoppingCart}
            variant="emerald"
          />
          <KPICard
            label="Total Clientes / Alumnos"
            value={r.clientes}
            sub="Alumnos en base de datos"
            icon={Users}
            variant="purple"
          />
          <KPICard
            label="Personal / Instructores"
            value={r.empleados}
            sub="Staff laboral activo"
            icon={UserCheck}
            variant="amber"
          />
        </div>
      </section>

      {/* 3. Sección Analítica: Gráfico Comparativo & Panel de Inventario Segmentado */}
      <section className="dashboard-grid-two-cols">
        {/* Gráfico Comparativo Academia vs Tienda (Últimos 6 Meses) */}
        <div className="dashboard-panel chart-panel">
          <div className="panel-header">
            <div className="panel-header-title">
              <BarChart3 size={18} className="panel-header-icon" />
              <h4>Evolución Mensual: Academia vs Tienda</h4>
            </div>
            <div className="chart-header-legend">
              <div className="legend-item">
                <span className="legend-color-dot legend-color-dot--academia" />
                <span>Academia</span>
              </div>
              <div className="legend-item">
                <span className="legend-color-dot legend-color-dot--tienda" />
                <span>Tienda</span>
              </div>
            </div>
          </div>

          {/* Gráfico de Barras Responsivo CSS/SVG */}
          {(() => {
            const history = r.comparativa_mensual || [];
            const maxVal = Math.max(
              ...history.map((h) => Math.max(h.academia, h.tienda)),
              100
            );

            const totalAcademiaSemestre = history.reduce((acc, h) => acc + h.academia, 0);
            const totalTiendaSemestre = history.reduce((acc, h) => acc + h.tienda, 0);
            const totalGeneral = totalAcademiaSemestre + totalTiendaSemestre;
            const pctAcademia = totalGeneral > 0 ? Math.round((totalAcademiaSemestre / totalGeneral) * 100) : 50;

            return (
              <>
                <div className="dashboard-bars-chart">
                  {history.map((m, idx) => {
                    const hAcademia = Math.max(4, Math.round((m.academia / maxVal) * 100));
                    const hTienda = Math.max(4, Math.round((m.tienda / maxVal) * 100));
                    return (
                      <div key={idx} className="chart-bar-group">
                        <div className="chart-bars-pair">
                          <div
                            className="chart-bar chart-bar--academia"
                            style={{ height: `${hAcademia}%` }}
                            title={`Academia: $${m.academia.toFixed(2)}`}
                          />
                          <div
                            className="chart-bar chart-bar--tienda"
                            style={{ height: `${hTienda}%` }}
                            title={`Tienda: $${m.tienda.toFixed(2)}`}
                          />
                        </div>
                        <span className="chart-bar-label">{m.mes}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="chart-summary-footer">
                  <div className="chart-stat-chip">
                    <span style={{ color: '#FF6B00' }}>● {pctAcademia}% Academia</span>
                    <span style={{ color: '#10B981', marginLeft: '0.75rem' }}>● {100 - pctAcademia}% Tienda</span>
                  </div>
                  <span>Total Semestre: ${(totalGeneral).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </>
            );
          })()}
        </div>

        {/* Panel de Inventario Crítico con Segmentación Estricta (Caducidad vs Stock Bajo) */}
        <div className="dashboard-panel">
          <div className="panel-header">
            <div className="panel-header-title">
              <ShieldAlert size={18} className="panel-header-icon text-warning" />
              <h4>Alertas de Inventario</h4>
            </div>

            {/* Pestañas Segmentadas */}
            <div className="panel-tabs-segmented">
              <button
                type="button"
                className={`panel-tab-btn ${tabAlerta === 'ALL' ? 'active' : ''}`}
                onClick={() => {
                  setTabAlerta('ALL');
                  setCurrentPage(1);
                }}
              >
                <span>Todas</span>
                <span className="panel-tab-count">{totalAlertasStock}</span>
              </button>
              <button
                type="button"
                className={`panel-tab-btn ${tabAlerta === 'CADUCIDAD' ? 'active' : ''}`}
                onClick={() => {
                  setTabAlerta('CADUCIDAD');
                  setCurrentPage(1);
                }}
              >
                <span>Caducidad</span>
                <span className="panel-tab-count">{totalCaducidad}</span>
              </button>
              <button
                type="button"
                className={`panel-tab-btn ${tabAlerta === 'STOCK' ? 'active' : ''}`}
                onClick={() => {
                  setTabAlerta('STOCK');
                  setCurrentPage(1);
                }}
              >
                <span>Stock Bajo</span>
                <span className="panel-tab-count">{totalStockBajo}</span>
              </button>
            </div>
          </div>

          {loadingStock ? (
            <div className="panel-loading-state">
              <RefreshCw size={24} className="spin-animate" />
              <span>Consultando inventario segmentado...</span>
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
                            : `Stock Mínimo: ${p.stock_minimo} uds`}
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
                onClick={() =>
                  navigate(SEC_ROUTES.PRODUCTOS, {
                    state: { filterStock: tabAlerta === 'CADUCIDAD' ? 'CADUCIDAD' : 'LOW_STOCK' },
                  })
                }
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
              <p className="empty-state-title">
                {tabAlerta === 'CADUCIDAD'
                  ? 'Sin Alertas de Caducidad'
                  : tabAlerta === 'STOCK'
                  ? 'Nivel de Stock Óptimo'
                  : 'Inventario en Nivel Óptimo'}
              </p>
              <span className="empty-state-desc">
                {tabAlerta === 'CADUCIDAD'
                  ? 'No hay productos perecederos próximos a vencer en los siguientes días.'
                  : tabAlerta === 'STOCK'
                  ? 'Todos los productos cuentan con existencias superiores al stock mínimo.'
                  : 'No se registran alertas de stock mínimo ni de vencimiento en el catálogo.'}
              </span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
