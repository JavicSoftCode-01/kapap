import React from 'react';
import { Award, Banknote } from 'lucide-react';
import { Table, type Column } from '../../../components/Table';
import { Pagination } from '../../../components/Pagination';
import { ActionButtons } from '../../../components/ActionButtons';
import { Toggle } from '../../../components/Toggle';
import { TableSegmentedFilters } from '../../../components/TableSegmentedFilters';
import { TableSpinnerLoader } from '../../../components/TableSpinnerLoader';
import { PersonalAsignadoBadge } from '../../../components/PersonalAsignadoBadge';
import type { CargoItem } from '../../../components/CargoSelector';

interface DisciplinasTabProps {
  cargos: CargoItem[];
  cargoTotalItems: number;
  cargoPage: number;
  setCargoPage: (page: number) => void;
  isLoading: boolean;
  statusFilter: 'all' | 'active' | 'inactive' | 'assigned' | 'unassigned';
  setStatusFilter: (filter: 'all' | 'active' | 'inactive' | 'assigned' | 'unassigned') => void;
  tabStats: { total: number; active: number; inactive: number; assigned: number; unassigned: number };
  itemsPerPage: number;
  onRowClick: (cargo: CargoItem) => void;
  onEdit: (cargo: CargoItem) => void;
  onDelete: (cargo: CargoItem) => void;
  onToggleEstado: (cargo: CargoItem) => void;
  onOpenAsignados: (nombre: string, count: number) => void;
  onDisabledToggleClick: (nombre: string) => void;
  renderEmptyState: () => React.ReactNode;
}

export const DisciplinasTab: React.FC<DisciplinasTabProps> = ({
  cargos,
  cargoTotalItems,
  cargoPage,
  setCargoPage,
  isLoading,
  statusFilter,
  setStatusFilter,
  tabStats,
  itemsPerPage,
  onRowClick,
  onEdit,
  onDelete,
  onToggleEstado,
  onOpenAsignados,
  onDisabledToggleClick,
  renderEmptyState,
}) => {
  const columns: Column<CargoItem>[] = [
    {
      key: 'nombre',
      header: 'Disciplina / Cargo',
      width: '20%',
      render: (c) => (
        <div className="cargo-name-wrapper">
          <div className="cargo-avatar-box">
            {c.nombre.trim().charAt(0).toUpperCase()}
          </div>
          <span className="cargo-title-text">{c.nombre.toUpperCase()}</span>
        </div>
      ),
    },
    {
      key: 'descripcion',
      header: 'Descripción',
      width: '24%',
      render: (c) => (
        <span className="cargo-desc-text">
          {c.descripcion || <span className="cargo-desc-empty">Sin descripción</span>}
        </span>
      ),
    },
    {
      key: 'sueldo_base',
      header: 'Sueldo Base',
      width: '14%',
      render: (c) => (
        <span className="pago-tarifa-badge" title="Sueldo base mensual del cargo">
          <Banknote size={16} />
          <span>${((c.sueldo_base || 0) / 100).toFixed(2)}</span>
        </span>
      ),
    },
    {
      key: 'empleados_count',
      header: 'Personal Asignado',
      width: '15%',
      render: (c) => (
        <PersonalAsignadoBadge
          count={c.empleados_count || 0}
          onClick={() => onOpenAsignados(c.nombre, c.empleados_count || 0)}
          onEmptyClick={() => onOpenAsignados(c.nombre, 0)}
        />
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '7%',
      render: (c) => {
        const isLinked = (c.empleados_count || 0) > 0;
        const isBlocked = isLinked && c.estado !== false;
        return (
          <Toggle
            checked={c.estado !== false}
            disabled={isBlocked}
            onChange={() => onToggleEstado(c)}
            onDisabledClick={() => onDisabledToggleClick(c.nombre)}
            title={isBlocked ? 'No se puede desactivar porque tiene personal asignado' : undefined}
          />
        );
      },
    },
    {
      key: 'acciones',
      header: 'Acciones',
      width: '10%',
      align: 'right',
      render: (c) => (
        <ActionButtons
          onEdit={() => onEdit(c)}
          onDelete={() => onDelete(c)}
          disableDelete={(c.empleados_count || 0) > 0}
          editTitle="Editar disciplina o cargo"
          deleteTitle="Eliminar registro"
        />
      ),
    },
  ];

  return (
    <div className="kardex-table-card animate-fade-in">
      <div className="catalogos-card-header mb-sm">
        <div className="catalogos-card-title-group">
          <div className="cargo-title-icon-box">
            <Award size={18} />
          </div>
          <h2 className="catalogos-card-title">Catálogo - Disciplinas y Cargos</h2>
        </div>
        {(tabStats.total > 0 || statusFilter !== 'all') && (
          <TableSegmentedFilters
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            tabStats={tabStats}
          />
        )}
      </div>

      {isLoading ? (
        <TableSpinnerLoader message="Cargando disciplinas y cargos..." />
      ) : cargoTotalItems > 0 ? (
        <>
          <Table
            columns={columns}
            data={cargos}
            onRowClick={onRowClick}
            isLoading={isLoading}
            className="empleados-table"
          />
          <Pagination
            currentPage={cargoPage}
            totalItems={cargoTotalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setCargoPage}
            itemLabel="disciplinas y cargos"
          />
        </>
      ) : (
        renderEmptyState()
      )}
    </div>
  );
};
