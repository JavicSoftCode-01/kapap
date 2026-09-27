import React from 'react';
import { UserX, Users, XCircle, CheckCircle2, Layers } from 'lucide-react';
import '../styles/components/TableSegmentedFilters.css';

export type FilterStatus = 'all' | 'active' | 'inactive' | 'assigned' | 'unassigned';

export interface TabStats {
  unassigned: number;
  assigned: number;
  inactive: number;
  active: number;
  total: number;
}

interface TableSegmentedFiltersProps {
  statusFilter: FilterStatus;
  setStatusFilter: (filter: FilterStatus) => void;
  tabStats: TabStats;
  hideAssigned?: boolean;
}

export const TableSegmentedFilters: React.FC<TableSegmentedFiltersProps> = ({
  statusFilter,
  setStatusFilter,
  tabStats,
  hideAssigned = false,
}) => {
  return (
    <div className="table-segmented-filters">
      {!hideAssigned && (
        <>
          <button 
            type="button"
            className={`table-filter-btn ${statusFilter === 'unassigned' ? 'table-filter-btn--active' : ''}`}
            onClick={() => setStatusFilter(statusFilter === 'unassigned' ? 'all' : 'unassigned')}
          >
            <UserX size={16} />
            <span>No Asignados</span>
            <span className="table-filter-badge">{tabStats.unassigned}</span>
          </button>
          <button 
            type="button"
            className={`table-filter-btn ${statusFilter === 'assigned' ? 'table-filter-btn--active' : ''}`}
            onClick={() => setStatusFilter(statusFilter === 'assigned' ? 'all' : 'assigned')}
          >
            <Users size={16} />
            <span>Asignados</span>
            <span className="table-filter-badge">{tabStats.assigned}</span>
          </button>
        </>
      )}
      <button 
        type="button"
        className={`table-filter-btn ${statusFilter === 'inactive' ? 'table-filter-btn--active' : ''}`}
        onClick={() => setStatusFilter(statusFilter === 'inactive' ? 'all' : 'inactive')}
      >
        <XCircle size={16} />
        <span>Inactivos</span>
        <span className="table-filter-badge">{tabStats.inactive}</span>
      </button>
      <button 
        type="button"
        className={`table-filter-btn ${statusFilter === 'active' ? 'table-filter-btn--active' : ''}`}
        onClick={() => setStatusFilter(statusFilter === 'active' ? 'all' : 'active')}
      >
        <CheckCircle2 size={16} />
        <span>Activos</span>
        <span className="table-filter-badge">{tabStats.active}</span>
      </button>
      <button 
        type="button"
        className={`table-filter-btn ${statusFilter === 'all' ? 'table-filter-btn--active' : ''}`}
        onClick={() => setStatusFilter('all')}
      >
        <Layers size={16} />
        <span>Total</span>
        <span className="table-filter-badge">{tabStats.total}</span>
      </button>
    </div>
  );
};
