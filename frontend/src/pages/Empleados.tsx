import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Shield, Users, KeyRound, Sparkles } from 'lucide-react';
import { Table } from '../components/Table';
import type { Column } from '../components/Table';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { Button } from '../components/Button';
import { USER_ROLES } from '../utils/constants';

interface Empleado {
  id: number;
  nombre: string;
  cedula: string;
  cargo: string;
  tipo_pago: string;
  salario_base: string;
}

interface UsuarioSistema {
  id: number;
  username: string;
  rol: string;
  fecha_creacion: string;
}

export const Empleados: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'empleados' | 'usuarios'>(
    tabFromUrl === 'usuarios' ? 'usuarios' : 'empleados'
  );
  const [empleadosData, setEmpleadosData] = useState<Empleado[]>([]);
  const [usuariosData, setUsuariosData] = useState<UsuarioSistema[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    if (tabFromUrl === 'usuarios' || tabFromUrl === 'empleados') {
      setActiveTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  const handleTabChange = (tab: 'empleados' | 'usuarios') => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'empleados') {
        const response = await fetchApi('/empleados');
        setEmpleadosData(response.data);
      } else {
        const response = await fetchApi('/auth/usuarios');
        setUsuariosData(response.data);
      }
    } catch (err: any) {
      showToast(err.message || 'Error al cargar los datos', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const handleUpdateRole = async (userId: number, newRole: string) => {
    try {
      await fetchApi(`/auth/usuarios/${userId}/rol`, {
        method: 'PATCH',
        body: JSON.stringify({ rol: newRole }),
      });
      showToast('Rol actualizado correctamente', 'success');
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al actualizar el rol', 'error');
    }
  };

  const empleadoColumns: Column<Empleado>[] = [
    { key: 'id', header: 'ID' },
    { key: 'nombre', header: 'Nombre del Empleado' },
    { key: 'cedula', header: 'Cédula' },
    { key: 'cargo', header: 'Cargo / Especialidad' },
    {
      key: 'tipo_pago',
      header: 'Modalidad de Pago',
      render: (row) => (
        <span
          className="badge"
          style={{
            background: row.tipo_pago === 'FIJO' ? 'rgba(129, 140, 248, 0.15)' : 'rgba(251, 146, 60, 0.15)',
            color: row.tipo_pago === 'FIJO' ? '#818cf8' : '#fb923c',
            border: `1px solid ${row.tipo_pago === 'FIJO' ? 'rgba(129, 140, 248, 0.3)' : 'rgba(251, 146, 60, 0.3)'}`,
          }}
        >
          {row.tipo_pago}
        </span>
      ),
    },
    {
      key: 'salario_base',
      header: 'Tarifa / Salario',
      render: (row) => `$${Number(row.salario_base).toFixed(2)}`,
    },
    {
      key: 'actions',
      header: 'Gestión',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button variant="secondary" onClick={(e) => { e.stopPropagation(); alert('Asistencia de ' + row.nombre); }}>
            Asistencia
          </Button>
          <Button variant="secondary" onClick={(e) => { e.stopPropagation(); alert('Nómina de ' + row.nombre); }}>
            Nómina
          </Button>
        </div>
      ),
    },
  ];

  const usuarioColumns: Column<UsuarioSistema>[] = [
    { key: 'id', header: 'ID' },
    { key: 'username', header: 'Usuario / Alias' },
    {
      key: 'estado',
      header: 'Estado de Acceso',
      render: (row) => (
        row.rol === 'PENDIENTE' ? (
          <span className="badge badge-warning">⏳ Pendiente de Aprobación</span>
        ) : (
          <span className="badge badge-success">✓ Activo / Con Acceso</span>
        )
      ),
    },
    {
      key: 'rol',
      header: 'Asignar Rol (Permisos)',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Shield size={15} style={{ color: row.rol === 'PENDIENTE' ? 'var(--color-warning)' : 'var(--color-primary)' }} />
          <select
            className="enterprise-input enterprise-select"
            value={row.rol}
            onChange={(e) => handleUpdateRole(row.id, e.target.value)}
            style={{
              width: 'auto',
              padding: '0.35rem 2rem 0.35rem 0.75rem',
              fontSize: '0.8rem',
              borderColor: row.rol === 'PENDIENTE' ? 'var(--color-warning)' : 'var(--color-border)',
            }}
          >
            <option value="PENDIENTE">-- Sin Rol (Pendiente) --</option>
            <option value={USER_ROLES.ADMIN}>ADMIN (Acceso Total)</option>
            <option value={USER_ROLES.GERENTE}>GERENTE (Sede)</option>
            <option value={USER_ROLES.RECEPCION}>RECEPCION (POS / Caja)</option>
            <option value={USER_ROLES.ENTRENADOR}>ENTRENADOR (Clases)</option>
          </select>
        </div>
      ),
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha de Registro',
      render: (row) => new Date(row.fecha_creacion).toLocaleDateString('es-EC', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header & Tabs */}
      <div className="glass-panel" style={{ padding: '1.25rem 1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800 }}>Recursos Humanos & Accesos</h2>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
              Gestión de instructores, asistencia, liquidación de nómina y asignación interna de roles.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--color-bg-deep)', padding: '4px', borderRadius: 'var(--radius-lg)' }}>
            <button
              onClick={() => handleTabChange('empleados')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 1rem',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: activeTab === 'empleados' ? 'var(--color-bg-surface)' : 'transparent',
                color: activeTab === 'empleados' ? 'var(--color-text-main)' : 'var(--color-text-muted)',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <Users size={16} />
              <span>Instructores & Staff</span>
            </button>

            <button
              onClick={() => handleTabChange('usuarios')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 1rem',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: activeTab === 'usuarios' ? 'var(--color-bg-surface)' : 'transparent',
                color: activeTab === 'usuarios' ? 'var(--color-text-main)' : 'var(--color-text-muted)',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <KeyRound size={16} />
              <span>Roles de Usuario</span>
            </button>
          </div>
        </div>
      </div>

      {/* Content Table */}
      {activeTab === 'empleados' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button variant="secondary">Ver Liquidaciones</Button>
            <Button>+ Nuevo Empleado</Button>
          </div>
          <Table columns={empleadoColumns} data={empleadosData} isLoading={isLoading} />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="badge badge-info" style={{ alignSelf: 'flex-start' }}>
            <Sparkles size={13} />
            <span>Módulo de Administrador: Los roles modificados toman efecto en el siguiente inicio de sesión</span>
          </div>
          <Table columns={usuarioColumns} data={usuariosData} isLoading={isLoading} />
        </div>
      )}
    </div>
  );
};
