import React from 'react';
import { Users, CheckCircle2, XCircle, Layers, Clock, DollarSign, Edit2, Trash2, Award, Copy } from 'lucide-react';
import { Table, type Column } from '../../../components/Table';
import { Pagination } from '../../../components/Pagination';
import { Toggle } from '../../../components/Toggle';
import { TableSpinnerLoader } from '../../../components/TableSpinnerLoader';
import { WhatsAppIcon } from '../../../components/WhatsAppIcon';
import { useToast } from '../../../components/ToastContext';
import { formatPhone } from '../../../utils/formatters';
import type { HorarioDia } from '../../../components/HorarioConfigurator';

export interface Empleado {
  id: number;
  nombre: string;
  cedula: string;
  telefono?: string | null;
  cargo: string;
  cargo_id?: number | null;
  cargo_descripcion?: string | null;
  tipo_pago?: string;
  frecuencia_pago?: string;
  salario_base: number | string;
  estado?: boolean;
  fecha_inicio_labores?: string;
  tipo_contrato?: string;
  duracion_meses?: number | null;
  fecha_vencimiento_contrato?: string | null;
  alerta_contrato?: {
    estado: 'INDEFINIDO' | 'ACTIVO' | 'POR_VENCER' | 'VENCIDO';
    dias_restantes: number | null;
    mensaje: string;
  };
  fecha_cese?: string | null;
  motivo_cese?: string | null;
  horario_laboral?: string | null;
  horarios?: HorarioDia[];
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  disciplinas_ids?: number[];
  disciplinas?: Array<{ id: number; nombre: string }>;
  clases_activas_count?: number;
  es_instructor?: boolean;
  _count?: {
    asistencias: number;
    pagos: number;
    clases_asignadas?: number;
  };
}

export const getPagoBadgeLabel = (tipoPago?: string | null): string => {
  if (!tipoPago) return 'Mensual';
  const clean = String(tipoPago).trim();
  const lower = clean.toLowerCase();
  if (lower.startsWith('seman') || lower.includes('semanal')) {
    return 'Semanal';
  }
  if (lower.startsWith('quincen') || lower.includes('quincenal')) {
    return 'Quincenal';
  }
  if (lower.startsWith('mensual') || lower.includes('mensual')) {
    return 'Mensual';
  }
  if (lower.includes('hora')) {
    return 'Por Hora';
  }
  const result = clean.replace(/^(pago\s+por\s+|pago\s+de\s+|pago\s+|por\s+)/i, '').trim();
  return result ? (result.charAt(0).toUpperCase() + result.slice(1)) : 'Mensual';
};

interface StaffTabProps {
  empleados: Empleado[];
  staffTotalItems: number;
  staffPage: number;
  setStaffPage: (page: number) => void;
  isLoading: boolean;
  staffStatusFilter: 'all' | 'active' | 'inactive' | 'assigned' | 'unassigned';
  setStaffStatusFilter: (filter: 'all' | 'active' | 'inactive' | 'assigned' | 'unassigned') => void;
  staffTabStats: {
    total: number;
    active: number;
    inactive: number;
    assigned?: number;
    unassigned?: number;
    disciplinas?: number;
    cargos?: number;
  };
  itemsPerPage: number;
  onRowClick: (emp: Empleado) => void;
  onToggleEstado: (emp: Empleado) => void;
  onOpenAsistencia: (emp: Empleado) => void;
  onOpenPago: (emp: Empleado) => void;
  onEdit: (emp: Empleado) => void;
  onDelete: (emp: Empleado) => void;
  renderEmptyState: () => React.ReactNode;
}

export const StaffTab: React.FC<StaffTabProps> = ({
  empleados,
  staffTotalItems,
  staffPage,
  setStaffPage,
  isLoading,
  staffStatusFilter,
  setStaffStatusFilter,
  staffTabStats,
  itemsPerPage,
  onRowClick,
  onToggleEstado,
  onOpenAsistencia,
  onOpenPago,
  onEdit,
  onDelete,
  renderEmptyState,
}) => {
  const toast = useToast();

  const handleCopyCedula = (e: React.MouseEvent, cedula: string, nombre: string) => {
    e.stopPropagation();
    if (!cedula) return;
    navigator.clipboard.writeText(cedula);
    toast.showToast(`Cédula de ${nombre} copiada al portapapeles`, 'info');
  };

  const staffColumns: Column<Empleado>[] = [
    {
      key: 'nombre',
      header: 'Personal',
      width: '25%',
      render: (e) => {
        const initials = e.nombre
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0])
          .join('')
          .toUpperCase();
        return (
          <div className="cargo-name-wrapper">
            <div className="cargo-avatar-box">{initials}</div>
            <div className="flex-col">
              <span className="cargo-name-text text-uppercase" title={e.nombre}>
                {e.nombre}
              </span>
              <button
                type="button"
                className="cargo-cedula-copy-btn"
                onClick={(ev) => handleCopyCedula(ev, e.cedula, e.nombre)}
                title="Copiar cédula al portapapeles"
              >
                <span>CI: {e.cedula}</span>
                <Copy size={13} className="cedula-copy-icon" />
              </button>
              {e.alerta_contrato && e.alerta_contrato.estado !== 'INDEFINIDO' && (
                <span
                  title={e.alerta_contrato.mensaje}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: '8px',
                    marginTop: '2px',
                    width: 'fit-content',
                    background: e.alerta_contrato.estado === 'VENCIDO'
                      ? 'rgba(239, 68, 68, 0.15)'
                      : e.alerta_contrato.estado === 'POR_VENCER'
                      ? 'rgba(245, 158, 11, 0.18)'
                      : 'rgba(56, 189, 248, 0.12)',
                    color: e.alerta_contrato.estado === 'VENCIDO'
                      ? '#ef4444'
                      : e.alerta_contrato.estado === 'POR_VENCER'
                      ? '#f59e0b'
                      : '#38bdf8',
                    border: `1px solid ${
                      e.alerta_contrato.estado === 'VENCIDO'
                        ? 'rgba(239, 68, 68, 0.35)'
                        : e.alerta_contrato.estado === 'POR_VENCER'
                        ? 'rgba(245, 158, 11, 0.35)'
                        : 'rgba(56, 189, 248, 0.25)'
                    }`,
                  }}
                >
                  <Clock size={11} />
                  <span>{e.alerta_contrato.mensaje}</span>
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'cargo',
      header: 'Cargo / Disciplinas',
      width: '21%',
      render: (e) => {
        const hasClasses = Boolean(e.es_instructor || (e.clases_activas_count && e.clases_activas_count > 0));
        const hasDisciplinas = Boolean(e.disciplinas && e.disciplinas.length > 0);
        return (
          <div className="flex-col gap-xs">
            <span className="cargo-desc-text text-uppercase" title={e.cargo}>
              {e.cargo}
            </span>
            {hasDisciplinas && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', marginTop: '2px' }}>
                {e.disciplinas!.map((d) => (
                  <span
                    key={d.id}
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      padding: '1px 5px',
                      borderRadius: '6px',
                      background: 'rgba(56, 189, 248, 0.12)',
                      color: 'var(--color-primary)',
                      border: '1px solid rgba(56, 189, 248, 0.25)',
                    }}
                  >
                    {d.nombre}
                  </span>
                ))}
              </div>
            )}
            {hasClasses && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  width: 'fit-content',
                  fontSize: '0.855rem',
                  fontWeight: 700,
                  padding: '1px 7px',
                  borderRadius: '10px',
                  background: 'rgba(255, 138, 51, 0.12)',
                  color: 'var(--color-primary)',
                  border: '1px solid rgba(255, 138, 51, 0.25)',
                }}
                title={`Dicta ${e.clases_activas_count} clase(s) en servicios`}
              >
                <Award size={16} />
                <span>({e.clases_activas_count || 0} clases)</span>
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'tipo_pago',
      header: 'Pago',
      width: '16%',
      align: 'center',
      render: (e) => (
        <span className="text-secondary fs-base fw-400">
          {getPagoBadgeLabel(e.frecuencia_pago || e.tipo_pago)}
        </span>
      ),
    },
    {
      key: 'telefono',
      header: 'WhatsApp',
      width: '14%',
      align: 'center',
      render: (e) => (
        <div className="flex-justify-center">
          {e.telefono ? (
            <a
              href={`https://wa.me/${e.telefono.replace('+', '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp-action"
              title={`Contactar vía WhatsApp (${formatPhone(e.telefono)})`}
              onClick={(ev) => ev.stopPropagation()}
            >
              <WhatsAppIcon size={16} />
            </a>
          ) : (
            <span className="text-dim">---</span>
          )}
        </div>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '10%',
      align: 'center',
      render: (e) => (
        <div className="flex-justify-center">
          <span style={{ display: 'inline-flex' }} onClick={(ev) => ev.stopPropagation()}>
            <Toggle
              checked={e.estado !== false}
              onChange={() => onToggleEstado(e)}
            />
          </span>
        </div>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      width: '14%',
      align: 'right',
      render: (e) => (
        <div className="flex-align-center flex-justify-end gap-xs" onClick={(ev) => ev.stopPropagation()}>
          <button
            className="btn-card-action"
            onClick={() => onOpenAsistencia(e)}
            title="Registrar asistencia y ver calendario"
          >
            <Clock size={18} />
          </button>
          <button
            className="btn-card-action"
            onClick={() => onOpenPago(e)}
            title="Pagar nómina"
          >
            <DollarSign size={18} />
          </button>
          <button
            className="btn-card-action"
            onClick={() => onEdit(e)}
            title="Editar empleado"
          >
            <Edit2 size={18} />
          </button>
          <button
            className="btn-card-action btn-card-action--delete"
            onClick={() => onDelete(e)}
            title="Eliminar empleado"
          >
            <Trash2 size={18} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="kardex-table-card animate-fade-in">
      <div className="catalogos-card-header mb-sm">
        <div className="catalogos-card-title-group">
          <div className="cargo-title-icon-box">
            <Users size={18} />
          </div>
          <h2 className="catalogos-card-title">Catálogo - Personal</h2>
        </div>

        {(staffTabStats.total > 0 || staffStatusFilter !== 'all') && (
          <div className="table-segmented-filters">
            <button
              type="button"
              className={`table-filter-btn ${staffStatusFilter === 'unassigned' ? 'table-filter-btn--active' : ''}`}
              onClick={() => {
                setStaffStatusFilter(staffStatusFilter === 'unassigned' ? 'all' : 'unassigned');
                setStaffPage(1);
              }}
              title="Instructores sin clases asignadas en catálogo de servicios"
            >
              <Clock size={16} />
              <span>Instr. No Asignados</span>
              <span className="table-filter-badge">{staffTabStats.unassigned ?? 0}</span>
            </button>
            <button
              type="button"
              className={`table-filter-btn ${staffStatusFilter === 'assigned' ? 'table-filter-btn--active' : ''}`}
              onClick={() => {
                setStaffStatusFilter(staffStatusFilter === 'assigned' ? 'all' : 'assigned');
                setStaffPage(1);
              }}
              title="Instructores con clases asignadas en catálogo de servicios"
            >
              <Award size={16} />
              <span>Instr. Asignados</span>
              <span className="table-filter-badge">{staffTabStats.assigned ?? 0}</span>
            </button>
            <button
              type="button"
              className={`table-filter-btn ${staffStatusFilter === 'inactive' ? 'table-filter-btn--active' : ''}`}
              onClick={() => {
                setStaffStatusFilter(staffStatusFilter === 'inactive' ? 'all' : 'inactive');
                setStaffPage(1);
              }}
            >
              <XCircle size={16} />
              <span>Inactivos</span>
              <span className="table-filter-badge">{staffTabStats.inactive}</span>
            </button>
            <button
              type="button"
              className={`table-filter-btn ${staffStatusFilter === 'active' ? 'table-filter-btn--active' : ''}`}
              onClick={() => {
                setStaffStatusFilter(staffStatusFilter === 'active' ? 'all' : 'active');
                setStaffPage(1);
              }}
            >
              <CheckCircle2 size={16} />
              <span>Activos</span>
              <span className="table-filter-badge">{staffTabStats.active}</span>
            </button>
            <button
              type="button"
              className={`table-filter-btn ${staffStatusFilter === 'all' ? 'table-filter-btn--active' : ''}`}
              onClick={() => {
                setStaffStatusFilter('all');
                setStaffPage(1);
              }}
            >
              <Layers size={16} />
              <span>Total</span>
              <span className="table-filter-badge">{staffTabStats.total}</span>
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <TableSpinnerLoader message="Cargando personal..." />
      ) : staffTotalItems > 0 ? (
        <>
          <Table
            columns={staffColumns}
            data={empleados}
            onRowClick={(row) => onRowClick(row)}
            className="empleados-table"
          />
          <Pagination
            currentPage={staffPage}
            totalItems={staffTotalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setStaffPage}
            itemLabel="empleados"
          />
        </>
      ) : (
        renderEmptyState()
      )}
    </div>
  );
};
