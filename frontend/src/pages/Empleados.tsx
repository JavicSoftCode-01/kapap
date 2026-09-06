import React, { useEffect, useState, useMemo, useRef } from 'react';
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
  ChevronLeft,
  ChevronRight,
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
  TrendingUp,
  TrendingDown,
  AlertCircle,
  FileText,
  Lock,
  Camera,
  Upload,
  X,
} from 'lucide-react';
import { FieldHint } from '../components/FieldHint';
import { Textarea } from '../components/Textarea';
import { MetodoDesembolsoSelector } from '../components/MetodoDesembolsoSelector';
import { EnterpriseDatePicker } from '../components/EnterpriseDatePicker';
import { fetchApi, uploadFileApi } from '../services/api';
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
import { formatNombreInput, formatCedulaInput, formatDate, formatDateTime, formatPhone, formatPhoneInput } from '../utils/formatters';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toggle } from '../components/Toggle';
import { EmptyState } from '../components/EmptyState';
import { HorarioConfigurator, type HorarioDia } from '../components/HorarioConfigurator';
import { AsistenciaGrid } from '../components/AsistenciaGrid';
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

const getSalarioInputLabel = (tipoPago?: string | null): string => {
  if (isTarifaPorHora(tipoPago)) return 'Tarifa por Hora ($):';
  if (!tipoPago) return 'Salario Base ($):';
  const badge = getPagoBadgeLabel(tipoPago);
  return `Salario Base ${badge} ($):`;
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
  fecha_inicio_labores?: string;
  horario_laboral?: string | null;
  horarios?: HorarioDia[];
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

interface DetallePago {
  id?: number;
  pago_empleado_id?: number;
  tipo: 'INGRESO' | 'DEDUCCION' | string;
  concepto: string;
  monto: number | string;
  fecha_creacion?: string;
}

interface AbonoPago {
  id?: number;
  pago_empleado_id?: number;
  monto: number | string;
  metodo_pago: string;
  referencia?: string | null;
  observacion?: string | null;
  fecha_pago: string;
}

interface PagoEmpleado {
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

function formatTimeTo24hWithSuffix(timeStr: string): string {
  const clean = (timeStr || '').trim();
  const match = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return clean;
  const hours = parseInt(match[1], 10);
  const minutes = match[2];
  const period = hours >= 12 ? 'pm' : 'am';
  const formattedHours = String(hours).padStart(2, '0');
  return `${formattedHours}:${minutes} ${period}`;
}

function formatHorarioDisplay(horario?: string | null): string[] {
  if (!horario || !horario.trim()) return [];

  const formatRange = (rangeStr: string) => {
    const parts = rangeStr.split('-').map((s) => s.trim());
    if (parts.length === 2) {
      return `${formatTimeTo24hWithSuffix(parts[0])} a ${formatTimeTo24hWithSuffix(parts[1])}`;
    }
    return rangeStr;
  };

  if (horario.includes('/')) {
    const turnos = horario.split('/').map((t) => t.trim()).filter(Boolean);
    return turnos.map((t, idx) => `Turno ${idx + 1}: ${formatRange(t)}.`);
  }

  return [`${formatRange(horario)}.`];
}

function getHorasDiferencia(entrada: string, salida: string): number {
  if (!entrada || !salida || !entrada.includes(':') || !salida.includes(':')) return 0;
  const [h1, m1] = entrada.split(':').map(Number);
  const [h2, m2] = salida.split(':').map(Number);
  const diffMin = (h2 * 60 + m2) - (h1 * 60 + m1);
  return Number((diffMin / 60).toFixed(2));
}

function addOneHour(timeStr: string): string {
  if (!timeStr || !timeStr.includes(':')) return '02:00';
  const [h, m] = timeStr.split(':').map(Number);
  const nextH = (h + 1) % 24;
  return `${String(nextH).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function computePeriodoString(
  tipoPeriodo: string,
  fechaInicioStr: string,
  fechaFinStr: string
): string {
  if (!fechaInicioStr) return '';
  const [y1, m1, d1] = fechaInicioStr.split('-').map(Number);
  const dInicio = new Date(y1, m1 - 1, d1);
  const dFin = fechaFinStr ? (() => {
    const [y2, m2, d2] = fechaFinStr.split('-').map(Number);
    return new Date(y2, m2 - 1, d2);
  })() : dInicio;

  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const formatDisplay = (d: Date) => {
    const da = String(d.getDate()).padStart(2, '0');
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    return `${da}/${mo}`;
  };

  const getISOWeek = (d: Date) => {
    const target = new Date(d.valueOf());
    const dayNr = (d.getDay() + 6) % 7;
    target.setDate(target.getDate() - dayNr + 3);
    const firstThursday = target.valueOf();
    target.setMonth(0, 1);
    if (target.getDay() !== 4) {
      target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
    }
    return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
  };

  const tipo = (tipoPeriodo || '').toUpperCase();

  if (tipo === 'DIARIO') {
    return `Jornada Diaria #${dInicio.getDate()} (${formatDisplay(dInicio)}/${dInicio.getFullYear()})`;
  }

  if (tipo === 'POR_HORA') {
    const weekNo = getISOWeek(dInicio);
    return `Pago por Horas - Semana #${weekNo} (${formatDisplay(dInicio)} - ${formatDisplay(dFin)}/${dFin.getFullYear()})`;
  }

  if (tipo === 'SEMANAL') {
    const weekNo = getISOWeek(dInicio);
    return `Semana #${weekNo} (${formatDisplay(dInicio)} - ${formatDisplay(dFin)}/${dFin.getFullYear()})`;
  }

  if (tipo === 'QUINCENAL') {
    const isFirst = dInicio.getDate() <= 15;
    const qNum = isFirst ? 1 : 2;
    return `Quincena #${qNum} - ${monthNames[dInicio.getMonth()]} (${formatDisplay(dInicio)} - ${formatDisplay(dFin)}/${dFin.getFullYear()})`;
  }

  if (tipo === 'MENSUAL') {
    const monthNo = dInicio.getMonth() + 1;
    const monthLabel = monthNames[dInicio.getMonth()];
    const isFullMonth = dInicio.getDate() === 1 && dFin.getDate() === new Date(dFin.getFullYear(), dFin.getMonth() + 1, 0).getDate();
    if (isFullMonth) {
      return `Mes #${monthNo} - ${monthLabel} ${dInicio.getFullYear()}`;
    }
    return `Mes #${monthNo} - ${monthLabel} (${formatDisplay(dInicio)} - ${formatDisplay(dFin)}/${dFin.getFullYear()})`;
  }

  return `Período #${getISOWeek(dInicio)} (${formatDisplay(dInicio)} - ${formatDisplay(dFin)}/${dFin.getFullYear()})`;
}

function getInitialPeriodForModality(tipoPago: string, ultimoPago?: any, empleado?: Empleado | null) {
  const lower = (tipoPago || '').toLowerCase().trim();
  const now = new Date();

  const formatDateYMD = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const da = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${da}`;
  };

  // Fecha formal en que el colaborador empieza a laborar
  let fechaInicioLabores: Date = new Date();
  const rawInicio = empleado?.fecha_inicio_labores || empleado?.fecha_creacion;
  if (rawInicio) {
    const parts = String(rawInicio).split('T')[0].split('-');
    if (parts.length === 3) {
      fechaInicioLabores = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0);
    }
  }

  if (lower.includes('hora')) {
    let startDate = new Date();
    startDate.setDate(now.getDate() - 6);

    if (ultimoPago && ultimoPago.fecha_fin) {
      const parts = String(ultimoPago.fecha_fin).split('T')[0].split('-');
      if (parts.length === 3) {
        const lastEnd = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        lastEnd.setDate(lastEnd.getDate() + 1);
        if (lastEnd <= now) {
          startDate = lastEnd;
        }
      }
    } else if (fechaInicioLabores) {
      startDate = fechaInicioLabores;
    }

    const startStr = formatDateYMD(startDate);
    let endStr = formatDateYMD(now);
    if (startDate > now) {
      endStr = startStr;
    }
    return {
      tipo_periodo: 'POR_HORA',
      periodo: computePeriodoString('POR_HORA', startStr, endStr),
      fecha_inicio: startStr,
      fecha_fin: endStr,
    };
  }

  if (lower.startsWith('diar') || lower.includes('diario') || lower.includes('diaria')) {
    let targetDate = new Date();
    if (ultimoPago && ultimoPago.fecha_fin) {
      const parts = String(ultimoPago.fecha_fin).split('T')[0].split('-');
      if (parts.length === 3) {
        const nextD = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        nextD.setDate(nextD.getDate() + 1);
        targetDate = nextD;
      }
    } else if (fechaInicioLabores) {
      targetDate = fechaInicioLabores;
    }
    const todayStr = formatDateYMD(targetDate);
    return {
      tipo_periodo: 'DIARIO',
      periodo: computePeriodoString('DIARIO', todayStr, todayStr),
      fecha_inicio: todayStr,
      fecha_fin: todayStr,
    };
  }

  if (lower.startsWith('seman') || lower.includes('semanal')) {
    let startDate: Date;
    let endDate: Date;

    if (ultimoPago && ultimoPago.fecha_fin) {
      // Si ya tiene pagos previos: el nuevo ciclo inicia exactamente el día después del corte previo
      const parts = String(ultimoPago.fecha_fin).split('T')[0].split('-');
      if (parts.length === 3) {
        const lastFin = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        startDate = new Date(lastFin);
        startDate.setDate(lastFin.getDate() + 1);
        endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 6);
      } else {
        startDate = new Date();
        endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 6);
      }
    } else {
      // Primer ciclo de labores: arranca estrictamente en la fecha de inicio de labores configurada
      startDate = new Date(fechaInicioLabores);
      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 6);
    }

    const startStr = formatDateYMD(startDate);
    const endStr = formatDateYMD(endDate);

    return {
      tipo_periodo: 'SEMANAL',
      periodo: computePeriodoString('SEMANAL', startStr, endStr),
      fecha_inicio: startStr,
      fecha_fin: endStr,
    };
  }

  if (lower.startsWith('quincen') || lower.includes('quincenal')) {
    let startDate: Date;
    let endDate: Date;

    if (ultimoPago && ultimoPago.fecha_fin) {
      const parts = String(ultimoPago.fecha_fin).split('T')[0].split('-');
      if (parts.length === 3) {
        const lastFin = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        startDate = new Date(lastFin);
        startDate.setDate(lastFin.getDate() + 1);
      } else {
        const isFirst = now.getDate() <= 15;
        startDate = new Date(now.getFullYear(), now.getMonth(), isFirst ? 1 : 16);
      }
    } else {
      const isFirst = now.getDate() <= 15;
      startDate = new Date(now.getFullYear(), now.getMonth(), isFirst ? 1 : 16);
    }

    if (startDate.getDate() <= 15) {
      endDate = new Date(startDate.getFullYear(), startDate.getMonth(), 15);
    } else {
      endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
    }

    if (fechaInicioLabores && fechaInicioLabores > startDate && fechaInicioLabores <= endDate) {
      startDate = fechaInicioLabores;
    }

    const startStr = formatDateYMD(startDate);
    const endStr = formatDateYMD(endDate);

    return {
      tipo_periodo: 'QUINCENAL',
      periodo: computePeriodoString('QUINCENAL', startStr, endStr),
      fecha_inicio: startStr,
      fecha_fin: endStr,
    };
  }

  // MENSUAL
  let startMonthDate: Date;
  let endMonthDate: Date;

  if (ultimoPago && ultimoPago.fecha_fin) {
    const parts = String(ultimoPago.fecha_fin).split('T')[0].split('-');
    if (parts.length === 3) {
      const lastFin = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      startMonthDate = new Date(lastFin);
      startMonthDate.setDate(lastFin.getDate() + 1);
      endMonthDate = new Date(startMonthDate.getFullYear(), startMonthDate.getMonth() + 1, 0);
    } else {
      startMonthDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endMonthDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    }
  } else {
    startMonthDate = new Date(fechaInicioLabores);
    endMonthDate = new Date(startMonthDate.getFullYear(), startMonthDate.getMonth() + 1, 0);
  }

  if (fechaInicioLabores && fechaInicioLabores > startMonthDate && fechaInicioLabores <= endMonthDate) {
    startMonthDate = fechaInicioLabores;
  }

  const startStr = formatDateYMD(startMonthDate);
  const endStr = formatDateYMD(endMonthDate);

  return {
    tipo_periodo: 'MENSUAL',
    periodo: computePeriodoString('MENSUAL', startStr, endStr),
    fecha_inicio: startStr,
    fecha_fin: endStr,
  };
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
  const [nominaFilter, setNominaFilter] = useState<'all' | 'pendiente' | 'parcial' | 'pagado'>('all');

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
  const [empFechaInicioLabores, setEmpFechaInicioLabores] = useState(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [empHorarios, setEmpHorarios] = useState<HorarioDia[]>([]);
  const [empHorarioTipo, setEmpHorarioTipo] = useState<'partido' | 'continuo'>('partido');
  const [empTurno1Entrada, setEmpTurno1Entrada] = useState('06:00');
  const [empTurno1Salida, setEmpTurno1Salida] = useState('08:00');
  const [empTurno2Entrada, setEmpTurno2Entrada] = useState('16:00');
  const [empTurno2Salida, setEmpTurno2Salida] = useState('22:00');
  const [empContinuoEntrada, setEmpContinuoEntrada] = useState('07:00');
  const [empContinuoSalida, setEmpContinuoSalida] = useState('17:00');

  // Resumen reactivo del horario laboral
  const computedHorarioLaboral = useMemo(() => {
    if (empHorarioTipo === 'partido') {
      return `${empTurno1Entrada} - ${empTurno1Salida} / ${empTurno2Entrada} - ${empTurno2Salida}`;
    }
    return `${empContinuoEntrada} - ${empContinuoSalida}`;
  }, [empHorarioTipo, empTurno1Entrada, empTurno1Salida, empTurno2Entrada, empTurno2Salida, empContinuoEntrada, empContinuoSalida]);

  // Previsualización dinámica del primer ciclo en Nuevo Personal
  const previewPrimerCiclo = useMemo(() => {
    if (!empTipoPago || !empFechaInicioLabores) return '';
    const tempEmp: any = {
      fecha_inicio_labores: empFechaInicioLabores,
      tipo_pago: empTipoPago,
    };
    const res = getInitialPeriodForModality(empTipoPago, null, tempEmp);
    return res.periodo;
  }, [empTipoPago, empFechaInicioLabores]);

  // Modal 2: Eliminar Empleado
  const [showDeleteEmpModal, setShowDeleteEmpModal] = useState(false);
  const [empToDelete, setEmpToDelete] = useState<Empleado | null>(null);

  // Modal 3: Registrar Asistencia y Calendario Dinámico
  const [showAsistenciaModal, setShowAsistenciaModal] = useState(false);
  const [targetEmpAsistencia, setTargetEmpAsistencia] = useState<Empleado | null>(null);
  const [asisActiveTab, setAsisActiveTab] = useState<'registrar' | 'calendario'>('registrar');
  const [asisFecha, setAsisFecha] = useState(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [asisTurno1Checked, setAsisTurno1Checked] = useState(true);
  const [asisTurno2Checked, setAsisTurno2Checked] = useState(true);
  const [asisExtraHours, setAsisExtraHours] = useState<{ id: number; entrada: string; salida: string }[]>([]);
  const [asisObservacion, setAsisObservacion] = useState('');
  const [asisHistory, setAsisHistory] = useState<any[]>([]);
  const [asisLoadingHistory, setAsisLoadingHistory] = useState(false);
  const [asisCalMonth, setAsisCalMonth] = useState(() => new Date());

  // Modal 4: Generar Pago Nómina (Avanzado Multi-Frecuencia)
  const [showPagoModal, setShowPagoModal] = useState(false);
  const [targetEmpPago, setTargetEmpPago] = useState<Empleado | null>(null);
  const [pagoTipoPeriodo, setPagoTipoPeriodo] = useState('MENSUAL');
  const [pagoPeriodo, setPagoPeriodo] = useState('');
  const [pagoFechaInicio, setPagoFechaInicio] = useState('');
  const [pagoFechaFin, setPagoFechaFin] = useState('');
  const [pagoHoras, setPagoHoras] = useState('');
  const [pagoMontoBase, setPagoMontoBase] = useState('0.00');
  const [pagoDetalles, setPagoDetalles] = useState<{ id: number; tipo: 'INGRESO' | 'DEDUCCION'; concepto: string; monto: string }[]>([]);
  const [pagoAsistenciasPeriodo, setPagoAsistenciasPeriodo] = useState<any[]>([]);
  const [pagoResumenCalculado, setPagoResumenCalculado] = useState({ normales: 0, extras: 0, faltantes: 0 });
  const [pagoMontoADesembolsar, setPagoMontoADesembolsar] = useState('0.00');
  const [pagoMetodo, setPagoMetodo] = useState('TRANSFERENCIA');
  const [pagoReferencia, setPagoReferencia] = useState('');
  const [pagoNotas, setPagoNotas] = useState('');
  const [deudaPreviaInfo, setDeudaPreviaInfo] = useState<{ total_deuda: number; pagos_pendientes: any[]; ultimo_pago?: any } | null>(null);
  const [incluirDeudaPrevia, setIncluirDeudaPrevia] = useState(true);

  // Catálogo de Métodos de Pago para Nómina y comprobante gráfico
  const [metodosNominaList, setMetodosNominaList] = useState<any[]>([]);
  const [pagoComprobanteFile, setPagoComprobanteFile] = useState<File | null>(null);
  const [pagoComprobantePreview, setPagoComprobantePreview] = useState<string | null>(null);
  const pagoFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchMetodosNomina = async () => {
      try {
        const res: any = await fetchApi('/metodos-pago?all=true&scope=nomina');
        if (res?.data && Array.isArray(res.data)) {
          setMetodosNominaList(res.data);
        }
      } catch (err) {
        console.error('Error al cargar métodos de pago nómina:', err);
      }
    };
    fetchMetodosNomina();
    const handleUpdated = () => fetchMetodosNomina();
    window.addEventListener('rrhh_catalogos_updated', handleUpdated);
    return () => window.removeEventListener('rrhh_catalogos_updated', handleUpdated);
  }, []);

  const currentMetodoNomina = useMemo(() => {
    if (!pagoMetodo) return null;
    const q = pagoMetodo.toLowerCase().trim();
    return metodosNominaList.find((m) => m.nombre?.toLowerCase().trim() === q || m.id?.toString().toLowerCase() === q);
  }, [pagoMetodo, metodosNominaList]);

  const pagoRequiresImage = Boolean(currentMetodoNomina?.requiere_imagen ?? currentMetodoNomina?.requiere_comprobante);
  const pagoRequiresRef = Boolean(currentMetodoNomina?.requiere_referencia);

  const handlePagoComprobanteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
      if (!allowedTypes.includes(file.type)) {
        showToast('Solo se permiten imágenes (PNG, JPG, WEBP)', 'warning');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast('La imagen no debe superar los 10MB', 'warning');
        return;
      }
      setPagoComprobanteFile(file);
      setPagoComprobantePreview(URL.createObjectURL(file));
      showToast('Comprobante adjuntado correctamente', 'info');
    }
  };

  const handleRemovePagoComprobante = () => {
    setPagoComprobanteFile(null);
    if (pagoComprobantePreview) {
      URL.revokeObjectURL(pagoComprobantePreview);
      setPagoComprobantePreview(null);
    }
    if (pagoFileInputRef.current) {
      pagoFileInputRef.current.value = '';
    }
  };

  // Validación reactiva de período culminado / fecha de corte con ventana de anticipación permitida
  const isTooEarlyForPayment = useMemo(() => {
    if (!pagoFechaFin) return { tooEarly: false, minDate: '' };
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const parts = pagoFechaFin.split('-');
    if (parts.length !== 3) return { tooEarly: false, minDate: '' };
    const fin = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    fin.setHours(0, 0, 0, 0);

    const tipo = (pagoTipoPeriodo || targetEmpPago?.tipo_pago || '').toUpperCase();

    // 1. Por Hora y Diario: habilitado el mismo día de la jornada o en cualquier momento
    if (tipo.includes('HORA') || tipo.includes('DIAR')) {
      if (today < fin) {
        const minDateStr = fin.toLocaleDateString('es-ES', {
          weekday: 'long',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        });
        return {
          tooEarly: true,
          minDate: minDateStr,
        };
      }
      return { tooEarly: false, minDate: '' };
    }

    // 2. Semanal, Quincenal, Mensual: Se habilita 2 días antes de la fecha de corte
    // Semanal (lun-dom): habilitado viernes, sábado y domingo.
    // Quincenal y Mensual: habilitado los 2 días previos y el día de cierre.
    const fechaHabilitada = new Date(fin);
    fechaHabilitada.setDate(fin.getDate() - 2);
    fechaHabilitada.setHours(0, 0, 0, 0);

    if (today < fechaHabilitada) {
      const minDateStr = fechaHabilitada.toLocaleDateString('es-ES', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
      return {
        tooEarly: true,
        minDate: minDateStr,
      };
    }
    return { tooEarly: false, minDate: '' };
  }, [pagoFechaFin, pagoTipoPeriodo, targetEmpPago]);

  // Modal 4b: Registrar Abono a Nómina Parcial
  const [showAbonoModal, setShowAbonoModal] = useState(false);
  const [targetPagoAbono, setTargetPagoAbono] = useState<PagoEmpleado | null>(null);
  const [abonoMonto, setAbonoMonto] = useState('0.00');
  const [abonoMetodo, setAbonoMetodo] = useState('TRANSFERENCIA');
  const [abonoReferencia, setAbonoReferencia] = useState('');
  const [abonoObservacion, setAbonoObservacion] = useState('');

  // Modal 4c: Ver Comprobante / Desglose de Liquidación
  const [showComprobanteModal, setShowComprobanteModal] = useState(false);
  const [selectedPagoComprobante, setSelectedPagoComprobante] = useState<PagoEmpleado | null>(null);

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

  // Refrescar catálogos de RRHH en vivo desde el servidor sin depender de caché estática
  const refreshCatalogos = async () => {
    try {
      const [cargosRes, modRes] = await Promise.all([
        fetchApi('/cargos?all=true'),
        fetchApi('/modalidades-pago?all=true'),
      ]);
      if (cargosRes.data) setCargos(cargosRes.data);
      if (modRes.data) setModalidadesPago(modRes.data);
    } catch (err) {
      console.error('Error al refrescar catálogos de RRHH:', err);
    }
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
      refreshCatalogos();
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

  // Escuchar eventos de actualización de catálogos y re-enfoque de ventana
  useEffect(() => {
    const handleCatalogosChanged = () => {
      invalidateCache('empleados_');
      refreshCatalogos();
    };
    window.addEventListener('rrhh_catalogos_updated', handleCatalogosChanged);
    window.addEventListener('focus', handleCatalogosChanged);
    return () => {
      window.removeEventListener('rrhh_catalogos_updated', handleCatalogosChanged);
      window.removeEventListener('focus', handleCatalogosChanged);
    };
  }, []);

  // Al abrir el modal de personal o pago, refrescar catálogos en tiempo real
  useEffect(() => {
    if (showEmpleadoModal || showPagoModal) {
      refreshCatalogos();
    }
  }, [showEmpleadoModal, showPagoModal]);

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
    const parcial = pagosNomina.filter((p) => p.estado === 'PARCIAL').length;
    const pendiente = pagosNomina.filter((p) => p.estado === 'PENDIENTE').length;
    return { total, pagado, parcial, pendiente };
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
    } else if (nominaFilter === 'parcial') {
      list = list.filter((p) => p.estado === 'PARCIAL');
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

    if (empHorarioTipo === 'continuo') {
      const diffHoras = getHorasDiferencia(empContinuoEntrada, empContinuoSalida);
      if (diffHoras <= 0) {
        showToast(`La hora de salida (${empContinuoSalida}) debe ser posterior a la hora de entrada (${empContinuoEntrada}).`, 'warning');
        return;
      }
    } else {
      const diff1 = getHorasDiferencia(empTurno1Entrada, empTurno1Salida);
      if (diff1 <= 0) {
        showToast(`En Turno 1, la salida (${empTurno1Salida}) debe ser posterior a la entrada (${empTurno1Entrada}).`, 'warning');
        return;
      }
      if (empTurno2Entrada && empTurno2Salida) {
        const diff2 = getHorasDiferencia(empTurno2Entrada, empTurno2Salida);
        if (diff2 <= 0) {
          showToast(`En Turno 2, la salida (${empTurno2Salida}) debe ser posterior a la entrada (${empTurno2Entrada}).`, 'warning');
          return;
        }
      }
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
      horarios: empHorarios,
        nombre: empNombre.trim(),
        cedula: empCedula.trim(),
        telefono: finalPhone || null,
        cargo: empCargo.trim(),
        tipo_pago: empTipoPago,
        salario_base: Number(empSalarioBase),
        fecha_inicio_labores: empFechaInicioLabores,
        horario_laboral: computedHorarioLaboral || null,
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
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    setEmpFechaInicioLabores(`${y}-${m}-${d}`);
    setEmpHorarioTipo('partido');
    setEmpHorarios([]);
    setEmpTurno1Entrada('06:00');
    setEmpTurno1Salida('08:00');
    setEmpTurno2Entrada('16:00');
    setEmpTurno2Salida('22:00');
    setEmpContinuoEntrada('07:00');
    setEmpContinuoSalida('17:00');
  };

  const handleTipoPagoChange = (val: string) => {
    setEmpTipoPago(val);
    const selectedMod = modalidadesPago.find(
      (m) => m.nombre.trim().toLowerCase() === val.trim().toLowerCase()
    );
    if (selectedMod) {
      setEmpSalarioBase(Number(selectedMod.valor_defecto).toFixed(2));
    } else {
      setEmpSalarioBase('0.00');
    }

    // Mantener Turno (partido) por defecto para todas las modalidades sin forzar continuo
    if (!empHorarioTipo) {
      setEmpHorarioTipo('partido');
    }
  };

  const handleOpenAsistenciaModal = (emp: Empleado) => {
    setTargetEmpAsistencia(emp);
    setAsisActiveTab('registrar');
    setAsisObservacion('');
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    setAsisFecha(`${y}-${m}-${d}`);
    setAsisTurno1Checked(true);
    setAsisTurno2Checked(true);
    setAsisExtraHours([]);
    setShowAsistenciaModal(true);
    loadAsistenciaHistory(emp.id);
  };

  const loadAsistenciaHistory = async (empId: number) => {
    try {
      setAsisLoadingHistory(true);
      const res = await fetchApi<{ data: any[] }>(`/empleados/${empId}/asistencia`);
      setAsisHistory(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setAsisLoadingHistory(false);
    }
  };

  const handleDeleteAsistencia = async (asistenciaId: number) => {
    if (!targetEmpAsistencia) return;
    try {
      await fetchApi(`/empleados/${targetEmpAsistencia.id}/asistencia/${asistenciaId}`, {
        method: 'DELETE',
      });
      showToast('Registro de asistencia eliminado', 'success');
      loadAsistenciaHistory(targetEmpAsistencia.id);
      invalidateCache('empleados_staff');
      loadData('staff', false);
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar asistencia', 'error');
    }
  };

  const handleSaveAsistencia = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!targetEmpAsistencia) return;

    const rawH = targetEmpAsistencia.horario_laboral || '';
    let turnosParsed: { label: string; entrada: string; salida: string; horas: number }[] = [];

    if (rawH.includes('/')) {
      const parts = rawH.split('/');
      const t1 = parts[0].trim().split('-');
      const t2 = parts[1].trim().split('-');
      if (t1.length === 2) {
        turnosParsed.push({
          label: 'Turno 1',
          entrada: t1[0].trim(),
          salida: t1[1].trim(),
          horas: getHorasDiferencia(t1[0].trim(), t1[1].trim()),
        });
      }
      if (t2.length === 2) {
        turnosParsed.push({
          label: 'Turno 2',
          entrada: t2[0].trim(),
          salida: t2[1].trim(),
          horas: getHorasDiferencia(t2[0].trim(), t2[1].trim()),
        });
      }
    } else if (rawH.includes('-')) {
      const t1 = rawH.trim().split('-');
      if (t1.length === 2) {
        turnosParsed.push({
          label: 'Jornada',
          entrada: t1[0].trim(),
          salida: t1[1].trim(),
          horas: getHorasDiferencia(t1[0].trim(), t1[1].trim()),
        });
      }
    }

    let totalHoras = 0;
    const detalles: string[] = [];
    let minEntrada = '';
    let maxSalida = '';

    if (turnosParsed.length >= 1 && asisTurno1Checked) {
      totalHoras += turnosParsed[0].horas;
      detalles.push(`${turnosParsed[0].label} (${turnosParsed[0].entrada} a ${turnosParsed[0].salida} - ${turnosParsed[0].horas}h)`);
      if (!minEntrada) minEntrada = turnosParsed[0].entrada;
      maxSalida = turnosParsed[0].salida;
    }

    if (turnosParsed.length >= 2 && asisTurno2Checked) {
      totalHoras += turnosParsed[1].horas;
      detalles.push(`${turnosParsed[1].label} (${turnosParsed[1].entrada} a ${turnosParsed[1].salida} - ${turnosParsed[1].horas}h)`);
      if (!minEntrada) minEntrada = turnosParsed[1].entrada;
      maxSalida = turnosParsed[1].salida;
    }

    asisExtraHours.forEach((extra, idx) => {
      const diffCustom = getHorasDiferencia(extra.entrada, extra.salida);
      if (diffCustom > 0) {
        totalHoras += diffCustom;
        detalles.push(`Hora Extra (${extra.entrada} a ${extra.salida} - ${diffCustom}h)`);
        if (!minEntrada) minEntrada = extra.entrada;
        maxSalida = extra.salida;
      }
    });

    if (totalHoras <= 0) {
      showToast('Selecciona al menos un turno o activa el horario libre para registrar asistencia.', 'warning');
      return;
    }

    try {
      await fetchApi(`/empleados/${targetEmpAsistencia.id}/asistencia`, {
        method: 'POST',
        body: JSON.stringify({
          fecha: asisFecha,
          hora_entrada: minEntrada || null,
          hora_salida: maxSalida || null,
          horas_trabajadas: totalHoras,
          detalles_horas: detalles,
          observacion: asisObservacion.trim() || undefined,
        }),
      });

      const isHora = (targetEmpAsistencia.tipo_pago || '').toLowerCase().includes('hora');
      const tarifa = Number(targetEmpAsistencia.salario_base) || 0;
      const montoMsg = isHora ? ` | Total a pagar: ${(totalHoras * tarifa).toFixed(2)}` : '';
      showToast(`Asistencia registrada: ${totalHoras} hrs${montoMsg} para ${targetEmpAsistencia.nombre}`, 'success');
      loadAsistenciaHistory(targetEmpAsistencia.id);
      invalidateCache('empleados_staff');
      loadData('staff', false);
    } catch (err: any) {
      showToast(err.message || 'Error al registrar asistencia', 'error');
    }
  };

  const handleSaveAsistenciaFromGrid = async (data: {
    fecha: string;
    hora_entrada: string | null;
    hora_salida: string | null;
    horas_trabajadas: number;
    detalles_horas: string[];
  }) => {
    if (!targetEmpAsistencia) return;
    try {
      await fetchApi(`/empleados/${targetEmpAsistencia.id}/asistencia`, {
        method: 'POST',
        body: JSON.stringify({
          fecha: data.fecha,
          hora_entrada: data.hora_entrada,
          hora_salida: data.hora_salida,
          horas_trabajadas: data.horas_trabajadas,
          detalles_horas: data.detalles_horas,
        }),
      });

      const isHora = (targetEmpAsistencia.tipo_pago || '').toLowerCase().includes('hora');
      const tarifa = Number(targetEmpAsistencia.salario_base) || 0;
      const montoMsg = isHora ? ` | Total: $${(data.horas_trabajadas * tarifa).toFixed(2)}` : '';
      showToast(`Asistencia guardada para ${data.fecha}: ${data.horas_trabajadas} hrs${montoMsg}`, 'success');
      loadAsistenciaHistory(targetEmpAsistencia.id);
      invalidateCache('empleados_staff');
      loadData('staff', false);
    } catch (err: any) {
      showToast(err.message || 'Error al guardar asistencia', 'error');
    }
  };

  const recalcTotales = (
    baseV: number,
    prevD: number,
    currentDetalles: { id: number; tipo: 'INGRESO' | 'DEDUCCION'; concepto: string; monto: string }[]
  ) => {
    const bonos = currentDetalles
      .filter((x) => x.tipo === 'INGRESO')
      .reduce((acc, c) => acc + (Number(c.monto) || 0), 0);
    const deducciones = currentDetalles
      .filter((x) => x.tipo === 'DEDUCCION')
      .reduce((acc, c) => acc + (Number(c.monto) || 0), 0);
    const tot = Math.max(0, baseV + bonos - deducciones + prevD);
    setPagoMontoADesembolsar(tot.toFixed(2));
  };

  const loadAsistenciasForPeriod = async (empId: number, fInicio?: string, fFin?: string, emp?: Empleado) => {
    try {
      const res = await fetchApi<{ data: any[] }>(`/empleados/${empId}/asistencia`);
      const allAsist = res.data || [];
      const filtered = allAsist.filter((a) => {
        const dStr = String(a.fecha).split('T')[0];
        if (fInicio && dStr < fInicio) return false;
        if (fFin && dStr > fFin) return false;
        return true;
      });

      let normales = 0;
      let extras = 0;
      filtered.forEach((a) => {
        let n = 0;
        let e = 0;
        try {
          const arr = a.detalles_horas && typeof a.detalles_horas === 'string' && a.detalles_horas.startsWith('[')
            ? JSON.parse(a.detalles_horas)
            : (Array.isArray(a.detalles_horas) ? a.detalles_horas : [a.detalles_horas]);
          if (Array.isArray(arr)) {
            arr.forEach((str: string) => {
              const match = String(str).match(/- (\d+(\.\d+)?)h/);
              const v = match ? parseFloat(match[1]) : 0;
              if (String(str).includes('Hora Extra')) {
                e += v;
              } else {
                n += v;
              }
            });
          }
          if (!n && !e) n = Number(a.horas_trabajadas) || 0;
        } catch {
          n = Number(a.horas_trabajadas) || 0;
        }
        normales += n;
        extras += e;
      });

      setPagoAsistenciasPeriodo(filtered);
      setPagoResumenCalculado({ normales, extras, faltantes: 0 });

      const targetEmp = emp || targetEmpPago;
      const rate = Number(targetEmp?.salario_base) || 0;
      const isPorHora = (targetEmp?.tipo_pago || '').toLowerCase().includes('hora');

      if (isPorHora) {
        setPagoHoras(String(normales));
      }

      // Si hay horas extras registradas, transferir al bono de nómina
      if (extras > 0 && rate > 0) {
        const extraMonto = (extras * rate).toFixed(2);
        setPagoDetalles((prev) => {
          const sinExtras = prev.filter((d) => !d.concepto.toLowerCase().includes('horas extras ('));
          const updated = [
            ...sinExtras,
            {
              id: Date.now(),
              tipo: 'INGRESO' as const,
              concepto: `Horas Extras (${extras}h calculadas)`,
              monto: extraMonto,
            },
          ];
          const baseV = isPorHora ? normales * rate : (Number(pagoMontoBase) || Number(targetEmp?.salario_base) || 0);
          const prevD = (incluirDeudaPrevia && deudaPreviaInfo) ? Number(deudaPreviaInfo.total_deuda) : 0;
          recalcTotales(baseV, prevD, updated);
          return updated;
        });
      } else {
        const baseV = isPorHora ? normales * rate : (Number(pagoMontoBase) || Number(targetEmp?.salario_base) || 0);
        const prevD = (incluirDeudaPrevia && deudaPreviaInfo) ? Number(deudaPreviaInfo.total_deuda) : 0;
        recalcTotales(baseV, prevD, pagoDetalles);
      }
    } catch (err) {
      console.error('Error al cargar asistencias del período para nómina:', err);
    }
  };

  const handleOpenPagoModal = async (emp: Empleado) => {
    setTargetEmpPago(emp);

    let prevDebt = 0;
    let debtInfo: any = null;
    let lastPago: any = null;

    try {
      const res: any = await fetchApi(`/nomina/empleado/${emp.id}/deuda`);
      if (res.data) {
        debtInfo = res.data;
        lastPago = res.data.ultimo_pago || null;
        if (Number(res.data.total_deuda) > 0) {
          prevDebt = Number(res.data.total_deuda);
        }
      }
    } catch (err) {
      console.error('Error al consultar deudas pendientes:', err);
    }

    setDeudaPreviaInfo(debtInfo);
    setIncluirDeudaPrevia(true);

    const initial = getInitialPeriodForModality(emp.tipo_pago, lastPago, emp);
    setPagoTipoPeriodo(initial.tipo_periodo);
    setPagoPeriodo(initial.periodo);
    setPagoFechaInicio(initial.fecha_inicio || '');
    setPagoFechaFin(initial.fecha_fin || '');
    setPagoHoras('');
    const baseInitial = String(emp.salario_base || '0.00');
    setPagoMontoBase(baseInitial);
    setPagoDetalles([]);
    setPagoMetodo('');
    setPagoReferencia('');
    setPagoNotas('');
    handleRemovePagoComprobante();
    const calculatedBase = initial.tipo_periodo === 'POR_HORA' ? 0 : Number(baseInitial);
    const initialTotal = Math.max(0, calculatedBase + prevDebt);
    setPagoMontoADesembolsar(initialTotal.toFixed(2));
    setShowPagoModal(true);

    loadAsistenciasForPeriod(emp.id, initial.fecha_inicio, initial.fecha_fin, emp);
  };

  // Navegación contextual desde Centro de Notificaciones (Roles o Nómina)
  useEffect(() => {
    const state = location.state as any;
    if (state?.tab) {
      if (state.tab === 'usuarios' || state.tab === 'roles') {
        setActiveTab('roles');
      } else if (state.tab === 'nomina') {
        setActiveTab('nomina');
        if (state.empleadoId && state.autoOpenPago) {
          fetchApi(`/empleados/${state.empleadoId}`).then((res) => {
            if (res.data) {
              handleOpenPagoModal(res.data);
            }
          }).catch((err) => console.error('Error al abrir nómina de empleado desde notificación:', err));
        }
      } else if (state.tab === 'staff') {
        setActiveTab('staff');
      }
    }
  }, [location.state]);

  const handlePagoFechaInicioChange = (newDate: string) => {
    setPagoFechaInicio(newDate);
    const newPeriodo = computePeriodoString(pagoTipoPeriodo, newDate, pagoFechaFin);
    setPagoPeriodo(newPeriodo);
    if (targetEmpPago) {
      loadAsistenciasForPeriod(targetEmpPago.id, newDate, pagoFechaFin, targetEmpPago);
    }
  };

  const handlePagoFechaFinChange = (newDate: string) => {
    setPagoFechaFin(newDate);
    const newPeriodo = computePeriodoString(pagoTipoPeriodo, pagoFechaInicio, newDate);
    setPagoPeriodo(newPeriodo);
    if (targetEmpPago) {
      loadAsistenciasForPeriod(targetEmpPago.id, pagoFechaInicio, newDate, targetEmpPago);
    }
  };

  const handleSavePago = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetEmpPago) return;

    if (isTooEarlyForPayment.tooEarly) {
      showToast(
        `El ciclo laboral aún está en curso. La nómina solo puede liquidarse una vez completado el período (a partir del ${isTooEarlyForPayment.minDate}).`,
        'warning'
      );
      return;
    }

    const baseVal = pagoTipoPeriodo === 'POR_HORA'
      ? (Number(pagoHoras) || 0) * (Number(targetEmpPago.salario_base) || 0)
      : (Number(pagoMontoBase) || 0);

    const bonosVal = (pagoDetalles.filter(x => x.tipo === 'INGRESO').reduce((a,c)=>a+(Number(c.monto)||0),0));
    const deducVal = (pagoDetalles.filter(x => x.tipo === 'DEDUCCION').reduce((a,c)=>a+(Number(c.monto)||0),0));
    const saldoAntVal = (incluirDeudaPrevia && deudaPreviaInfo) ? Number(deudaPreviaInfo.total_deuda) : 0;
    const totalDevengado = Math.max(0, baseVal + bonosVal - deducVal + saldoAntVal);
    const desembolsoVal = Number(pagoMontoADesembolsar) || 0;

    if (desembolsoVal < 0) {
      showToast('El monto a pagar no puede ser negativo', 'warning');
      return;
    }

    if (desembolsoVal > totalDevengado) {
      showToast('El monto a pagar no puede exceder el total devengado', 'warning');
      return;
    }

    if (desembolsoVal > 0 && !pagoMetodo) {
      showToast('Por favor selecciona el método de pago', 'warning');
      return;
    }

    if (desembolsoVal > 0 && pagoRequiresImage && !pagoComprobanteFile) {
      showToast(
        `⚠️ Debes adjuntar la foto o comprobante de pago para "${currentMetodoNomina?.nombre || pagoMetodo}"`,
        'warning'
      );
      return;
    }

    if (desembolsoVal > 0 && pagoRequiresRef && !pagoReferencia.trim()) {
      showToast(
        `⚠️ Debes ingresar la referencia o justificación escrita para "${currentMetodoNomina?.nombre || pagoMetodo}"`,
        'warning'
      );
      return;
    }

    try {
      let comprobanteUrl: string | null = null;
      if (desembolsoVal > 0 && pagoComprobanteFile) {
        try {
          const uploadRes = await uploadFileApi('/uploads/comprobante', pagoComprobanteFile, 'comprobante', {
            modulo: 'nomina',
            persona: targetEmpPago.nombre,
            metodo: currentMetodoNomina?.nombre || pagoMetodo,
          });
          comprobanteUrl = uploadRes.data?.url || null;
        } catch (uploadErr: any) {
          showToast(`Error al subir comprobante: ${uploadErr.message}`, 'error');
          return;
        }
      }

      await fetchApi('/nomina', {
        method: 'POST',
        body: JSON.stringify({
          empleado_id: targetEmpPago.id,
          periodo: pagoPeriodo.trim() || `Liquidación ${targetEmpPago.nombre}`,
          tipo_periodo: pagoTipoPeriodo,
          fecha_inicio: pagoFechaInicio || null,
          fecha_fin: pagoFechaFin || null,
          horas: pagoTipoPeriodo === 'POR_HORA' ? Number(pagoHoras) : null,
          monto_base: baseVal,
          bonos: bonosVal,
          deducciones: deducVal,
          saldo_anterior: saldoAntVal,
          pagos_absorbidos_ids: (incluirDeudaPrevia && deudaPreviaInfo)
            ? deudaPreviaInfo.pagos_pendientes.map((p) => p.id)
            : [],
          monto_a_pagar_ahora: desembolsoVal,
          metodo_pago: pagoMetodo,
          referencia_pago: pagoReferencia.trim() || null,
          comprobante_url: comprobanteUrl,
          notas: pagoNotas.trim() || null,
        }),
      });

      handleRemovePagoComprobante();
      const estadoDesc = desembolsoVal === totalDevengado ? 'liquidado completo' : 'registrado con pago parcial';
      showToast(`Pago ${estadoDesc} con éxito para ${targetEmpPago.nombre}`, 'success');
      setShowPagoModal(false);
      setTargetEmpPago(null);
      invalidateCache('empleados_nomina');
      handleTabChange('nomina');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleOpenAbonoModal = (pago: PagoEmpleado) => {
    setTargetPagoAbono(pago);
    const pend = Number(pago.saldo_pendiente || 0);
    setAbonoMonto(pend > 0 ? pend.toFixed(2) : Number(pago.total).toFixed(2));
    setAbonoMetodo('');
    setAbonoReferencia('');
    setAbonoObservacion('');
    setShowAbonoModal(true);
  };

  const handleSaveAbono = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPagoAbono) return;

    const montoNum = Number(abonoMonto);
    if (isNaN(montoNum) || montoNum <= 0) {
      showToast('Ingresa un monto válido mayor a $0.00', 'warning');
      return;
    }

    if (!abonoMetodo) {
      showToast('Por favor selecciona el método de pago para el abono', 'warning');
      return;
    }

    try {
      await fetchApi(`/nomina/${targetPagoAbono.id}/abono`, {
        method: 'POST',
        body: JSON.stringify({
          monto: montoNum,
          metodo_pago: abonoMetodo,
          referencia: abonoReferencia.trim() || null,
          observacion: abonoObservacion.trim() || null,
        }),
      });

      showToast(`Abono de $${montoNum.toFixed(2)} registrado correctamente`, 'success');
      setShowAbonoModal(false);
      setTargetPagoAbono(null);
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
    try {
      await fetchApi(`/empleados/${empleado.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          estado: estadoInvertido,
        }),
      });
      setEmpleados((prev) =>
        prev.map((e) => (e.id === empleado.id ? { ...e, estado: estadoInvertido } : e))
      );
      showToast(`Usted ha ${estadoInvertido ? 'activado' : 'desactivado'} el registro de ${empleado.nombre}`, 'success');
      invalidateCache('empleados_staff');
      loadData('staff', false);
    } catch (error: any) {
      showToast(error.message || 'Error al actualizar el estado', 'error');
    }
  };

  // Columnas para la Tabla de Personal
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
      width: '21%',
      render: (e) => (
        <span className="cargo-desc-text text-uppercase" title={e.cargo}>
          {e.cargo}
        </span>
      ),
    },
    {
      key: 'tipo_pago',
      header: 'Pago',
      width: '16%',
      align: 'center',
      render: (e) => (
        <div className="flex-justify-center">
          <span
            className={`pay-type-badge ${
              isTarifaPorHora(e.tipo_pago) ? 'pay-type-badge--hora' : 'pay-type-badge--fijo'
            }`}
          >
            {getPagoBadgeLabel(e.tipo_pago)}
          </span>
        </div>
      ),
    },
    {
      key: 'telefono',
      header: 'Teléfono',
      width: '14%',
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
      width: '14%',
      align: 'right',
      render: (e) => (
        <div className="flex-align-center flex-justify-end gap-xs" onClick={(ev) => ev.stopPropagation()}>
          <button
            className="btn-card-action"
            onClick={() => handleOpenAsistenciaModal(e)}
            title="Registrar asistencia y ver calendario"
          >
            <Clock size={18} />
          </button>
          <button
            className="btn-card-action"
            onClick={() => handleOpenPagoModal(e)}
            title="Pagar nómina"
          >
            <DollarSign size={18} />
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
              if (e.fecha_inicio_labores) {
                setEmpFechaInicioLabores(String(e.fecha_inicio_labores).split('T')[0]);
              } else if (e.fecha_creacion) {
                setEmpFechaInicioLabores(String(e.fecha_creacion).split('T')[0]);
              }
              const rawH = e.horario_laboral || '';
              if (rawH.includes('/')) {
                setEmpHorarioTipo('partido');
                const parts = rawH.split('/');
                const t1 = parts[0].trim().split('-');
                const t2 = parts[1].trim().split('-');
                if (t1.length === 2) {
                  setEmpTurno1Entrada(t1[0].trim());
                  setEmpTurno1Salida(t1[1].trim());
                }
                if (t2.length === 2) {
                  setEmpTurno2Entrada(t2[0].trim());
                  setEmpTurno2Salida(t2[1].trim());
                }
              } else if (rawH.includes('-')) {
                const t1 = rawH.trim().split('-');
                if (t1.length === 2) {
                  setEmpTurno1Entrada(t1[0].trim());
                  setEmpTurno1Salida(t1[1].trim());
                  setEmpContinuoEntrada(t1[0].trim());
                  setEmpContinuoSalida(t1[1].trim());
                }
                setEmpHorarioTipo('partido');
              } else {
                setEmpHorarioTipo('partido');
              }
              setShowEmpleadoModal(true);
            }}
            title="Editar empleado"
          >
            <Edit2 size={18} />
          </button>
          <button
            className="btn-card-action btn-card-action--delete"
            onClick={() => {
              setEmpToDelete(e);
              setShowDeleteEmpModal(true);
            }}
            title="Eliminar empleado"
          >
            <Trash2 size={18} />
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
                onClick={() => handleOpenAbonoModal(p)}
                title="Abonar a saldo pendiente"
              >
                <DollarSign size={13} />
                <span>Abonar</span>
              </button>
            )}
            <button
              className="btn-card-action"
              onClick={() => {
                setSelectedPagoComprobante(p);
                setShowComprobanteModal(true);
              }}
              title="Ver comprobante y desglose"
            >
              <ReceiptText size={18} />
            </button>
          </div>
        );
      },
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
                  <span className="stat-pill-label">Pagos Registrados</span>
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
                : 'Buscar registros de pagos de nómina...'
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
            <span>Nómina & Pagos</span>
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
              <h2 className="catalogos-card-title">Historial de Pagos de Nómina</h2>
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
          </div>

          {isLoading ? (
            <TableSpinnerLoader message="Cargando historial de nómina y pagos..." />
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
                itemLabel="pagos de nómina"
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
              <label className="fs-xl fw-700">
                Nombres y Apellidos: <span className="text-error">*</span>
              </label>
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
              <FieldHint variant="inline">
                De 3 a 40 caracteres (letras).
              </FieldHint>
            </div>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Cédula: <span className="text-error">*</span>
              </label>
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
              <FieldHint variant="inline">
                10 dígitos numéricos.
              </FieldHint>
            </div>
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Teléfono: <span className="text-error">*</span>
            </label>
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
            <FieldHint variant="inline">
              Ingresa el número celular (ej: 99 999 9999). El prefijo internacional +593 se añadirá automáticamente.
            </FieldHint>
          </div>
          <div className="form-field-z-high flex-col gap-sm">
            <div className="flex-justify-between">
              <label className="fs-xl fw-700">
                Disciplina / Cargo: <span className="text-error">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('catalogos_active_tab', 'disciplinas');
                  invalidateCache('empleados_');
                  setShowEmpleadoModal(false);
                  navigate(SEC_ROUTES.PARAMETROS_RRHH, { state: { tab: 'disciplinas' } });
                }}
                className="btn-modal-action-link"
              >
                <strong>
                  + Gestionar
                </strong>
              </button>
            </div>
            <CargoSelector
              cargos={cargos}
              selectedCargo={empCargo}
              onSelectCargo={(val) => setEmpCargo(val)}
            />
            <FieldHint variant="inline">
              Selecciona la disciplina o cargo asignado al colaborador.
            </FieldHint>
          </div>
          <div className="form-field-z-mid flex-col gap-sm">
            <div className="flex-justify-between">
              <label className="fs-xl fw-700">
                Modalidad de Pago: <span className="text-error">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('catalogos_active_tab', 'modalidades');
                  invalidateCache('empleados_');
                  setShowEmpleadoModal(false);
                  navigate(SEC_ROUTES.PARAMETROS_RRHH, { state: { tab: 'modalidades' } });
                }}
                className="btn-modal-action-link"
              >
                <strong>
                  + Gestionar
                </strong>
              </button>
            </div>
            <TipoPagoSelector
              modalidades={modalidadesPago}
              value={empTipoPago}
              onChange={handleTipoPagoChange}
            />
            <FieldHint variant="inline">
              Periodicidad de pago asignada (Por Hora, Diario, Semanal, etc.).
            </FieldHint>
          </div>
          <div className="flex-col gap-sm">
            <div className="flex-justify-between flex-align-center">
              <label className="fs-xl fw-700">
                {getSalarioInputLabel(empTipoPago)}{' '}
                <span className="text-error">*</span>
              </label>
              <span
                className="badge-locked-info"
                title="Este monto se asigna de manera automática según la modalidad de pago seleccionada"
              >
                <Lock size={12} /> Fijado por Modalidad
              </span>
            </div>
            <div className="input-icon-wrapper input-icon-wrapper--locked">
              <div className="input-icon"><DollarSign size={18} /></div>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input input-with-icon input-mono input-readonly-locked"
                value={empSalarioBase}
                readOnly
                tabIndex={-1}
                onKeyDown={(e) => e.preventDefault()}
                title="Monto asignado automáticamente según la Modalidad de Pago seleccionada"
                required
              />
            </div>
            <FieldHint variant="inline">
              Monto asignado automáticamente según la modalidad seleccionada. Para cambiar este valor base, gestione la modalidad en Catálogos RRHH.
            </FieldHint>
          </div>

          {/* Fecha de Inicio de Labores */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Fecha de Inicio de Labores: <span className="text-error">*</span>
            </label>
            <EnterpriseDatePicker
              value={empFechaInicioLabores}
              onChange={(newD) => setEmpFechaInicioLabores(newD)}
            />
            {previewPrimerCiclo && (
              <div className="ciclo-preview-badge">
                <Calendar size={14} />
                <span>
                  Primer ciclo de nómina: <strong>{previewPrimerCiclo}</strong>
                </span>
              </div>
            )}
            <FieldHint variant="inline">
              Fecha en que el colaborador empieza a laborar formalmente. Define el inicio de su primer ciclo de pago.
            </FieldHint>
          </div>

          {/* Horario / Jornada Habitual */}
          <div className="flex-col gap-sm">
            <div className="flex-justify-between flex-align-center">
              <label className="fs-xl fw-700">
                Jornada / Horario: <span className="text-error">*</span>
              </label>
              <div className="horario-tipo-selector">
                <button
                  type="button"
                  className={`horario-tab-btn ${empHorarioTipo === 'partido' ? 'active' : ''}`}
                  onClick={() => setEmpHorarioTipo('partido')}
                >
                  Turno
                </button>
                <button
                  type="button"
                  className={`horario-tab-btn ${empHorarioTipo === 'continuo' ? 'active' : ''}`}
                  onClick={() => setEmpHorarioTipo('continuo')}
                >
                  Jornada
                </button>
              </div>
            </div>

            {empHorarioTipo === 'partido' && (
              <div className="horario-turnos-container">
                <div className="horario-turno-row">
                  <span className="horario-turno-label">Turno 1 (Mañana):</span>
                  <div className="horario-time-inputs">
                    <input
                      type="time"
                      className="horario-time-input"
                      value={empTurno1Entrada}
                      onChange={(e) => setEmpTurno1Entrada(e.target.value)}
                    />
                    <span className="text-dim fs-xs">a</span>
                    <input
                      type="time"
                      className="horario-time-input"
                      value={empTurno1Salida}
                      onChange={(e) => setEmpTurno1Salida(e.target.value)}
                    />
                  </div>
                </div>
                <div className="horario-turno-row">
                  <span className="horario-turno-label">Turno 2 (Tarde/Noche):</span>
                  <div className="horario-time-inputs">
                    <input
                      type="time"
                      className="horario-time-input"
                      value={empTurno2Entrada}
                      onChange={(e) => setEmpTurno2Entrada(e.target.value)}
                    />
                    <span className="text-dim fs-xs">a</span>
                    <input
                      type="time"
                      className="horario-time-input"
                      value={empTurno2Salida}
                      onChange={(e) => setEmpTurno2Salida(e.target.value)}
                    />
                  </div>
                </div>
                {(() => {
                  const h1 = getHorasDiferencia(empTurno1Entrada, empTurno1Salida);
                  const h2 = (empTurno2Entrada && empTurno2Salida) ? getHorasDiferencia(empTurno2Entrada, empTurno2Salida) : 0;
                  const totalH = Number((h1 + h2).toFixed(2));
                  const isHora = empTipoPago.toLowerCase().includes('hora');
                  const tarifa = Number(empSalarioBase) || 0;
                  const valorDia = totalH * tarifa;

                  return (
                    <div className="horario-summary-preview flex-col gap-xs" style={{ alignItems: 'flex-start' }}>
                      <div className="flex-align-center gap-xs">
                        <Clock size={13} className="text-secondary" />
                        <span>Jornada configurada: <strong>{formatHorarioDisplay(computedHorarioLaboral).join(' ')}</strong></span>
                      </div>
                      <div className="flex-align-center gap-sm fs-xs fw-600" style={{ flexWrap: 'wrap', color: 'var(--color-text-main)' }}>
                        <span style={{ color: 'var(--color-primary-light, #fb923c)' }}>
                          Turno 1: {h1}h ({empTurno1Entrada} a {empTurno1Salida}{isHora ? ` = ${(h1 * tarifa).toFixed(2)}` : ''})
                        </span>
                        {h2 > 0 && (
                          <>
                            <span>•</span>
                            <span style={{ color: 'var(--color-primary-light, #fb923c)' }}>
                              Turno 2: {h2}h ({empTurno2Entrada} a {empTurno2Salida}{isHora ? ` = ${(h2 * tarifa).toFixed(2)}` : ''})
                            </span>
                          </>
                        )}
                        <span>•</span>
                        <span style={{ color: 'var(--color-success, #10b981)' }}>
                          Total día: {totalH} hrs {isHora ? `(${valorDia.toFixed(2)} al día según tarifa de ${tarifa.toFixed(2)}/hr)` : ''}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {empHorarioTipo === 'continuo' && (() => {
              const isPorHora = empTipoPago.toLowerCase().includes('hora');
              const diffHoras = getHorasDiferencia(empContinuoEntrada, empContinuoSalida);
              const tarifa = Number(empSalarioBase) || 0;
              const valorDia = diffHoras * tarifa;

              return (
                <div className="horario-turnos-container">
                  <div className="horario-turno-row">
                    <span className="horario-turno-label">Horario:</span>
                    <div className="horario-time-inputs">
                      <input
                        type="time"
                        className="horario-time-input"
                        value={empContinuoEntrada}
                        onChange={(e) => setEmpContinuoEntrada(e.target.value)}
                      />
                      <span className="text-dim fs-xs">a</span>
                      <input
                        type="time"
                        className="horario-time-input"
                        value={empContinuoSalida}
                        onChange={(e) => setEmpContinuoSalida(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="horario-summary-preview flex-justify-between flex-align-center" style={{ flexWrap: 'wrap', gap: '8px' }}>
                    <div className="flex-align-center gap-xs">
                      <Clock size={13} className="text-secondary" />
                      <span>Jornada: <strong>{formatHorarioDisplay(computedHorarioLaboral).join(' ')}</strong></span>
                    </div>
                    <span
                      className="fs-xs fw-700"
                      style={{
                        color: diffHoras > 0 ? 'var(--color-success, #10b981)' : 'var(--color-danger, #ef4444)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      {diffHoras > 0
                        ? `✓ ${diffHoras} horas ${isPorHora ? `(${valorDia.toFixed(2)} al día según tarifa de ${tarifa.toFixed(2)}/hr)` : ''}`
                        : '⚠️ Salida debe ser mayor a entrada'}
                    </span>
                  </div>
                </div>
              );
            })()}

            <FieldHint variant="inline">
              'Horario regular del instructor o colaborador en la academia (referencial para asistencias).'
            </FieldHint>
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
          message={
            <div className="flex-col gap-xs">
              <span>
                ¿Está seguro de dar de baja al empleado <strong className="text-main">{empToDelete.nombre}</strong>?
              </span>
              <span className="fs-xs text-dim">
                Por política de protección laboral, solo se permite la eliminación si el colaborador no cuenta con saldos pendientes por cobrar ni jornadas en curso sin liquidar.
              </span>
            </div>
          }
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
                  <CheckCircle2 size={20} />
                  <span>Estado del Registro</span>
                </span>
                <span className={`detail-status-pill ${selectedEmpleadoForDetail.estado !== false ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
                  {selectedEmpleadoForDetail.estado !== false ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                  <span>{selectedEmpleadoForDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <CreditCard size={20} />
                  <span>Cédula</span>
                </span>
                <span className="detail-card-value text-mono">
                  {selectedEmpleadoForDetail.cedula}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Phone size={20} />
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
                  <Banknote size={20} />
                  <span>Modalidad de Pago</span>
                </span>
                <span className="detail-card-value">
                  {getPagoBadgeLabel(selectedEmpleadoForDetail.tipo_pago)}
                </span>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <DollarSign size={20} />
                  <span>{isTarifaPorHora(selectedEmpleadoForDetail.tipo_pago) ? 'Tarifa por Hora' : 'Salario Base'}</span>
                </span>
                <span className="detail-card-value detail-card-value--price">
                  ${Number(selectedEmpleadoForDetail.salario_base).toFixed(2)}
                  {isTarifaPorHora(selectedEmpleadoForDetail.tipo_pago) && <span className="fs-xs fw-600"> / hora</span>}
                </span>
              </div>

              {(() => {
                const cycleDetail = getInitialPeriodForModality(
                  selectedEmpleadoForDetail.tipo_pago,
                  null,
                  selectedEmpleadoForDetail
                );
                const fIni = cycleDetail.fecha_inicio ? formatDate(cycleDetail.fecha_inicio) : '';
                const fFin = cycleDetail.fecha_fin ? formatDate(cycleDetail.fecha_fin) : '';
                const isSingle = !fFin || fIni === fFin;

                return (
                  <div className="detail-card-item">
                    <span className="detail-card-label">
                      <Layers size={20} />
                      <span>Ciclo Laboral</span>
                    </span>
                    <span className="detail-card-value">
                      {isSingle ? fIni : `${fIni} al ${fFin}`}
                    </span>
                  </div>
                );
              })()}

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Clock size={20} />
                  <span>Horario</span>
                </span>
                <div className="flex-col gap-2xs" style={{ fontWeight: 400 }}>
                  {formatHorarioDisplay(selectedEmpleadoForDetail.horario_laboral).length > 0 ? (
                    formatHorarioDisplay(selectedEmpleadoForDetail.horario_laboral).map((line, i) => (
                      <span key={i} style={{ fontSize: '0.92rem', color: 'var(--color-text-main)', fontWeight: 400 }}>
                        {line}
                      </span>
                    ))
                  ) : (
                    <span className="text-dim">No asignado</span>
                  )}
                </div>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Calendar size={20} />
                  <span>Fecha de Creación</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedEmpleadoForDetail.fecha_creacion)}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Clock size={20} />
                  <span>Actualización</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedEmpleadoForDetail.fecha_actualizacion || selectedEmpleadoForDetail.fecha_creacion)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* 7. Modal: Registrar Asistencia y Calendario Dinámico */}
      <Modal
        isOpen={showAsistenciaModal}
        onClose={() => setShowAsistenciaModal(false)}
        title={`Control de Asistencia: ${targetEmpAsistencia?.nombre || ''}`}
        icon={<Clock size={20} />}
        maxWidth="1020px"
        footer={
          <Button variant="secondary" onClick={() => setShowAsistenciaModal(false)}>
            Cerrar
          </Button>
        }
      >
        {targetEmpAsistencia && (() => {
          const rawH = targetEmpAsistencia.horario_laboral || '';
          const isHora = (targetEmpAsistencia.tipo_pago || '').toLowerCase().includes('hora');
          const tarifa = Number(targetEmpAsistencia.salario_base) || 0;

          // Helper para el calendario mensual
          const year = asisCalMonth.getFullYear();
          const month = asisCalMonth.getMonth(); // 0-indexed
          const firstDayOfMonth = new Date(year, month, 1);
          const daysInMonth = new Date(year, month + 1, 0).getDate();
          
          // Lunes = 0, Domingo = 6
          let startDayOfWeek = firstDayOfMonth.getDay() - 1;
          if (startDayOfWeek < 0) startDayOfWeek = 6;

          const monthNames = [
            'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
            'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
          ];

          // Filtrar asistencias del mes
          const monthHistory = asisHistory.filter(h => {
            const d = new Date(h.fecha);
            return d.getFullYear() === year && d.getMonth() === month;
          });
          const totalHorasMes = monthHistory.reduce((acc, curr) => acc + Number(curr.horas_trabajadas || 0), 0);
          const totalMontoMes = totalHorasMes * tarifa;

          return (
            <div className="asis-modal-container">
              {/* Barra de Pestañas */}
              <div className="asis-tabs-bar">
                <button
                  type="button"
                  className={`asis-tab-btn ${asisActiveTab === 'registrar' ? 'active' : ''}`}
                  onClick={() => setAsisActiveTab('registrar')}
                >
                  <Clock size={16} />
                  <span>Calendario de Asistencia (Horas & Extras)</span>
                </button>
                <button
                  type="button"
                  className={`asis-tab-btn ${asisActiveTab === 'calendario' ? 'active' : ''}`}
                  onClick={() => setAsisActiveTab('calendario')}
                >
                  <Calendar size={16} />
                  <span>Historial Mensual ({asisHistory.length})</span>
                </button>
              </div>

              {/* Banner Empleado */}
              <div className="asis-emp-banner">
                <div className="flex-col gap-xs">
                  <div className="flex-align-center gap-xs">
                    <span className="fw-700 text-main fs-md">{targetEmpAsistencia.nombre}</span>
                    <span className="badge badge-info fs-xs">{targetEmpAsistencia.cargo}</span>
                  </div>
                  <span className="text-dim fs-xs">
                    Modalidad: <strong className="text-main">{targetEmpAsistencia.tipo_pago}</strong>
                    {isHora && (
                      <span className="text-success fw-700 ml-xs"> • Tarifa: ${tarifa.toFixed(2)} / hora</span>
                    )}
                  </span>
                </div>
                <div className="flex-align-center gap-xs fs-xs text-muted">
                  <Clock size={13} className="text-secondary" />
                  <span>Horario configurado: <strong className="text-main">{formatHorarioDisplay(rawH).join(' ') || 'Sin horario'}</strong></span>
                </div>
              </div>

              {/* PESTAÑA 1: CUADRÍCULA DE ASISTENCIA Y HORAS EXTRAS */}
              {asisActiveTab === 'registrar' && (
                <div className="flex-col gap-md">
                  <AsistenciaGrid
                    horarioLaboral={targetEmpAsistencia.horario_laboral}
                    tarifaHora={tarifa}
                    isModalidadHora={isHora}
                    selectedDate={asisFecha}
                    existingHistory={asisHistory}
                    onSaveDay={handleSaveAsistenciaFromGrid}
                    onAttendanceUpdated={() => {
                      if (targetEmpAsistencia) loadAsistenciaHistory(targetEmpAsistencia.id);
                    }}
                  />
                </div>
              )}

              {/* PESTAÑA 2: CALENDARIO & HISTORIAL */}
              {asisActiveTab === 'calendario' && (
                <div className="flex-col gap-md">
                  {/* Navegación del Calendario */}
                  <div className="asis-cal-nav">
                    <button
                      type="button"
                      className="btn-card-action"
                      onClick={() => setAsisCalMonth(new Date(year, month - 1, 1))}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <span className="fs-md fw-700 text-main">
                      {monthNames[month]} {year}
                    </span>
                    <button
                      type="button"
                      className="btn-card-action"
                      onClick={() => setAsisCalMonth(new Date(year, month + 1, 1))}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>

                  {/* Grid de Calendario */}
                  <div className="asis-cal-grid">
                    {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((w, idx) => (
                      <div key={idx} className="asis-cal-weekday">{w}</div>
                    ))}

                    {/* Espacios vacíos antes del primer día */}
                    {Array.from({ length: startDayOfWeek }).map((_, i) => (
                      <div key={`empty-${i}`} className="asis-cal-day empty" />
                    ))}

                    {/* Días del mes */}
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                      const dayNum = i + 1;
                      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                      const todayStr = new Date().toISOString().split('T')[0];
                      const isToday = dateStr === todayStr;

                      // Buscar asistencias en esta fecha
                      const dayRecords = asisHistory.filter(h => {
                        const hDate = String(h.fecha).split('T')[0];
                        return hDate === dateStr;
                      });
                      const dayHoras = dayRecords.reduce((acc, curr) => acc + Number(curr.horas_trabajadas || 0), 0);

                      return (
                        <div
                          key={dayNum}
                          className={`asis-cal-day ${isToday ? 'today' : ''}`}
                          onClick={() => {
                            setAsisFecha(dateStr);
                            setAsisActiveTab('registrar');
                          }}
                          title={dayRecords.length > 0 ? `${dayHoras} horas registradas. Clic para registrar más.` : 'Clic para registrar asistencia'}
                        >
                          <span className="asis-cal-day-num">{dayNum}</span>
                          {dayRecords.length > 0 && (
                            <div className="asis-cal-badge">
                              ✓ {dayHoras}h {isHora ? `(${(dayHoras * tarifa).toFixed(0)})` : ''}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Métricas del mes */}
                  <div className="asis-cal-metrics-row">
                    <div className="asis-cal-metric-box">
                      <span className="fs-xs text-dim text-uppercase fw-700">Días Registrados</span>
                      <span className="fs-lg fw-700 text-main">{monthHistory.length} días</span>
                    </div>
                    <div className="asis-cal-metric-box">
                      <span className="fs-xs text-dim text-uppercase fw-700">Horas del Mes</span>
                      <span className="fs-lg fw-700 text-primary-light">{totalHorasMes.toFixed(1)} hrs</span>
                    </div>
                    {isHora && (
                      <div className="asis-cal-metric-box">
                        <span className="fs-xs text-dim text-uppercase fw-700">Total a Liquidar</span>
                        <span className="fs-lg fw-700 text-success">${totalMontoMes.toFixed(2)}</span>
                      </div>
                    )}
                  </div>

                  {/* Tabla de registros recientes */}
                  <div className="flex-col gap-xs mt-sm">
                    <span className="fs-xs fw-700 text-muted">Historial de registros recientes:</span>
                    {asisLoadingHistory ? (
                      <div className="text-center p-md text-dim fs-xs">Cargando registros...</div>
                    ) : asisHistory.length === 0 ? (
                      <div className="text-center p-md text-dim fs-xs">No hay registros de asistencia previos.</div>
                    ) : (
                      <div className="table-responsive" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                        <table className="enterprise-table fs-xs">
                          <thead>
                            <tr>
                              <th>Fecha</th>
                              <th>Turnos / Detalle</th>
                              <th>Horas</th>
                              {isHora && <th>Monto</th>}
                              <th>Obs.</th>
                              <th style={{ textAlign: 'right' }}>Acción</th>
                            </tr>
                          </thead>
                          <tbody>
                            {asisHistory.slice(0, 10).map((item) => {
                              const fDate = String(item.fecha).split('T')[0];
                              const hNum = Number(item.horas_trabajadas) || 0;
                              let det = '';
                              try {
                                if (item.detalles_horas) {
                                  const parsed = JSON.parse(item.detalles_horas);
                                  det = Array.isArray(parsed) ? parsed.join(', ') : item.detalles_horas;
                                }
                              } catch {
                                det = item.detalles_horas || '';
                              }

                              return (
                                <tr key={item.id}>
                                  <td className="fw-700">{fDate}</td>
                                  <td className="text-dim">{det || (item.hora_entrada && item.hora_salida ? `${item.hora_entrada} a ${item.hora_salida}` : '-')}</td>
                                  <td><span className="badge badge-info fs-xs">{hNum}h</span></td>
                                  {isHora && <td className="text-success fw-700">${(hNum * tarifa).toFixed(2)}</td>}
                                  <td className="text-dim">{item.observacion || '-'}</td>
                                  <td style={{ textAlign: 'right' }}>
                                    <button
                                      type="button"
                                      className="btn-card-action text-error"
                                      onClick={() => handleDeleteAsistencia(item.id)}
                                      title="Eliminar asistencia"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* 8. Modal: Registrar Pago Nómina (Multi-Frecuencia & Consolidación) */}
      <Modal
        isOpen={showPagoModal}
        onClose={() => setShowPagoModal(false)}
        title={`Pagar Nómina: ${targetEmpPago?.nombre || ''}`}
        icon={<DollarSign size={20} />}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowPagoModal(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              form="pagoForm"
              disabled={isTooEarlyForPayment.tooEarly}
              title={isTooEarlyForPayment.tooEarly ? `Habilitado a partir del ${isTooEarlyForPayment.minDate} (fecha de corte)` : 'Registrar desembolso'}
            >
              Confirmar y Registrar Pago
            </Button>
          </>
        }
      >
        <form id="pagoForm" onSubmit={handleSavePago} className="flex-col gap-xl">
          {/* Modalidad asignada & Período adaptable */}
          <div className="flex-col gap-sm">
            <div className="flex-justify-between">
              <label className="fs-xl fw-700">
                Esquema & Período: <span className="text-error">*</span>
              </label>
              <span className="pay-type-badge pay-type-badge--fijo">
                Modalidad: {targetEmpPago?.tipo_pago || 'General'}
              </span>
            </div>

            {pagoTipoPeriodo === 'POR_HORA' ? (
              <div className="flex-col gap-md">
                <div className="grid-2-cols gap-md">
                  <div className="flex-col gap-xs">
                    <label className="fs-xl fw-700">Fecha Desde:</label>
                    <EnterpriseDatePicker
                      value={pagoFechaInicio}
                      onChange={handlePagoFechaInicioChange}
                    />
                  </div>
                  <div className="flex-col gap-xs">
                    <label className="fs-xl fw-700">Fecha Hasta:</label>
                    <EnterpriseDatePicker
                      value={pagoFechaFin}
                      onChange={handlePagoFechaFinChange}
                    />
                  </div>
                </div>
                <div className="flex-col gap-xs">
                  <label className="fs-xl fw-700">
                    Horas Trabajadas en el Período: <span className="text-error">*</span>
                  </label>
                  <div className="input-icon-wrapper">
                    <div className="input-icon"><Clock size={18} /></div>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      placeholder="Ej. 20"
                      className="enterprise-input input-with-icon input-mono"
                      value={pagoHoras}
                      onChange={(e) => {
                        setPagoHoras(e.target.value);
                        const hrs = Number(e.target.value) || 0;
                        const rate = Number(targetEmpPago?.salario_base) || 0;
                        const newBase = hrs * rate;
                        const prevDebt = (incluirDeudaPrevia && deudaPreviaInfo) ? Number(deudaPreviaInfo.total_deuda) : 0;
                        const tot = Math.max(0, newBase + (pagoDetalles.filter(x => x.tipo === 'INGRESO').reduce((a,c)=>a+(Number(c.monto)||0),0)) - (pagoDetalles.filter(x => x.tipo === 'DEDUCCION').reduce((a,c)=>a+(Number(c.monto)||0),0)) + prevDebt);
                        setPagoMontoADesembolsar(tot.toFixed(2));
                      }}
                      required
                    />
                  </div>
                  <FieldHint variant="inline">
                    Tarifa de ${Number(targetEmpPago?.salario_base || 0).toFixed(2)}/h. Total base horas: ${(Number(pagoHoras || 0) * Number(targetEmpPago?.salario_base || 0)).toFixed(2)}.
                  </FieldHint>
                </div>
              </div>
            ) : pagoTipoPeriodo === 'DIARIO' ? (
              <div className="flex-col gap-xs">
                <label className="fs-xl fw-700">
                  Fecha de la Jornada: <span className="text-error">*</span>
                </label>
                <EnterpriseDatePicker
                  value={pagoFechaInicio}
                  onChange={(newD) => {
                    setPagoFechaInicio(newD);
                    setPagoFechaFin(newD);
                    setPagoPeriodo(computePeriodoString('DIARIO', newD, newD));
                  }}
                />
                <FieldHint variant="inline">
                  Selecciona la fecha del día trabajado a liquidar.
                </FieldHint>
              </div>
            ) : (
              <div className="flex-col gap-xs">
                <div className="flex-justify-between flex-align-center">
                  <label className="fs-xl fw-700">
                    Período: <span className="text-error">*</span>
                  </label>
                  <span
                    className="badge-locked-info"
                    title="Este identificador se autocalcula y actualiza automáticamente según las fechas del ciclo laboral"
                  >
                    <Lock size={12} /> Autogenerado
                  </span>
                </div>
                <div className="input-icon-wrapper input-icon-wrapper--locked">
                  <div className="input-icon"><Calendar size={18} /></div>
                  <input
                    type="text"
                    className="enterprise-input input-with-icon input-mono input-readonly-locked"
                    value={pagoPeriodo}
                    readOnly
                    tabIndex={-1}
                    onKeyDown={(e) => e.preventDefault()}
                    title="Período determinado automáticamente según el esquema y la fecha de inicio laboral"
                    required
                  />
                </div>
                <FieldHint variant="inline">
                  Ciclo autogenerado para {targetEmpPago?.nombre} según su esquema {targetEmpPago?.tipo_pago}. (Corte programado: {pagoFechaFin}).
                </FieldHint>
              </div>
            )}
          </div>

          {/* Información del último período liquidado */}
          {deudaPreviaInfo?.ultimo_pago && (
            <div className="pago-last-info">
              <Clock size={15} />
              <span>
                Último pago registrado: <strong>{deudaPreviaInfo.ultimo_pago.periodo}</strong> (Estado: <strong>{deudaPreviaInfo.ultimo_pago.estado}</strong>)
              </span>
            </div>
          )}

          {/* Alerta de ciclo en curso / ventana de pago */}
          {isTooEarlyForPayment.tooEarly && (
            <div className="pago-early-alert">
              <AlertTriangle size={18} />
              <div>
                <strong>Ciclo en curso:</strong> Este ciclo laboral culmina el {pagoFechaFin}. La nómina se habilita a partir de 2 días antes de la fecha de corte (habilitado a partir del {isTooEarlyForPayment.minDate}).
              </div>
            </div>
          )}

          {/* Alerta de Deuda Pendiente de Períodos Anteriores */}
          {deudaPreviaInfo && Number(deudaPreviaInfo.total_deuda) > 0 && (
            <div className="pago-debt-alert">
              <div className="pago-debt-alert-left">
                <AlertTriangle size={20} className="icon" />
                <div>
                  <div className="pago-debt-alert-title">
                    Saldo pendiente anterior: ${Number(deudaPreviaInfo.total_deuda).toFixed(2)}
                  </div>
                  <div className="pago-debt-alert-sub">
                    Existe saldo adeudado de {deudaPreviaInfo.pagos_pendientes.length} ciclo(s) previo(s).
                  </div>
                </div>
              </div>
              <label className="pago-debt-checkbox-label">
                <input
                  type="checkbox"
                  checked={incluirDeudaPrevia}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIncluirDeudaPrevia(checked);
                    const baseV = pagoTipoPeriodo === 'POR_HORA'
                      ? (Number(pagoHoras) || 0) * (Number(targetEmpPago?.salario_base) || 0)
                      : (Number(pagoMontoBase) || 0);
                    const prevD = checked ? Number(deudaPreviaInfo.total_deuda) : 0;
                    const tot = Math.max(0, baseV + (pagoDetalles.filter(x => x.tipo === 'INGRESO').reduce((a,c)=>a+(Number(c.monto)||0),0)) - (pagoDetalles.filter(x => x.tipo === 'DEDUCCION').reduce((a,c)=>a+(Number(c.monto)||0),0)) + prevD);
                    setPagoMontoADesembolsar(tot.toFixed(2));
                  }}
                />
                <span>Consolidar en este pago</span>
              </label>
            </div>
          )}

          {/* Tabla Resumen de Calendario de Asistencias */}
          <div className="flex-col gap-sm">
             <label className="fs-xl fw-700 flex-align-center gap-xs">
                <Calendar size={18} className="text-primary" /> Resumen de Asistencias (Calculado del {pagoFechaInicio} al {pagoFechaFin}):
             </label>
             <div className="table-responsive" style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}>
                <table className="enterprise-table fs-xs">
                   <thead>
                      <tr>
                         <th>Fecha</th>
                         <th>Horas Regulares</th>
                         <th>Horas Extras</th>
                      </tr>
                   </thead>
                   <tbody>
                      {pagoAsistenciasPeriodo.length === 0 ? (
                         <tr><td colSpan={3} className="text-center text-dim p-sm">No hay registros en este periodo</td></tr>
                      ) : pagoAsistenciasPeriodo.map((a) => {
                         let n = 0; let e = 0;
                         try {
                           const arr = a.detalles_horas && typeof a.detalles_horas === 'string' && a.detalles_horas.startsWith('[') ? JSON.parse(a.detalles_horas) : [a.detalles_horas];
                           arr.forEach((str: string) => {
                              const match = String(str).match(/- (\d+(\.\d+)?)h/);
                              const v = match ? parseFloat(match[1]) : 0;
                              if (String(str).includes('Hora Extra')) e += v;
                              else n += v;
                           });
                           if (arr.length === 0 || (!n && !e)) n = Number(a.horas_trabajadas) || 0;
                         } catch(err) { n = Number(a.horas_trabajadas) || 0; }
                         return (
                           <tr key={a.id}>
                             <td>{String(a.fecha).split('T')[0]}</td>
                             <td className="text-primary-light fw-700">{n}h</td>
                             <td className="text-success fw-700">{e > 0 ? `${e}h` : '-'}</td>
                           </tr>
                         )
                      })}
                   </tbody>
                </table>
             </div>
             <div className="flex-align-center justify-between mt-xs" style={{ background: 'rgba(255,255,255,0.03)', padding: '0.75rem', borderRadius: '8px' }}>
                <div className="flex-align-center gap-md">
                   <span className="fs-sm text-dim">Total Regulares: <strong className="text-main">{pagoResumenCalculado.normales}h</strong></span>
                   <span className="fs-sm text-dim">Total Extras: <strong className="text-success">{pagoResumenCalculado.extras}h</strong></span>
                </div>
                {pagoResumenCalculado.extras > 0 && (
                   <Button type="button" size="small" variant="secondary" onClick={() => {
                      const tarifa = Number(targetEmpPago?.salario_base) || 0;
                      const val = (pagoResumenCalculado.extras * tarifa).toFixed(2);
                      const newDetalles = [...pagoDetalles, { id: Date.now(), tipo: 'INGRESO', concepto: `Horas Extras (${pagoResumenCalculado.extras}h calculadas)`, monto: val }];
                      setPagoDetalles(newDetalles);
                      const baseV = pagoTipoPeriodo === 'POR_HORA' ? (Number(pagoHoras) || 0) * tarifa : (Number(pagoMontoBase) || 0);
                      const prevD = incluirDeudaPrevia && deudaPreviaInfo ? Number(deudaPreviaInfo.total_deuda) : 0;
                      recalcTotales(baseV, prevD, newDetalles);
                   }}>
                      <Plus size={14} /> Sugerir Bono por Horas Extras (${(pagoResumenCalculado.extras * (Number(targetEmpPago?.salario_base)||0)).toFixed(2)})
                   </Button>
                )}
             </div>
          </div>

          {/* Bonos y Deducciones Dinámicos */}
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <div className="flex-align-center justify-between">
                <label className="fs-xl fw-700 flex-align-center gap-xs">
                  <TrendingUp size={18} className="text-success" /> Bonos / Extras:
                </label>
                <button type="button" className="btn-card-action" onClick={() => {
                   setPagoDetalles([...pagoDetalles, { id: Date.now(), tipo: 'INGRESO', concepto: '', monto: '' }]);
                }}>
                  <Plus size={16} /> Añadir Bono
                </button>
              </div>
              <div className="flex-col gap-xs">
                 {pagoDetalles.filter(d => d.tipo === 'INGRESO').length === 0 && <span className="text-dim fs-xs italic">No hay bonos registrados</span>}
                 {pagoDetalles.filter(d => d.tipo === 'INGRESO').map((d, i) => (
                    <div key={d.id} className="flex-align-center gap-xs">
                       <input type="text" className="enterprise-input fs-sm" placeholder="Concepto (ej. Desempeño)" style={{ flex: 1 }} value={d.concepto} onChange={e => {
                          const n = pagoDetalles.map(x => x.id === d.id ? { ...x, concepto: e.target.value } : x);
                          setPagoDetalles(n);
                       }} required />
                       <input type="number" step="0.01" min="0" className="enterprise-input fs-sm" placeholder="$ 0.00" style={{ width: '90px' }} value={d.monto} onChange={e => {
                          const n = pagoDetalles.map(x => x.id === d.id ? { ...x, monto: e.target.value } : x);
                          setPagoDetalles(n);
                          const baseV = pagoTipoPeriodo === 'POR_HORA' ? (Number(pagoHoras) || 0) * (Number(targetEmpPago?.salario_base) || 0) : (Number(pagoMontoBase) || 0);
                          const prevD = (incluirDeudaPrevia && deudaPreviaInfo) ? Number(deudaPreviaInfo.total_deuda) : 0;
                          recalcTotales(baseV, prevD, n);
                       }} required />
                       <button type="button" className="text-error btn-card-action" onClick={() => {
                          const n = pagoDetalles.filter(x => x.id !== d.id);
                          setPagoDetalles(n);
                          const baseV = pagoTipoPeriodo === 'POR_HORA' ? (Number(pagoHoras) || 0) * (Number(targetEmpPago?.salario_base) || 0) : (Number(pagoMontoBase) || 0);
                          const prevD = (incluirDeudaPrevia && deudaPreviaInfo) ? Number(deudaPreviaInfo.total_deuda) : 0;
                          recalcTotales(baseV, prevD, n);
                       }}><Trash2 size={16} /></button>
                    </div>
                 ))}
              </div>
            </div>

            <div className="flex-col gap-sm">
              <div className="flex-align-center justify-between">
                <label className="fs-xl fw-700 flex-align-center gap-xs">
                  <TrendingDown size={18} className="text-error" /> Deducciones:
                </label>
                <button type="button" className="btn-card-action" onClick={() => {
                   setPagoDetalles([...pagoDetalles, { id: Date.now(), tipo: 'DEDUCCION', concepto: '', monto: '' }]);
                }}>
                  <Plus size={16} /> Añadir Deducción
                </button>
              </div>
              <div className="flex-col gap-xs">
                 {pagoDetalles.filter(d => d.tipo === 'DEDUCCION').length === 0 && <span className="text-dim fs-xs italic">No hay deducciones registradas</span>}
                 {pagoDetalles.filter(d => d.tipo === 'DEDUCCION').map((d, i) => (
                    <div key={d.id} className="flex-align-center gap-xs">
                       <input type="text" className="enterprise-input fs-sm" placeholder="Concepto (ej. Faltas, daños)" style={{ flex: 1 }} value={d.concepto} onChange={e => {
                          const n = pagoDetalles.map(x => x.id === d.id ? { ...x, concepto: e.target.value } : x);
                          setPagoDetalles(n);
                       }} required />
                       <input type="number" step="0.01" min="0" className="enterprise-input fs-sm" placeholder="$ 0.00" style={{ width: '90px' }} value={d.monto} onChange={e => {
                          const n = pagoDetalles.map(x => x.id === d.id ? { ...x, monto: e.target.value } : x);
                          setPagoDetalles(n);
                          const baseV = pagoTipoPeriodo === 'POR_HORA' ? (Number(pagoHoras) || 0) * (Number(targetEmpPago?.salario_base) || 0) : (Number(pagoMontoBase) || 0);
                          const prevD = (incluirDeudaPrevia && deudaPreviaInfo) ? Number(deudaPreviaInfo.total_deuda) : 0;
                          recalcTotales(baseV, prevD, n);
                       }} required />
                       <button type="button" className="text-error btn-card-action" onClick={() => {
                          const n = pagoDetalles.filter(x => x.id !== d.id);
                          setPagoDetalles(n);
                          const baseV = pagoTipoPeriodo === 'POR_HORA' ? (Number(pagoHoras) || 0) * (Number(targetEmpPago?.salario_base) || 0) : (Number(pagoMontoBase) || 0);
                          const prevD = (incluirDeudaPrevia && deudaPreviaInfo) ? Number(deudaPreviaInfo.total_deuda) : 0;
                          recalcTotales(baseV, prevD, n);
                       }}><Trash2 size={16} /></button>
                    </div>
                 ))}
              </div>
            </div>
          </div>
{/* Desglose y Resumen de Pago */}
          {(() => {
            const baseV = pagoTipoPeriodo === 'POR_HORA'
              ? (Number(pagoHoras) || 0) * (Number(targetEmpPago?.salario_base) || 0)
              : (Number(pagoMontoBase) || 0);
            const b = pagoDetalles.filter(x => x.tipo === 'INGRESO').reduce((acc, curr) => acc + (Number(curr.monto) || 0), 0);
            const d = pagoDetalles.filter(x => x.tipo === 'DEDUCCION').reduce((acc, curr) => acc + (Number(curr.monto) || 0), 0);
            const prevD = (incluirDeudaPrevia && deudaPreviaInfo) ? Number(deudaPreviaInfo.total_deuda) : 0;
            const totDev = Math.max(0, baseV + b - d + prevD);
            const desembolso = Number(pagoMontoADesembolsar) || 0;
            const saldoRestante = Math.max(0, totDev - desembolso);

            return (
              <div className="pago-summary-card">
                <div className="pago-summary-row">
                  <span className="text-white">Monto Base ({targetEmpPago?.tipo_pago || pagoTipoPeriodo}):</span>
                  <span className="fw-600 text-main text-mono">
                    ${baseV.toFixed(2)}
                  </span>
                </div>
                {b > 0 && (
                  <div className="pago-summary-row text-success">
                    <span>+ Bonos Adicionales:</span>
                    <span className="fw-600 text-mono">+${b.toFixed(2)}</span>
                  </div>
                )}
                {d > 0 && (
                  <div className="pago-summary-row text-error">
                    <span>- Deducciones / Descuentos:</span>
                    <span className="fw-600 text-mono">-${d.toFixed(2)}</span>
                  </div>
                )}
                {prevD > 0 && (
                  <div className="pago-summary-row text-warning">
                    <span>+ Deuda Período(s) Anterior(es):</span>
                    <span className="fw-600 text-mono">+${prevD.toFixed(2)}</span>
                  </div>
                )}
                <div className="pago-summary-divider" />
                <div className="pago-summary-row">
                  <span className="fw-700 text-main fs-xl">Total a Pagar:</span>
                  <span className="fw-800 text-primary fs-2xl text-mono">
                    ${totDev.toFixed(2)}
                  </span>
                </div>
                {saldoRestante > 0 && desembolso > 0 && (
                  <div className="pago-summary-row pago-summary-row--pending mt-xs">
                    <span className="fw-600">Saldo que quedará pendiente (Pago Parcial):</span>
                    <span className="fw-800 text-mono">${saldoRestante.toFixed(2)}</span>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Monto a Pagar */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700 flex-align-center gap-xs">
              <span>Monto a Pagar ($):</span>
              <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><DollarSign size={18} className="text-warning" /></div>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input input-with-icon input-mono"
                value={pagoMontoADesembolsar}
                onChange={(e) => setPagoMontoADesembolsar(e.target.value)}
                required
              />
            </div>
            <FieldHint variant="inline">
              Si pagas menos del total a pagar, la diferencia quedará registrada como saldo pendiente.
            </FieldHint>
          </div>

          {/* Método de Pago */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700 flex-align-center gap-xs">
              <span>Método de Pago:</span>
              <span className="text-error">*</span>
            </label>
            <MetodoDesembolsoSelector
              value={pagoMetodo}
              onChange={(val) => {
                setPagoMetodo(val);
                handleRemovePagoComprobante();
              }}
              placeholder="Seleccionar método de pago..."
            />
            <FieldHint variant="inline">
              Canal financiero por el cual se efectúa la entrega del dinero.
            </FieldHint>
          </div>

          {/* Subida de Foto / Comprobante de Pago (Dinámica) */}
          {pagoRequiresImage && (
            <div className="transfer-comprobante-box">
              <div className="transfer-box-header">
                <span className="transfer-box-title">
                  <Camera size={16} className="transfer-icon" />
                  Foto / Comprobante de Pago
                </span>
                <span className="transfer-box-badge">* OBLIGATORIO</span>
              </div>

              <input
                type="file"
                ref={pagoFileInputRef}
                accept="image/png, image/jpeg, image/jpg, image/webp"
                onChange={handlePagoComprobanteChange}
                className="transfer-hidden-input"
              />

              {!pagoComprobanteFile ? (
                <div
                  className="transfer-dropzone"
                  onClick={() => pagoFileInputRef.current?.click()}
                  title="Seleccionar foto o captura de comprobante"
                >
                  <Upload size={24} className="transfer-dropzone-icon" />
                  <span className="transfer-dropzone-text">Adjuntar foto o captura de comprobante</span>
                  <span className="transfer-dropzone-hint">PNG, JPG o WEBP (Máx 10MB)</span>
                </div>
              ) : (
                <div className="transfer-preview-card">
                  {pagoComprobantePreview && (
                    <img
                      src={pagoComprobantePreview}
                      alt="Comprobante"
                      className="transfer-thumbnail"
                    />
                  )}
                  <div className="transfer-preview-info">
                    <span className="transfer-preview-name">{pagoComprobanteFile.name}</span>
                    <span className="transfer-preview-status">
                      <CheckCircle2 size={13} />
                      {(pagoComprobanteFile.size / (1024 * 1024)).toFixed(2)} MB · Listo para registrar
                    </span>
                  </div>
                  <button
                    type="button"
                    className="transfer-remove-btn"
                    onClick={handleRemovePagoComprobante}
                    title="Quitar comprobante"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex-col gap-xs">
            <Textarea
              label={pagoRequiresRef ? 'Referencia / Descripción:' : 'Referencia / Comprobante:'}
              optional={!pagoRequiresRef}
              required={pagoRequiresRef}
              requiredAsterisk={pagoRequiresRef}
              icon={<FileText size={18} />}
              placeholder="Ej. Transferencia Banco Pichincha #482910 o Nota de liquidación"
              value={pagoReferencia}
              onChange={(e) => setPagoReferencia(e.target.value)}
              rows={2}
              maxLength={200}
              showCount
            />
            <FieldHint variant="inline">
              {pagoRequiresRef
                ? 'Código de transferencia o justificación requerida para este método de pago.'
                : 'Código de transacción bancaria, cheque o soporte documental para auditoría contable.'}
            </FieldHint>
          </div>
        </form>
      </Modal>

      {/* 8b. Modal: Registrar Abono a Nómina Parcial */}
      <Modal
        isOpen={showAbonoModal}
        onClose={() => setShowAbonoModal(false)}
        title={`Abonar a Nómina: ${targetPagoAbono?.empleado?.nombre || ''}`}
        icon={<DollarSign size={20} />}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowAbonoModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="abonoForm">
              Confirmar Abono
            </Button>
          </>
        }
      >
        <form id="abonoForm" onSubmit={handleSaveAbono} className="flex-col gap-xl">
          <div className="comprobante-header-card">
            <div className="comprobante-empleado-info">
              <h4>{targetPagoAbono?.empleado?.nombre}</h4>
              <p>Período: <strong>{targetPagoAbono?.periodo}</strong></p>
            </div>
            <div className="flex-col gap-xs text-right">
              <span className="text-dim fs-xs">Saldo Pendiente Actual:</span>
              <span className="fw-800 text-error fs-xl text-mono">
                ${Number(targetPagoAbono?.saldo_pendiente || 0).toFixed(2)}
              </span>
            </div>
          </div>

          {/* Monto a Abonar */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700 flex-align-center gap-xs">
              <span>Monto a Abonar ($):</span>
              <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><DollarSign size={18} /></div>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={Number(targetPagoAbono?.saldo_pendiente || 99999)}
                className="enterprise-input input-with-icon input-mono"
                value={abonoMonto}
                onChange={(e) => setAbonoMonto(e.target.value)}
                required
                autoFocus
              />
            </div>
            <FieldHint variant="inline">
              Ingresa el valor del desembolso a amortizar sobre el saldo adeudado.
            </FieldHint>
          </div>

          {/* Método de Pago */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700 flex-align-center gap-xs">
              <span>Método de Pago:</span>
              <span className="text-error">*</span>
            </label>
            <MetodoDesembolsoSelector
              value={abonoMetodo}
              onChange={setAbonoMetodo}
              placeholder="Seleccionar método de pago..."
            />
            <FieldHint variant="inline">
              Canal financiero por el cual se realiza este abono.
            </FieldHint>
          </div>

          <div className="flex-col gap-xs">
            <Textarea
              label="Referencia o Comprobante del Abono:"
              optional
              icon={<FileText size={18} />}
              placeholder="Ej. Comprobante bancario #091823 o nota de entrega"
              value={abonoReferencia}
              onChange={(e) => setAbonoReferencia(e.target.value)}
              rows={2}
              maxLength={200}
              showCount
            />
            <FieldHint variant="inline">
              Comprobante o soporte del desembolso abonado a la cuenta pendiente.
            </FieldHint>
          </div>

          <div className="flex-col gap-sm">
            <label className="fs-md fw-600 text-secondary">
              <span>Observación:</span>
            </label>
            <input
              type="text"
              className="enterprise-input"
              placeholder="Ej. Cancelación de la mitad restante"
              value={abonoObservacion}
              onChange={(e) => setAbonoObservacion(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* 8c. Modal: Ver Comprobante / Desglose Completo de Liquidación */}
      <Modal
        isOpen={showComprobanteModal}
        onClose={() => {
          setShowComprobanteModal(false);
          setSelectedPagoComprobante(null);
        }}
        title={`Comprobante de Pago #${selectedPagoComprobante?.id || ''} - Recibo Contable`}
        icon={<ReceiptText size={20} />}
        footer={
          <Button variant="secondary" onClick={() => {
            setShowComprobanteModal(false);
            setSelectedPagoComprobante(null);
          }}>
            Cerrar
          </Button>
        }
      >
        {selectedPagoComprobante && (
          <div className="flex-col gap-lg animate-fade-in">
            <div className="comprobante-header-card">
              <div className="comprobante-empleado-info">
                <h4>{selectedPagoComprobante.empleado?.nombre || `Empleado #${selectedPagoComprobante.empleado_id}`}</h4>
                <p>Cargo: <strong>{selectedPagoComprobante.empleado?.cargo || '---'}</strong> | Cédula: <strong>{selectedPagoComprobante.empleado?.cedula || '---'}</strong></p>
                <p>Período: <strong>{selectedPagoComprobante.periodo}</strong> ({selectedPagoComprobante.tipo_periodo || 'MENSUAL'})</p>
              </div>
              <div className="flex-col gap-xs text-right">
                <span className={`pay-type-badge ${
                  selectedPagoComprobante.estado === 'PAGADO' ? 'pay-type-badge--pagado' :
                  selectedPagoComprobante.estado === 'PARCIAL' ? 'pay-type-badge--parcial' : 'pay-type-badge--pendiente'
                }`}>
                  {selectedPagoComprobante.estado}
                </span>
                <span className="text-dim fs-xs">
                  {selectedPagoComprobante.fecha_pago ? `Fecha: ${formatDateTime(selectedPagoComprobante.fecha_pago)}` : 'Sin desembolso'}
                </span>
              </div>
            </div>

            {/* Desglose de Rubros */}
            <div className="flex-col gap-xs">
              <span className="comprobante-section-title">
                <Layers size={16} />
                <span>Desglose de Rubros y Haberes</span>
              </span>
              <div className="comprobante-items-list">
                {selectedPagoComprobante.detalles && selectedPagoComprobante.detalles.length > 0 ? (
                  selectedPagoComprobante.detalles.map((item, idx) => (
                    <div
                      key={idx}
                      className={`comprobante-item-row ${item.tipo === 'DEDUCCION' ? 'is-deduccion' : 'is-ingreso'}`}
                    >
                      <span className="fw-600">{item.concepto}</span>
                      <span className={`fw-700 text-mono ${item.tipo === 'DEDUCCION' ? 'text-error' : 'text-success'}`}>
                        {item.tipo === 'DEDUCCION' ? `-$${Number(item.monto).toFixed(2)}` : `+$${Number(item.monto).toFixed(2)}`}
                      </span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="comprobante-item-row is-ingreso">
                      <span>Sueldo Base</span>
                      <span className="fw-700 text-success text-mono">${Number(selectedPagoComprobante.monto_base).toFixed(2)}</span>
                    </div>
                    {Number(selectedPagoComprobante.bonos) > 0 && (
                      <div className="comprobante-item-row is-ingreso">
                        <span>Bonos Adicionales</span>
                        <span className="fw-700 text-success text-mono">+${Number(selectedPagoComprobante.bonos).toFixed(2)}</span>
                      </div>
                    )}
                    {Number(selectedPagoComprobante.deducciones) > 0 && (
                      <div className="comprobante-item-row is-deduccion">
                        <span>Deducciones</span>
                        <span className="fw-700 text-error text-mono">-${Number(selectedPagoComprobante.deducciones).toFixed(2)}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Historial de Desembolsos / Abonos */}
            {selectedPagoComprobante.abonos && selectedPagoComprobante.abonos.length > 0 && (
              <div className="flex-col gap-xs">
                <span className="comprobante-section-title">
                  <DollarSign size={16} />
                  <span>Historial de Entregas / Abonos</span>
                </span>
                <div className="comprobante-abonos-table-wrap">
                  <table className="comprobante-abonos-table">
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Método</th>
                        <th>Referencia</th>
                        <th>Monto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedPagoComprobante.abonos.map((ab, idx) => (
                        <tr key={idx}>
                          <td>{formatDateTime(ab.fecha_pago)}</td>
                          <td><span className="badge badge-info">{ab.metodo_pago}</span></td>
                          <td className="text-dim fs-xs">{ab.referencia || ab.observacion || '---'}</td>
                          <td className="fw-700 text-success text-mono">${Number(ab.monto).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Cuadro Resumen Final */}
            <div className="pago-summary-card">
              <div className="pago-summary-row">
                <span className="text-dim">Total a Liquidar:</span>
                <span className="fw-700 text-main text-mono">${Number(selectedPagoComprobante.total).toFixed(2)}</span>
              </div>
              <div className="pago-summary-row text-success">
                <span>Total Desembolsado:</span>
                <span className="fw-700 text-mono">
                  ${Number(selectedPagoComprobante.monto_pagado !== undefined && selectedPagoComprobante.monto_pagado !== null ? selectedPagoComprobante.monto_pagado : (selectedPagoComprobante.estado === 'PAGADO' ? selectedPagoComprobante.total : 0)).toFixed(2)}
                </span>
              </div>
              <div className="pago-summary-divider" />
              <div className="pago-summary-row">
                <span className="fw-700 text-main fs-md">Saldo Pendiente:</span>
                <span className={`fw-800 fs-xl text-mono ${Number(selectedPagoComprobante.saldo_pendiente || 0) > 0 ? 'text-error' : 'text-dim'}`}>
                  ${Number(selectedPagoComprobante.saldo_pendiente !== undefined && selectedPagoComprobante.saldo_pendiente !== null ? selectedPagoComprobante.saldo_pendiente : 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        )}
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
            <label className="fs-xl fw-700">
              Nombre de Usuario: <span className="text-error">*</span>
            </label>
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
            <FieldHint variant="inline">
              Ingresa el número celular (ej: 99 999 9999). El prefijo internacional +593 se añadirá automáticamente.
            </FieldHint>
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
