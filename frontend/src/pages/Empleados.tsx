import React, { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Users,
  User,
  UserPlus,
  UserCheck,
  CreditCard,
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
  ReceiptText,
  Phone,
  AlertTriangle,
  ShieldCheck,
  Award,
  AlignLeft,
} from 'lucide-react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { Button } from '../components/Button';
import { Textarea } from '../components/Textarea';
import { Pagination } from '../components/Pagination';
import { Table, type Column } from '../components/Table';
import { RoleSelector } from '../components/RoleSelector';
import { CargoSelector, type CargoItem } from '../components/CargoSelector';
import { TipoPagoSelector } from '../components/TipoPagoSelector';
import { useAuthStore } from '../store/authStore';
import { SEC_ROUTES } from '../utils/routeSecurity';
import { formatNombreInput, formatCedulaInput } from '../utils/formatters';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';
import './Empleados.css';

const formatPhoneObfuscated = (phone: string | null | undefined) => {
  if (!phone) return '---';
  const cleanPhone = phone.replace(/\s+/g, '');
  if (cleanPhone.startsWith('+593') && cleanPhone.length >= 13) {
    const p1 = cleanPhone.substring(0, 4);
    const p2 = cleanPhone.substring(4, 6);
    const p3 = cleanPhone.substring(cleanPhone.length - 4);
    return `${p1} ${p2} *** ${p3}`;
  }
  return phone;
};

const formatPhoneInput = (val: string) => {
  let digits = val.replace(/\D/g, '');
  if (digits.startsWith('0')) digits = digits.substring(1);
  if (digits.length > 9) digits = digits.substring(0, 9);
  
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
  return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
};

const formatDateTime = (dateStr?: string | null) => {
  if (!dateStr) return '---';
  const d = new Date(dateStr);
  const datePart = d.toLocaleDateString('es-EC');
  const timePart = d.toLocaleTimeString('es-EC', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return `${datePart} - ${timePart}`;
};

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
  const [activeTab, setActiveTab] = useState<'staff' | 'roles' | 'nomina' | 'cargos'>(
    stateTab === 'usuarios' ? 'roles' : stateTab === 'cargos' ? 'cargos' : 'staff'
  );

  const { showToast } = useToast();

  // Data states
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [pagosNomina, setPagosNomina] = useState<PagoEmpleado[]>([]);
  const [cargos, setCargos] = useState<CargoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal 1: Nuevo / Editar Empleado
  const [showEmpleadoModal, setShowEmpleadoModal] = useState(false);
  const [editingEmpleado, setEditingEmpleado] = useState<Empleado | null>(null);
  const [empNombre, setEmpNombre] = useState('');
  const [empCedula, setEmpCedula] = useState('');
  const [empTelefono, setEmpTelefono] = useState('');
  const [empCargo, setEmpCargo] = useState('');
  const [empTipoPago, setEmpTipoPago] = useState<'FIJO' | 'POR_HORA' | ''>('');
  const [empSalarioBase, setEmpSalarioBase] = useState('450.00');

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

  // Modal 4: Editar Usuario (Usuario y Teléfono)
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UsuarioSistema | null>(null);
  const [userUsername, setUserUsername] = useState('');
  const [userTelefono, setUserTelefono] = useState('');

  // Modal 5: Confirmar Eliminación Lógica de Usuario
  const [showDeleteUserModal, setShowDeleteUserModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UsuarioSistema | null>(null);

  // Modal 6: Crear / Editar Disciplina & Cargo
  const [showCargoModal, setShowCargoModal] = useState(false);
  const [editingCargo, setEditingCargo] = useState<CargoItem | null>(null);
  const [cargoNombre, setCargoNombre] = useState('');
  const [cargoDescripcion, setCargoDescripcion] = useState('');

  // Modal 7: Confirmar Eliminación de Disciplina / Cargo
  const [showDeleteCargoModal, setShowDeleteCargoModal] = useState(false);
  const [cargoToDelete, setCargoToDelete] = useState<CargoItem | null>(null);

  // Modal closing animation state
  const [closingModal, setClosingModal] = useState<string | null>(null);

  const closeModal = (modalKey: string, onClose: () => void) => {
    setClosingModal(modalKey);
    setTimeout(() => {
      onClose();
      setClosingModal(null);
    }, 210);
  };

  // 1. Cargar datos
  const loadData = async () => {
    setIsLoading(true);
    try {
      // Siempre cargar catálogo de cargos para el selector
      const cargosRes = await fetchApi('/cargos');
      setCargos(cargosRes.data || []);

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

  const filteredCargos = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return cargos;
    return cargos.filter(
      (c) =>
        c.nombre.toLowerCase().includes(term) ||
        (c.descripcion && c.descripcion.toLowerCase().includes(term))
    );
  }, [cargos, searchTerm]);

  const filteredNomina = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return pagosNomina;
    return pagosNomina.filter(
      (p) =>
        p.periodo.toLowerCase().includes(term) ||
        (p.empleado?.nombre && p.empleado.nombre.toLowerCase().includes(term)) ||
        p.estado.toLowerCase().includes(term)
    );
  }, [pagosNomina, searchTerm]);

  // Paginación Inteligente (5 filas por página para tablas, 6 para tarjetas)
  const ITEMS_PER_PAGE = 5;
  const STAFF_PER_PAGE = 6;
  const [cargoPage, setCargoPage] = useState(1);
  const [usuariosPage, setUsuariosPage] = useState(1);
  const [nominaPage, setNominaPage] = useState(1);
  const [staffPage, setStaffPage] = useState(1);

  // Reiniciar a página 1 al cambiar de búsqueda o pestaña
  useEffect(() => {
    setCargoPage(1);
    setUsuariosPage(1);
    setNominaPage(1);
    setStaffPage(1);
  }, [searchTerm, activeTab]);

  const paginatedCargos = useMemo(() => {
    const start = (cargoPage - 1) * ITEMS_PER_PAGE;
    return filteredCargos.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCargos, cargoPage]);

  const paginatedUsuarios = useMemo(() => {
    const start = (usuariosPage - 1) * ITEMS_PER_PAGE;
    return filteredUsuarios.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredUsuarios, usuariosPage]);

  const paginatedNomina = useMemo(() => {
    const start = (nominaPage - 1) * ITEMS_PER_PAGE;
    return filteredNomina.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredNomina, nominaPage]);

  const paginatedStaff = useMemo(() => {
    const start = (staffPage - 1) * STAFF_PER_PAGE;
    return filteredStaff.slice(start, start + STAFF_PER_PAGE);
  }, [filteredStaff, staffPage]);

  // 4. Guardar / Editar Empleado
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
        showToast('Empleado registrado en la nómina', 'success');
      }

      closeModal('empleado', () => {
        setShowEmpleadoModal(false);
        setEditingEmpleado(null);
        resetEmpForm();
      });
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
    setEmpCargo('');
    setEmpTipoPago('');
    setEmpSalarioBase('450.00');
  };

  const handleTipoPagoChange = (val: 'FIJO' | 'POR_HORA') => {
    setEmpTipoPago(val);
    if (val === 'FIJO') {
      if (!empSalarioBase || empSalarioBase === '2.81' || empSalarioBase === '0.00' || empSalarioBase === '600.00') {
        setEmpSalarioBase('450.00');
      }
    } else if (val === 'POR_HORA') {
      if (!empSalarioBase || empSalarioBase === '450.00' || empSalarioBase === '600.00' || empSalarioBase === '0.00') {
        // Tarifa por hora legal estándar en Ecuador: Salario básico ($450) / 160 horas laborales al mes = $2.81/hora
        setEmpSalarioBase('2.81');
      }
    }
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
      closeModal('asistencia', () => {
        setShowAsistenciaModal(false);
        setTargetEmpAsistencia(null);
      });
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
      closeModal('pago', () => {
        setShowPagoModal(false);
        setTargetEmpPago(null);
      });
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
      const isSelf = currentUser && currentUser.id === userId;

      // Optimistic logout for self-revocation (PENDIENTE)
      if (isSelf && newRole === 'PENDIENTE') {
        logout();
        localStorage.setItem(
          'auth_flash_message',
          'Tu acceso ha sido revocado. Tu cuenta ha quedado en estado pendiente de aprobación.'
        );
        navigate(SEC_ROUTES.LOGIN, { replace: true });
        
        // Fire and forget backend update to avoid UI lag
        fetchApi(`/auth/usuarios/${userId}/rol`, {
          method: 'PATCH',
          body: JSON.stringify({ rol: newRole }),
        }).catch(() => {});
        return;
      }

      const res = await fetchApi<{ data: { id: number; username: string; rol: string }; token?: string }>(
        `/auth/usuarios/${userId}/rol`,
        {
          method: 'PATCH',
          body: JSON.stringify({ rol: newRole }),
        }
      );

      // Si el usuario actual se modificó a sí mismo:
      if (isSelf) {
        // Actualizar datos del usuario actual y token en el store inmediatamente
        syncUser({ ...currentUser, rol: newRole }, res.token);
        
        // Si ya no es ADMIN y está en una ruta que requiere ADMIN (como RRHH), redirigir al Dashboard
        if (newRole !== 'ADMIN') {
          showToast(`Tu rol ha cambiado a ${newRole}. Permisos actualizados.`, 'info');
          navigate(SEC_ROUTES.DASHBOARD, { replace: true });
          return;
        } else {
          showToast(`Tu rol ha cambiado a ${newRole}. Permisos actualizados.`, 'info');
        }
      } else {
        showToast('Rol de usuario actualizado correctamente', 'success');
      }

      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al actualizar rol', 'error');
    }
  };

  // 9. Guardar Edición de Usuario (Usuario y Teléfono)
  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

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

      closeModal('user', () => {
        setShowUserModal(false);
        setEditingUser(null);
      });
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al actualizar usuario', 'error');
    }
  };

  // 10. Confirmar Eliminación de Usuario
  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;

    try {
      await fetchApi(`/auth/usuarios/${userToDelete.id}`, { method: 'DELETE' });
      showToast(`Usuario @${userToDelete.username} eliminado correctamente`, 'success');
      closeModal('deleteUser', () => {
        setShowDeleteUserModal(false);
        setUserToDelete(null);
      });
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar usuario', 'error');
    }
  };

  // 11. Guardar Disciplina / Cargo (Crear o Editar)
  const handleSaveCargo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cargoNombre.trim()) {
      showToast('El nombre de la disciplina o cargo es obligatorio', 'warning');
      return;
    }

    if (cargoDescripcion.trim().length > 100) {
      showToast('La descripción no puede superar los 100 caracteres', 'warning');
      return;
    }

    try {
      const payload = {
        nombre: cargoNombre.trim(),
        descripcion: cargoDescripcion.trim() ? cargoDescripcion.trim() : null,
      };

      if (editingCargo) {
        await fetchApi(`/cargos/${editingCargo.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Disciplina o cargo actualizado correctamente', 'success');
      } else {
        await fetchApi('/cargos', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Nueva disciplina o cargo registrado', 'success');
      }

      closeModal('cargo', () => {
        setShowCargoModal(false);
        setEditingCargo(null);
        setCargoNombre('');
        setCargoDescripcion('');
      });
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al guardar disciplina o cargo', 'error');
    }
  };

  // 12. Confirmar Eliminación de Disciplina / Cargo
  const handleConfirmDeleteCargo = async () => {
    if (!cargoToDelete) return;

    try {
      await fetchApi(`/cargos/${cargoToDelete.id}`, { method: 'DELETE' });
      showToast(`Disciplina "${cargoToDelete.nombre}" eliminada`, 'success');
      closeModal('deleteCargo', () => {
        setShowDeleteCargoModal(false);
        setCargoToDelete(null);
      });
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar disciplina', 'error');
    }
  };

  const nominaColumns: Column<PagoEmpleado>[] = [
    {
      key: 'periodo',
      header: 'Período',
      width: '10%',
      render: (p) => <span className="fw-700">{p.periodo}</span>,
    },
    {
      key: 'empleado_id',
      header: 'Instructor / Empleado',
      width: '22%',
      render: (p) => (
        <span className="text-main fw-800">
          {p.empleado?.nombre || `Empleado #${p.empleado_id}`}
        </span>
      ),
    },
    {
      key: 'monto_base',
      header: 'Monto Base',
      width: '12%',
      render: (p) => <span>${Number(p.monto_base).toFixed(2)}</span>,
    },
    {
      key: 'bonos',
      header: 'Bonos',
      width: '10%',
      render: (p) => (
        <span className="text-success">
          +${Number(p.bonos).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'deducciones',
      header: 'Deducciones',
      width: '10%',
      render: (p) => (
        <span className="text-error">
          -${Number(p.deducciones).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'total',
      header: 'Total Neto',
      width: '12%',
      render: (p) => (
        <span className="fw-800 text-primary fs-xl">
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
            <span className="fs-sm text-dim">
              Pagado el {p.fecha_pago ? new Date(p.fecha_pago).toLocaleDateString('es-EC') : '---'}
            </span>
          )}
        </div>
      ),
    },
  ];

  const usuariosColumns: Column<UsuarioSistema>[] = [
    {
      key: 'username',
      header: 'Usuario',
      width: '20%',
      render: (u) => (
        <span className="fw-800 text-main">@{u.username}</span>
      ),
    },
    {
      key: 'telefono',
      header: 'Teléfono',
      width: '18%',
      render: (u) => (
        <span className="text-mono">
          {u.telefono ? (
            <a
              href={`https://wa.me/${u.telefono.replace('+', '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="link-whatsapp"
              title="Contactar vía WhatsApp"
            >
              <Phone size={13} className="text-dim" />
              <span>{formatPhoneObfuscated(u.telefono)}</span>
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
      render: (u) => (
        u.rol === 'PENDIENTE' ? (
          <div className="flex-align-center gap-sm text-warning">
            <Clock size={14} />
            <span className="fw-700 fs-md">Pendiente de Aprobación</span>
          </div>
        ) : (
          <div className="flex-align-center gap-sm text-success">
            <ShieldCheck size={14} />
            <span className="fw-700 fs-md">Con Acceso Activo</span>
          </div>
        )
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
          <span className="text-main fs-md text-nowrap">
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
        <div className="flex-justify-end gap-sm">
          {u.username !== 'jscAdmin' && (
            <button
              className="btn-card-action"
              onClick={() => {
                setEditingUser(u);
                setUserUsername(u.username);
                let rawPhone = u.telefono || '';
                if (rawPhone.startsWith('+593')) {
                  rawPhone = rawPhone.substring(4);
                }
                setUserTelefono(formatPhoneInput(rawPhone));
                setShowUserModal(true);
              }}
              title="Editar usuario y teléfono"
            >
              <Edit2 size={13} />
            </button>
          )}
          {u.username !== 'jscAdmin' && (
            <button
              className="btn-card-action btn-card-action--delete"
              onClick={() => {
                setUserToDelete(u);
                setShowDeleteUserModal(true);
              }}
              title="Eliminar usuario"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      ),
    },
  ];

  const cargosColumns: Column<CargoItem>[] = [
    {
      key: 'nombre',
      header: 'Disciplina / Cargo',
      width: '22%',
      render: (c) => (
        <div className="flex-align-center gap-lg">
          <div className="avatar-placeholder">
            {c.nombre.trim().charAt(0).toUpperCase()}
          </div>
          <span className="cargo-title-text">{c.nombre}</span>
        </div>
      ),
    },
    {
      key: 'descripcion',
      header: 'Descripción',
      width: '30%',
      render: (c) => (
        <div className="cargo-desc-cell">
          {c.descripcion || <span className="text-dim">Sin descripción</span>}
        </div>
      ),
    },
    {
      key: 'empleados_count',
      header: 'Personal Asignado',
      width: '20%',
      align: 'center',
      render: (c) => (
        <div className="flex-justify-center">
          <span className={`badge-outline text-nowrap ${(c.empleados_count || 0) > 0 ? 'active' : 'inactive'}`}>
            <Users size={20} />
            <span>{c.empleados_count || 0} asignado(s)</span>
          </span>
        </div>
      ),
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha de Registro',
      width: '20%',
      align: 'center',
      render: (c) => (
        <div className="flex-justify-center">
          <span className="text-main fs-md text-nowrap">
            {formatDateTime(c.fecha_creacion)}
          </span>
        </div>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      width: '8%',
      align: 'right',
      render: (c) => (
        <div className="flex-justify-end gap-sm">
          <button
            className="btn-card-action"
            onClick={() => {
              setEditingCargo(c);
              setCargoNombre(c.nombre);
              setCargoDescripcion(c.descripcion || '');
              setShowCargoModal(true);
            }}
            title="Editar disciplina o cargo"
          >
            <Edit2 size={14} />
          </button>
          <button
            className="btn-card-action btn-card-action--delete"
            onClick={() => {
              setCargoToDelete(c);
              setShowDeleteCargoModal(true);
            }}
            title="Eliminar disciplina o cargo"
            disabled={(c.empleados_count || 0) > 0}
          >
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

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
              <span className="stat-pill-label">Instructores / Cargos</span>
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
            <span>Nuevo Personal</span>
          </button>
        )}

        {activeTab === 'cargos' && (
          <button
            className="btn-primary-action"
            onClick={() => {
              setEditingCargo(null);
              setCargoNombre('');
              setCargoDescripcion('');
              setShowCargoModal(true);
            }}
          >
            <Plus size={18} />
            <span>Nueva Disciplina</span>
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
                : activeTab === 'nomina'
                ? 'Buscar liquidaciones de nómina...'
                : 'Buscar disciplina o cargo...'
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
            <Users size={17} />
            <span>Instructores & Cargos</span>
          </button>

          <button
            className={`filter-pill-btn ${activeTab === 'cargos' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveTab('cargos')}
          >
            <Award size={17} />
            <span>Disciplinas & Cargos</span>
          </button>

          <button
            className={`filter-pill-btn ${activeTab === 'roles' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveTab('roles')}
          >
            <KeyRound size={17} />
            <span>Permisos & Roles</span>
          </button>

          <button
            className={`filter-pill-btn ${activeTab === 'nomina' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveTab('nomina')}
          >
            <ReceiptText size={17} />
            <span>Nómina & Liquidaciones</span>
          </button>
        </div>
      </div>

      {/* 3. Contenido según la pestaña activa */}
      {activeTab === 'staff' ? (
        /* Pestaña 1: Instructores & Cargos */
        filteredStaff.length > 0 ? (
          <div>
            <div className="empleados-cards-grid animate-fade-in">
              {paginatedStaff.map((e) => {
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

                      <div className="flex-align-center gap-sm">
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
                      <div className="flex-col gap-xs">
                        <span className="fs-xs text-muted fw-600">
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

                      <div className="flex-col align-end gap-xs">
                        <span className="fs-xs text-muted fw-600">
                          {e.tipo_pago === 'FIJO' ? 'Salario Base:' : 'Tarifa / Hora:'}
                        </span>
                        <span className="pay-amount-tag">
                          ${Number(e.salario_base).toFixed(2)}
                          {e.tipo_pago === 'POR_HORA' && <span className="fs-sm fw-600">/h</span>}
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
            <Pagination
              currentPage={staffPage}
              totalItems={filteredStaff.length}
              itemsPerPage={STAFF_PER_PAGE}
              onPageChange={setStaffPage}
              itemLabel="instructores"
            />
          </div>
        ) : isLoading ? (
          <div className="empleados-cards-grid animate-fade-in">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="empleado-card skeleton-loading" style={{ height: '320px' }}></div>
            ))}
          </div>
        ) : (
          <div className="servicios-empty-state">
            <div className="empty-icon-orb">
              <Users size={32} />
            </div>
            <div className="empty-state-text">
              <h3>
                {empleados.length === 0
                  ? 'No hay personal registrado'
                  : `No se encontró personal para "${searchTerm.trim()}"`}
              </h3>
              <p>
                {empleados.length === 0
                  ? 'Lleva el control del personal de instructores o cargos, sueldos fijos, tarifas por hora y asistencia diaria.'
                  : 'No hay ningún instructor que coincida con el criterio de búsqueda. Puedes limpiar la búsqueda o registrar un nuevo empleado.'}
              </p>
            </div>
            <div className="flex-justify-center flex-wrap gap-xl">
              <Button
                onClick={() => {
                  setEditingEmpleado(null);
                  resetEmpForm();
                  setShowEmpleadoModal(true);
                }}
              >
                <Plus size={16} />
                <span>
                  {empleados.length > 0
                    ? 'Registrar Nuevo Personal'
                    : 'Registrar Primer Personal'}
                </span>
              </Button>
              {searchTerm.trim() && (
                <Button variant="secondary" onClick={() => setSearchTerm('')}>
                  Limpiar Búsqueda
                </Button>
              )}
            </div>
          </div>
        )
      ) : activeTab === 'roles' ? (
        /* Pestaña 2: Roles de Usuario */
        <div className="kardex-table-card animate-fade-in">
          <div className="flex-justify-between mb-sm">
            <div className="flex-align-center gap-md">
              <Shield size={20} className="text-primary" />
              <h3 className="m-0 fs-2xl fw-800">Gestión de Permisos & Cuentas</h3>
            </div>
            <span className="fs-md text-dim">
              {filteredUsuarios.length} cuentas registradas
            </span>
          </div>

          <div className="overflow-x-auto">
            <Table
              data={paginatedUsuarios}
              columns={usuariosColumns}
              className="empleados-table"
            />
          </div>
          <Pagination
            currentPage={usuariosPage}
            totalItems={filteredUsuarios.length}
            itemsPerPage={ITEMS_PER_PAGE}
            onPageChange={setUsuariosPage}
            itemLabel="cuentas"
          />
        </div>
      ) : activeTab === 'nomina' ? (
        /* Pestaña 3: Nómina & Liquidaciones */
        <div className="kardex-table-card animate-fade-in">
          <div className="flex-justify-between mb-sm">
            <h3 className="m-0 fs-2xl fw-800">Historial de Liquidaciones de Nómina</h3>
            <span className="fs-md text-dim">
              {filteredNomina.length} pagos registrados
            </span>
          </div>

          <div className="overflow-x-auto">
            <Table
              data={paginatedNomina}
              columns={nominaColumns}
              className="empleados-table"
            />
          </div>
          <Pagination
            currentPage={nominaPage}
            totalItems={filteredNomina.length}
            itemsPerPage={ITEMS_PER_PAGE}
            onPageChange={setNominaPage}
            itemLabel="liquidaciones"
          />
        </div>
      ) : (
        /* Pestaña 4: Disciplinas & Cargos */
        <div className="kardex-table-card animate-fade-in">
          <div className="flex-justify-between flex-wrap gap-lg mb-sm">
            <div className="flex-align-center gap-md">
              <Award size={20} className="text-primary" />
              <h3 className="m-0 fs-2xl fw-800">Catálogo de Disciplinas & Cargos</h3>
            </div>
            <span className="fs-lg text-dim">
              {filteredCargos.length} {filteredCargos.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>

          {filteredCargos.length > 0 ? (
            <div className="overflow-x-auto">
              <Table
                columns={cargosColumns}
                data={paginatedCargos}
                className="empleados-table"
              />
              <Pagination
                currentPage={cargoPage}
                totalItems={filteredCargos.length}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setCargoPage}
                itemLabel="disciplinas"
              />
            </div>
          ) : (
            <div className="servicios-empty-state" style={{ padding: '3rem 1rem' }}>
              <div className="empty-icon-orb">
                <Award size={32} />
              </div>
              <div className="empty-state-text">
                <h3>
                  {cargos.length === 0
                    ? 'No hay disciplinas ni cargos registrados'
                    : `No se encontraron disciplinas para "${searchTerm.trim()}"`}
                </h3>
                <p>
                  {cargos.length === 0
                    ? 'Registra los cargos y disciplinas del personal (ej. Krav Maga, Boxeo, Calistenia, Recepción, etc.) para asignarlos fácilmente al personal.'
                    : 'No existe ninguna disciplina o cargo que coincida con tu búsqueda. Puedes limpiar el filtro o registrar una nueva disciplina.'}
                </p>
              </div>
              <div className="flex-justify-center flex-wrap gap-xl">
                <Button
                  onClick={() => {
                    setEditingCargo(null);
                    setCargoNombre('');
                    setCargoDescripcion('');
                    setShowCargoModal(true);
                  }}
                >
                  <Plus size={16} />
                  <span>
                    {cargos.length > 0
                      ? 'Registrar Nueva Disciplina'
                      : 'Registrar Primera Disciplina'}
                  </span>
                </Button>
                {searchTerm.trim() && (
                  <Button variant="secondary" onClick={() => setSearchTerm('')}>
                    Limpiar Búsqueda
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Modal: Crear / Editar Empleado */}
      {showEmpleadoModal && (
        <div className={`pos-modal-overlay ${closingModal === 'empleado' ? 'is-closing' : ''}`} onClick={() => closeModal('empleado', () => setShowEmpleadoModal(false))}>
          <div className={`pos-modal-card ${closingModal === 'empleado' ? 'is-closing' : ''}`} onClick={(e) => e.stopPropagation()}>
            <div className="pos-modal-header">
              <div className="flex-align-center gap-lg">
                {editingEmpleado ? (
                  <UserCheck size={20} className="text-primary" />
                ) : (
                  <UserPlus size={20} className="text-primary" />
                )}
                <h3 className="m-0 fs-2xl fw-800">{editingEmpleado ? 'Editar Personal' : 'Nuevo Personal'}</h3>
              </div>
              <button className="pos-modal-close-btn" type="button" onClick={() => closeModal('empleado', () => setShowEmpleadoModal(false))}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveEmpleado}>
              <div className="pos-modal-body flex-col gap-xl">
                <div className="flex-col gap-sm">
                  <label className="fs-xl fw-700">Nombres y Apellidos Completos:</label>
                  <div className="input-icon-wrapper">
                    <div className="input-icon">
                      <User size={18} />
                    </div>
                    <input
                      type="text"
                      placeholder="Ej. Juan Pérez"
                      className="enterprise-input input-with-icon"
                      value={empNombre}
                      onChange={(e) => setEmpNombre(formatNombreInput(e.target.value))}
                      required
                    />
                  </div>
                </div>

                <div className="flex-col gap-sm">
                  <label className="fs-xl fw-700">Cédula:</label>
                  <div className="input-icon-wrapper">
                    <div className="input-icon">
                      <CreditCard size={18} />
                    </div>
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

                <div className="flex-col gap-sm">
                  <label className="fs-xl fw-700">Teléfono:</label>
                  <div className="input-icon-wrapper">
                    <div className="input-prefix-block">
                      <Phone size={14} />
                      <span>+593</span>
                    </div>
                    <input
                      type="text"
                      className="enterprise-input input-with-prefix"
                      style={{ fontFamily: 'var(--font-mono)' }}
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

                <div className="flex-col gap-sm">
                  <div className="flex-justify-between">
                    <label className="fs-xl fw-700">Disciplina / Cargo:</label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowEmpleadoModal(false);
                        setActiveTab('cargos');
                      }}
                      className="btn-modal-action-link"
                    >
                      + Gestionar Disciplinas
                    </button>
                  </div>
                  <CargoSelector
                    cargos={cargos}
                    selectedCargo={empCargo}
                    onSelectCargo={(val) => setEmpCargo(val)}
                  />
                </div>

                <div className="grid-2-cols gap-xl">
                  <div className="flex-col gap-sm">
                    <label className="fs-xl fw-700">Modalidad de Pago:</label>
                    <TipoPagoSelector
                      value={empTipoPago}
                      onChange={handleTipoPagoChange}
                    />
                  </div>

                  <div className="flex-col gap-sm">
                    <label className="fs-xl fw-700">
                      {empTipoPago === 'POR_HORA'
                        ? 'Tarifa por Hora ($):'
                        : empTipoPago === 'FIJO'
                        ? 'Sueldo Base ($):'
                        : 'Sueldo Base ($):'}
                    </label>
                    <div className="input-icon-wrapper">
                      <div className="input-icon">
                        <DollarSign size={18} />
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="enterprise-input input-with-icon"
                        value={empSalarioBase}
                        onChange={(e) => setEmpSalarioBase(e.target.value)}
                        placeholder={empTipoPago === 'POR_HORA' ? '2.81' : '450.00'}
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pos-modal-footer mt-xl">
                <Button variant="secondary" type="button" onClick={() => closeModal('empleado', () => setShowEmpleadoModal(false))}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingEmpleado ? 'Guardar Cambios' : 'Guardar en Nómina'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Modal: Registrar Asistencia */}
      {showAsistenciaModal && targetEmpAsistencia && (
        <div className={`pos-modal-overlay ${closingModal === 'asistencia' ? 'is-closing' : ''}`} onClick={() => closeModal('asistencia', () => setShowAsistenciaModal(false))}>
          <div className={`pos-modal-card ${closingModal === 'asistencia' ? 'is-closing' : ''}`} onClick={(e) => e.stopPropagation()}>
            <div className="pos-modal-header">
              <div className="flex-align-center gap-lg">
                <Clock size={20} className="text-primary" />
                <div>
                  <h3 className="m-0 fs-2xl fw-800">Registrar Asistencia Diaria</h3>
                  <span className="fs-md text-primary">
                    {targetEmpAsistencia.nombre} ({targetEmpAsistencia.cargo})
                  </span>
                </div>
              </div>
              <button className="pos-modal-close-btn" type="button" onClick={() => closeModal('asistencia', () => setShowAsistenciaModal(false))}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveAsistencia}>
              <div className="pos-modal-body flex-col gap-xl">
                <div className="grid-2-cols gap-xl">
                  <div className="flex-col gap-sm">
                    <label className="fs-xl fw-700">Hora Entrada:</label>
                    <div className="input-icon-wrapper">
                      <div className="input-icon">
                        <Clock size={18} />
                      </div>
                      <input
                        type="time"
                        className="enterprise-input input-with-icon"
                        value={asisEntrada}
                        onChange={(e) => setAsisEntrada(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex-col gap-sm">
                    <label className="fs-xl fw-700">Hora Salida:</label>
                    <div className="input-icon-wrapper">
                      <div className="input-icon">
                        <Clock size={18} />
                      </div>
                      <input
                        type="time"
                        className="enterprise-input input-with-icon"
                        value={asisSalida}
                        onChange={(e) => setAsisSalida(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex-col gap-sm">
                  <label className="fs-xl fw-700">Horas Trabajadas:</label>
                  <div className="input-icon-wrapper">
                    <div className="input-icon">
                      <Clock size={18} />
                    </div>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      className="enterprise-input input-with-icon"
                      value={asisHoras}
                      onChange={(e) => setAsisHoras(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="flex-col gap-sm">
                  <label className="fs-xl fw-700">Observación / Clases Impartidas:</label>
                  <div className="input-icon-wrapper">
                    <div className="input-icon">
                      <AlignLeft size={18} />
                    </div>
                    <input
                      type="text"
                      className="enterprise-input input-with-icon"
                      placeholder="ej. Clase matutina de Krav Maga y Kickboxing"
                      value={asisObservacion}
                      onChange={(e) => setAsisObservacion(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="pos-modal-footer mt-xl">
                <Button variant="secondary" type="button" onClick={() => closeModal('asistencia', () => setShowAsistenciaModal(false))}>
                  Cancelar
                </Button>
                <Button type="submit">
                  Guardar Asistencia
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Modal: Generar Pago / Liquidación Nómina */}
      {showPagoModal && targetEmpPago && (
        <div className={`pos-modal-overlay ${closingModal === 'pago' ? 'is-closing' : ''}`} onClick={() => closeModal('pago', () => setShowPagoModal(false))}>
          <div className={`pos-modal-card ${closingModal === 'pago' ? 'is-closing' : ''}`} onClick={(e) => e.stopPropagation()}>
            <div className="pos-modal-header">
              <div className="flex-align-center gap-lg">
                <ReceiptText size={20} className="text-primary" />
                <div>
                  <h3 className="m-0 fs-2xl fw-800">Generar Liquidación de Nómina</h3>
                  <span className="fs-md text-primary">
                    {targetEmpPago.nombre} ({targetEmpPago.tipo_pago === 'FIJO' ? 'Sueldo Fijo' : 'Por Hora'})
                  </span>
                </div>
              </div>
              <button className="pos-modal-close-btn" type="button" onClick={() => closeModal('pago', () => setShowPagoModal(false))}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSavePago}>
              <div className="pos-modal-body flex-col gap-xl">
                <div className="flex-col gap-sm">
                  <label className="fs-xl fw-700">Período (Año-Mes):</label>
                  <div className="input-icon-wrapper">
                    <div className="input-icon">
                      <Clock size={18} />
                    </div>
                    <input
                      type="month"
                      className="enterprise-input input-with-icon"
                      value={pagoPeriodo}
                      onChange={(e) => setPagoPeriodo(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid-2-cols gap-xl">
                  <div className="flex-col gap-sm">
                    <label className="fs-xl fw-700">Bonos Extra ($):</label>
                    <div className="input-icon-wrapper">
                      <div className="input-icon">
                        <DollarSign size={18} />
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="enterprise-input input-with-icon"
                        value={pagoBonos}
                        onChange={(e) => setPagoBonos(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex-col gap-sm">
                    <label className="fs-xl fw-700">Deducciones ($):</label>
                    <div className="input-icon-wrapper">
                      <div className="input-icon">
                        <DollarSign size={18} />
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="enterprise-input input-with-icon"
                        value={pagoDeducciones}
                        onChange={(e) => setPagoDeducciones(e.target.value)}
                      />
                    </div>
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
                  <div className="flex-justify-between mb-xs">
                    <span>Sueldo Base:</span>
                    <strong>${Number(targetEmpPago.salario_base).toFixed(2)}</strong>
                  </div>
                  <div className="flex-justify-between text-primary fw-800">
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

              <div className="pos-modal-footer mt-xl">
                <Button variant="secondary" type="button" onClick={() => closeModal('pago', () => setShowPagoModal(false))}>
                  Cancelar
                </Button>
                <Button type="submit" icon={<DollarSign size={16} />}>
                  Generar Liquidación
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 4: Editar Usuario (Usuario y Teléfono) */}
      {showUserModal && editingUser && (
        <div className={`pos-modal-overlay ${closingModal === 'user' ? 'is-closing' : ''}`} onClick={() => closeModal('user', () => setShowUserModal(false))}>
          <div className={`pos-modal-card w-full ${closingModal === 'user' ? 'is-closing' : ''}`} style={{ maxWidth: "440px" }} onClick={(e) => e.stopPropagation()}>
            <div className="pos-modal-header">
              <div className="flex-align-center gap-lg">
                <KeyRound size={20} className="text-primary" />
                <h3 className="m-0 fs-2xl fw-800">Editar Cuenta de Usuario</h3>
              </div>
              <button className="pos-modal-close-btn" type="button" onClick={() => closeModal('user', () => setShowUserModal(false))}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveUser}>
              <div className="pos-modal-body flex-col gap-xl">
                <div className="flex-col gap-sm">
                  <label className="fs-xl fw-700">Nombre de Usuario:</label>
                  <div className="input-icon-wrapper">
                    <div className="input-icon">
                      <User size={18} />
                    </div>
                    <input
                      type="text"
                      className="enterprise-input input-with-icon"
                      value={userUsername}
                      onChange={(e) => setUserUsername(e.target.value)}
                      disabled={editingUser.username === 'jscAdmin'}
                      required
                    />
                  </div>
                  {editingUser.username === 'jscAdmin' && (
                    <span className="fs-sm text-warning">
                      🔒 El nombre del Administrador Principal no se puede cambiar.
                    </span>
                  )}
                </div>

                <div className="flex-col gap-sm">
                  <label className="fs-xl fw-700">Teléfono de Contacto (WhatsApp):</label>
                  <div className="input-icon-wrapper">
                    <div className="input-prefix-block">
                      <Phone size={14} />
                      <span>+593</span>
                    </div>
                    <input
                      type="text"
                      className="enterprise-input input-with-prefix"
                      style={{ fontFamily: 'var(--font-mono)' }}
                      placeholder="## ### ####"
                      maxLength={11}
                      value={userTelefono}
                      onChange={(e) => setUserTelefono(formatPhoneInput(e.target.value))}
                    />
                  </div>
                  <span className="fs-xs text-dim">
                    Ingresa el número celular (ej: 99 999 9999). El prefijo internacional +593 se añadirá automáticamente.
                  </span>
                </div>
              </div>

              <div className="pos-modal-footer mt-xl">
                <Button variant="secondary" type="button" onClick={() => closeModal('user', () => setShowUserModal(false))}>
                  Cancelar
                </Button>
                <Button type="submit">
                  Guardar Cambios
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 5: Confirmar Eliminación de Usuario */}
      {showDeleteUserModal && userToDelete && (
        <div className={`pos-modal-overlay ${closingModal === 'deleteUser' ? 'is-closing' : ''}`} onClick={() => closeModal('deleteUser', () => setShowDeleteUserModal(false))}>
          <div className={`pos-modal-card w-full ${closingModal === 'deleteUser' ? 'is-closing' : ''}`} style={{ maxWidth: "420px" }} onClick={(e) => e.stopPropagation()}>
            <div className="pos-modal-header">
              <div className="flex-align-center gap-lg">
                <AlertTriangle size={20} className="text-error" />
                <h3 className="m-0 fs-2xl fw-800">Eliminar Usuario</h3>
              </div>
              <button className="pos-modal-close-btn" type="button" onClick={() => closeModal('deleteUser', () => setShowDeleteUserModal(false))}>
                <X size={18} />
              </button>
            </div>

            <div className="pos-modal-body flex-col text-center" style={{ gap: "0.75rem", padding: "0.75rem 0" }}>
              <p className="m-0 fs-lg text-secondary" style={{ lineHeight: 1.5 }}>
                ¿Está seguro de que desea eliminar la cuenta del usuario{' '}
                <strong className="text-main">@{userToDelete.username}</strong>?
              </p>
            </div>

            <div className="pos-modal-footer mt-sm">
              <Button variant="secondary" type="button" onClick={() => closeModal('deleteUser', () => setShowDeleteUserModal(false))}>
                Cancelar
              </Button>
              <Button variant="danger" type="button" onClick={handleConfirmDeleteUser} icon={<Trash2 size={16} />}>
                Eliminar Usuario
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 6: Crear / Editar Disciplina & Cargo */}
      {showCargoModal && (
        <div className={`pos-modal-overlay ${closingModal === 'cargo' ? 'is-closing' : ''}`} onClick={() => closeModal('cargo', () => setShowCargoModal(false))}>
          <div className={`pos-modal-card w-full ${closingModal === 'cargo' ? 'is-closing' : ''}`} style={{ maxWidth: "440px" }} onClick={(e) => e.stopPropagation()}>
            <div className="pos-modal-header">
              <div className="flex-align-center gap-lg">
                <Award size={20} className="text-primary" />
                <h3 className="m-0 fs-2xl fw-800">
                  {editingCargo ? 'Editar Disciplina / Cargo' : 'Nueva Disciplina / Cargo'}
                </h3>
              </div>
              <button className="pos-modal-close-btn" type="button" onClick={() => closeModal('cargo', () => setShowCargoModal(false))}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCargo}>
              <div className="pos-modal-body flex-col gap-xl">
                <div className="flex-col gap-sm">
                  <label className="fs-xl fw-700">Nombre de la Disciplina / Cargo:</label>
                  <div className="input-icon-wrapper">
                    <div className="input-icon">
                      <Award size={18} />
                    </div>
                    <input
                      type="text"
                      className="enterprise-input input-with-icon"
                      placeholder="ej. Boxeo, Calistenia, Krav Maga, Recepción..."
                      value={cargoNombre}
                      onChange={(e) => setCargoNombre(e.target.value)}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <Textarea
                  label="Descripción"
                  optional
                  icon={<AlignLeft size={16} />}
                  rows={3}
                  placeholder="ej. Instrucción en técnicas de combate, acondicionamiento físico..."
                  value={cargoDescripcion}
                  onChange={(e) => setCargoDescripcion(e.target.value)}
                  showCount
                  maxLength={100}
                />
              </div>

              <div className="pos-modal-footer mt-xl">
                <Button variant="secondary" type="button" onClick={() => closeModal('cargo', () => setShowCargoModal(false))}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingCargo ? 'Guardar Cambios' : 'Registrar Disciplina'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 7: Confirmar Eliminación de Disciplina / Cargo */}
      {showDeleteCargoModal && cargoToDelete && (
        <div className={`pos-modal-overlay ${closingModal === 'deleteCargo' ? 'is-closing' : ''}`} onClick={() => closeModal('deleteCargo', () => setShowDeleteCargoModal(false))}>
          <div className={`pos-modal-card w-full ${closingModal === 'deleteCargo' ? 'is-closing' : ''}`} style={{ maxWidth: "420px" }} onClick={(e) => e.stopPropagation()}>
            <div className="pos-modal-header">
              <div className="flex-align-center gap-lg">
                <AlertTriangle size={20} className="text-error" />
                <h3 className="m-0 fs-2xl fw-800">Eliminar Disciplina</h3>
              </div>
              <button className="pos-modal-close-btn" type="button" onClick={() => closeModal('deleteCargo', () => setShowDeleteCargoModal(false))}>
                <X size={18} />
              </button>
            </div>

            <div className="pos-modal-body flex-col text-center" style={{ gap: "0.75rem", padding: "0.75rem 0" }}>
              <p className="m-0 fs-lg text-secondary" style={{ lineHeight: 1.5 }}>
                ¿Está seguro de que desea eliminar la disciplina o cargo{' '}
                <strong className="text-main">"{cargoToDelete.nombre}"</strong>?
              </p>
            </div>

            <div className="pos-modal-footer mt-sm">
              <Button variant="secondary" type="button" onClick={() => closeModal('deleteCargo', () => setShowDeleteCargoModal(false))}>
                Cancelar
              </Button>
              <Button variant="danger" type="button" onClick={handleConfirmDeleteCargo} icon={<Trash2 size={16} />}>
                Eliminar Disciplina
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
