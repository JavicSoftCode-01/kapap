import React from 'react';
import { Shield, ShieldCheck, Clock, Layers, Phone } from 'lucide-react';
import { Table, type Column } from '../../../components/Table';
import { Pagination } from '../../../components/Pagination';
import { ActionButtons } from '../../../components/ActionButtons';
import { RoleSelector } from '../../../components/RoleSelector';
import { TableSpinnerLoader } from '../../../components/TableSpinnerLoader';
import { formatPhone, formatDateTime } from '../../../utils/formatters';

export interface UsuarioSistema {
  id: number;
  username: string;
  rol: string;
  telefono?: string | null;
  fecha_creacion: string;
}

interface RolesTabProps {
  usuarios: UsuarioSistema[];
  rolesPage: number;
  setRolesPage: (page: number) => void;
  isLoading: boolean;
  rolesFilter: 'all' | 'activo' | 'pendiente';
  setRolesFilter: (filter: 'all' | 'activo' | 'pendiente') => void;
  rolesStats: { total: number; activo: number; pendiente: number };
  itemsPerPage: number;
  onRowClick?: (user: UsuarioSistema) => void;
  onUpdateRole: (userId: number, newRole: string) => void;
  onEditUser: (user: UsuarioSistema) => void;
  onDeleteUser: (user: UsuarioSistema) => void;
  renderEmptyState: () => React.ReactNode;
}

export const RolesTab: React.FC<RolesTabProps> = ({
  usuarios,
  rolesPage,
  setRolesPage,
  isLoading,
  rolesFilter,
  setRolesFilter,
  rolesStats,
  itemsPerPage,
  onRowClick,
  onUpdateRole,
  onEditUser,
  onDeleteUser,
  renderEmptyState,
}) => {
  const usuariosColumns: Column<UsuarioSistema>[] = [
    {
      key: 'username',
      header: 'Usuario',
      width: '20%',
      render: (u) => <span className="cargo-name-text">@{u.username}</span>,
    },
    {
      key: 'telefono',
      header: 'Teléfono',
      width: '20%',
      render: (u) => (
        <span className="text-mono fs-md">
          {u.telefono ? (
            <a
              href={`https://wa.me/${u.telefono.replace('+', '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="link-whatsapp"
              title="Contactar vía WhatsApp"
            >
              <Phone size={13} className="text-dim" />
              <span>{formatPhone(u.telefono)}</span>
            </a>
          ) : (
            <span className="text-dim fs-md">---</span>
          )}
        </span>
      ),
    },
    {
      key: 'estado',
      header: 'Estado de Acceso',
      width: '25%',
      render: (u) =>
        u.rol === 'PENDIENTE' ? (
          <div className="flex-align-center gap-sm text-warning">
            <Clock size={22} />
            <span className="fw-600 fs-md">Pendiente de Aprobación</span>
          </div>
        ) : (
          <div className="flex-align-center gap-sm text-success">
            <ShieldCheck size={22} />
            <span className="fw-600 fs-md">Con Acceso Activo</span>
          </div>
        ),
    },
    {
      key: 'rol',
      header: 'Rol Asignado (Permisos)',
      width: '35%',
      render: (u) => (
        <div onClick={(e) => e.stopPropagation()}>
          <RoleSelector
            currentRole={u.rol}
            isLocked={u.username === 'jscAdmin'}
            lockTooltip="Administrador Principal (Propietario Inmutable)"
            onSelectRole={(newRole) => onUpdateRole(u.id, newRole)}
          />
        </div>
      ),
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha de Registro',
      width: '25%',
      align: 'center',
      render: (u) => (
        <div className="flex-justify-center">
          <span className="cargo-date-text" title={formatDateTime(u.fecha_creacion)}>
            {formatDateTime(u.fecha_creacion)}
          </span>
        </div>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      width: '20%',
      align: 'right',
      render: (u) => (
        <ActionButtons
          onEdit={
            u.username !== 'jscAdmin'
              ? () => onEditUser(u)
              : undefined
          }
          onDelete={
            u.username !== 'jscAdmin'
              ? () => onDeleteUser(u)
              : undefined
          }
          editTitle="Editar usuario y teléfono"
          deleteTitle="Eliminar usuario"
        />
      ),
    },
  ];

  const startIndex = (rolesPage - 1) * itemsPerPage;
  const paginatedUsuarios = usuarios.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="kardex-table-card animate-fade-in">
      <div className="catalogos-card-header mb-sm">
        <div className="catalogos-card-title-group">
          <div className="cargo-title-icon-box">
            <Shield size={18} />
          </div>
          <h2 className="catalogos-card-title">Gestión de Permisos & Roles</h2>
        </div>

        {(rolesStats.total > 0 || rolesFilter !== 'all') && (
          <div className="table-segmented-filters">
            <button
              type="button"
              className={`table-filter-btn ${rolesFilter === 'pendiente' ? 'table-filter-btn--active' : ''}`}
              onClick={() => setRolesFilter(rolesFilter === 'pendiente' ? 'all' : 'pendiente')}
            >
              <Clock size={15} />
              <span>Pendientes</span>
              <span className="table-filter-badge">{rolesStats.pendiente}</span>
            </button>
            <button
              type="button"
              className={`table-filter-btn ${rolesFilter === 'activo' ? 'table-filter-btn--active' : ''}`}
              onClick={() => setRolesFilter(rolesFilter === 'activo' ? 'all' : 'activo')}
            >
              <ShieldCheck size={15} />
              <span>Con Acceso</span>
              <span className="table-filter-badge">{rolesStats.activo}</span>
            </button>
            <button
              type="button"
              className={`table-filter-btn ${rolesFilter === 'all' ? 'table-filter-btn--active' : ''}`}
              onClick={() => setRolesFilter('all')}
            >
              <Layers size={15} />
              <span>Total</span>
              <span className="table-filter-badge">{rolesStats.total}</span>
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <TableSpinnerLoader message="Cargando cuentas y permisos..." />
      ) : usuarios.length > 0 ? (
        <>
          <Table
            data={paginatedUsuarios}
            columns={usuariosColumns}
            onRowClick={onRowClick}
            className="empleados-table"
          />
          <Pagination
            currentPage={rolesPage}
            totalItems={usuarios.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setRolesPage}
            itemLabel="cuentas"
          />
        </>
      ) : (
        renderEmptyState()
      )}
    </div>
  );
};
