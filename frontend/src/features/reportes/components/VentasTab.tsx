import React from 'react';
import { ShoppingBag, Layers, Banknote, RotateCcw, CheckCircle2, XCircle } from 'lucide-react';
import { Table, type Column } from '../../../components/Table';
import { Pagination } from '../../../components/Pagination';
import { TableSpinnerLoader } from '../../../components/TableSpinnerLoader';
import { formatCurrency } from '../../../utils/formatters';
import type { VentaRow } from '../../../pages/Reportes';
import type { ReportesEstadoFiltro, MetricasData } from './ReportesHeaderBar';
import '../../../styles/components/TableSegmentedFilters.css';

interface VentasTabProps {
  ventas: VentaRow[];
  /** Total real del servidor (para paginación) */
  paginationTotal: number;
  /** Total de registros mostrados en tabla */
  ventasTotal: number;
  ventasPage: number;
  setVentasPage: (page: number) => void;
  isLoading: boolean;
  itemsPerPage: number;
  onRowClick: (venta: VentaRow) => void;
  onPrintTicket: (venta: VentaRow) => void;
  formatDateTime: (dateStr?: string | null) => string;
  renderEmptyState: () => React.ReactNode;
  selectedFilter: ReportesEstadoFiltro;
  onSelectFilter: (filter: ReportesEstadoFiltro) => void;
  metricas: MetricasData | null;
}

export const VentasTab: React.FC<VentasTabProps> = ({
  ventas,
  paginationTotal,
  ventasTotal: _ventasTotal,
  ventasPage,
  setVentasPage,
  isLoading,
  itemsPerPage,
  onRowClick,
  onPrintTicket: _onPrintTicket,
  formatDateTime,
  renderEmptyState,
  selectedFilter,
  onSelectFilter,
  metricas,
}) => {
  const devTotalCount = metricas?.ventas_devolucion_total_count ?? 0;
  const devParcialCount = metricas?.ventas_devolucion_parcial_count ?? 0;
  const emitidasCount = metricas?.ventas_sin_devolucion_count ?? 0;
  const totalCount = metricas ? (emitidasCount + devParcialCount + devTotalCount) : paginationTotal;

  const columns: Column<VentaRow>[] = [
    {
      key: 'id',
      header: 'Ticket #',
      width: '11%',
      render: (row) => <span className="ticket-badge">#{row.id}</span>,
    },
    {
      key: 'estado_devolucion',
      header: 'Estado',
      width: '15%',
      render: (row) => {
        const totalOrig = row.total_original !== undefined
          ? Number(row.total_original)
          : Number(row.total);

        const totalReemb = row.total_reembolsado !== undefined
          ? Number(row.total_reembolsado)
          : ((row.devoluciones || []).reduce((acc, d) => acc + Number(d.monto_reembolsado || 0), 0) / 100);

        if (totalReemb === 0) {
          return (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                background: 'rgba(16, 185, 129, 0.15)',
                color: '#10b981',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                whiteSpace: 'nowrap',
              }}
            >
              EMITIDA
            </span>
          );
        }

        if (totalReemb > 0 && totalReemb < totalOrig) {
          return (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                background: 'rgba(245, 158, 11, 0.15)',
                color: '#f59e0b',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                whiteSpace: 'nowrap',
              }}
              title={`Reembolso parcial de -${formatCurrency(totalReemb)}`}
            >
              DEV. PARCIAL
            </span>
          );
        }

        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.72rem',
              fontWeight: 800,
              padding: '0.2rem 0.55rem',
              borderRadius: '6px',
              background: 'rgba(244, 63, 94, 0.15)',
              color: '#f43f5e',
              border: '1px solid rgba(244, 63, 94, 0.35)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              whiteSpace: 'nowrap',
            }}
            title="Devolución total del 100% de la venta"
          >
            DEV. TOTAL
          </span>
        );
      },
    },
    {
      key: 'cliente',
      header: 'Cliente',
      width: '20%',
      render: (row) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
            {row.cliente?.nombre || 'Consumidor Final'}
          </span>
          {row.cliente?.cedula && (
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              CI: {row.cliente.cedula}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'metodo_pago',
      header: 'Método de Pago',
      width: '18%',
      render: (row) => {
        const metodo = row.pagos?.[0]?.metodo_pago?.nombre;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
              {metodo || 'Efectivo / Caja'}
            </span>
            {row.pagos && row.pagos.length > 1 && (
              <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                +{row.pagos.length - 1}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'total',
      header: 'Total Cobrado',
      width: '18%',
      render: (row) => {
        const esParcial = row.estado_devolucion === 'PARCIAL';
        const displayTotal = row.total_neto !== undefined ? row.total_neto : Number(row.total);
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', alignItems: 'flex-start' }}>
            <span className={`amount-pill ${esParcial ? 'amount-pill--orange' : 'amount-pill--green'}`}>
              <Banknote size={15} />
              <span>{formatCurrency(displayTotal)}</span>
            </span>
            {esParcial && row.total_original !== undefined && (
              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                Orig: <span style={{ textDecoration: 'line-through' }}>{formatCurrency(row.total_original)}</span>
                {row.total_reembolsado ? ` (-${formatCurrency(row.total_reembolsado)})` : ''}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'cajero',
      header: 'Cajero',
      width: '12%',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {row.caja?.usuario?.username || 'Caja Principal'}
        </span>
      ),
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha y Hora',
      width: '16%',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {formatDateTime(row.fecha_creacion)}
        </span>
      ),
    },
  ];

  return (
    <div className="reportes-table-card animate-fade-in">
      <div className="reportes-card-header mb-sm">
        <div className="reportes-card-title-group">
          <div className="reportes-title-icon-box">
            <ShoppingBag size={18} />
          </div>
          <h2 className="reportes-card-title">Historial de Facturación (Ventas POS)</h2>
        </div>

        {/* Filtros segmentados estándar con fondo oscuro y badges circulares de color */}
        <div className="table-segmented-filters">
          <button
            type="button"
            className={`table-filter-btn ${
              selectedFilter === 'DEV_TOTAL' ? 'table-filter-btn--active-rose' : ''
            }`}
            onClick={() => onSelectFilter(selectedFilter === 'DEV_TOTAL' ? 'TODAS' : 'DEV_TOTAL')}
            title="Filtrar ventas con devolución total del 100%"
          >
            <XCircle size={15} />
            <span>Dev. Total</span>
            <span className="table-filter-badge table-filter-badge--rose">{devTotalCount}</span>
          </button>

          <button
            type="button"
            className={`table-filter-btn ${
              selectedFilter === 'DEV_PARCIAL' ? 'table-filter-btn--active-amber' : ''
            }`}
            onClick={() => onSelectFilter(selectedFilter === 'DEV_PARCIAL' ? 'TODAS' : 'DEV_PARCIAL')}
            title="Filtrar ventas con devolución parcial de ítems"
          >
            <RotateCcw size={15} />
            <span>Dev. Parcial</span>
            <span className="table-filter-badge table-filter-badge--amber">{devParcialCount}</span>
          </button>

          <button
            type="button"
            className={`table-filter-btn ${
              selectedFilter === 'EMITIDAS' ? 'table-filter-btn--active-emerald' : ''
            }`}
            onClick={() => onSelectFilter(selectedFilter === 'EMITIDAS' ? 'TODAS' : 'EMITIDAS')}
            title="Filtrar facturas emitidas vigentes (sin devoluciones)"
          >
            <CheckCircle2 size={15} />
            <span>Emitidas</span>
            <span className="table-filter-badge table-filter-badge--emerald">{emitidasCount}</span>
          </button>

          <button
            type="button"
            className={`table-filter-btn ${
              selectedFilter === 'TODAS' ? 'table-filter-btn--total-orange' : ''
            }`}
            onClick={() => onSelectFilter('TODAS')}
            title="Ver todas las ventas registradas"
          >
            <Layers size={15} />
            <span>Total</span>
            <span className="table-filter-badge table-filter-badge--total">{totalCount}</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <TableSpinnerLoader message="Consultando facturas y ventas..." />
      ) : paginationTotal > 0 ? (
        <>
          <Table<VentaRow>
            columns={columns}
            data={ventas}
            onRowClick={onRowClick}
            isLoading={isLoading}
            className="reportes-table"
          />
          <Pagination
            currentPage={ventasPage}
            totalItems={paginationTotal}
            itemsPerPage={itemsPerPage}
            onPageChange={setVentasPage}
            itemLabel="ventas"
          />
        </>
      ) : (
        renderEmptyState()
      )}
    </div>
  );
};
