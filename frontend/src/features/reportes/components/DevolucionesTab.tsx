import React from 'react';
import { RotateCcw, Banknote, Layers } from 'lucide-react';
import { Table, type Column } from '../../../components/Table';
import { Pagination } from '../../../components/Pagination';
import { TableSpinnerLoader } from '../../../components/TableSpinnerLoader';
import type { DevolucionRow } from '../../../pages/Reportes';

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
      key: 'venta_id',
      header: 'Ticket Origen',
      width: '12%',
      render: (row) => <span className="ticket-badge">#{row.venta_id}</span>,
    },
    {
      key: 'cliente',
      header: 'Cliente',
      width: '22%',
      render: (row) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
            {row.venta?.cliente?.nombre || 'Consumidor Final'}
          </span>
          {row.venta?.cliente?.cedula && (
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              CI: {row.venta.cliente.cedula}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'metodo_pago',
      header: 'Desembolso',
      width: '18%',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {row.metodo_pago?.nombre || 'Efectivo'}
        </span>
      ),
    },
    {
      key: 'monto_reembolsado',
      header: 'Reembolsado',
      width: '16%',
      render: (row) => (
        <span className="amount-pill amount-pill--red">
          <Banknote size={15} />
          <span>-${(row.monto_reembolsado / 100).toFixed(2)}</span>
        </span>
      ),
    },
    {
      key: 'cajero',
      header: 'Cajero',
      width: '14%',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {row.venta?.caja?.usuario?.username || 'Caja Principal'}
        </span>
      ),
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha y Hora',
      width: '18%',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {formatDateTime(row.fecha_creacion || row.created_at)}
        </span>
      ),
    },
  ];

  return (
    <div className="kardex-table-card animate-fade-in">
      <div className="catalogos-card-header mb-sm">
        <div className="catalogos-card-title-group">
          <div className="cargo-title-icon-box">
            <RotateCcw size={18} />
          </div>
          <h2 className="catalogos-card-title">Auditoría de Reembolsos y Devoluciones</h2>
        </div>
        <div
          className="table-filter-btn"
          style={{
            cursor: 'default',
            background: 'rgba(244, 63, 94, 0.1)',
            borderColor: 'rgba(244, 63, 94, 0.35)',
            color: '#F43F5E',
          }}
        >
          <Layers size={14} />
          <span>Total</span>
          <span className="table-filter-badge" style={{ background: 'rgba(244, 63, 94, 0.2)', color: '#F43F5E' }}>
            {devTotal}
          </span>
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
            className="empleados-table"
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
