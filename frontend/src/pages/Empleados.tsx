import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Users, Plus, Search, KeyRound, ReceiptText, Shield, Clock, Banknote, Award, Briefcase } from 'lucide-react';
import { fetchApi, uploadFileApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { EmptyState } from '../components/EmptyState';
import { Button } from '../components/Button';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { formatPhoneInput } from '../utils/formatters';
import { SEC_ROUTES } from '../utils/routeSecurity';
import { StaffTab, type Empleado } from '../features/rrhh-nomina/components/StaffTab';
import { RolesTab, type UsuarioSistema } from '../features/rrhh-nomina/components/RolesTab';
import { NominaTab, type PagoEmpleado } from '../features/rrhh-nomina/components/NominaTab';
import { EmpleadoModals } from '../features/rrhh-nomina/components/EmpleadoModals';
import { UsuarioModals } from '../features/rrhh-nomina/components/UsuarioModals';
import { AsistenciaModal } from '../features/rrhh-nomina/components/AsistenciaModal';
import { PagoModals } from '../features/rrhh-nomina/components/PagoModals';
import { DesactivacionEmpleadoModal } from '../features/rrhh-nomina/components/DesactivacionEmpleadoModal';
import type { CargoItem } from '../components/CargoSelector';
import type { HorarioDia } from '../components/HorarioConfigurator';
import '../styles/features/Empleados.css';

const ITEMS_PER_PAGE = 10;

export const Empleados: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const stateTab = (location.state as any)?.tab;
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'staff' | 'roles' | 'nomina'>(() => {
    if (stateTab === 'usuarios' || stateTab === 'roles') return 'roles';
    if (stateTab === 'nomina') return 'nomina';
    return (localStorage.getItem('empleados_active_tab') as any) || 'staff';
  });

  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [staffTotal, setStaffTotal] = useState(0);
  const [staffStatusFilter, setStaffStatusFilter] = useState<'all' | 'active' | 'inactive' | 'assigned' | 'unassigned'>('all');
  const [staffTabStats, setStaffTabStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    assigned: 0,
    unassigned: 0,
    disciplinas: 0,
    cargos: 0,
  });
  const [staffFrecuenciaFilter, setStaffFrecuenciaFilter] = useState<string>('all');
  const [staffCards, setStaffCards] = useState<{ id: string; label: string; count: number }[]>([]);

  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [rolesRoleFilter, setRolesRoleFilter] = useState<'all' | 'ADMIN' | 'RECEPCION'>('all');
  const [rolesStats, setRolesStats] = useState({ total: 0, admin: 0, recepcion: 0, pendiente: 0 });

  const [pagosNomina, setPagosNomina] = useState<PagoEmpleado[]>([]);
  const [nominaMetodoFilter, setNominaMetodoFilter] = useState<string>('all');
  const [nominaMetodosList, setNominaMetodosList] = useState<{ metodo: string; count: number }[]>([]);

  const [cargos, setCargos] = useState<CargoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [rolesFilter, setRolesFilter] = useState<'all' | 'activo' | 'pendiente'>('all');
  const [nominaFilter, setNominaFilter] = useState<'all' | 'pendiente' | 'parcial' | 'pagado'>('all');
  const [staffPage, setStaffPage] = useState(1);
  const [rolesPage, setRolesPage] = useState(1);
  const [nominaPage, setNominaPage] = useState(1);

  // Modal de desactivación y suspensión laboral con selección de motivo
  const [deactivatingEmp, setDeactivatingEmp] = useState<Empleado | null>(null);
  const [isSubmittingDeactivation, setIsSubmittingDeactivation] = useState(false);

  // Estados modales Empleado
  const [showEmpleadoModal, setShowEmpleadoModal] = useState(false);
  const [editingEmpleado, setEditingEmpleado] = useState<Empleado | null>(null);
  const [empNombre, setEmpNombre] = useState('');
  const [empCedula, setEmpCedula] = useState('');
  const [empTelefono, setEmpTelefono] = useState('');
  const [empCargo, setEmpCargo] = useState('');
  const [empTipoPago, setEmpTipoPago] = useState('MENSUAL');
  const [empSalarioBase, setEmpSalarioBase] = useState('0.00');
  const [empFechaInicioLabores, setEmpFechaInicioLabores] = useState(() => new Date().toISOString().split('T')[0]);

  const [empHorarios, setEmpHorarios] = useState<HorarioDia[]>([]);
  const [showDeleteEmpModal, setShowDeleteEmpModal] = useState(false);
  const [empToDelete, setEmpToDelete] = useState<Empleado | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<Empleado | null>(null);

  // Estados Asistencia
  const [showAsistenciaModal, setShowAsistenciaModal] = useState(false);
  const [targetEmpAsistencia, setTargetEmpAsistencia] = useState<Empleado | null>(null);
  const [asisHistory, setAsisHistory] = useState<any[]>([]);

  // Estados Pagos / Nómina
  const [showPagoModal, setShowPagoModal] = useState(false);
  const [targetEmpPago, setTargetEmpPago] = useState<Empleado | null>(null);
  const [pagoPeriodo, setPagoPeriodo] = useState('');
  const [pagoMontoBase, setPagoMontoBase] = useState('0.00');
  const [pagoMontoADesembolsar, setPagoMontoADesembolsar] = useState('0.00');
  const [pagoMetodo, setPagoMetodo] = useState('');
  const [pagoReferencia, setPagoReferencia] = useState('');
  const [pagoDetalles, setPagoDetalles] = useState<{ id: number; tipo: 'INGRESO' | 'DEDUCCION'; concepto: string; monto: string }[]>([]);
  const [pagoHorasTrabajadas, setPagoHorasTrabajadas] = useState<number>(0);
  const [pagoIsTooEarly, setPagoIsTooEarly] = useState<{ tooEarly: boolean; minDate: string }>({ tooEarly: false, minDate: '' });
  const [comprobanteFile, setComprobanteFile] = useState<File | null>(null);
  const [comprobantePreview, setComprobantePreview] = useState<string | null>(null);
  const [showAbonoModal, setShowAbonoModal] = useState(false);
  const [targetPagoAbono, setTargetPagoAbono] = useState<PagoEmpleado | null>(null);
  const [abonoMonto, setAbonoMonto] = useState('0.00');
  const [abonoMetodo, setAbonoMetodo] = useState('TRANSFERENCIA');
  const [abonoReferencia, setAbonoReferencia] = useState('');
  const [showComprobanteModal, setShowComprobanteModal] = useState(false);
  const [selectedPagoComprobante, setSelectedPagoComprobante] = useState<PagoEmpleado | null>(null);

  // Estados Usuario
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UsuarioSistema | null>(null);
  const [userUsername, setUserUsername] = useState('');
  const [userTelefono, setUserTelefono] = useState('');
  const [showDeleteUserModal, setShowDeleteUserModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UsuarioSistema | null>(null);
  const [selectedUserDetail, setSelectedUserDetail] = useState<UsuarioSistema | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'staff') {
        const freqQuery = staffFrecuenciaFilter !== 'all' ? `&frecuencia=${encodeURIComponent(staffFrecuenciaFilter)}` : '';
        const res: any = await fetchApi(`/empleados?page=${staffPage}&limit=${ITEMS_PER_PAGE}&search=${encodeURIComponent(searchTerm)}&status=${staffStatusFilter}${freqQuery}`);
        setEmpleados(res.data || []);
        setStaffTotal(res.meta?.total || 0);
        if (res.meta?.tabStats) setStaffTabStats(res.meta.tabStats);
        if (res.stats?.cards) setStaffCards(res.stats.cards);
      } else if (activeTab === 'roles') {
        const res: any = await fetchApi('/auth/usuarios');
        setUsuarios(res.data || []);
        if (res.stats) setRolesStats(res.stats);
      } else {
        const metodoQuery = nominaMetodoFilter !== 'all' ? `&metodo_pago=${encodeURIComponent(nominaMetodoFilter)}` : '';
        const res: any = await fetchApi(`/nomina?search=${encodeURIComponent(searchTerm)}${metodoQuery}`);
        setPagosNomina(res.data || []);
        if (res.stats?.metodos_list) {
          setNominaMetodosList(res.stats.metodos_list);
        } else if (res.stats?.metodos) {
          const list = Array.isArray(res.stats.metodos)
            ? res.stats.metodos
            : Object.entries(res.stats.metodos).map(([metodo, count]) => ({ metodo, count: Number(count) }));
          setNominaMetodosList(list);
        }
      }
      const cargosRes: any = await fetchApi('/cargos?all=true');
      if (cargosRes?.data) setCargos(cargosRes.data);
    } catch {
      showToast('Error al conectar con el servidor', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, staffPage, searchTerm, staffStatusFilter, staffFrecuenciaFilter, nominaMetodoFilter, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredUsuarios = useMemo(() => {
    let list = usuarios;
    if (rolesRoleFilter !== 'all') {
      list = list.filter(u => u.rol === rolesRoleFilter);
    }
    if (rolesFilter === 'pendiente') list = list.filter(u => u.rol === 'PENDIENTE');
    else if (rolesFilter === 'activo') list = list.filter(u => u.rol !== 'PENDIENTE');
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(u => u.username.toLowerCase().includes(q) || u.rol.toLowerCase().includes(q));
    }
    return list;
  }, [usuarios, rolesRoleFilter, rolesFilter, searchTerm]);

  const filteredNomina = useMemo(() => {
    let list = pagosNomina;
    if (nominaFilter !== 'all') list = list.filter(p => p.estado.toLowerCase() === nominaFilter);
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(p => p.periodo.toLowerCase().includes(q) || p.empleado?.nombre?.toLowerCase().includes(q) || String(p.id).includes(q));
    }
    return list;
  }, [pagosNomina, nominaFilter, searchTerm]);

  const handleConfirmDeactivation = async (motivo: string, observacion: string) => {
    if (!deactivatingEmp) return;
    setIsSubmittingDeactivation(true);
    try {
      await fetchApi(`/empleados/${deactivatingEmp.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          estado: false,
          confirm_clases_afectadas: true,
          motivo_suspension: motivo,
          observacion_suspension: observacion,
        }),
      });
      showToast(`Personal ${deactivatingEmp.nombre} desactivado exitosamente`, 'success');
      setDeactivatingEmp(null);
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al desactivar el personal', 'error');
    } finally {
      setIsSubmittingDeactivation(false);
    }
  };

  const handleOpenCreateEmpleado = () => {
    setEditingEmpleado(null);
    setEmpNombre('');
    setEmpCedula('');
    setEmpTelefono('');
    setEmpCargo('');
    setEmpTipoPago('MENSUAL');
    setEmpSalarioBase('0.00');
    setEmpFechaInicioLabores(new Date().toISOString().split('T')[0]);
    setEmpHorarios([]);
    setShowEmpleadoModal(true);
  };

  const handleSaveEmpleado = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const activeHorarios = (empHorarios || []).filter((h) => h.activo !== false && h.hora_entrada && h.hora_salida);
      // Extraer los turnos únicos (ej: 06:00 - 08:00 / 16:00 - 22:00)
      const turnosSet = new Set<string>();
      activeHorarios.forEach((h) => turnosSet.add(`${h.hora_entrada} - ${h.hora_salida}`));
      const horarioLaboralStr = Array.from(turnosSet).sort().join(' / ') || null;

      const payload = {
        nombre: empNombre.trim(),
        cedula: empCedula.trim(),
        telefono: empTelefono.trim() || null,
        cargo: empCargo,
        tipo_pago: empTipoPago,
        salario_base: Number(empSalarioBase) || 0,
        fecha_inicio_labores: empFechaInicioLabores,
        horario_laboral: horarioLaboralStr,
        horarios: empHorarios,
      };
      if (editingEmpleado) await fetchApi(`/empleados/${editingEmpleado.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await fetchApi('/empleados', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Personal guardado exitosamente', 'success');
      setShowEmpleadoModal(false);
      setEditingEmpleado(null);
      setEmpNombre('');
      setEmpCedula('');
      setEmpTelefono('');
      setEmpCargo('');
      setEmpTipoPago('MENSUAL');
      setEmpSalarioBase('0.00');
      setEmpFechaInicioLabores(new Date().toISOString().split('T')[0]);
      setEmpHorarios([]);
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al guardar personal', 'error');
    }
  };

  const handleConfirmDeleteEmpleado = async () => {
    if (!empToDelete) return;
    try {
      await fetchApi(`/empleados/${empToDelete.id}`, { method: 'DELETE' });
      showToast('Empleado eliminado', 'success');
      setShowDeleteEmpModal(false);
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar', 'error');
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await fetchApi(`/auth/usuarios/${editingUser.id}`, { method: 'PUT', body: JSON.stringify({ username: userUsername.trim(), telefono: userTelefono.trim() || null }) });
      showToast('Usuario actualizado', 'success');
      setShowUserModal(false);
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error', 'error');
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      await fetchApi(`/auth/usuarios/${userToDelete.id}`, { method: 'DELETE' });
      showToast('Usuario eliminado', 'success');
      setShowDeleteUserModal(false);
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error', 'error');
    }
  };

  const handleSavePago = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetEmpPago) return;
    if (!pagoMetodo || !pagoMetodo.trim()) {
      showToast('Debe seleccionar un Método de Pago para continuar', 'warning');
      return;
    }
    try {
      let comprobanteUrl: string | null = null;
      if (comprobanteFile) {
        try {
          const uploadRes = await uploadFileApi('/uploads/comprobante', comprobanteFile, 'comprobante', {
            modulo: 'nomina',
            empleado: targetEmpPago.nombre,
            metodo: pagoMetodo,
          });
          comprobanteUrl = uploadRes?.data?.url || uploadRes?.url || null;
        } catch (uploadErr) {
          console.error('Error al subir comprobante de pago:', uploadErr);
        }
      }

      const freqEmp = (targetEmpPago.frecuencia_pago || (targetEmpPago as any).tipo_pago || 'MENSUAL').toUpperCase().trim();
      const matchedCargo = cargos.find(
        (c) => c.nombre.trim().toLowerCase() === (targetEmpPago.cargo || '').trim().toLowerCase()
      );
      let sueldoMensualOficial = matchedCargo && matchedCargo.sueldo_base !== undefined
        ? Number(matchedCargo.sueldo_base) / 100
        : Number(targetEmpPago.salario_base) || 0;
      if (!matchedCargo && (Number(targetEmpPago.salario_base) || 0) > 0) {
        if (freqEmp === 'SEMANAL') sueldoMensualOficial = (Number(targetEmpPago.salario_base) || 0) * 4;
        else if (freqEmp === 'QUINCENAL') sueldoMensualOficial = (Number(targetEmpPago.salario_base) || 0) * 2;
      }
      const montoBaseLiquidacion = sueldoMensualOficial > 0 ? sueldoMensualOficial : Number(pagoMontoBase);
      const deduccionesTotal = pagoDetalles
        .filter((d) => d.tipo === 'DEDUCCION')
        .reduce((sum, d) => sum + (Number(d.monto) || 0), 0);
      const bonosTotal = pagoDetalles
        .filter((d) => d.tipo === 'INGRESO')
        .reduce((sum, d) => sum + (Number(d.monto) || 0), 0);

      await fetchApi('/nomina', {
        method: 'POST',
        body: JSON.stringify({
          empleado_id: targetEmpPago.id,
          periodo: pagoPeriodo,
          tipo_periodo: freqEmp,
          monto_base: montoBaseLiquidacion,
          bonos: bonosTotal,
          deducciones: deduccionesTotal,
          monto_a_pagar_ahora: Number(pagoMontoADesembolsar),
          monto_desembolsar: Number(pagoMontoADesembolsar),
          metodo_pago: pagoMetodo,
          referencia_pago: pagoReferencia,
          comprobante_url: comprobanteUrl,
          detalles: pagoDetalles.map((d) => ({
            tipo: d.tipo,
            concepto: d.concepto,
            monto: Number(d.monto) || 0,
          })),
        }),
      });
      showToast('Pago registrado correctamente', 'success');
      setShowPagoModal(false);
      setComprobanteFile(null);
      if (comprobantePreview) {
        URL.revokeObjectURL(comprobantePreview);
        setComprobantePreview(null);
      }
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al registrar pago', 'error');
    }
  };

  const handleSaveAbono = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPagoAbono) return;
    try {
      await fetchApi(`/nomina/${targetPagoAbono.id}/abono`, {
        method: 'POST',
        body: JSON.stringify({ monto: Number(abonoMonto), metodo_pago: abonoMetodo, referencia: abonoReferencia }),
      });
      showToast('Abono registrado', 'success');
      setShowAbonoModal(false);
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al abonar', 'error');
    }
  };  return (
    <div className="empleados-page">
      <div className="empleados-header-bar">
        <StatsScrollContainer>
          {activeTab === 'staff' ? (
            <>
              <div
                className={`stat-pill stat-pill-clickable ${staffFrecuenciaFilter === 'all' ? 'stat-pill--selected' : ''}`}
                onClick={() => {
                  setStaffFrecuenciaFilter('all');
                  setStaffPage(1);
                }}
                role="button"
                tabIndex={0}
              >
                <div className="stat-pill-icon stat-pill-icon--primary">
                  <Users size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Total Personal</span>
                  <span className="stat-pill-value">{staffTabStats.total}</span>
                </div>
              </div>
              {staffCards.map((c) => {
                const isSel = staffFrecuenciaFilter === c.id;
                const iconColorClass = c.id === 'POR_HORA' ? 'stat-pill-icon--cyan'
                  : c.id === 'SEMANAL' ? 'stat-pill-icon--amber'
                  : c.id === 'QUINCENAL' ? 'stat-pill-icon--emerald'
                  : c.id === 'MENSUAL' ? 'stat-pill-icon--purple'
                  : c.id === 'DISCIPLINA' ? 'stat-pill-icon--primary'
                  : 'stat-pill-icon--cyan';

                const CardIcon = c.id === 'DISCIPLINA' ? Award
                  : c.id === 'CARGO' ? Briefcase
                  : Clock;

                return (
                  <div
                    key={c.id}
                    className={`stat-pill stat-pill-clickable ${isSel ? 'stat-pill--selected' : ''}`}
                    onClick={() => {
                      setStaffFrecuenciaFilter(isSel ? 'all' : c.id);
                      setStaffPage(1);
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <div className={`stat-pill-icon ${iconColorClass}`}>
                      <CardIcon size={16} />
                    </div>
                    <div className="stat-pill-info">
                      <span className="stat-pill-label">{c.label}</span>
                      <span className="stat-pill-value">{c.count}</span>
                    </div>
                  </div>
                );
              })}
            </>
          ) : activeTab === 'roles' ? (
            <>
              <div
                className={`stat-pill stat-pill-clickable ${rolesRoleFilter === 'all' ? 'stat-pill--selected' : ''}`}
                onClick={() => setRolesRoleFilter('all')}
                role="button"
                tabIndex={0}
              >
                <div className="stat-pill-icon stat-pill-icon--primary">
                  <Users size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Total Cuentas</span>
                  <span className="stat-pill-value">{rolesStats.total || usuarios.length}</span>
                </div>
              </div>
              <div
                className={`stat-pill stat-pill-clickable ${rolesRoleFilter === 'ADMIN' ? 'stat-pill--selected' : ''}`}
                onClick={() => setRolesRoleFilter(rolesRoleFilter === 'ADMIN' ? 'all' : 'ADMIN')}
                role="button"
                tabIndex={0}
              >
                <div className="stat-pill-icon stat-pill-icon--purple">
                  <Shield size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Administradores</span>
                  <span className="stat-pill-value">{rolesStats.admin}</span>
                </div>
              </div>
              <div
                className={`stat-pill stat-pill-clickable ${rolesRoleFilter === 'RECEPCION' ? 'stat-pill--selected' : ''}`}
                onClick={() => setRolesRoleFilter(rolesRoleFilter === 'RECEPCION' ? 'all' : 'RECEPCION')}
                role="button"
                tabIndex={0}
              >
                <div className="stat-pill-icon stat-pill-icon--cyan">
                  <ReceiptText size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Recepción / POS</span>
                  <span className="stat-pill-value">{rolesStats.recepcion}</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div
                className={`stat-pill stat-pill-clickable ${nominaMetodoFilter === 'all' ? 'stat-pill--selected' : ''}`}
                onClick={() => {
                  setNominaMetodoFilter('all');
                  setNominaPage(1);
                }}
                role="button"
                tabIndex={0}
              >
                <div className="stat-pill-icon stat-pill-icon--primary">
                  <ReceiptText size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Total Nómina</span>
                  <span className="stat-pill-value">{pagosNomina.length}</span>
                </div>
              </div>
              {nominaMetodosList.map((m) => {
                const isSel = nominaMetodoFilter === m.metodo;
                return (
                  <div
                    key={m.metodo}
                    className={`stat-pill stat-pill-clickable ${isSel ? 'stat-pill--selected' : ''}`}
                    onClick={() => {
                      setNominaMetodoFilter(isSel ? 'all' : m.metodo);
                      setNominaPage(1);
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="stat-pill-icon stat-pill-icon--emerald">
                      <Banknote size={16} />
                    </div>
                    <div className="stat-pill-info">
                      <span className="stat-pill-label">{m.metodo}</span>
                      <span className="stat-pill-value">{m.count}</span>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </StatsScrollContainer>
        {activeTab === 'staff' && (
          <button className="btn-primary-action" onClick={handleOpenCreateEmpleado}>
            <Plus size={18} /><span>Nuevo Personal</span>
          </button>
        )}
      </div>

      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input type="text" placeholder="Buscar personal, cuentas o pagos..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="page-search-input" />
        </div>
        <div className="page-filter-pills">
          <button className={`filter-pill-btn ${activeTab === 'staff' ? 'filter-pill-btn--active' : ''}`} onClick={() => { setActiveTab('staff'); localStorage.setItem('empleados_active_tab', 'staff'); }}>
            <Users size={17} /><span>Personal</span>
          </button>
          <button className={`filter-pill-btn ${activeTab === 'roles' ? 'filter-pill-btn--active' : ''}`} onClick={() => { setActiveTab('roles'); localStorage.setItem('empleados_active_tab', 'roles'); }}>
            <KeyRound size={17} /><span>Permisos & Roles</span>
          </button>
          <button className={`filter-pill-btn ${activeTab === 'nomina' ? 'filter-pill-btn--active' : ''}`} onClick={() => { setActiveTab('nomina'); localStorage.setItem('empleados_active_tab', 'nomina'); }}>
            <ReceiptText size={17} /><span>Nómina</span>
          </button>
        </div>
      </div>

      {activeTab === 'staff' ? (
        <StaffTab
          empleados={empleados}
          staffTotalItems={staffTotal}
          staffPage={staffPage}
          setStaffPage={setStaffPage}
          isLoading={isLoading}
          staffStatusFilter={staffStatusFilter}
          setStaffStatusFilter={setStaffStatusFilter}
          staffTabStats={staffTabStats}
          itemsPerPage={ITEMS_PER_PAGE}
          onRowClick={(emp) => setSelectedDetail(emp)}
          onToggleEstado={async (emp) => {
            if (emp.estado) {
              setDeactivatingEmp(emp);
            } else {
              try {
                await fetchApi(`/empleados/${emp.id}`, {
                  method: 'PUT',
                  body: JSON.stringify({ estado: true }),
                });
                showToast(`Personal ${emp.nombre} activado exitosamente`, 'success');
                loadData();
              } catch (err: any) {
                showToast(err.message || 'No se pudo reactivar el personal', 'error');
              }
            }
          }}
          onOpenAsistencia={async (emp) => {
            setTargetEmpAsistencia(emp);
            const res: any = await fetchApi(`/empleados/${emp.id}/asistencia`);
            setAsisHistory(res.data || []);
            setShowAsistenciaModal(true);
          }}
          onOpenPago={async (emp) => {
            setTargetEmpPago(emp);
            setPagoMetodo('');
            setPagoReferencia('');
            setComprobanteFile(null);
            if (comprobantePreview) {
              URL.revokeObjectURL(comprobantePreview);
              setComprobantePreview(null);
            }

            const freq = (emp.frecuencia_pago || (emp as any).tipo_pago || 'MENSUAL').toUpperCase().trim();
            const now = new Date();
            
            // Si el empleado tiene fecha de cese o retiro, el período se ancla a sus labores efectivas
            let refDate = now;
            if (emp.fecha_cese) {
              const ceseClean = String(emp.fecha_cese).split('T')[0];
              const [cy, cmo, cd] = ceseClean.split('-').map(Number);
              refDate = new Date(cy, cmo - 1, cd);
            } else if (emp.fecha_inicio_labores) {
              const inicioClean = String(emp.fecha_inicio_labores).split('T')[0];
              const todayClean = now.toISOString().split('T')[0];
              if (inicioClean > todayClean) {
                const [y, mo, day] = inicioClean.split('-').map(Number);
                refDate = new Date(y, mo - 1, day);
              }
            }

            let startD = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
            let endD = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0);
            let periodoLabel = `Mes ${refDate.getFullYear()}-${String(refDate.getMonth() + 1).padStart(2, '0')}`;

            if (emp.fecha_cese) {
              const ceseClean = String(emp.fecha_cese).split('T')[0];
              const [cy, cmo, cd] = ceseClean.split('-').map(Number);
              const ceseD = new Date(cy, cmo - 1, cd, 23, 59, 59);
              if (ceseD < endD) {
                endD = ceseD;
              }
            }

            if (freq === 'SEMANAL') {
              if (emp.fecha_cese) {
                const sStr = `${String(startD.getMonth() + 1).padStart(2, '0')}-${String(startD.getDate()).padStart(2, '0')}`;
                const eStr = `${String(endD.getMonth() + 1).padStart(2, '0')}-${String(endD.getDate()).padStart(2, '0')}`;
                periodoLabel = `Semanas laboradas (${sStr} - ${eStr})`;
              } else {
                const day = refDate.getDay();
                const diffToMon = day === 0 ? -6 : 1 - day;
                startD = new Date(refDate);
                startD.setDate(refDate.getDate() + diffToMon);
                endD = new Date(startD);
                endD.setDate(startD.getDate() + 6);
                const sStr = `${String(startD.getMonth() + 1).padStart(2, '0')}-${String(startD.getDate()).padStart(2, '0')}`;
                const eStr = `${String(endD.getMonth() + 1).padStart(2, '0')}-${String(endD.getDate()).padStart(2, '0')}`;
                periodoLabel = `Semana (${sStr} - ${eStr})`;
              }
            } else if (freq === 'QUINCENAL') {
              if (refDate.getDate() <= 15) {
                startD = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
                endD = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 15);
                periodoLabel = `1ª Quincena ${refDate.getFullYear()}-${String(refDate.getMonth() + 1).padStart(2, '0')}`;
              } else {
                startD = new Date(refDate.getFullYear(), refDate.getMonth(), 16);
                endD = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0);
                if (emp.fecha_cese && new Date(emp.fecha_cese) < endD) {
                  endD = new Date(emp.fecha_cese);
                }
                periodoLabel = `2ª Quincena ${refDate.getFullYear()}-${String(refDate.getMonth() + 1).padStart(2, '0')}`;
              }
            }

            const toLocalIso = (dt: Date) => {
              const y = dt.getFullYear();
              const m = String(dt.getMonth() + 1).padStart(2, '0');
              const d = String(dt.getDate()).padStart(2, '0');
              return `${y}-${m}-${d}`;
            };

            const todayStr = toLocalIso(now);
            const endIso = toLocalIso(endD);
            const ceseClean = emp.fecha_cese ? String(emp.fecha_cese).split('T')[0] : null;
            const isTooEarly = todayStr < endIso && (!ceseClean || todayStr < ceseClean);
            const minDateFormatted = `${String(endD.getDate()).padStart(2, '0')}/${String(endD.getMonth() + 1).padStart(2, '0')}/${endD.getFullYear()}`;

            setPagoPeriodo(periodoLabel);
            setPagoMontoBase(String(emp.salario_base || '0.00'));
            setPagoMontoADesembolsar(String(emp.salario_base || '0.00'));
            setPagoDetalles([]);
            setPagoHorasTrabajadas(0);
            setPagoIsTooEarly({
              tooEarly: isTooEarly,
              minDate: minDateFormatted,
            });

            setShowPagoModal(true);

            // Consultar preview automatizada de asistencia vs jornada configurada
            try {

              const res: any = await fetchApi('/nomina/preview-automatica', {
                method: 'POST',
                body: JSON.stringify({
                  empleado_id: emp.id,
                  fecha_inicio: toLocalIso(startD),
                  fecha_fin: toLocalIso(endD),
                  periodo: periodoLabel,
                }),
              });

              if (res?.data) {
                const preview = res.data;
                setPagoHorasTrabajadas(Number(preview.horas_trabajadas_total || 0));
                const itemsMapped = (preview.detalles_usd || []).map((item: any, idx: number) => ({
                  id: idx + 1,
                  tipo: item.tipo as 'INGRESO' | 'DEDUCCION',
                  concepto: item.concepto,
                  monto: String(item.monto_usd || '0.00'),
                }));
                setPagoDetalles(itemsMapped);
                if (preview.total_neto_usd !== undefined) {
                  setPagoMontoADesembolsar(Number(preview.total_neto_usd).toFixed(2));
                }
              }
            } catch (prevErr) {
              console.warn('No se pudo precargar previsualización automatizada de asistencia:', prevErr);
            }
          }}
          onEdit={(emp) => {
            setEditingEmpleado(emp);
            setEmpNombre(emp.nombre);
            setEmpCedula(emp.cedula);
            setEmpTelefono(emp.telefono ? formatPhoneInput(emp.telefono) : '');
            setEmpCargo(emp.cargo);
            setEmpTipoPago(emp.frecuencia_pago || emp.tipo_pago || 'MENSUAL');
            setEmpSalarioBase(String(emp.salario_base));
            setEmpFechaInicioLabores(
              emp.fecha_inicio_labores
                ? String(emp.fecha_inicio_labores).split('T')[0]
                : new Date().toISOString().split('T')[0]
            );
            setEmpHorarios(emp.horarios || []);
            setShowEmpleadoModal(true);
          }}
          onDelete={(emp) => { setEmpToDelete(emp); setShowDeleteEmpModal(true); }}
          renderEmptyState={() => {
            const isFiltered = Boolean(searchTerm.trim()) || staffStatusFilter !== 'all';
            let title = 'No hay personal registrado';
            let description = 'Registra los empleados, entrenadores y personal administrativo para gestionar sus asistencias, sueldos y nómina.';
            let buttonText = 'Registrar Primer Personal';

            if (isFiltered) {
              if (searchTerm.trim()) {
                title = `No se encontraron resultados para "${searchTerm}"`;
                description = 'Intenta ajustar los términos de búsqueda o limpiar los filtros.';
                buttonText = 'Restablecer Búsqueda';
              } else if (staffStatusFilter === 'active') {
                title = 'No hay personal activo';
                description = 'Actualmente no existen empleados en estado activo en el sistema.';
                buttonText = 'Ver Todo el Personal';
              } else if (staffStatusFilter === 'inactive') {
                title = 'No hay personal inactivo';
                description = 'Todos los empleados se encuentran actualmente activos.';
                buttonText = 'Ver Todo el Personal';
              }
            }

            return (
              <EmptyState
                icon={<Users size={40} />}
                title={title}
                description={description}
                action={
                  isFiltered ? (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSearchTerm('');
                        setStaffStatusFilter('all');
                        setStaffPage(1);
                      }}
                    >
                      {buttonText}
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      onClick={handleOpenCreateEmpleado}
                    >
                      <Plus size={16} />
                      <span>{buttonText}</span>
                    </Button>
                  )
                }
              />
            );
          }}
        />
      ) : activeTab === 'roles' ? (
        <RolesTab
          usuarios={filteredUsuarios}
          rolesPage={rolesPage}
          setRolesPage={setRolesPage}
          isLoading={isLoading}
          rolesFilter={rolesFilter}
          setRolesFilter={setRolesFilter}
          rolesStats={{ total: usuarios.length, activo: usuarios.filter(u => u.rol !== 'PENDIENTE').length, pendiente: usuarios.filter(u => u.rol === 'PENDIENTE').length }}
          itemsPerPage={ITEMS_PER_PAGE}
          onRowClick={(u) => setSelectedUserDetail(u)}
          onUpdateRole={async (userId, newRole) => {
            await fetchApi(`/auth/usuarios/${userId}/rol`, { method: 'PUT', body: JSON.stringify({ rol: newRole }) });
            loadData();
          }}
          onEditUser={(u) => { setEditingUser(u); setUserUsername(u.username); setUserTelefono(u.telefono ? formatPhoneInput(u.telefono) : ''); setShowUserModal(true); }}
          onDeleteUser={(u) => { setUserToDelete(u); setShowDeleteUserModal(true); }}
          renderEmptyState={() => {
            const isFiltered = Boolean(searchTerm.trim()) || rolesFilter !== 'all';
            let title = 'No hay cuentas de usuario';
            let description = 'Las cuentas de usuario y permisos del sistema aparecerán aquí.';
            let buttonText = 'Ver Todas las Cuentas';

            if (isFiltered) {
              if (searchTerm.trim()) {
                title = `No se encontraron cuentas para "${searchTerm}"`;
                description = 'Intenta ajustar los términos de búsqueda o limpiar los filtros.';
                buttonText = 'Restablecer Búsqueda';
              } else if (rolesFilter === 'pendiente') {
                title = 'No hay cuentas pendientes';
                description = 'No existen usuarios en espera de asignación de roles o permisos.';
              } else if (rolesFilter === 'activo') {
                title = 'No hay cuentas con acceso activo';
                description = 'No se encontraron usuarios con permisos habilitados.';
              }
            }

            return (
              <EmptyState
                icon={<KeyRound size={40} />}
                title={title}
                description={description}
                action={
                  isFiltered ? (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSearchTerm('');
                        setRolesFilter('all');
                        setRolesPage(1);
                      }}
                    >
                      {buttonText}
                    </Button>
                  ) : undefined
                }
              />
            );
          }}
        />
      ) : (
        <NominaTab
          pagosNomina={filteredNomina}
          nominaPage={nominaPage}
          setNominaPage={setNominaPage}
          isLoading={isLoading}
          nominaFilter={nominaFilter}
          setNominaFilter={setNominaFilter}
          nominaStats={{ total: pagosNomina.length, pendiente: pagosNomina.filter(p => p.estado === 'PENDIENTE').length, parcial: pagosNomina.filter(p => p.estado === 'PARCIAL').length, pagado: pagosNomina.filter(p => p.estado === 'PAGADO').length }}
          itemsPerPage={ITEMS_PER_PAGE}
          onOpenAbono={(p) => { setTargetPagoAbono(p); setAbonoMonto(String(p.saldo_pendiente || '0.00')); setShowAbonoModal(true); }}
          onOpenComprobante={(p) => { setSelectedPagoComprobante(p); setShowComprobanteModal(true); }}
          renderEmptyState={() => {
            const isFiltered = Boolean(searchTerm.trim()) || nominaFilter !== 'all';
            let title = 'No hay pagos de nómina registrados';
            let description = 'Genera los pagos periódicos, anticipos o liquidaciones de nómina para tus colaboradores desde la pestaña de Personal.';
            let buttonText = 'Restablecer Filtros';

            if (isFiltered) {
              if (searchTerm.trim()) {
                title = `No se encontraron pagos para "${searchTerm}"`;
                description = 'Intenta ajustar los términos de búsqueda o limpiar los filtros de nómina.';
                buttonText = 'Restablecer Búsqueda';
              } else if (nominaFilter === 'pendiente') {
                title = 'No hay pagos pendientes';
                description = 'Todos los pagos programados se encuentran al día o liquidados.';
                buttonText = 'Ver Todo el Historial';
              } else if (nominaFilter === 'parcial') {
                title = 'No hay pagos parciales';
                description = 'No existen registros de nómina con saldos pendientes por abonar.';
                buttonText = 'Ver Todo el Historial';
              } else if (nominaFilter === 'pagado') {
                title = 'No hay nóminas pagadas';
                description = 'Aún no se han completado liquidaciones de nómina al 100%.';
                buttonText = 'Ver Todo el Historial';
              }
            }

            return (
              <EmptyState
                icon={<ReceiptText size={40} />}
                title={title}
                description={description}
                action={
                  isFiltered ? (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSearchTerm('');
                        setNominaFilter('all');
                        setNominaPage(1);
                      }}
                    >
                      {buttonText}
                    </Button>
                  ) : undefined
                }
              />
            );
          }}
        />
      )}

      <EmpleadoModals
        showEmpleadoModal={showEmpleadoModal}
        setShowEmpleadoModal={setShowEmpleadoModal}
        editingEmpleado={editingEmpleado}
        empNombre={empNombre}
        setEmpNombre={setEmpNombre}
        empCedula={empCedula}
        setEmpCedula={setEmpCedula}
        empTelefono={empTelefono}
        setEmpTelefono={setEmpTelefono}
        empCargo={empCargo}
        setEmpCargo={setEmpCargo}
        empTipoPago={empTipoPago}
        setEmpTipoPago={setEmpTipoPago}
        empSalarioBase={empSalarioBase}
        setEmpSalarioBase={setEmpSalarioBase}
        empFechaInicioLabores={empFechaInicioLabores}
        setEmpFechaInicioLabores={setEmpFechaInicioLabores}
        empHorarios={empHorarios}
        setEmpHorarios={setEmpHorarios}
        cargos={cargos}
        previewPrimerCiclo="Ciclo Activo"
        onNavigateParametros={() => navigate(SEC_ROUTES.PARAMETROS_RRHH, { state: { tab: 'disciplinas' } })}
        onSaveEmpleado={handleSaveEmpleado}
        showDeleteModal={showDeleteEmpModal}
        setShowDeleteModal={setShowDeleteEmpModal}
        empToDelete={empToDelete}
        onConfirmDelete={handleConfirmDeleteEmpleado}
        selectedDetail={selectedDetail}
        setSelectedDetail={setSelectedDetail}
      />

      <UsuarioModals
        showUserModal={showUserModal}
        setShowUserModal={setShowUserModal}
        editingUser={editingUser}
        userUsername={userUsername}
        setUserUsername={setUserUsername}
        userTelefono={userTelefono}
        setUserTelefono={setUserTelefono}
        onSaveUser={handleSaveUser}
        showDeleteModal={showDeleteUserModal}
        setShowDeleteModal={setShowDeleteUserModal}
        userToDelete={userToDelete}
        onConfirmDelete={handleConfirmDeleteUser}
        selectedDetail={selectedUserDetail}
        setSelectedDetail={setSelectedUserDetail}
      />

      <AsistenciaModal
        isOpen={showAsistenciaModal}
        onClose={() => setShowAsistenciaModal(false)}
        targetEmpleado={targetEmpAsistencia}
        asisFecha={new Date().toISOString().split('T')[0]}
        asisHistory={asisHistory}
        onSaveDay={async (dayData) => {
          if (!targetEmpAsistencia) return;
          await fetchApi(`/empleados/${targetEmpAsistencia.id}/asistencia`, { method: 'POST', body: JSON.stringify(dayData) });
        }}
        onRefreshHistory={async (id) => {
          const res: any = await fetchApi(`/empleados/${id}/asistencia`);
          setAsisHistory(res.data || []);
        }}
      />

      <PagoModals
        showPagoModal={showPagoModal}
        setShowPagoModal={setShowPagoModal}
        targetEmpPago={targetEmpPago}
        pagoPeriodo={pagoPeriodo}
        pagoMontoBase={pagoMontoBase}
        pagoMontoADesembolsar={pagoMontoADesembolsar}
        setPagoMontoADesembolsar={setPagoMontoADesembolsar}
        pagoMetodo={pagoMetodo}
        setPagoMetodo={setPagoMetodo}
        pagoReferencia={pagoReferencia}
        setPagoReferencia={setPagoReferencia}
        pagoDetalles={pagoDetalles}
        pagoHorasTrabajadas={pagoHorasTrabajadas}
        isTooEarlyForPayment={pagoIsTooEarly}
        onSavePago={handleSavePago}
        cargos={cargos}
        comprobanteFile={comprobanteFile}
        setComprobanteFile={setComprobanteFile}
        comprobantePreview={comprobantePreview}
        setComprobantePreview={setComprobantePreview}
        showAbonoModal={showAbonoModal}
        setShowAbonoModal={setShowAbonoModal}
        targetPagoAbono={targetPagoAbono}
        abonoMonto={abonoMonto}
        setAbonoMonto={setAbonoMonto}
        abonoMetodo={abonoMetodo}
        setAbonoMetodo={setAbonoMetodo}
        abonoReferencia={abonoReferencia}
        setAbonoReferencia={setAbonoReferencia}
        onSaveAbono={handleSaveAbono}
        showComprobanteModal={showComprobanteModal}
        setShowComprobanteModal={setShowComprobanteModal}
        selectedPagoComprobante={selectedPagoComprobante}
        setSelectedPagoComprobante={setSelectedPagoComprobante}
      />

      <DesactivacionEmpleadoModal
        isOpen={Boolean(deactivatingEmp)}
        onClose={() => setDeactivatingEmp(null)}
        empleado={deactivatingEmp}
        onConfirm={handleConfirmDeactivation}
        isSubmitting={isSubmittingDeactivation}
      />
    </div>
  );
};

export default Empleados;
