import React from 'react';
import { RefreshCw, DollarSign, RotateCcw } from 'lucide-react';
import { StatsScrollContainer } from '../../../components/StatsScrollContainer';

interface MetricasData {
  ganancia_neta: number;
  total_devuelto: number;
  ventas_sin_devolucion_count: number;
  ventas_con_devolucion_count: number;
  devoluciones_count: number;
}

interface ReportesHeaderBarProps {
  activeTab: 'ventas' | 'devoluciones';
  metricas: MetricasData | null;
  onRefresh: () => void;
  isLoading: boolean;
}

export const ReportesHeaderBar: React.FC<ReportesHeaderBarProps> = ({
  activeTab,
  metricas,
  onRefresh,
  isLoading,
}) => {
  const isVentas = activeTab === 'ventas';

  return (
    <div className="empleados-header-bar">
      <StatsScrollContainer>
        {isVentas ? (
          <>
            {/* Tarjeta 1: Ganancia Neta total (estilo estándar stat-pill) */}
            <div className="stat-pill">
              <div className="stat-pill-icon stat-pill-icon--primary">
                <DollarSign size={18} />
              </div>
              <div className="stat-pill-info">
                <span className="stat-pill-label">Ganancia Neta</span>
                <span className="stat-pill-value">
                  ${metricas ? metricas.ganancia_neta.toFixed(2) : '0.00'}
                </span>
              </div>
            </div>

            {/* Tarjeta 2: Ventas con devolución (si existen) */}
            {(metricas?.ventas_con_devolucion_count ?? 0) > 0 && (
              <div className="stat-pill">
                <div className="stat-pill-icon stat-pill-icon--amber">
                  <RotateCcw size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Con Devolución</span>
                  <span className="stat-pill-value" style={{ color: '#F59E0B' }}>
                    {metricas?.ventas_con_devolucion_count}
                  </span>
                </div>
              </div>
            )}
          </>
        ) : (
          /* Tarjeta única: Total Devuelto (estilo estándar stat-pill) */
          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--primary" style={{ background: 'rgba(244, 63, 94, 0.15)', color: '#F43F5E' }}>
              <RotateCcw size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Total Devuelto</span>
              <span className="stat-pill-value" style={{ color: '#F43F5E' }}>
                -${metricas ? metricas.total_devuelto.toFixed(2) : '0.00'}
              </span>
            </div>
          </div>
        )}
      </StatsScrollContainer>

      {/* Botón de acción estándar idéntico al de CatalogosRRHH */}
      <button
        type="button"
        className="btn-primary-action"
        onClick={onRefresh}
        disabled={isLoading}
        title="Actualizar datos del servidor"
      >
        <RefreshCw size={17} className={isLoading ? 'animate-spin' : ''} />
        <span>Actualizar Datos</span>
      </button>
    </div>
  );
};
