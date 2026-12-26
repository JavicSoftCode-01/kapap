import React from 'react';
import { ReceiptText, Clock, AlertCircle, CheckCircle2, Layers, FileText } from 'lucide-react';
import { Table, type Column } from '../../../components/Table';
import { Pagination } from '../../../components/Pagination';
import { TableSpinnerLoader } from '../../../components/TableSpinnerLoader';

export interface DetallePago {
  id?: number;
  pago_empleado_id?: number;
  tipo: 'INGRESO' | 'DEDUCCION' | string;
  concepto: string;
  monto: number | string;
  fecha_creacion?: string;
}

export interface AbonoPago {
  id?: number;
  pago_empleado_id?: number;
  monto: number | string;
  metodo_pago: string;
  referencia?: string | null;
  observacion?: string | null;
  fecha_pago: string;
}

export interface PagoEmpleado {
  id: number;
  empleado_id: number;
  periodo: string;
  tipo_periodo?: string;
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
  horas?: number | null;
  monto_base: number | string;
  bonos: number | string;
  deducciones: number | string;
  saldo_anterior?: number | string;
  total: number | string;
  monto_pagado?: number | string;
  saldo_pendiente?: number | string;
  estado: 'PENDIENTE' | 'PARCIAL' | 'PAGADO' | string;
  metodo_pago?: string | null;
  referencia_pago?: string | null;
  notas?: string | null;
  fecha_pago?: string | null;
  fecha_creacion: string;
  fecha_actualizacion?: string;
  empleado?: { id?: number; nombre: string; cargo: string; tipo_pago: string; cedula?: string; telefono?: string | null };
  detalles?: DetallePago[];
  abonos?: AbonoPago[];
}

interface NominaTabProps {
  pagosNomina: PagoEmpleado[];
  nominaPage: number;
  setNominaPage: (page: number) => void;
  isLoading: boolean;
  nominaFilter: 'all' | 'pendiente' | 'parcial' | 'pagado';
  setNominaFilter: (filter: 'all' | 'pendiente' | 'parcial' | 'pagado') => void;
  nominaStats: { total: number; pendiente: number; parcial: number; pagado: number };
  itemsPerPage: number;
  onOpenAbono?: (pago: PagoEmpleado) => void;
  onOpenComprobante: (pago: PagoEmpleado) => void;
  onOpenRolDePagos?: (pago: PagoEmpleado) => void;
  onRowClick?: (pago: PagoEmpleado) => void;
  renderEmptyState: () => React.ReactNode;
}

export const NominaTab: React.FC<NominaTabProps> = ({
  pagosNomina,
  nominaPage,
  setNominaPage,
  isLoading,
  nominaFilter,
  setNominaFilter,
  nominaStats,
  itemsPerPage,
  onOpenComprobante,
  onOpenRolDePagos,
  onRowClick,
  renderEmptyState,
}) => {
  const nominaColumns: Column<PagoEmpleado>[] = [
    {
      key: 'periodo',
      header: 'Período & Esquema',
      width: '16%',
      render: (p) => (
        <div className="flex-col gap-xs">
          <span className="cargo-name-text">{p.periodo}</span>
          <span className="text-dim fs-xs fw-500">
            {p.tipo_periodo ? p.tipo_periodo.replace('_', ' ') : 'MENSUAL'}
          </span>
        </div>
      ),
    },
    {
      key: 'empleado_id',
      header: 'Personal',
      width: '19%',
      render: (p) => (
        <div className="flex-col gap-xs">
          <span className="cargo-name-text text-uppercase">
            {p.empleado?.nombre || `Empleado #${p.empleado_id}`}
          </span>
          <span className="text-dim fs-xs text-uppercase">{p.empleado?.cargo || ''}</span>
        </div>
      ),
    },
    {
      key: 'metodo_pago',
      header: 'Método de Pago',
      width: '15%',
      render: (p) => {
        const metodo = p.metodo_pago || (p.abonos && p.abonos.length > 0 ? p.abonos[0].metodo_pago : null);
        return metodo ? (
          <span className="pay-method-badge" title={`Método: ${metodo}`}>
            <span>{metodo}</span>
          </span>
        ) : (
          <span className="text-dim fs-xs">No especificado</span>
        );
      },
    },
    {
      key: 'monto_base',
      header: 'Base',
      width: '10%',
      render: (p) => <span className="cargo-desc-text text-mono">${Number(p.monto_base).toFixed(2)}</span>,
    },
    {
      key: 'total',
      header: 'Total Neto',
      width: '12%',
      render: (p) => (
        <span className="fw-700 text-main fs-md text-mono">
          ${Number(p.total).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'monto_pagado',
      header: 'Pagado',
      width: '12%',
      render: (p) => (
        <span className="fw-700 text-success fs-md text-mono">
          ${Number(p.monto_pagado !== undefined && p.monto_pagado !== null ? p.monto_pagado : (p.estado === 'PAGADO' ? p.total : 0)).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'saldo_pendiente',
      header: 'Saldo Pendiente',
      width: '10%',
      render: (p) => {
        const sp = Number(p.saldo_pendiente !== undefined && p.saldo_pendiente !== null ? p.saldo_pendiente : (p.estado === 'PENDIENTE' ? p.total : 0));
        return sp > 0 ? (
          <span className="fw-700 text-error fs-md text-mono">
            ${sp.toFixed(2)}
          </span>
        ) : (
          <span className="text-dim fs-sm text-mono">$0.00</span>
        );
      },
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '10%',
      render: (p) => {
        const totalNum = Number(p.total) || 0;
        const pagadoNum = Number(p.monto_pagado !== undefined && p.monto_pagado !== null ? p.monto_pagado : (p.estado === 'PAGADO' ? p.total : 0));
        const saldoPendNum = Number(p.saldo_pendiente !== undefined && p.saldo_pendiente !== null ? p.saldo_pendiente : Math.max(0, totalNum - pagadoNum));
        const freq = String(p.empleado?.tipo_pago || (p.empleado as any)?.frecuencia_pago || p.tipo_periodo || '').toUpperCase();

        let label = p.estado;
        let colorClass = 'pay-status-text--pendiente';

        if (saldoPendNum <= 0 && pagadoNum > 0) {
          colorClass = 'pay-status-text--pagado';
          label = 'Pagado';
        } else if (pagadoNum > 0) {
          colorClass = 'pay-status-text--parcial';
          if (freq.includes('SEMAN')) {
            const cuotaSemanal = totalNum > 0 ? totalNum / 4 : 0;
            const cuotasPagadas = cuotaSemanal > 0 ? Math.round(pagadoNum / cuotaSemanal) : 1;
            label = `${Math.min(4, Math.max(1, cuotasPagadas))}/4 Pagado`;
          } else if (freq.includes('QUINCEN')) {
            const cuotaQuincenal = totalNum > 0 ? totalNum / 2 : 0;
            const cuotasPagadas = cuotaQuincenal > 0 ? Math.round(pagadoNum / cuotaQuincenal) : 1;
            label = `${Math.min(2, Math.max(1, cuotasPagadas))}/2 Pagado`;
          } else {
            label = 'Pago Parcial';
          }
        } else {
          colorClass = 'pay-status-text--pendiente';
          label = 'Pendiente';
        }

        return (
          <span className={`pay-status-text ${colorClass}`}>
            {label}
          </span>
        );
      },
    },
    {
      key: 'id',
      header: 'Acciones',
      width: '12%',
      render: (p) => (
        <div className="flex-row items-center gap-xs" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn-modal-action-link"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 8px',
              borderRadius: '6px',
              background: 'rgba(255, 107, 0, 0.12)',
              color: 'var(--color-primary)',
              border: '1px solid rgba(255, 107, 0, 0.25)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
            title="Ver / Imprimir Rol de Pagos oficial (A4) y compartir por WhatsApp"
            onClick={() => onOpenRolDePagos?.(p)}
          >
            <FileText size={14} />
            <span>Rol A4</span>
          </button>
        </div>
      ),
    },
  ];

  const startIndex = (nominaPage - 1) * itemsPerPage;
  const paginatedNomina = pagosNomina.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="kardex-table-card animate-fade-in">
      <div className="catalogos-card-header mb-sm">
        <div className="catalogos-card-title-group">
          <div className="cargo-title-icon-box">
            <ReceiptText size={18} />
          </div>
          <h2 className="catalogos-card-title">Historial de Pagos de Nómina</h2>
        </div>

        {(nominaStats.total > 0 || nominaFilter !== 'all') && (
          <div className="table-segmented-filters">
            <button
              type="button"
              className={`table-filter-btn ${nominaFilter === 'pendiente' ? 'table-filter-btn--active' : ''}`}
              onClick={() => setNominaFilter(nominaFilter === 'pendiente' ? 'all' : 'pendiente')}
            >
              <Clock size={15} />
              <span>Pendientes</span>
              <span className="table-filter-badge">{nominaStats.pendiente}</span>
            </button>
            <button
              type="button"
              className={`table-filter-btn ${nominaFilter === 'parcial' ? 'table-filter-btn--active' : ''}`}
              onClick={() => setNominaFilter(nominaFilter === 'parcial' ? 'all' : 'parcial')}
            >
              <AlertCircle size={15} />
              <span>Parciales</span>
              <span className="table-filter-badge">{nominaStats.parcial}</span>
            </button>
            <button
              type="button"
              className={`table-filter-btn ${nominaFilter === 'pagado' ? 'table-filter-btn--active' : ''}`}
              onClick={() => setNominaFilter(nominaFilter === 'pagado' ? 'all' : 'pagado')}
            >
              <CheckCircle2 size={15} />
              <span>Pagadas</span>
              <span className="table-filter-badge">{nominaStats.pagado}</span>
            </button>
            <button
              type="button"
              className={`table-filter-btn ${nominaFilter === 'all' ? 'table-filter-btn--active' : ''}`}
              onClick={() => setNominaFilter('all')}
            >
              <Layers size={15} />
              <span>Total</span>
              <span className="table-filter-badge">{nominaStats.total}</span>
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <TableSpinnerLoader message="Cargando historial de nómina y pagos..." />
      ) : pagosNomina.length > 0 ? (
        <>
          <Table
            data={paginatedNomina}
            columns={nominaColumns}
            onRowClick={onRowClick || onOpenComprobante}
            className="empleados-table"
          />
          <Pagination
            currentPage={nominaPage}
            totalItems={pagosNomina.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setNominaPage}
            itemLabel="pagos de nómina"
          />
        </>
      ) : (
        renderEmptyState()
      )}
    </div>
  );
};
