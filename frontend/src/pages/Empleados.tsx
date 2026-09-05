import React, { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Users,
  User,
  UserPlus,
  UserCheck,
  Search,
  Plus,
  Edit2,
  Trash2,
  Shield,
  DollarSign,
  Banknote,
  Calendar,
  CreditCard,
  KeyRound,
  Clock,
  CheckCircle2,
  ReceiptText,
  Phone,
  ShieldCheck,
  AlignLeft,
  RotateCcw,
  AlertTriangle,
  Layers,
  XCircle,
} from 'lucide-react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { Button } from '../components/Button';
import { Pagination } from '../components/Pagination';
import { Table, type Column } from '../components/Table';
import { RoleSelector } from '../components/RoleSelector';
import { CargoSelector, type CargoItem } from '../components/CargoSelector';
import { TipoPagoSelector } from '../components/TipoPagoSelector';
import { ActionButtons } from '../components/ActionButtons';
import { useAuthStore } from '../store/authStore';
import { SEC_ROUTES } from '../utils/routeSecurity';
import { formatNombreInput, formatCedulaInput, formatDateTime, formatPhone, formatPhoneInput } from '../utils/formatters';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toggle } from '../components/Toggle';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import './styles/Empleados.css';

// Caché en memoria para transiciones instantáneas (0 ms)
const memoryCache = new Map<string, any>();
const getCachedData = (key: string) => memoryCache.get(key);
const setCachedData = (key: string, data: any) => memoryCache.set(key, data);
const invalidateCache = (prefix: string) => {
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) memoryCache.delete(key);
  }
};

const isTarifaPorHora = (tipoPago?: string | null): boolean => {
  if (!tipoPago) return false;
  const lower = tipoPago.toLowerCase().trim();
  return lower.includes('hora') || lower === 'por_hora';
};

const getPagoBadgeLabel = (tipoPago?: string | null): string => {
  if (!tipoPago) return 'Estándar';
  const clean = tipoPago.trim();
  const lower = clean.toLowerCase();
  if (lower.includes('hora')) {
    return 'Por Hora';
  }
  if (lower.startsWith('diar') || lower.includes('diario') || lower.includes('diaria')) {
    return 'Diario';
  }
  if (lower.startsWith('seman') || lower.includes('semanal')) {
    return 'Semanal';
  }
  if (lower.startsWith('quincen') || lower.includes('quincenal')) {
    return 'Quincenal';
  }
  if (lower.startsWith('mensual') || lower.includes('mensual')) {
    return 'Mensual';
  }
  const result = clean.replace(/^(pago\s+por\s+|pago\s+de\s+|pago\s+|por\s+)/i, '').trim();
  return result.charAt(0).toUpperCase() + result.slice(1);
};

interface Empleado {
  id: number;
  nombre: string;
  cedula: string;
  telefono?: string | null;
  cargo: string;
  tipo_pago: 'FIJO' | 'POR_HORA' | string;
  salario_base: number | string;
  estado?: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  _count?: {
    asistencias: number;
    pagos: number;
  };
}

interface UsuarioSistema {
  id: number;
  username: string;
  rol: string;
  telefono?: string | null;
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
  const navigate = useNavigate();
  const { user: currentUser, syncUser, logout } = useAuthStore();
  const stateTab = (location.state as any)?.tab;
  
  const [activeTab, setActiveTab] = useState<'staff' | 'roles' | 'nomina'>(() => {
    if (stateTab === 'usuarios' || stateTab === 'roles') return 'roles';
    if (stateTab === 'nomina') return 'nomina';
    if (stateTab === 'staff') return 'staff';
    const saved = localStorage.getItem('empleados_active_tab');
    if (saved === 'roles' || saved === 'nomina' || saved === 'staff') return saved as any;
    return 'staff';
  });

  const { showToast } = useToast();

  // Estados de datos
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [staffTotalItems, setStaffTotalItems] = useState(0);
  const [staffBackendStats, setStaffBackendStats] = useState<{ total: number; categorias: Record<string, number>; fijo?: number; hora?: number }>({ total: 0, categorias: {} });
  const [selectedStaffCard, setSelectedStaffCard] = useState<string | null>(null);
  const [staffStatusFilter, setStaffStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [staffTabStats, setStaffTabStats] = useState({ total: 0, active: 0, inactive: 0 });

  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [pagosNomina, setPagosNomina] = useState<PagoEmpleado[]>([]);
  const [cargos, setCargos] = useState<CargoItem[]>([]);
  const [modalidadesPago, setModalidadesPago] = useState<any[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Filtros segmentados por pestaña
  const [rolesFilter, setRolesFilter] = useState<'all' | 'activo' | 'pendiente'>('all');
  const [nominaFilter, setNominaFilter] = useState<'all' | 'pagado' | 'pendiente'>('all');

  // Paginación estándar (10 filas por tabla)
  const ITEMS_PER_PAGE = 10;
  const [staffPage, setStaffPage] = useState(1);
  const [rolesPage, setRolesPage] = useState(1);
  const [nominaPage, setNominaPage] = useState(1);

  // Modal 1: Nuevo / Editar Empleado
  const [showEmpleadoModal, setShowEmpleadoModal] = useState(false);
  const [editingEmpleado, setEditingEmpleado] = useState<Empleado | null>(null);
  const [empNombre, setEmpNombre] = useState('');
  const [empCedula, setEmpCedula] = useState('');
  const [empTelefono, setEmpTelefono] = useState('');
  const [empCargo, setEmpCargo] = useState('');
  const [empTipoPago, setEmpTipoPago] = useState<string>('');
  const [empSalarioBase, setEmpSalarioBase] = useState('0.00');

  // Modal 2: Eliminar Empleado
  const [showDeleteEmpModal, setShowDeleteEmpModal] = useState(false);
  const [empToDelete, setEmpToDelete] = useState<Empleado | null>(null);

  // Modal 3: Registrar Asistencia
  const [showAsistenciaModal, setShowAsistenciaModal] = useState(false);
  const [targetEmpAsistencia, setTargetEmpAsistencia] = useState<Empleado | null>(null);
  const [asisEntrada, setAsisEntrada] = useState('08:00');
  const [asisSalida, setAsisSalida] = useState('12:00');
  const [asisHoras, setAsisHoras] = useState('4');
  const [asisObservacion, setAsisObservacion] = useState('Clase matutina de Krav Maga');

  // Modal 4: Generar Pago Nómina
  const [showPagoModal, setShowPagoModal] = useState(false);
  const [targetEmpPago, setTargetEmpPago] = useState<Empleado | null>(null);
  const [pagoPeriodo, setPagoPeriodo] = useState('2026-08');
  const [pagoBonos, setPagoBonos] = useState('0.00');
  const [pagoDeducciones, setPagoDeducciones] = useState('0.00');

  // Modal 5: Editar Usuario (Usuario y Teléfono)
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UsuarioSistema | null>(null);
  const [userUsername, setUserUsername] = useState('');
  const [userTelefono, setUserTelefono] = useState('');

  // Modal 6: Confirmar Eliminación Lógica de Usuario
  const [showDeleteUserModal, setShowDeleteUserModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UsuarioSistema | null>(null);

  // Modal 7: Ficha Detalle de Empleado
  const [selectedEmpleadoForDetail, setSelectedEmpleadoForDetail] = useState<Empleado | null>(null);

  const handleTabChange = (tab: 'staff' | 'roles' | 'nomina') => {
    setActiveTab(tab);
    localStorage.setItem('empleados_active_tab', tab);
    setSearchTerm('');
    setSelectedStaffCard(null);
    setStaffStatusFilter('all');
    setRolesFilter('all');
    setNominaFilter('all');
    setLoadError(null);
    if (tab === 'staff') setStaffPage(1);
    else if (tab === 'roles') setRolesPage(1);
    else setNominaPage(1);
  };

  // Cargar datos principales con soporte de caché instantáneo (0 ms)
  const loadData = async (targetTab = activeTab, showLoading = false) => {
    const page = targetTab === 'staff' ? staffPage : targetTab === 'roles' ? rolesPage : nominaPage;
    const filter = targetTab === 'staff' 
      ? `${selectedStaffCard || 'all'}_st${staffStatusFilter}` 
      : targetTab === 'roles' ? rolesFilter : nominaFilter;
    const cacheKey = `empleados_${targetTab}_p${page}_s${searchTerm}_f${filter}`;
    const cached = getCachedData(cacheKey);

    if (cached) {
      setLoadError(null);
      setIsLoading(false);
      if (targetTab === 'staff') {
        setEmpleados(cached.data || []);
        setStaffTotalItems(cached.total || 0);
        if (cached.stats) setStaffBackendStats(cached.stats);
        if (cached.meta?.tabStats) setStaffTabStats(cached.meta.tabStats);
        else if (cached.stats?.tabStats) setStaffTabStats(cached.stats.tabStats);
      } else if (targetTab === 'roles') {
        setUsuarios(cached.data || []);
      } else if (targetTab === 'nomina') {
        setPagosNomina(cached.data || []);
      }
      if (cached.cargos) setCargos(cached.cargos);
      if (cached.modalidadesPago) setModalidadesPago(cached.modalidadesPago);
      return;
    }

    if (showLoading) setIsLoading(true);
    setLoadError(null);

    try {
      // Garantizar catálogos para selectores
      const [cargosRes, modRes] = await Promise.all([
        fetchApi('/cargos?all=true'),
        fetchApi('/modalidades-pago?all=true'),
      ]);
      const currentCargos = cargosRes.data || [];
      const currentMods = modRes.data || [];
      setCargos(currentCargos);
      setModalidadesPago(currentMods);

      let fetchedData: any = { cargos: currentCargos, modalidadesPago: currentMods };

      if (targetTab === 'staff') {
        const queryParams = new URLSearchParams({
          page: String(staffPage),
          limit: String(ITEMS_PER_PAGE),
          search: searchTerm,
          tipo_pago: selectedStaffCard || 'all',
          status: staffStatusFilter,
        }).toString();
        const res: any = await fetchApi(`/empleados?${queryParams}`);
        const staffData = res.data || [];
        setEmpleados(staffData);
        setStaffTotalItems(res.total ?? staffData.length);
        if (res.stats) setStaffBackendStats(res.stats);
        if (res.meta?.tabStats) setStaffTabStats(res.meta.tabStats);
        else if (res.stats?.tabStats) setStaffTabStats(res.stats.tabStats);
        fetchedData.data = staffData;
        fetchedData.total = res.total ?? staffData.length;
        fetchedData.stats = res.stats;
        fetchedData.meta = res.meta;
      } else if (targetTab === 'roles') {
        const res: any = await fetchApi('/auth/usuarios');
        const usersData = res.data || [];
        setUsuarios(usersData);
        fetchedData.data = usersData;
        fetchedData.total = usersData.length;
      } else if (targetTab === 'nomina') {
        const res: any = await fetchApi('/nomina');
        const nominaData = res.data || [];
        setPagosNomina(nominaData);
        fetchedData.data = nominaData;
        fetchedData.total = nominaData.length;
      }

      setCachedData(cacheKey, fetchedData);
    } catch (err: any) {
      setLoadError(err.message || 'Error al conectar con el servidor.');
      if (targetTab === 'staff') {
        setEmpleados([]);
        setStaffTotalItems(0);
        setStaffBackendStats({ total: 0, categorias: {} });
        setStaffTabStats({ total: 0, active: 0, inactive: 0 });
      } else if (targetTab === 'roles') {
        setUsuarios([]);
      } else if (targetTab === 'nomina') {
        setPagosNomina([]);
      }

      const friendlyToast = err.message && !/handler|undefined|endpoint|Route|Prisma|TypeError|servidor/i.test(err.message)
        ? err.message
        : 'Problemas de conexión con el servidor. Por favor, intenta de nuevo.';
      showToast(friendlyToast, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData(activeTab, true);
  }, [activeTab, selectedStaffCard, staffStatusFilter, rolesFilter, nominaFilter, searchTerm]);

  useEffect(() => {
    loadData(activeTab, false);
  }, [staffPage, rolesPage, nominaPage]);

  // Métricas para Roles y Nómina
  const rolesStats = useMemo(() => {
    const total = usuarios.length;
    const pendiente = usuarios.filter((u) => u.rol === 'PENDIENTE').length;
    const activo = total - pendiente;
    return { total, activo, pendiente };
  }, [usuarios]);

  const nominaStats = useMemo(() => {
    const total = pagosNomina.length;
    const pagado = pagosNomina.filter((p) => p.estado === 'PAGADO').length;
    const pendiente = total - pagado;
    return { total, pagado, pendiente };
  }, [pagosNomina]);

  // Filtrado de Usuarios en cliente
  const filteredUsuarios = useMemo(() => {
    let list = usuarios;
    if (rolesFilter === 'activo') {
      list = list.filter((u) => u.rol !== 'PENDIENTE');
    } else if (rolesFilter === 'pendiente') {
      list = list.filter((u) => u.rol === 'PENDIENTE');
    }
    const term = searchTerm.toLowerCase().trim();
    if (!term) return list;
    return list.filter(
      (u) => u.username.toLowerCase().includes(term) || u.rol.toLowerCase().includes(term)
    );
  }, [usuarios, rolesFilter, searchTerm]);

  // Filtrado de Nómina en cliente
  const filteredNomina = useMemo(() => {
    let list = pagosNomina;
    if (nominaFilter === 'pagado') {
      list = list.filter((p) => p.estado === 'PAGADO');
    } else if (nominaFilter === 'pendiente') {
      list = list.filter((p) => p.estado === 'PENDIENTE');
    }
    const term = searchTerm.toLowerCase().trim();
    if (!term) return list;
    return list.filter(
      (p) =>
        p.periodo.toLowerCase().includes(term) ||
        (p.empleado?.nombre && p.empleado.nombre.toLowerCase().includes(term)) ||
        p.estado.toLowerCase().includes(term)
    );
  }, [pagosNomina, nominaFilter, searchTerm]);

  // Paginación de Roles y Nómina
  const paginatedUsuarios = useMemo(() => {
    const start = (rolesPage - 1) * ITEMS_PER_PAGE;
    return filteredUsuarios.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredUsuarios, rolesPage]);

  const paginatedNomina = useMemo(() => {
    const start = (nominaPage - 1) * ITEMS_PER_PAGE;
    return filteredNomina.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredNomina, nominaPage]);

  // Manejadores de Formularios y Acciones
  const handleSaveEmpleado = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empNombre.trim() || !empCedula.trim() || !empCargo.trim() || !empTipoPago) {
      showToast('Completa los datos obligatorios del personal (incluyendo la modalidad de pago)', 'warning');
      return;
    }

    if (!validateNombreCompleto(empNombre)) {
      showToast('El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).', 'warning');
      return;
    }

    if (!validateCedulaEcuador(empCedula)) {
      showToast('Cédula inválida, solo se acepta cédula ecuatoriana.', 'warning');
      return;
    }

    try {
      let finalPhone = empTelefono.trim().replace(/[^\d+]/g, '');
      if (finalPhone) {
        if (!finalPhone.startsWith('+593')) {
          if (finalPhone.startsWith('593')) {
            finalPhone = `+${finalPhone}`;
          } else {
            if (finalPhone.startsWith('0')) {
              finalPhone = finalPhone.substring(1);
            }
            finalPhone = `+593${finalPhone}`;
          }
        }
        const digitsOnly = finalPhone.replace(/\D/g, '');
        if (digitsOnly.length !== 12) {
          showToast('El número de teléfono debe tener 9 dígitos (ej: 99 999 9999)', 'warning');
          return;
        }
      }

      const payload = {
        nombre: empNombre.trim(),
        cedula: empCedula.trim(),
        telefono: finalPhone || null,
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
        showToast('Empleado registrado en el catálogo', 'success');
      }

      invalidateCache('empleados_staff');
      setShowEmpleadoModal(false);
      setEditingEmpleado(null);
      resetEmpForm();
      loadData('staff', false);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleConfirmDeleteEmpleado = async () => {
    if (!empToDelete) return;
    try {
      await fetchApi(`/empleados/${empToDelete.id}`, { method: 'DELETE' });
      showToast(`Empleado "${empToDelete.nombre}" eliminado correctamente`, 'info');
      invalidateCache('empleados_staff');
      setShowDeleteEmpModal(false);
      setEmpToDelete(null);
      loadData('staff', false);
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar empleado', 'error');
    }
  };

  const resetEmpForm = () => {
    setEmpNombre('');
    setEmpCedula('');
    setEmpTelefono('');
    setEmpCargo('');
    setEmpTipoPago('');
    setEmpSalarioBase('0.00');
  };

  const handleTipoPagoChange = (val: string) => {
    setEmpTipoPago(val);
    const selectedMod = modalidadesPago.find((m) => m.nombre === val);
    if (selectedMod) {
      setEmpSalarioBase(selectedMod.valor_defecto.toString());
    } else {
      setEmpSalarioBase('0.00');
    }
  };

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
      invalidateCache('empleados_staff');
      loadData('staff', false);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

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
      invalidateCache('empleados_nomina');
      handleTabChange('nomina');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleMarcarPagado = async (pagoId: number) => {
    try {
      await fetchApi(`/nomina/${pagoId}/pagar`, { method: 'PATCH' });
      showToast('Liquidación marcada como pagada', 'success');
      invalidateCache('empleados_nomina');
      loadData('nomina', false);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateRole = async (userId: number, newRole: string) => {
    try {
      const isSelf = currentUser && currentUser.id === userId;

      if (isSelf && newRole === 'PENDIENTE') {
        logout();
        localStorage.setItem(
          'auth_flash_message',
          'Tu acceso ha sido revocado. Tu cuenta ha quedado en estado pendiente de aprobación.'
        );
        navigate(SEC_ROUTES.LOGIN, { replace: true });
        fetchApi(`/auth/usuarios/${userId}/rol`, {
          method: 'PATCH',
          body: JSON.stringify({ rol: newRole }),
        }).catch(() => {});
        return;
      }

      await fetchApi(`/auth/usuarios/${userId}/rol`, {
        method: 'PATCH',
        body: JSON.stringify({ rol: newRole }),
      });

      showToast(`Rol actualizado a "${newRole}"`, 'success');
      invalidateCache('empleados_roles');
      loadData('roles', false);
    } catch (err: any) {
      showToast(err.message || 'Error al actualizar el rol', 'error');
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    if (!userUsername.trim()) {
      showToast('El nombre de usuario es obligatorio', 'warning');
      return;
    }

    try {
      let finalPhone = userTelefono.trim().replace(/[^\d+]/g, '');
      if (finalPhone) {
        if (!finalPhone.startsWith('+593')) {
          if (finalPhone.startsWith('593')) {
            finalPhone = `+${finalPhone}`;
          } else {
            if (finalPhone.startsWith('0')) {
              finalPhone = finalPhone.substring(1);
            }
            finalPhone = `+593${finalPhone}`;
          }
        }
        const digitsOnly = finalPhone.replace(/\D/g, '');
        if (digitsOnly.length !== 12) {
          showToast('El número de teléfono debe tener 9 dígitos (ej: 99 999 9999)', 'warning');
          return;
        }
      }

      await fetchApi(`/auth/usuarios/${editingUser.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          username: userUsername.trim(),
          telefono: finalPhone ? finalPhone : null,
        }),
      });

      showToast('Datos de usuario actualizados correctamente', 'success');

      if (currentUser && currentUser.id === editingUser.id) {
        syncUser({ ...currentUser, username: userUsername.trim() });
      }

      invalidateCache('empleados_roles');
      setShowUserModal(false);
      setEditingUser(null);
      loadData('roles', false);
    } catch (err: any) {
      showToast(err.message || 'Error al actualizar usuario', 'error');
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      await fetchApi(`/auth/usuarios/${userToDelete.id}`, { method: 'DELETE' });
      showToast(`Usuario @${userToDelete.username} eliminado correctamente`, 'success');
      invalidateCache('empleados_roles');
      setShowDeleteUserModal(false);
      setUserToDelete(null);
      loadData('roles', false);
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar usuario', 'error');
    }
  };

  const handleToggleEmpleadoEstado = async (empleado: Empleado) => {
    const estadoInvertido = empleado.estado === false ? true : false;
    // Actualización optimista instantánea sin parpadeo ni desmontaje de la tabla
    setEmpleados((prev) =>
      prev.map((e) => (e.id === empleado.id ? { ...e, estado: estadoInvertido } : e))
    );
    try {
      await fetchApi(`/empleados/${empleado.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          estado: estadoInvertido,
        }),
      });
      showToast(`Usted ha ${estadoInvertido ? 'activado' : 'desactivado'} el registro de ${empleado.nombre}`, 'success');
      invalidateCache('empleados_staff');
      loadData('staff', false);
    } catch (error: any) {
      setEmpleados((prev) =>
        prev.map((e) => (e.id === empleado.id ? { ...e, estado: empleado.estado } : e))
      );
      showToast(error.message || 'Error al actualizar el estado', 'error');
    }
  };

  // Columnas para la Tabla de Personal
  const staffColumns: Column<Empleado>[] = [
    {
      key: 'nombre',
      header: 'Personal',
      width: '24%',
      render: (e) => {
        const initials = e.nombre
          .split(' ')
          .slice(0, 2)
          .map((w) => w[0])
          .join('')
          .toUpperCase();
        return (
          <div className="cargo-name-wrapper">
            <div className="cargo-avatar-box">{initials}</div>
            <div className="flex-col">
              <span className="cargo-name-text" title={e.nombre}>
                {e.nombre}
              </span>
              <span className="cargo-sub-text">
                CI: {e.cedula}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'cargo',
      header: 'Disciplina / Cargo',
      width: '19%',
      render: (e) => (
        <span className="cargo-desc-text">
          {e.cargo}
        </span>
      ),
    },
    {
      key: 'tipo_pago',
      header: 'Modalidad de Pago',
      width: '16%',
      render: (e) => (
        <span
          className={`pay-type-badge ${
            isTarifaPorHora(e.tipo_pago) ? 'pay-type-badge--hora' : 'pay-type-badge--fijo'
          }`}
        >
          {getPagoBadgeLabel(e.tipo_pago)}
        </span>
      ),
    },
    {
      key: 'salario_base',
      header: 'Salario / Tarifa',
      width: '13%',
      render: (e) => (
        <span className="pago-tarifa-badge">
          <Banknote size={15} />
          <span>
            ${Number(e.salario_base).toFixed(2)}
            {isTarifaPorHora(e.tipo_pago) && <span className="fs-sm fw-600">/h</span>}
          </span>
        </span>
      ),
    },
    {
      key: 'telefono',
      header: 'Teléfono',
      width: '8%',
      align: 'center',
      render: (e) => (
        <div className="flex-justify-center" onClick={(ev) => ev.stopPropagation()}>
          {e.telefono ? (
            <a
              href={`https://wa.me/${e.telefono.replace('+', '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp-action"
              title={`Contactar vía WhatsApp (${formatPhone(e.telefono)})`}
            >
              <Phone size={14} />
            </a>
          ) : (
            <span className="text-dim fs-md">---</span>
          )}
        </div>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '6%',
      align: 'center',
      render: (e) => (
        <div className="flex-justify-center" onClick={(ev) => ev.stopPropagation()}>
          <Toggle
            checked={e.estado !== false}
            onChange={() => handleToggleEmpleadoEstado(e)}
          />
        </div>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      width: '12%',
      align: 'right',
      render: (e) => (
        <div className="flex-align-center flex-justify-end gap-xs" onClick={(ev) => ev.stopPropagation()}>
          <button
            className="btn-card-action"
            onClick={() => {
              setTargetEmpAsistencia(e);
              setShowAsistenciaModal(true);
            }}
            title="Registrar asistencia de hoy"
          >
            <Clock size={14} />
          </button>
          <button
            className="btn-card-action"
            onClick={() => {
              setTargetEmpPago(e);
              setShowPagoModal(true);
            }}
            title="Generar liquidación de nómina"
          >
            <DollarSign size={14} />
          </button>
          <button
            className="btn-card-action"
            onClick={() => {
              setEditingEmpleado(e);
              setEmpNombre(e.nombre);
              setEmpCedula(e.cedula);
              let rawPhone = e.telefono || '';
              if (rawPhone.startsWith('+593')) {
                rawPhone = rawPhone.substring(4);
              } else if (rawPhone.startsWith('593')) {
                rawPhone = rawPhone.substring(3);
              } else if (rawPhone.startsWith('0')) {
                rawPhone = rawPhone.substring(1);
              }
              setEmpTelefono(formatPhoneInput(rawPhone));
              setEmpCargo(e.cargo);
              setEmpTipoPago(e.tipo_pago);
              setEmpSalarioBase(e.salario_base.toString());
              setShowEmpleadoModal(true);
            }}
            title="Editar empleado"
          >
            <Edit2 size={14} />
          </button>
          <button
            className="btn-card-action btn-card-action--delete"
            onClick={() => {
              setEmpToDelete(e);
              setShowDeleteEmpModal(true);
            }}
            title="Eliminar empleado"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  // Columnas para la Tabla de Roles y Permisos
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
      width: '18%',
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
      width: '22%',
      render: (u) =>
        u.rol === 'PENDIENTE' ? (
          <div className="flex-align-center gap-sm text-warning">
            <Clock size={14} />
            <span className="fw-600 fs-md">Pendiente de Aprobación</span>
          </div>
        ) : (
          <div className="flex-align-center gap-sm text-success">
            <ShieldCheck size={14} />
            <span className="fw-600 fs-md">Con Acceso Activo</span>
          </div>
        ),
    },
    {
      key: 'rol',
      header: 'Rol Asignado (Permisos)',
      width: '20%',
      render: (u) => (
        <RoleSelector
          currentRole={u.rol}
          isLocked={u.username === 'jscAdmin'}
          lockTooltip="Administrador Principal (Propietario Inmutable)"
          onSelectRole={(newRole) => handleUpdateRole(u.id, newRole)}
        />
      ),
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha de Registro',
      width: '14%',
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
      width: '6%',
      align: 'right',
      render: (u) => (
        <ActionButtons
          onEdit={
            u.username !== 'jscAdmin'
              ? () => {
                  setEditingUser(u);
                  setUserUsername(u.username);
                  let rawPhone = u.telefono || '';
                  if (rawPhone.startsWith('+593')) {
                    rawPhone = rawPhone.substring(4);
                  }
                  setUserTelefono(formatPhoneInput(rawPhone));
                  setShowUserModal(true);
                }
              : undefined
          }
          onDelete={
            u.username !== 'jscAdmin'
              ? () => {
                  setUserToDelete(u);
                  setShowDeleteUserModal(true);
                }
              : undefined
          }
          editTitle="Editar usuario y teléfono"
          deleteTitle="Eliminar usuario"
        />
      ),
    },
  ];

  // Columnas para la Tabla de Nómina y Liquidaciones
  const nominaColumns: Column<PagoEmpleado>[] = [
    {
      key: 'periodo',
      header: 'Período',
      width: '10%',
      render: (p) => <span className="cargo-name-text">{p.periodo}</span>,
    },
    {
      key: 'empleado_id',
      header: 'Personal',
      width: '22%',
      render: (p) => (
        <span className="cargo-name-text">
          {p.empleado?.nombre || `Empleado #${p.empleado_id}`}
        </span>
      ),
    },
    {
      key: 'monto_base',
      header: 'Monto Base',
      width: '12%',
      render: (p) => <span className="cargo-desc-text">${Number(p.monto_base).toFixed(2)}</span>,
    },
    {
      key: 'bonos',
      header: 'Bonos',
      width: '10%',
      render: (p) => (
        <span className="text-success fw-600 fs-md">
          +${Number(p.bonos).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'deducciones',
      header: 'Deducciones',
      width: '10%',
      render: (p) => (
        <span className="text-error fw-600 fs-md">
          -${Number(p.deducciones).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'total',
      header: 'Total Neto',
      width: '12%',
      render: (p) => (
        <span className="fw-700 text-primary fs-lg">
          ${Number(p.total).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '12%',
      render: (p) => (
        <span
          className={`pay-type-badge ${
            p.estado === 'PAGADO' ? 'pay-type-badge--fijo' : 'pay-type-badge--hora'
          }`}
        >
          {p.estado}
        </span>
      ),
    },
    {
      key: 'acciones',
      header: 'Acción',
      width: '12%',
      align: 'right',
      render: (p) => (
        <div className="text-right">
          {p.estado === 'PENDIENTE' ? (
            <button
              className="btn-empleado-action action-btn-pay"
              onClick={() => handleMarcarPagado(p.id)}
              title="Marcar como pagado"
            >
              <CheckCircle2 size={13} />
              <span>Pagar</span>
            </button>
          ) : (
            <span className="cargo-date-text">
              Pagado el {p.fecha_pago ? new Date(p.fecha_pago).toLocaleDateString('es-EC') : '---'}
            </span>
          )}
        </div>
      ),
    },
  ];

  // Renderizado dinámico y contextual de Estados Vacíos
  const renderEmptyState = (tab: 'staff' | 'roles' | 'nomina') => {
    if (loadError) {
      return (
        <EmptyState
          icon={<AlertTriangle size={36} className="text-warning" />}
          title="Problemas de conexión con el servidor"
          description="¡Ups! Tuvimos un problema al cargar la información. Por favor, intenta nuevamente en unos minutos."
          action={
            <Button variant="primary" onClick={() => loadData(tab, true)}>
              <RotateCcw size={16} />
              <span>Reintentar Conexión</span>
            </Button>
          }
        />
      );
    }

    if (tab === 'staff') {
      if (staffStatusFilter === 'inactive') {
        return (
          <EmptyState
            icon={<XCircle size={32} />}
            title="Sin personal inactivo"
            description="No se encontró personal con estado inactivo para los filtros seleccionados."
            action={
              <Button variant="secondary" onClick={() => setStaffStatusFilter('all')}>
                <RotateCcw size={16} />
                <span>Ver Todo el Personal</span>
              </Button>
            }
          />
        );
      }
      if (staffStatusFilter === 'active') {
        return (
          <EmptyState
            icon={<CheckCircle2 size={32} />}
            title="Sin personal activo"
            description="No se encontró personal con estado activo para los filtros seleccionados."
            action={
              <Button variant="secondary" onClick={() => setStaffStatusFilter('all')}>
                <RotateCcw size={16} />
                <span>Ver Todo el Personal</span>
              </Button>
            }
          />
        );
      }
      if (selectedStaffCard) {
        return (
          <EmptyState
            icon={<CreditCard size={32} />}
            title={`Sin personal con modalidad "${selectedStaffCard}"`}
            description={`No se encontró personal registrado bajo el esquema de ${selectedStaffCard}.`}
            action={
              <Button variant="secondary" onClick={() => setSelectedStaffCard(null)}>
                <RotateCcw size={16} />
                <span>Ver Todo el Personal</span>
              </Button>
            }
          />
        );
      }
      if (searchTerm.trim()) {
        return (
          <EmptyState
            icon={<Search size={32} />}
            title="No se encontraron resultados"
            description={`No hay coincidencias para "${searchTerm}".`}
            action={
              <Button variant="secondary" onClick={() => setSearchTerm('')}>
                <RotateCcw size={16} />
                <span>Limpiar Búsqueda</span>
              </Button>
            }
          />
        );
      }
      return (
        <EmptyState
          icon={<Users size={32} />}
          title="No hay personal registrado"
          description="Lleva el control del personal, sueldos fijos, tarifas por hora y asistencia diaria."
          action={
            <Button
              onClick={() => {
                setEditingEmpleado(null);
                resetEmpForm();
                setShowEmpleadoModal(true);
              }}
            >
              <Plus size={16} />
              <span>Registrar Primer Personal</span>
            </Button>
          }
        />
      );
    }

    if (tab === 'roles') {
      if (searchTerm.trim() || rolesFilter !== 'all') {
        return (
          <EmptyState
            icon={<Search size={32} />}
            title="No se encontraron resultados"
            description="No hay cuentas de usuario que coincidan con los filtros seleccionados."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setSearchTerm('');
                  setRolesFilter('all');
                }}
              >
                <RotateCcw size={16} />
                <span>Limpiar Filtros</span>
              </Button>
            }
          />
        );
      }
      return (
        <EmptyState
          icon={<Shield size={32} />}
          title="No hay cuentas registradas"
          description="Agrega cuentas de usuario con diferentes roles (ej. Administrador, Cajero, Instructor)."
        />
      );
    }

    // Nomina
    if (searchTerm.trim() || nominaFilter !== 'all') {
      return (
        <EmptyState
          icon={<Search size={32} />}
          title="No se encontraron liquidaciones"
          description="No hay registros de liquidación de nómina con los criterios actuales."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearchTerm('');
                setNominaFilter('all');
              }}
            >
              <RotateCcw size={16} />
              <span>Limpiar Filtros</span>
            </Button>
          }
        />
      );
    }
    return (
      <EmptyState
        icon={<ReceiptText size={32} />}
        title="No hay historial de nómina"
        description="Aquí aparecerán los registros de pagos y liquidaciones realizados al personal."
      />
    );
  };

  return (
    <div className="empleados-page">
      {/* 1. Header Bar & KPIs */}
      <div className="empleados-header-bar">
        <StatsScrollContainer>
          {loadError ? (
            <div className="stat-pill">
              <div className="stat-pill-icon stat-pill-icon--amber">
                <AlertTriangle size={18} />
              </div>
              <div className="stat-pill-info">
                <span className="stat-pill-label">SIN CONEXIÓN</span>
                <span className="stat-pill-value">--</span>
              </div>
            </div>
          ) : activeTab === 'staff' ? (
            <>
              {/* Tarjeta fija: Personal Total */}
              <div
                className={`stat-pill stat-pill-clickable ${!selectedStaffCard ? 'stat-pill--selected' : ''}`}
                onClick={() => {
                  setSelectedStaffCard(null);
                  setStaffPage(1);
                }}
                title="Mostrar todo el personal"
              >
                <div className="stat-pill-icon stat-pill-icon--primary">
                  <Users size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Personal</span>
                  <span className="stat-pill-value">{isLoading ? '...' : staffBackendStats.total}</span>
                </div>
              </div>

              {/* Tarjetas dinámicas ordenadas cronológicamente por modalidad */}
              {Object.entries(staffBackendStats.categorias || {}).map(([catName, count]) => {
                const isSelected = selectedStaffCard === catName;
                return (
                  <div
                    key={catName}
                    className={`stat-pill stat-pill-clickable ${isSelected ? 'stat-pill--selected' : ''}`}
                    onClick={() => {
                      setSelectedStaffCard((prev) => (prev === catName ? null : catName));
                      setStaffPage(1);
                    }}
                    title={`Filtrar por modalidad ${catName}`}
                  >
                    <div className="stat-pill-icon stat-pill-icon--primary">
                      <CreditCard size={18} />
                    </div>
                    <div className="stat-pill-info">
                      <span className="stat-pill-label">{catName}</span>
                      <span className="stat-pill-value">{isLoading ? '...' : count}</span>
                    </div>
                  </div>
                );
              })}
            </>
          ) : activeTab === 'roles' ? (
            <>
              <div className="stat-pill">
                <div className="stat-pill-icon stat-pill-icon--primary">
                  <Shield size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Total Cuentas</span>
                  <span className="stat-pill-value">{isLoading ? '...' : rolesStats.total}</span>
                </div>
              </div>
              <div className="stat-pill">
                <div className="stat-pill-icon stat-pill-icon--emerald">
                  <ShieldCheck size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Con Acceso Activo</span>
                  <span className="stat-pill-value">{isLoading ? '...' : rolesStats.activo}</span>
                </div>
              </div>
              <div className="stat-pill">
                <div className="stat-pill-icon stat-pill-icon--amber">
                  <Clock size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Pendientes</span>
                  <span className="stat-pill-value">{isLoading ? '...' : rolesStats.pendiente}</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="stat-pill">
                <div className="stat-pill-icon stat-pill-icon--primary">
                  <ReceiptText size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Liquidaciones</span>
                  <span className="stat-pill-value">{isLoading ? '...' : nominaStats.total}</span>
                </div>
              </div>
              <div className="stat-pill">
                <div className="stat-pill-icon stat-pill-icon--emerald">
                  <CheckCircle2 size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Pagadas</span>
                  <span className="stat-pill-value">{isLoading ? '...' : nominaStats.pagado}</span>
                </div>
              </div>
              <div className="stat-pill">
                <div className="stat-pill-icon stat-pill-icon--amber">
                  <Clock size={18} />
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">Pendientes</span>
                  <span className="stat-pill-value">{isLoading ? '...' : nominaStats.pendiente}</span>
                </div>
              </div>
            </>
          )}
        </StatsScrollContainer>

        {activeTab === 'staff' && (
          <button
            className="btn-primary-action"
            onClick={() => {
              if (loadError) return;
              setEditingEmpleado(null);
              resetEmpForm();
              setShowEmpleadoModal(true);
            }}
            disabled={Boolean(loadError) || isLoading}
            title={loadError ? 'Servidor sin conexión: No es posible crear personal en este momento' : 'Nuevo Personal'}
          >
            <Plus size={18} />
            <span>Nuevo Personal</span>
          </button>
        )}
      </div>

      {/* 2. Toolbar Estandarizada: Buscador a la Izquierda, Pestañas a la Derecha */}
      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder={
              activeTab === 'staff'
                ? 'Buscar personal por nombre, cédula o cargo...'
                : activeTab === 'roles'
                ? 'Buscar usuario o rol...'
                : 'Buscar liquidaciones de nómina...'
            }
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              if (activeTab === 'staff') setStaffPage(1);
              else if (activeTab === 'roles') setRolesPage(1);
              else setNominaPage(1);
            }}
            className="page-search-input"
          />
        </div>

        <div className="page-filter-pills">
          <button
            className={`filter-pill-btn ${activeTab === 'staff' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleTabChange('staff')}
          >
            <Users size={17} />
            <span>Personal</span>
          </button>

          <button
            className={`filter-pill-btn ${activeTab === 'roles' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleTabChange('roles')}
          >
            <KeyRound size={17} />
            <span>Permisos & Roles</span>
          </button>

          <button
            className={`filter-pill-btn ${activeTab === 'nomina' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleTabChange('nomina')}
          >
            <ReceiptText size={17} />
            <span>Nómina & Liquidaciones</span>
          </button>
        </div>
      </div>

      {/* 3. Contenido según la pestaña activa */}
      {activeTab === 'staff' ? (
        /* Pestaña 1: Personal */
        <div className="kardex-table-card animate-fade-in">
          <div className="catalogos-card-header mb-sm">
            <div className="catalogos-card-title-group">
              <div className="cargo-title-icon-box">
                <Users size={18} />
              </div>
              <h2 className="catalogos-card-title">Catálogo - Personal</h2>
            </div>

            <div className="table-segmented-filters">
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
          </div>

          {isLoading ? (
            <TableSpinnerLoader message="Cargando personal..." />
          ) : staffTotalItems > 0 ? (
            <>
              <Table
                columns={staffColumns}
                data={empleados}
                onRowClick={(row) => setSelectedEmpleadoForDetail(row)}
                className="empleados-table"
              />
              <Pagination
                currentPage={staffPage}
                totalItems={staffTotalItems}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setStaffPage}
                itemLabel="empleados"
              />
            </>
          ) : (
            renderEmptyState('staff')
          )}
        </div>
      ) : activeTab === 'roles' ? (
        /* Pestaña 2: Roles de Usuario */
        <div className="kardex-table-card animate-fade-in">
          <div className="catalogos-card-header mb-sm">
            <div className="catalogos-card-title-group">
              <div className="cargo-title-icon-box">
                <Shield size={18} />
              </div>
              <h2 className="catalogos-card-title">Gestión de Permisos & Cuentas</h2>
            </div>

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
          </div>

          {isLoading ? (
            <TableSpinnerLoader message="Cargando cuentas y permisos..." />
          ) : filteredUsuarios.length > 0 ? (
            <>
              <Table
                data={paginatedUsuarios}
                columns={usuariosColumns}
                className="empleados-table"
              />
              <Pagination
                currentPage={rolesPage}
                totalItems={filteredUsuarios.length}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setRolesPage}
                itemLabel="cuentas"
              />
            </>
          ) : (
            renderEmptyState('roles')
          )}
        </div>
      ) : activeTab === 'nomina' ? (
        /* Pestaña 3: Nómina & Liquidaciones */
        <div className="kardex-table-card animate-fade-in">
          <div className="catalogos-card-header mb-sm">
            <div className="catalogos-card-title-group">
              <div className="cargo-title-icon-box">
                <ReceiptText size={18} />
              </div>
              <h2 className="catalogos-card-title">Historial de Liquidaciones de Nómina</h2>
            </div>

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
          </div>

          {isLoading ? (
            <TableSpinnerLoader message="Cargando historial de liquidaciones..." />
          ) : filteredNomina.length > 0 ? (
            <>
              <Table
                data={paginatedNomina}
                columns={nominaColumns}
                className="empleados-table"
              />
              <Pagination
                currentPage={nominaPage}
                totalItems={filteredNomina.length}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setNominaPage}
                itemLabel="liquidaciones"
              />
            </>
          ) : (
            renderEmptyState('nomina')
          )}
        </div>
      ) : null}

      {/* 4. Modal: Crear / Editar Empleado */}
      <Modal
        isOpen={showEmpleadoModal}
        onClose={() => setShowEmpleadoModal(false)}
        title={editingEmpleado ? 'Editar Personal' : 'Nuevo Personal'}
        icon={editingEmpleado ? <UserCheck size={20} /> : <UserPlus size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowEmpleadoModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="empleadoForm">
              {editingEmpleado ? 'Guardar Cambios' : 'Guardar en Catálogo'}
            </Button>
          </>
        }
      >
        <form id="empleadoForm" onSubmit={handleSaveEmpleado} className="flex-col gap-xl">
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Nombres y Apellidos:</label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><User size={18} /></div>
                <input
                  type="text"
                  placeholder="Ej. Juan Pérez"
                  className="enterprise-input input-with-icon"
                  value={empNombre}
                  onChange={(e) => setEmpNombre(formatNombreInput(e.target.value))}
                  required
                  autoFocus
                />
              </div>
            </div>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Cédula:</label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><CreditCard size={18} /></div>
                <input
                  type="text"
                  placeholder="1234567890"
                  className="enterprise-input input-with-icon"
                  value={empCedula}
                  onChange={(e) => setEmpCedula(formatCedulaInput(e.target.value))}
                  required
                />
              </div>
            </div>
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Teléfono:</label>
            <div className="input-icon-wrapper">
              <div className="input-prefix-block">
                <Phone size={14} />
                <span>+593</span>
              </div>
              <input
                type="text"
                className="enterprise-input input-with-prefix input-mono"
                placeholder="## ### ####"
                maxLength={11}
                value={empTelefono}
                onChange={(e) => setEmpTelefono(formatPhoneInput(e.target.value))}
              />
            </div>
            <span className="fs-xs text-dim">
              Ingresa el número celular (ej: 99 999 9999). El prefijo internacional +593 se añadirá automáticamente.
            </span>
          </div>
          <div className="form-field-z-high">
            <div className="flex-justify-between">
              <label className="fs-xl fw-700">Disciplina / Cargo:</label>
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('catalogos_active_tab', 'disciplinas');
                  setShowEmpleadoModal(false);
                  navigate(SEC_ROUTES.PARAMETROS_RRHH, { state: { tab: 'disciplinas' } });
                }}
                className="btn-modal-action-link"
              >
                + Gestionar
              </button>
            </div>
            <CargoSelector
              cargos={cargos}
              selectedCargo={empCargo}
              onSelectCargo={(val) => setEmpCargo(val)}
            />
          </div>
          <div className="form-field-z-mid">
            <div className="flex-justify-between">
              <label className="fs-xl fw-700">Modalidad de Pago:</label>
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('catalogos_active_tab', 'modalidades');
                  setShowEmpleadoModal(false);
                  navigate(SEC_ROUTES.PARAMETROS_RRHH, { state: { tab: 'modalidades' } });
                }}
                className="btn-modal-action-link"
              >
                + Gestionar
              </button>
            </div>
            <TipoPagoSelector
              modalidades={modalidadesPago}
              value={empTipoPago}
              onChange={handleTipoPagoChange}
            />
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              {isTarifaPorHora(empTipoPago) ? 'Tarifa por Hora ($):' : 'Salario Base Mensual ($):'}
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><DollarSign size={18} /></div>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input input-with-icon input-mono"
                value={empSalarioBase}
                onChange={(e) => setEmpSalarioBase(e.target.value)}
                required
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* 5. Modal: Confirmar Eliminación de Empleado */}
      {empToDelete && (
        <ConfirmDialog
          isOpen={showDeleteEmpModal}
          onClose={() => setShowDeleteEmpModal(false)}
          onConfirm={handleConfirmDeleteEmpleado}
          title="Eliminar Personal"
          message={<>¿Está seguro de dar de baja al instructor o empleado <strong className="text-main">{empToDelete.nombre}</strong>?</>}
          confirmText="Eliminar Personal"
        />
      )}

      {/* 6. Modal: Detalle del Personal */}
      <Modal
        isOpen={Boolean(selectedEmpleadoForDetail)}
        onClose={() => setSelectedEmpleadoForDetail(null)}
        title="Detalle del Personal"
        icon={<UserCheck size={20} />}
        maxWidth="560px"
        footer={
          <Button variant="secondary" onClick={() => setSelectedEmpleadoForDetail(null)}>
            Cerrar
          </Button>
        }
      >
        {selectedEmpleadoForDetail && (
          <div className="detail-modal-container">
            <div className="detail-modal-hero">
              <div className="detail-hero-avatar">
                {selectedEmpleadoForDetail.nombre
                  .trim()
                  .charAt(0)
                  .toUpperCase()}
              </div>
              <div className="detail-hero-info">
                <h4 className="detail-hero-title">{selectedEmpleadoForDetail.nombre.toUpperCase()}</h4>
                <span className="detail-hero-subtitle">{selectedEmpleadoForDetail.cargo.toUpperCase()}</span>
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-card-item">
                <span className="detail-card-label">
                  <CheckCircle2 size={15} />
                  <span>Estado del Registro</span>
                </span>
                <span className={`detail-status-pill ${selectedEmpleadoForDetail.estado !== false ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
                  {selectedEmpleadoForDetail.estado !== false ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                  <span>{selectedEmpleadoForDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <CreditCard size={15} />
                  <span>Cédula de Identidad</span>
                </span>
                <span className="detail-card-value text-mono">
                  {selectedEmpleadoForDetail.cedula}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Phone size={15} />
                  <span>Teléfono</span>
                </span>
                <span className="detail-card-value text-mono">
                  {selectedEmpleadoForDetail.telefono ? (
                    <a
                      href={`https://wa.me/${selectedEmpleadoForDetail.telefono.replace('+', '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-whatsapp"
                      title="Contactar vía WhatsApp"
                    >
                      <span>{formatPhone(selectedEmpleadoForDetail.telefono)}</span>
                    </a>
                  ) : (
                    <span className="text-dim">No registrado</span>
                  )}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Banknote size={15} />
                  <span>Modalidad de Pago</span>
                </span>
                <span className="detail-card-value">
                  {getPagoBadgeLabel(selectedEmpleadoForDetail.tipo_pago)}
                </span>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <DollarSign size={15} />
                  <span>{isTarifaPorHora(selectedEmpleadoForDetail.tipo_pago) ? 'Tarifa por Hora' : 'Salario Base'}</span>
                </span>
                <span className="detail-card-value detail-card-value--price">
                  ${Number(selectedEmpleadoForDetail.salario_base).toFixed(2)}
                  {isTarifaPorHora(selectedEmpleadoForDetail.tipo_pago) && <span className="fs-xs fw-600"> / hora</span>}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Calendar size={15} />
                  <span>Fecha de Creación</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedEmpleadoForDetail.fecha_creacion)}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Clock size={15} />
                  <span>Última Actualización</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedEmpleadoForDetail.fecha_actualizacion || selectedEmpleadoForDetail.fecha_creacion)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* 7. Modal: Registrar Asistencia */}
      <Modal
        isOpen={showAsistenciaModal}
        onClose={() => setShowAsistenciaModal(false)}
        title={`Registrar Asistencia: ${targetEmpAsistencia?.nombre || ''}`}
        icon={<Clock size={20} />}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowAsistenciaModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="asistenciaForm">
              Registrar Asistencia
            </Button>
          </>
        }
      >
        <form id="asistenciaForm" onSubmit={handleSaveAsistencia} className="flex-col gap-xl">
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Hora de Entrada:</label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><Clock size={18} /></div>
                <input
                  type="time"
                  className="enterprise-input input-with-icon"
                  value={asisEntrada}
                  onChange={(e) => setAsisEntrada(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Hora de Salida:</label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><Clock size={18} /></div>
                <input
                  type="time"
                  className="enterprise-input input-with-icon"
                  value={asisSalida}
                  onChange={(e) => setAsisSalida(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Horas Trabajadas:</label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><Clock size={18} /></div>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="24"
                className="enterprise-input input-with-icon input-mono"
                value={asisHoras}
                onChange={(e) => setAsisHoras(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Observación (Opcional):</label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><AlignLeft size={18} /></div>
              <input
                type="text"
                placeholder="Ej. Clase matutina de Krav Maga"
                className="enterprise-input input-with-icon"
                value={asisObservacion}
                onChange={(e) => setAsisObservacion(e.target.value)}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* 8. Modal: Generar Pago Nómina */}
      <Modal
        isOpen={showPagoModal}
        onClose={() => setShowPagoModal(false)}
        title={`Liquidar Nómina: ${targetEmpPago?.nombre || ''}`}
        icon={<DollarSign size={20} />}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowPagoModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="pagoForm">
              Generar Liquidación
            </Button>
          </>
        }
      >
        <form id="pagoForm" onSubmit={handleSavePago} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Período de Liquidación:</label>
            <input
              type="month"
              className="enterprise-input input-mono"
              value={pagoPeriodo}
              onChange={(e) => setPagoPeriodo(e.target.value)}
              required
            />
          </div>
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Bonos Adicionales ($):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input input-mono"
                value={pagoBonos}
                onChange={(e) => setPagoBonos(e.target.value)}
              />
            </div>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Deducciones ($):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input input-mono"
                value={pagoDeducciones}
                onChange={(e) => setPagoDeducciones(e.target.value)}
              />
            </div>
          </div>
          <div className="nomina-summary-box flex-justify-between flex-align-center">
            <span className="text-dim">Monto Base Contratado:</span>
            <span className="fw-800 text-main fs-lg">
              ${Number(targetEmpPago?.salario_base || 0).toFixed(2)}
            </span>
          </div>
        </form>
      </Modal>

      {/* 9. Modal: Editar Usuario y Teléfono */}
      <Modal
        isOpen={showUserModal}
        onClose={() => setShowUserModal(false)}
        title={`Editar Usuario @${editingUser?.username || ''}`}
        icon={<UserCheck size={20} />}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowUserModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="userForm">
              Guardar Cambios
            </Button>
          </>
        }
      >
        <form id="userForm" onSubmit={handleSaveUser} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Nombre de Usuario:</label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><User size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                value={userUsername}
                onChange={(e) => setUserUsername(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Teléfono (WhatsApp):</label>
            <div className="input-icon-wrapper">
              <div className="input-prefix-block">
                <Phone size={14} />
                <span>+593</span>
              </div>
              <input
                type="text"
                className="enterprise-input input-with-prefix input-mono"
                placeholder="## ### ####"
                maxLength={11}
                value={userTelefono}
                onChange={(e) => setUserTelefono(formatPhoneInput(e.target.value))}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* 10. Modal: Confirmar Eliminación de Usuario */}
      {userToDelete && (
        <ConfirmDialog
          isOpen={showDeleteUserModal}
          onClose={() => setShowDeleteUserModal(false)}
          onConfirm={handleConfirmDeleteUser}
          title="Eliminar Cuenta de Usuario"
          message={
            <>
              ¿Está seguro de eliminar la cuenta del usuario <strong className="text-main">@{userToDelete.username}</strong>? Esta acción revocará todos sus permisos de acceso.
            </>
          }
          confirmText="Eliminar Cuenta"
        />
      )}
    </div>
  );
};
export default Empleados;
