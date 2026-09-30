import React from 'react';
import { RefreshCw, DollarSign, RotateCcw } from 'lucide-react';
import { StatsScrollContainer } from '../../../components/StatsScrollContainer';
import { formatCurrency } from '../../../utils/formatters';

export type ReportesEstadoFiltro = 'DEV_TOTAL' | 'DEV_PARCIAL' | 'EMITIDAS' | 'TODAS' | 'CON_DEVOLUCION';

export interface MetricasData {
  ganancia_neta: number;
  total_devuelto: number;
  ventas_sin_devolucion_count: number;
  ventas_con_devolucion_count: number;
  ventas_devolucion_parcial_count?: number;
  ventas_devolucion_total_count?: number;
  devoluciones_count: number;
}

interface ReportesHeaderBarProps {
  activeTab: 'ventas' | 'devoluciones';
  metricas: MetricasData | null;
  onRefresh: () => void;
  isLoading: boolean;
  selectedFilter?: ReportesEstadoFiltro;
  onSelectFilter?: (filter: ReportesEstadoFiltro) => void;
}

export const ReportesHeaderBar: React.FC<ReportesHeaderBarProps> = ({
  activeTab,
  metricas,
  onRefresh,
  isLoading,
  selectedFilter = 'TODAS',
  onSelectFilter,
}) => {
  const isVentas = activeTab === 'ventas';
  const isDevolucionActive = selectedFilter === 'CON_DEVOLUCION' || selectedFilter === 'DEV_TOTAL' || selectedFilter === 'DEV_PARCIAL';

  return (
    <div className="reportes-header-bar">
      <StatsScrollContainer>
        {isVentas ? (
          <>
            {/* Tarjeta 1: Ganancia Neta total (estilo estándar stat-pill con acción de filtro) */}
            <div
              className={`stat-pill stat-pill--clickable ${selectedFilter === 'TODAS' ? 'stat-pill--active' : ''}`}
              onClick={() => onSelectFilter?.('TODAS')}
              title="Click para ver todas las ventas (Ganancia Neta Total)"
              role="button"
              tabIndex={0}
            >
              <div className="stat-pill-icon stat-pill-icon--primary">
                <DollarSign size={18} />
              </div>
              <div className="stat-pill-info">
                <span className="stat-pill-label">Ganancia Neta</span>
                <span className="stat-pill-value">
                  {formatCurrency(metricas ? metricas.ganancia_neta : 0)}
                </span>
              </div>
            </div>

            {/* Tarjeta 2: Ventas con devolución (si existen, funciona como filtro directo) */}
            {(metricas?.ventas_con_devolucion_count ?? 0) > 0 && (
              <div
                className={`stat-pill stat-pill--clickable ${isDevolucionActive ? 'stat-pill--active-amber' : ''}`}
                onClick={() => onSelectFilter?.(isDevolucionActive ? 'TODAS' : 'CON_DEVOLUCION')}
                title="Click para filtrar ventas que registran devoluciones"
                role="button"
                tabIndex={0}
              >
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
                -{formatCurrency(metricas ? metricas.total_devuelto : 0)}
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
