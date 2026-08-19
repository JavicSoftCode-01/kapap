import React, { useEffect, useState } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { TrendingUp, ShoppingCart, Users, UserCheck, DollarSign, AlertTriangle } from 'lucide-react';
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

const KPICard = ({
  label,
  value,
  sub,
  icon: Icon,
  color = 'var(--color-primary)',
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  color?: string;
}) => (
  <div className="kpi-card">
    <div className="kpi-card-header">
      <span className="kpi-label">{label}</span>
      <div className="kpi-icon-wrapper" style={{ color, background: `${color}15` }}>
        <Icon size={18} />
      </div>
    </div>
    <span className="kpi-value" style={{ color }}>{value}</span>
    {sub && <span className="kpi-sub">{sub}</span>}
  </div>
);

export const Dashboard: React.FC = () => {
  const { showToast } = useToast();
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const resp = await fetchApi('/reportes/resumen');
        setResumen(resp.data);
      } catch (err: any) {
        showToast('No se pudo cargar el resumen', 'error');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="dashboard-page animate-fade-in">
      {/* KPIs Grid */}
      {isLoading ? (
        <div className="kpi-grid">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="kpi-card skeleton-loading" style={{ height: '120px' }}></div>
          ))}
        </div>
      ) : resumen ? (
        <>
          <section className="kpi-grid">
            <KPICard
              label="Ingresos del Mes"
              value={`$${Number(resumen.ingresos_mes).toFixed(2)}`}
              sub="Ventas y suscripciones"
              icon={TrendingUp}
              color="var(--color-primary)"
            />
            <KPICard
              label="Ventas Hoy"
              value={`$${Number(resumen.ingresos_hoy).toFixed(2)}`}
              sub={`${resumen.ventas_hoy_count} transacciones`}
              icon={ShoppingCart}
              color="#22c55e"
            />
            <KPICard
              label="Membresías Activas"
              value={resumen.membresias_activas}
              sub="Alumnos con acceso"
              icon={Users}
              color="#818cf8"
            />
            <KPICard
              label="Total Clientes"
              value={resumen.clientes}
              sub="Registrados en base"
              icon={Users}
              color="#38bdf8"
            />
            <KPICard
              label="Staff / Empleados"
              value={resumen.empleados}
              sub="Instructores activos"
              icon={UserCheck}
              color="#f59e0b"
            />
            <KPICard
              label="Nómina Pendiente"
              value={`$${Number(resumen.nomina_pendiente).toFixed(2)}`}
              sub="Liquidaciones por pagar"
              icon={DollarSign}
              color="#f87171"
            />
          </section>

          {/* Stock bajo Alert */}
          {resumen.stock_bajo.length > 0 && (
            <section className="dashboard-alert">
              <div className="dashboard-alert-header">
                <AlertTriangle size={18} className="alert-icon" />
                <h3>Alerta de Inventario: Productos con Stock Crítico</h3>
              </div>
              <div className="stock-bajo-list">
                {resumen.stock_bajo.map((p) => (
                  <div key={p.id} className="stock-bajo-item">
                    <span>{p.nombre}</span>
                    <strong className="badge badge-error">{p.stock} disponibles</strong>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      ) : null}
    </div>
  );
};
