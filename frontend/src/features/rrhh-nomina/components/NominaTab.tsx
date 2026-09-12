import React from 'react';
import { ReceiptText, Clock, AlertCircle, CheckCircle2, Layers, DollarSign } from 'lucide-react';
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
  onOpenAbono: (pago: PagoEmpleado) => void;
  onOpenComprobante: (pago: PagoEmpleado) => void;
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
  onOpenAbono,
  onOpenComprobante,
  renderEmptyState,
}) => {
  const nominaColumns: Column<PagoEmpleado>[] = [
    {
      key: 'periodo',
      header: 'Período & Esquema',
      width: '18%',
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
      width: '18%',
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
      key: 'monto_base',
      header: 'Base',
      width: '10%',
      render: (p) => <span className="cargo-desc-text">${Number(p.monto_base).toFixed(2)}</span>,
    },
    {
      key: 'bonos',
      header: 'Ajustes',
      width: '12%',
      render: (p) => {
        const b = Number(p.bonos || 0);
        const d = Number(p.deducciones || 0);
        const a = Number(p.saldo_anterior || 0);
        return (
          <div className="flex-col gap-xs fs-xs">
            {b > 0 && <span className="text-success fw-600">+{`$${b.toFixed(2)}`} (Bono)</span>}
            {d > 0 && <span className="text-error fw-600">-{`$${d.toFixed(2)}`} (Deduc)</span>}
            {a > 0 && <span className="text-warning fw-600">+{`$${a.toFixed(2)}`} (Deuda prev.)</span>}
            {b === 0 && d === 0 && a === 0 && <span className="text-dim">Sin ajustes</span>}
          </div>
        );
      },
    },
    {
      key: 'total',
      header: 'Total Neto',
      width: '11%',
      render: (p) => (
        <span className="fw-700 text-main fs-md">
          ${Number(p.total).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'monto_pagado',
      header: 'Pagado',
      width: '11%',
      render: (p) => (
        <span className="fw-700 text-success fs-md">
          ${Number(p.monto_pagado !== undefined && p.monto_pagado !== null ? p.monto_pagado : (p.estado === 'PAGADO' ? p.total : 0)).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'saldo_pendiente',
      header: 'Saldo Pendiente',
      width: '11%',
      render: (p) => {
        const sp = Number(p.saldo_pendiente !== undefined && p.saldo_pendiente !== null ? p.saldo_pendiente : (p.estado === 'PENDIENTE' ? p.total : 0));
        return sp > 0 ? (
          <span className="fw-700 text-error fs-md">
            ${sp.toFixed(2)}
          </span>
        ) : (
          <span className="text-dim fs-sm">$0.00</span>
        );
      },
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '10%',
      render: (p) => {
        let badgeClass = 'pay-type-badge--pendiente';
        if (p.estado === 'PAGADO') badgeClass = 'pay-type-badge--pagado';
        else if (p.estado === 'PARCIAL') badgeClass = 'pay-type-badge--parcial';

        return (
          <span className={`pay-type-badge ${badgeClass}`}>
            {p.estado}
          </span>
        );
      },
    },
    {
      key: 'acciones',
      header: 'Acciones',
      width: '9%',
      align: 'right',
      render: (p) => {
        const pend = Number(p.saldo_pendiente !== undefined && p.saldo_pendiente !== null ? p.saldo_pendiente : (p.estado === 'PENDIENTE' ? p.total : 0));
        return (
          <div className="flex-align-center gap-xs flex-justify-end">
            {pend > 0 && (
              <button
                className="btn-empleado-action action-btn-abono"
                onClick={() => onOpenAbono(p)}
                title="Abonar a saldo pendiente"
              >
                <DollarSign size={13} />
                <span>Abonar</span>
              </button>
            )}
            <button
              className="btn-card-action"
              onClick={() => onOpenComprobante(p)}
              title="Ver comprobante y desglose"
            >
              <ReceiptText size={18} />
            </button>
          </div>
        );
      },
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
