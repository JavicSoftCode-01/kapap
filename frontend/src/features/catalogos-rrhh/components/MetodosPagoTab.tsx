import React from 'react';
import { CreditCard, DollarSign, Building2, FileCheck, Users, Store, RotateCcw } from 'lucide-react';
import { Table, type Column } from '../../../components/Table';
import { Pagination } from '../../../components/Pagination';
import { ActionButtons } from '../../../components/ActionButtons';
import { Toggle } from '../../../components/Toggle';
import { TableSegmentedFilters } from '../../../components/TableSegmentedFilters';
import { TableSpinnerLoader } from '../../../components/TableSpinnerLoader';
import type { MetodoPagoItem } from '../../../pages/CatalogosRRHH';

interface MetodosPagoTabProps {
  metodos: MetodoPagoItem[];
  metodoTotalItems: number;
  metodoPage: number;
  setMetodoPage: (page: number) => void;
  isLoading: boolean;
  statusFilter: 'all' | 'active' | 'inactive' | 'assigned' | 'unassigned';
  setStatusFilter: (filter: 'all' | 'active' | 'inactive' | 'assigned' | 'unassigned') => void;
  tabStats: { total: number; active: number; inactive: number; assigned: number; unassigned: number };
  itemsPerPage: number;
  onRowClick: (metodo: MetodoPagoItem) => void;
  onEdit: (metodo: MetodoPagoItem) => void;
  onDelete: (metodo: MetodoPagoItem) => void;
  onToggleEstado: (metodo: MetodoPagoItem) => void;
  renderEmptyState: () => React.ReactNode;
}

export const getMetodoIcon = (nombre: string, size = 18) => {
  const u = nombre.toLowerCase();
  if (u.includes('efectivo') || u.includes('caja')) return <DollarSign size={size} />;
  if (u.includes('transferencia') || u.includes('banco') || u.includes('interbanc')) return <Building2 size={size} />;
  if (u.includes('cheque')) return <FileCheck size={size} />;
  return <CreditCard size={size} />;
};

export const MetodosPagoTab: React.FC<MetodosPagoTabProps> = ({
  metodos,
  metodoTotalItems,
  metodoPage,
  setMetodoPage,
  isLoading,
  statusFilter,
  setStatusFilter,
  tabStats,
  itemsPerPage,
  onRowClick,
  onEdit,
  onDelete,
  onToggleEstado,
  renderEmptyState,
}) => {
  const columns: Column<MetodoPagoItem>[] = [
    {
      key: 'nombre',
      header: 'Método de Pago',
      width: '22%',
      render: (row) => (
        <div className="cargo-name-wrapper">
          <div className="cargo-avatar-box">
            {getMetodoIcon(row.nombre, 18)}
          </div>
          <span className="cargo-title-text">{row.nombre.toUpperCase()}</span>
        </div>
      ),
    },
    {
      key: 'descripcion',
      header: 'Descripción',
      width: '35%',
      render: (row) => (
        <span className="cargo-desc-text">
          {row.descripcion || <span className="cargo-desc-empty">Sin descripción</span>}
        </span>
      ),
    },
    {
      key: 'ambito',
      header: 'Ámbito de Uso',
      width: '23%',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'nowrap' }}>
          {row.aplica_nomina && (
            <span className="pago-tarifa-badge" title="Disponible para pagos de personal" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
              <Users size={13} />
              <span>Nómina</span>
            </span>
          )}
          {row.aplica_pos && (
            <span className="pago-tarifa-badge" title="Disponible para cobros en ventas" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
              <Store size={13} />
              <span>POS</span>
            </span>
          )}
          {row.aplica_pos && row.permite_desembolso && (
            <span
              className="pago-tarifa-badge ambito-badge-devoluciones"
              style={{
                color: 'var(--color-success, #10b981)',
                borderColor: 'rgba(16, 185, 129, 0.35)',
                background: 'rgba(16, 185, 129, 0.08)',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
              title="Autorizado para devoluciones y desembolsos a clientes en el POS"
            >
              <RotateCcw size={12} />
              <span className="devoluciones-pill-text-full">Devoluciones</span>
              <span className="devoluciones-pill-text-short">Dev...</span>
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '5%',
      render: (row) => (
        <Toggle
          checked={row.estado !== false}
          onChange={() => onToggleEstado(row)}
          title={row.estado !== false ? 'Desactivar método de pago' : 'Activar método de pago'}
        />
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      width: '10%',
      align: 'right',
      render: (row) => (
        <ActionButtons
          onEdit={() => onEdit(row)}
          onDelete={() => onDelete(row)}
          editTitle="Editar método de pago"
          deleteTitle="Eliminar método de pago"
        />
      ),
    },
  ];

  return (
    <div className="kardex-table-card animate-fade-in">
      <div className="catalogos-card-header mb-sm">
        <div className="catalogos-card-title-group">
          <div className="cargo-title-icon-box">
            <CreditCard size={18} />
          </div>
          <h2 className="catalogos-card-title">Catálogo - Métodos de Pago (POS & Nómina)</h2>
        </div>
        {(tabStats.total > 0 || statusFilter !== 'all') && (
          <TableSegmentedFilters
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            tabStats={tabStats}
            hideAssigned
          />
        )}
      </div>

      {isLoading ? (
        <TableSpinnerLoader message="Cargando métodos de pago..." />
      ) : metodoTotalItems > 0 ? (
        <>
          <Table
            columns={columns}
            data={metodos}
            onRowClick={onRowClick}
            isLoading={isLoading}
            className="empleados-table"
          />
          <Pagination
            currentPage={metodoPage}
            totalItems={metodoTotalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setMetodoPage}
            itemLabel="métodos de pago"
          />
        </>
      ) : (
        renderEmptyState()
      )}
    </div>
  );
};
