import React from 'react';
import { ShoppingBag, Layers, Banknote } from 'lucide-react';
import { Table, type Column } from '../../../components/Table';
import { Pagination } from '../../../components/Pagination';
import { TableSpinnerLoader } from '../../../components/TableSpinnerLoader';
import type { VentaRow } from '../../../pages/Reportes';

interface VentasTabProps {
  ventas: VentaRow[];
  /** Total real del servidor (para paginación) */
  paginationTotal: number;
  /** Total de registros mostrados en tabla (descontando devoluciones) */
  ventasTotal: number;
  ventasPage: number;
  setVentasPage: (page: number) => void;
  isLoading: boolean;
  itemsPerPage: number;
  onRowClick: (venta: VentaRow) => void;
  onPrintTicket: (venta: VentaRow) => void;
  formatDateTime: (dateStr?: string | null) => string;
  renderEmptyState: () => React.ReactNode;
}

export const VentasTab: React.FC<VentasTabProps> = ({
  ventas,
  paginationTotal,
  ventasTotal,
  ventasPage,
  setVentasPage,
  isLoading,
  itemsPerPage,
  onRowClick,
  onPrintTicket: _onPrintTicket,
  formatDateTime,
  renderEmptyState,
}) => {
  const columns: Column<VentaRow>[] = [
    {
      key: 'id',
      header: 'Ticket #',
      width: '12%',
      render: (row) => <span className="ticket-badge">#{row.id}</span>,
    },
    {
      key: 'cliente',
      header: 'Cliente',
      width: '22%',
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
      width: '16%',
      render: (row) => (
        <span className="amount-pill amount-pill--green">
          <Banknote size={15} />
          <span>${Number(row.total).toFixed(2)}</span>
        </span>
      ),
    },
    {
      key: 'cajero',
      header: 'Cajero',
      width: '14%',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {row.caja?.usuario?.username || 'Caja Principal'}
        </span>
      ),
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha y Hora',
      width: '18%',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {formatDateTime(row.fecha_creacion)}
        </span>
      ),
    },
  ];

  return (
    <div className="kardex-table-card animate-fade-in">
      <div className="catalogos-card-header mb-sm">
        <div className="catalogos-card-title-group">
          <div className="cargo-title-icon-box">
            <ShoppingBag size={18} />
          </div>
          <h2 className="catalogos-card-title">Historial de Facturación (Ventas POS)</h2>
        </div>
        <div className="table-filter-btn table-filter-btn--active" style={{ cursor: 'default' }}>
          <Layers size={14} />
          <span>Total</span>
          <span className="table-filter-badge">{ventasTotal}</span>
        </div>
      </div>

      {isLoading ? (
        <TableSpinnerLoader message="Consultando facturas y ventas..." />
      ) : ventasTotal > 0 ? (
        <>
          <Table<VentaRow>
            columns={columns}
            data={ventas}
            onRowClick={onRowClick}
            isLoading={isLoading}
            className="empleados-table"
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
