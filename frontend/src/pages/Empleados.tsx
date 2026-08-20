import React, { useEffect, useState, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Users,
  KeyRound,
  DollarSign,
  Plus,
  Shield,
  Clock,
  CheckCircle2,
  Search,
  Edit2,
  Trash2,
  X,
  Sparkles,
  ArrowRight,
  ReceiptText,
} from 'lucide-react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { Button } from '../components/Button';
import { USER_ROLES } from '../utils/constants';
import './Empleados.css';

interface Empleado {
  id: number;
  nombre: string;
  cedula: string;
  telefono?: string | null;
  cargo: string;
  tipo_pago: 'FIJO' | 'POR_HORA' | string;
  salario_base: number | string;
  _count?: {
    asistencias: number;
    pagos: number;
  };
}

interface UsuarioSistema {
  id: number;
  username: string;
  rol: string;
  fecha_creacion: string;
}

interface PagoEmpleado {
  id: number;
  empleado_id: number;
  periodo: string;
  horas?: number | null;
  monto_base: number | string;
  bonos: number | string;
  deducciones: number | string;
  total: number | string;
  estado: 'PENDIENTE' | 'PAGADO';
  fecha_pago?: string | null;
  fecha_creacion: string;
  empleado?: { nombre: string; cargo: string; tipo_pago: string };
}

export const Empleados: React.FC = () => {
  const location = useLocation();
  const stateTab = (location.state as any)?.tab;
  const [activeTab, setActiveTab] = useState<'staff' | 'roles' | 'nomina'>(
    stateTab === 'usuarios' ? 'roles' : 'staff'
  );

  const { showToast } = useToast();

  // Data states
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [pagosNomina, setPagosNomina] = useState<PagoEmpleado[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal 1: Nuevo / Editar Empleado
  const [showEmpleadoModal, setShowEmpleadoModal] = useState(false);
  const [editingEmpleado, setEditingEmpleado] = useState<Empleado | null>(null);
  const [empNombre, setEmpNombre] = useState('');
  const [empCedula, setEmpCedula] = useState('');
  const [empTelefono, setEmpTelefono] = useState('');
  const [empCargo, setEmpCargo] = useState('Instructor de Artes Marciales');
  const [empTipoPago, setEmpTipoPago] = useState<'FIJO' | 'POR_HORA'>('FIJO');
  const [empSalarioBase, setEmpSalarioBase] = useState('600.00');

  // Modal 2: Registrar Asistencia
  const [showAsistenciaModal, setShowAsistenciaModal] = useState(false);
  const [targetEmpAsistencia, setTargetEmpAsistencia] = useState<Empleado | null>(null);
  const [asisEntrada, setAsisEntrada] = useState('08:00');
  const [asisSalida, setAsisSalida] = useState('12:00');
  const [asisHoras, setAsisHoras] = useState('4');
  const [asisObservacion, setAsisObservacion] = useState('Clase matutina de Krav Maga');

  // Modal 3: Generar Pago Nómina
  const [showPagoModal, setShowPagoModal] = useState(false);
  const [targetEmpPago, setTargetEmpPago] = useState<Empleado | null>(null);
  const [pagoPeriodo, setPagoPeriodo] = useState('2026-08');
  const [pagoBonos, setPagoBonos] = useState('0.00');
  const [pagoDeducciones, setPagoDeducciones] = useState('0.00');

  // 1. Cargar datos
  const loadData = async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'staff') {
        const res = await fetchApi('/empleados');
        setEmpleados(res.data || []);
      } else if (activeTab === 'roles') {
        const res = await fetchApi('/auth/usuarios');
        setUsuarios(res.data || []);
      } else if (activeTab === 'nomina') {
        const res = await fetchApi('/nomina');
        setPagosNomina(res.data || []);
      }
    } catch (err: any) {
      showToast(err.message || 'Error al cargar información de RR.HH.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  // 2. Métricas
  const totalStaff = empleados.length;
  const staffFijo = useMemo(() => empleados.filter((e) => e.tipo_pago === 'FIJO').length, [empleados]);
  const staffPorHora = totalStaff - staffFijo;

  // 3. Filtrar datos
  const filteredStaff = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return empleados;
    return empleados.filter(
      (e) =>
        e.nombre.toLowerCase().includes(term) ||
        e.cedula.toLowerCase().includes(term) ||
        e.cargo.toLowerCase().includes(term)
    );
  }, [empleados, searchTerm]);

  const filteredUsuarios = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return usuarios;
    return usuarios.filter(
      (u) => u.username.toLowerCase().includes(term) || u.rol.toLowerCase().includes(term)
    );
  }, [usuarios, searchTerm]);

  // 4. Guardar / Editar Empleado
  const handleSaveEmpleado = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empNombre.trim() || !empCedula.trim() || !empCargo.trim()) {
      showToast('Completa los datos obligatorios del instructor', 'warning');
      return;
    }

    try {
      const payload = {
        nombre: empNombre.trim(),
        cedula: empCedula.trim(),
        telefono: empTelefono.trim() || null,
        cargo: empCargo.trim(),
        tipo_pago: empTipoPago,
        salario_base: Number(empSalarioBase),
      };

      if (editingEmpleado) {
        await fetchApi(`/empleados/${editingEmpleado.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Empleado actualizado correctamente', 'success');
      } else {
        await fetchApi('/empleados', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Empleado registrado en la nómina', 'success');
      }

      setShowEmpleadoModal(false);
      setEditingEmpleado(null);
      resetEmpForm();
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteEmpleado = async (id: number, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de dar de baja al instructor "${nombre}"?`)) return;
    try {
      await fetchApi(`/empleados/${id}`, { method: 'DELETE' });
      showToast(`Empleado "${nombre}" eliminado`, 'info');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const resetEmpForm = () => {
    setEmpNombre('');
    setEmpCedula('');
    setEmpTelefono('');
    setEmpCargo('Instructor de Artes Marciales');
    setEmpTipoPago('FIJO');
    setEmpSalarioBase('600.00');
  };

  // 5. Registrar Asistencia
  const handleSaveAsistencia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetEmpAsistencia) return;

    try {
      await fetchApi(`/empleados/${targetEmpAsistencia.id}/asistencia`, {
        method: 'POST',
        body: JSON.stringify({
          hora_entrada: asisEntrada,
          hora_salida: asisSalida,
          horas_trabajadas: Number(asisHoras),
          observacion: asisObservacion.trim() || undefined,
        }),
      });

      showToast(`Asistencia registrada para ${targetEmpAsistencia.nombre} (${asisHoras} horas)`, 'success');
      setShowAsistenciaModal(false);
      setTargetEmpAsistencia(null);
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // 6. Generar Pago Nómina
  const handleSavePago = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetEmpPago) return;

    try {
      await fetchApi('/nomina', {
        method: 'POST',
        body: JSON.stringify({
          empleado_id: targetEmpPago.id,
          periodo: pagoPeriodo,
          bonos: Number(pagoBonos),
          deducciones: Number(pagoDeducciones),
        }),
      });

      showToast(`Liquidación generada con éxito para ${targetEmpPago.nombre}`, 'success');
      setShowPagoModal(false);
      setTargetEmpPago(null);
      setActiveTab('nomina');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // 7. Marcar Nómina como Pagada
  const handleMarcarPagado = async (pagoId: number) => {
    try {
      await fetchApi(`/nomina/${pagoId}/pagar`, { method: 'PATCH' });
      showToast('Liquidación marcada como pagada', 'success');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // 8. Actualizar Rol de Usuario
  const handleUpdateRole = async (userId: number, newRole: string) => {
    try {
      await fetchApi(`/auth/usuarios/${userId}/rol`, {
        method: 'PATCH',
        body: JSON.stringify({ rol: newRole }),
      });
      showToast('Rol de usuario actualizado correctamente', 'success');
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al actualizar rol', 'error');
    }
  };

  // 9. Cargar datos de demostración
  const handleSeedDemoData = async () => {
    setIsLoading(true);
    try {
      const demoStaff = [
        {
          nombre: 'Sensei Roberto Silva',
          cedula: '1719283746',
          telefono: '0998877665',
          cargo: 'Head Coach Krav Maga & Táctico',
          tipo_pago: 'FIJO',
          salario_base: 850.0,
        },
        {
          nombre: 'Prof. Daniel Ortega',
          cedula: '0928374651',
          telefono: '0987766554',
          cargo: 'Instructor Brazilian Jiu-Jitsu (BJJ)',
          tipo_pago: 'POR_HORA',
          salario_base: 18.0,
        },
        {
          nombre: 'Coach Valentina Rossi',
          cedula: '0102938475',
          telefono: '0976655443',
          cargo: 'Entrenadora Kickboxing & Acondicionamiento',
          tipo_pago: 'FIJO',
          salario_base: 650.0,
        },
      ];

      const existingStaff = await fetchApi('/empleados');
      const existingCedulas = new Set((existingStaff.data || []).map((e: any) => e.cedula));

      let created = 0;
      for (const st of demoStaff) {
        if (!existingCedulas.has(st.cedula)) {
          await fetchApi('/empleados', {
            method: 'POST',
            body: JSON.stringify(st),
          });
          created++;
        }
      }

      if (created > 0) {
        showToast(`¡${created} instructores de demostración creados con éxito!`, 'success');
      } else {
        showToast('Los instructores de demostración ya se encontraban registrados.', 'info');
      }
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="empleados-page">
      {/* 1. Header Bar & KPIs */}
      <div className="empleados-header-bar">
        <div className="empleados-stats-row">
          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--primary">
              <Users size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Instructores / Staff</span>
              <span className="stat-pill-value">{totalStaff}</span>
            </div>
          </div>

          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--cyan">
              <DollarSign size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Contrato Fijo</span>
              <span className="stat-pill-value">{staffFijo}</span>
            </div>
          </div>

          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--amber">
              <Clock size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Tarifa por Hora</span>
              <span className="stat-pill-value">{staffPorHora}</span>
            </div>
          </div>
        </div>

        {activeTab === 'staff' && (
          <button
            className="btn-primary-action"
            onClick={() => {
              setEditingEmpleado(null);
              resetEmpForm();
              setShowEmpleadoModal(true);
            }}
          >
            <Plus size={18} />
            <span>Nuevo Instructor</span>
          </button>
        )}
      </div>

      {/* 2. Toolbar Estandarizada: Buscador a la Izquierda, Pestañas a la Derecha */}
      <div className="empleados-toolbar">
        <div className="empleados-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder={
              activeTab === 'staff'
                ? 'Buscar instructor por nombre, cédula o cargo...'
                : activeTab === 'roles'
                ? 'Buscar usuario o rol...'
                : 'Buscar liquidaciones de nómina...'
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="empleados-search-input"
          />
        </div>

        <div className="empleados-filter-pills">
          <button
            className={`filter-pill-btn ${activeTab === 'staff' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveTab('staff')}
          >
            <Users size={15} />
            <span>Instructores & Staff</span>
          </button>

          <button
            className={`filter-pill-btn ${activeTab === 'roles' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveTab('roles')}
          >
            <KeyRound size={15} />
            <span>Permisos & Roles</span>
          </button>

          <button
            className={`filter-pill-btn ${activeTab === 'nomina' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveTab('nomina')}
          >
            <ReceiptText size={15} />
            <span>Nómina & Liquidaciones</span>
          </button>
        </div>
      </div>

      {/* 3. Contenido según la pestaña activa */}
      {activeTab === 'staff' ? (
        /* Pestaña 1: Instructores & Staff */
        filteredStaff.length > 0 ? (
          <div className="empleados-cards-grid">
            {filteredStaff.map((e) => {
              const initials = e.nombre
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0])
                .join('')
                .toUpperCase();

              return (
                <div key={e.id} className="empleado-card">
                  {/* Header de la tarjeta */}
                  <div className="empleado-card-header">
                    <div className="empleado-avatar-group">
                      <div className="empleado-avatar">{initials}</div>
                      <div className="empleado-header-info">
                        <h3 className="empleado-name" title={e.nombre}>
                          {e.nombre}
                        </h3>
                        <span className="empleado-cargo-text">{e.cargo}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <button
                        className="btn-card-action"
                        onClick={() => {
                          setEditingEmpleado(e);
                          setEmpNombre(e.nombre);
                          setEmpCedula(e.cedula);
                          setEmpTelefono(e.telefono || '');
                          setEmpCargo(e.cargo);
                          setEmpTipoPago(e.tipo_pago as any);
                          setEmpSalarioBase(String(e.salario_base));
                          setShowEmpleadoModal(true);
                        }}
                        title="Editar empleado"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn-card-action btn-card-action--delete"
                        onClick={() => handleDeleteEmpleado(e.id, e.nombre)}
                        title="Eliminar empleado"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Bloque de Modalidad y Tarifa */}
                  <div className="empleado-pay-block">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <span style={{ fontSize: '0.725rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                        Modalidad de Pago:
                      </span>
                      <span
                        className={`pay-type-badge ${
                          e.tipo_pago === 'FIJO' ? 'pay-type-badge--fijo' : 'pay-type-badge--hora'
                        }`}
                      >
                        {e.tipo_pago === 'FIJO' ? 'Sueldo Fijo Mensual' : 'Pago por Hora'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.1rem' }}>
                      <span style={{ fontSize: '0.725rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                        {e.tipo_pago === 'FIJO' ? 'Salario Base:' : 'Tarifa / Hora:'}
                      </span>
                      <span className="pay-amount-tag">
                        ${Number(e.salario_base).toFixed(2)}
                        {e.tipo_pago === 'POR_HORA' && <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>/h</span>}
                      </span>
                    </div>
                  </div>

                  {/* Footer con Acciones Rápidas */}
                  <div className="empleado-card-footer">
                    <button
                      className="btn-empleado-action"
                      onClick={() => {
                        setTargetEmpAsistencia(e);
                        setShowAsistenciaModal(true);
                      }}
                      title="Registrar horas trabajadas hoy"
                    >
                      <Clock size={13} />
                      <span>Asistencia</span>
                    </button>

                    <button
                      className="btn-empleado-action"
                      onClick={() => {
                        setTargetEmpPago(e);
                        setShowPagoModal(true);
                      }}
                      title="Generar liquidación de nómina"
                    >
                      <DollarSign size={13} />
                      <span>Liquidación</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : isLoading ? (
          <div className="empleados-cards-grid" style={{ minHeight: '340px' }} />
        ) : (
          <div className="servicios-empty-state">
            <div className="empty-icon-orb">
              <Users size={32} />
            </div>
            <div className="empty-state-text">
              <h3>No hay empleados registrados</h3>
              <p>
                Lleva el control de instructores de artes marciales, sueldos fijos, tarifas por hora y asistencia
                diaria.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button onClick={() => setShowEmpleadoModal(true)}>
                <Plus size={16} />
                <span>Registrar Primer Empleado</span>
              </Button>
              <Button variant="secondary" onClick={handleSeedDemoData}>
                <Sparkles size={16} />
                <span>Cargar Instructores de Demostración</span>
              </Button>
            </div>
          </div>
        )
      ) : activeTab === 'roles' ? (
        /* Pestaña 2: Roles de Usuario */
        <div className="kardex-table-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Shield size={20} style={{ color: 'var(--color-primary)' }} />
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Gestión de Permisos & Cuentas</h3>
            </div>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-dim)' }}>
              {filteredUsuarios.length} cuentas registradas
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Usuario / Alias</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Estado de Acceso</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Rol Asignado (Permisos)</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Fecha de Registro</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsuarios.map((u) => (
                  <tr key={u.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: 800, color: 'var(--color-text-main)' }}>
                      @{u.username}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      {u.rol === 'PENDIENTE' ? (
                        <span style={{ color: 'var(--color-warning)', fontWeight: 700, fontSize: '0.8rem' }}>
                          ⏳ Pendiente de Aprobación
                        </span>
                      ) : (
                        <span style={{ color: 'var(--color-success)', fontWeight: 700, fontSize: '0.8rem' }}>
                          ✓ Con Acceso Activo
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <select
                        className="enterprise-input"
                        value={u.rol}
                        onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                        style={{
                          width: 'auto',
                          padding: '0.35rem 0.75rem',
                          fontSize: '0.825rem',
                          borderColor: u.rol === 'PENDIENTE' ? 'var(--color-warning)' : 'var(--color-border)',
                        }}
                      >
                        <option value="PENDIENTE">-- Sin Rol (Pendiente) --</option>
                        <option value={USER_ROLES.ADMIN}>ADMIN (Acceso Total)</option>
                        <option value={USER_ROLES.GERENTE}>GERENTE (Sede)</option>
                        <option value={USER_ROLES.RECEPCION}>RECEPCION (POS / Caja)</option>
                        <option value={USER_ROLES.ENTRENADOR}>ENTRENADOR (Clases)</option>
                      </select>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-text-dim)', fontSize: '0.8rem' }}>
                      {new Date(u.fecha_creacion).toLocaleString('es-EC')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Pestaña 3: Nómina & Liquidaciones */
        <div className="kardex-table-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Historial de Liquidaciones de Nómina</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-dim)' }}>
              {pagosNomina.length} pagos registrados
            </span>
          </div>

          {pagosNomina.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left', color: 'var(--color-text-muted)' }}>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Período</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Instructor / Empleado</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Monto Base</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Bonos</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Deducciones</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Total Neto</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Estado</th>
                    <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {pagosNomina.map((p) => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '0.75rem 0.5rem', fontWeight: 700 }}>{p.periodo}</td>
                      <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-text-main)', fontWeight: 800 }}>
                        {p.empleado?.nombre || `Empleado #${p.empleado_id}`}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem' }}>${Number(p.monto_base).toFixed(2)}</td>
                      <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-success)' }}>
                        +${Number(p.bonos).toFixed(2)}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-error)' }}>
                        -${Number(p.deducciones).toFixed(2)}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', fontWeight: 800, color: 'var(--color-primary)', fontSize: '1rem' }}>
                        ${Number(p.total).toFixed(2)}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem' }}>
                        <span
                          className={`pay-type-badge ${
                            p.estado === 'PAGADO' ? 'pay-type-badge--fijo' : 'pay-type-badge--hora'
                          }`}
                        >
                          {p.estado}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                        {p.estado === 'PENDIENTE' ? (
                          <button
                            className="btn-empleado-action"
                            onClick={() => handleMarcarPagado(p.id)}
                            style={{ borderColor: 'var(--color-success)', color: 'var(--color-success)' }}
                          >
                            <CheckCircle2 size={13} />
                            <span>Pagar</span>
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)' }}>
                            Pagado el {p.fecha_pago ? new Date(p.fecha_pago).toLocaleDateString('es-EC') : '---'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: 'var(--color-text-dim)', textAlign: 'center', margin: '2rem 0' }}>
              No se han generado liquidaciones en este período todavía.
            </p>
          )}
        </div>
      )}

      {/* 4. Modal: Crear / Editar Empleado */}
      {showEmpleadoModal && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <h3>{editingEmpleado ? 'Editar Instructor / Staff' : 'Nuevo Instructor / Staff'}</h3>
              <button className="pos-modal-close-btn" onClick={() => setShowEmpleadoModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveEmpleado}>
              <div className="pos-modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Nombres y Apellidos Completos:</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. Sensei Roberto Silva"
                    value={empNombre}
                    onChange={(e) => setEmpNombre(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Cédula / Identificación:</label>
                    <input
                      type="text"
                      className="enterprise-input"
                      placeholder="ej. 1719283746"
                      value={empCedula}
                      onChange={(e) => setEmpCedula(e.target.value)}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Teléfono / WhatsApp:</label>
                    <input
                      type="tel"
                      className="enterprise-input"
                      placeholder="ej. 0998877665"
                      value={empTelefono}
                      onChange={(e) => setEmpTelefono(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Cargo / Especialidad:</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. Head Coach Krav Maga & Táctico"
                    value={empCargo}
                    onChange={(e) => setEmpCargo(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Modalidad de Pago:</label>
                    <select
                      className="enterprise-input"
                      value={empTipoPago}
                      onChange={(e) => setEmpTipoPago(e.target.value as any)}
                    >
                      <option value="FIJO">Sueldo Fijo Mensual</option>
                      <option value="POR_HORA">Pago por Hora de Clase</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                      {empTipoPago === 'FIJO' ? 'Sueldo Base ($):' : 'Tarifa por Hora ($):'}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="enterprise-input"
                      value={empSalarioBase}
                      onChange={(e) => setEmpSalarioBase(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowEmpleadoModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <span>{editingEmpleado ? 'Actualizar Datos' : 'Guardar en Nómina'}</span>
                  <ArrowRight size={16} />
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Modal: Registrar Asistencia */}
      {showAsistenciaModal && targetEmpAsistencia && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <div>
                <h3 style={{ margin: 0 }}>Registrar Asistencia Diaria</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--color-primary)' }}>
                  {targetEmpAsistencia.nombre} ({targetEmpAsistencia.cargo})
                </span>
              </div>
              <button className="pos-modal-close-btn" onClick={() => setShowAsistenciaModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveAsistencia}>
              <div className="pos-modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Hora Entrada:</label>
                    <input
                      type="time"
                      className="enterprise-input"
                      value={asisEntrada}
                      onChange={(e) => setAsisEntrada(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Hora Salida:</label>
                    <input
                      type="time"
                      className="enterprise-input"
                      value={asisSalida}
                      onChange={(e) => setAsisSalida(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Horas Trabajadas:</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    className="enterprise-input"
                    value={asisHoras}
                    onChange={(e) => setAsisHoras(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Observación / Clases Impartidas:</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. Clase matutina de Krav Maga y Kickboxing"
                    value={asisObservacion}
                    onChange={(e) => setAsisObservacion(e.target.value)}
                  />
                </div>
              </div>

              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowAsistenciaModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <Clock size={16} />
                  <span>Guardar Asistencia</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Modal: Generar Pago / Liquidación Nómina */}
      {showPagoModal && targetEmpPago && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <div>
                <h3 style={{ margin: 0 }}>Generar Liquidación de Nómina</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--color-primary)' }}>
                  {targetEmpPago.nombre} ({targetEmpPago.tipo_pago === 'FIJO' ? 'Sueldo Fijo' : 'Por Hora'})
                </span>
              </div>
              <button className="pos-modal-close-btn" onClick={() => setShowPagoModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSavePago}>
              <div className="pos-modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Período (Año-Mes):</label>
                  <input
                    type="month"
                    className="enterprise-input"
                    value={pagoPeriodo}
                    onChange={(e) => setPagoPeriodo(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Bonos Extra ($):</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="enterprise-input"
                      value={pagoBonos}
                      onChange={(e) => setPagoBonos(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Deducciones ($):</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="enterprise-input"
                      value={pagoDeducciones}
                      onChange={(e) => setPagoDeducciones(e.target.value)}
                    />
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--color-bg-main)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '0.85rem',
                    fontSize: '0.85rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                    <span>Sueldo Base:</span>
                    <strong>${Number(targetEmpPago.salario_base).toFixed(2)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 800 }}>
                    <span>Total Estimado a Liquidar:</span>
                    <span>
                      $
                      {(
                        Number(targetEmpPago.salario_base) +
                        Number(pagoBonos || 0) -
                        Number(pagoDeducciones || 0)
                      ).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowPagoModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <DollarSign size={16} />
                  <span>Generar Liquidación</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
