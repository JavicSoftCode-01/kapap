import React from 'react';
import { RotateCcw, Banknote, Layers } from 'lucide-react';
import { Table, type Column } from '../../../components/Table';
import { Pagination } from '../../../components/Pagination';
import { TableSpinnerLoader } from '../../../components/TableSpinnerLoader';
import { formatCurrency } from '../../../utils/formatters';
import type { DevolucionRow } from '../../../pages/Reportes';
import '../../../styles/components/TableSegmentedFilters.css';

interface DevolucionesTabProps {
  devoluciones: DevolucionRow[];
  devTotal: number;
  devPage: number;
  setDevPage: (page: number) => void;
  isLoading: boolean;
  itemsPerPage: number;
  onRowClick: (dev: DevolucionRow) => void;
  formatDateTime: (dateStr?: string | null) => string;
  renderEmptyState: () => React.ReactNode;
}

export const DevolucionesTab: React.FC<DevolucionesTabProps> = ({
  devoluciones,
  devTotal,
  devPage,
  setDevPage,
  isLoading,
  itemsPerPage,
  onRowClick,
  formatDateTime,
  renderEmptyState,
}) => {
  const columns: Column<DevolucionRow>[] = [
    {
      key: 'fecha_creacion',
      header: 'Fecha del Reembolso',
      width: '18%',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {formatDateTime(row.fecha_creacion || row.created_at)}
        </span>
      ),
    },
    {
      key: 'venta_id',
      header: 'Origen / Ref',
      width: '12%',
      render: (row) =>
        row.venta_id ? (
          <span className="ticket-badge">Ticket #{row.venta_id}</span>
        ) : (
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '0.15rem 0.45rem',
              borderRadius: '4px',
              background: 'rgba(56, 189, 248, 0.15)',
              color: '#38bdf8',
              border: '1px solid rgba(56, 189, 248, 0.3)',
            }}
          >
            Membresía #{row.membresia_id}
          </span>
        ),
    },
    {
      key: 'cliente',
      header: 'Cliente / Alumno',
      width: '18%',
      render: (row) => {
        const clienteNombre = row.venta?.cliente?.nombre || row.membresia?.cliente?.nombre || 'Consumidor Final';
        const clienteCedula = row.venta?.cliente?.cedula || row.membresia?.cliente?.cedula;
        return (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
              {clienteNombre}
            </span>
            {clienteCedula && (
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                CI: {clienteCedula}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'item',
      header: 'Concepto / Ítem Reembolsado',
      width: '20%',
      render: (row) => {
        const isMembresia = Boolean(row.membresia_id || row.membresia);
        const cant = row.cantidad_devuelta || 1;
        const nombre =
          row.membresia?.plan?.servicio?.nombre
            ? `${row.membresia.plan.servicio.nombre} (${row.membresia.plan.tipo_plan})`
            : row.detalle_venta?.producto?.nombre ||
              row.items_devueltos?.[0]?.detalle_venta?.producto?.nombre ||
              (row.venta?.membresia?.plan?.servicio?.nombre
                ? `${row.venta.membresia.plan.servicio.nombre} (${row.venta.membresia.plan.tipo_plan})`
                : 'Devolución de Caja');

        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 800,
                background: isMembresia ? 'rgba(168, 85, 247, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                color: isMembresia ? '#c084fc' : '#f8fafc',
                border: isMembresia ? '1px solid rgba(168, 85, 247, 0.3)' : 'none',
                padding: '0.15rem 0.35rem',
                borderRadius: '4px',
              }}
            >
              {isMembresia ? 'Plan' : `${cant}x`}
            </span>
            <span
              style={{
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#e2e8f0',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: '180px',
              }}
              title={`${nombre} - ${row.motivo || ''}`}
            >
              {nombre}
            </span>
          </div>
        );
      },
    },
    {
      key: 'monto_reembolsado',
      header: 'Monto Reembolsado',
      width: '14%',
      render: (row) => (
        <span className="amount-pill amount-pill--red">
          <Banknote size={15} />
          <span>-{formatCurrency(row.monto_reembolsado / 100)}</span>
        </span>
      ),
    },
    {
      key: 'metodo_pago',
      header: 'Método de Desembolso',
      width: '12%',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {row.metodo_pago?.nombre || 'Efectivo / Caja'}
        </span>
      ),
    },
    {
      key: 'cajero',
      header: 'Cajero',
      width: '10%',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {row.venta?.caja?.usuario?.username || 'Caja Principal'}
        </span>
      ),
    },
  ];

  return (
    <div className="reportes-table-card animate-fade-in">
      <div className="reportes-card-header mb-sm">
        <div className="reportes-card-title-group">
          <div className="reportes-title-icon-box">
            <RotateCcw size={18} />
          </div>
          <h2 className="reportes-card-title">Auditoría de Reembolsos y Devoluciones</h2>
        </div>
        <div className="table-segmented-filters">
          <div
            className="table-filter-btn table-filter-btn--total-orange"
            style={{ cursor: 'default' }}
            title="Total de devoluciones registradas"
          >
            <Layers size={15} />
            <span>Total</span>
            <span className="table-filter-badge table-filter-badge--total">{devTotal}</span>
          </div>
        </div>
      </div>

      {isLoading ? (
        <TableSpinnerLoader message="Consultando auditoría de devoluciones..." />
      ) : devTotal > 0 ? (
        <>
          <Table<DevolucionRow>
            columns={columns}
            data={devoluciones}
            onRowClick={onRowClick}
            isLoading={isLoading}
            className="reportes-table"
          />
          <Pagination
            currentPage={devPage}
            totalItems={devTotal}
            itemsPerPage={itemsPerPage}
            onPageChange={setDevPage}
            itemLabel="devoluciones"
          />
        </>
      ) : (
        renderEmptyState()
      )}
    </div>
  );
};
