import React, { useEffect, useState } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/Button';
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
  color = 'var(--color-primary)',
}: {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}) => (
  <div className="kpi-card">
    <span className="kpi-label">{label}</span>
    <span className="kpi-value" style={{ color }}>{value}</span>
    {sub && <span className="kpi-sub">{sub}</span>}
  </div>
);

export const Dashboard: React.FC = () => {
  const { user, logout } = useAuthStore();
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
    <div className="dashboard-page">
      {/* Header */}
      <header className="dashboard-header">
        <div>
          <h1 className="dashboard-title">KAPACK</h1>
          <p className="dashboard-subtitle">Panel de Control</p>
        </div>
        <div className="dashboard-user">
          <span>{user?.username} · <strong>{user?.rol}</strong></span>
          <Button variant="secondary" onClick={logout}>Cerrar Sesión</Button>
        </div>
      </header>

      {/* KPIs */}
      {isLoading ? (
        <p style={{ padding: '1rem' }}>Cargando métricas...</p>
      ) : resumen ? (
        <>
          <section className="kpi-grid">
            <KPICard
              label="Ingresos del Mes"
              value={`$${Number(resumen.ingresos_mes).toFixed(2)}`}
              sub="ventas + membresías"
              color="var(--color-primary)"
            />
            <KPICard
              label="Ventas Hoy"
              value={`$${Number(resumen.ingresos_hoy).toFixed(2)}`}
              sub={`${resumen.ventas_hoy_count} transacciones`}
              color="#22c55e"
            />
            <KPICard
              label="Membresías Activas"
              value={resumen.membresias_activas}
              color="#818cf8"
            />
            <KPICard
              label="Clientes"
              value={resumen.clientes}
              color="#38bdf8"
            />
            <KPICard
              label="Empleados"
              value={resumen.empleados}
              color="#f59e0b"
            />
            <KPICard
              label="Nómina Pendiente"
              value={`$${Number(resumen.nomina_pendiente).toFixed(2)}`}
              sub="por pagar"
              color="#f87171"
            />
          </section>

          {/* Stock bajo */}
          {resumen.stock_bajo.length > 0 && (
            <section className="dashboard-alert">
              <h3>⚠️ Productos con Stock Bajo</h3>
              <div className="stock-bajo-list">
                {resumen.stock_bajo.map((p) => (
                  <div key={p.id} className="stock-bajo-item">
                    <span>{p.nombre}</span>
                    <strong style={{ color: 'var(--color-error)' }}>{p.stock} uds.</strong>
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
