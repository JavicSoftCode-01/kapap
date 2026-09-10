import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Award,
  CreditCard,
  Plus,
  AlignLeft,
  DollarSign,
  Banknote,
  Users,
  Search,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  UserX,
  RotateCcw,
  AlertTriangle,
  Building2,
  FileCheck,
  Layers,
  Store,
} from 'lucide-react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { Button } from '../components/Button';
import { Textarea } from '../components/Textarea';
import { Pagination } from '../components/Pagination';
import { Table, type Column } from '../components/Table';
import { ActionButtons } from '../components/ActionButtons';
import type { CargoItem } from '../components/CargoSelector';
import { formatNombreInput, formatDateTime } from '../utils/formatters';
import { TableSegmentedFilters } from '../components/TableSegmentedFilters';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Toggle } from '../components/Toggle';
import { EmptyState } from '../components/EmptyState';
import { FieldHint } from '../components/FieldHint';
import { PersonalAsignadoBadge } from '../components/PersonalAsignadoBadge';
import { PersonalAsignadoModal, type EmpleadoAsignado } from '../components/PersonalAsignadoModal';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import { FrecuenciaCicloSelector, FRECUENCIAS_CICLO } from '../components/FrecuenciaCicloSelector';
import './styles/CatalogosRRHH.css';

interface ModalidadPago {
  id: number;
  nombre: string;
  descripcion?: string | null;
  divisor: number;
  valor_defecto?: number | string;
  estado: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  empleados_count?: number;
}

export interface MetodoPagoItem {
  id: number;
  nombre: string;
  descripcion?: string | null;
  aplica_pos: boolean;
  aplica_nomina: boolean;
  requiere_comprobante: boolean;
  requiere_imagen?: boolean;
  requiere_referencia?: boolean;
  calcula_vuelto: boolean;
  estado: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
}




// Caché con TTL de 30 minutos
const CACHE_TTL_MS = 30 * 60 * 1000;
const memoryCache = new Map<string, { timestamp: number; data: any }>();

const getCachedData = (key: string) => {
  const cached = memoryCache.get(key);
  if (!cached) return null;
  if (Date.now() - cached.timestamp > CACHE_TTL_MS) {
    memoryCache.delete(key);
    return null;
  }
  return cached.data;
};

const setCachedData = (key: string, data: any) => {
  memoryCache.set(key, { timestamp: Date.now(), data });
};

const invalidateCache = (prefix: string) => {
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) memoryCache.delete(key);
  }
};

// Convierte el divisor interno a una descripción de ciclo de pago en lenguaje natural
const getCicloPagoHumano = (nombre: string, divisor: number): string => {
  const n = (nombre || '').trim().toLowerCase();
  if (n.includes('mensual') || divisor === 1) {
    return 'El sueldo base se paga completo al término de cada mes';
  }
  if (n.includes('quincenal') || divisor === 2) {
    return 'El sueldo base mensual se fracciona en 2 pagos, uno cada quincena';
  }
  if (n.includes('semanal') || divisor === 4) {
    return 'El sueldo base mensual se fracciona en 4 pagos semanales';
  }
  return 'El sueldo base se fracciona en función de los períodos pactados';
};

export const CatalogosRRHH: React.FC = () => {

  const location = useLocation();
  const stateTab = (location.state as any)?.tab;
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'disciplinas' | 'modalidades' | 'metodos'>(() => {
    if (stateTab === 'modalidades' || stateTab === 'disciplinas' || stateTab === 'metodos') return stateTab;
    const saved = localStorage.getItem('catalogos_active_tab');
    return saved === 'modalidades' || saved === 'disciplinas' || saved === 'metodos' ? saved : 'disciplinas';
  });

  const handleTabChange = (tab: 'disciplinas' | 'modalidades' | 'metodos') => {
    setActiveTab(tab);
    localStorage.setItem('catalogos_active_tab', tab);
    setSearchTerm('');
    setSelectedCard(null);
    setStatusFilter('all');
    setLoadError(null);
    setTabStats({ total: 0, active: 0, inactive: 0, assigned: 0, unassigned: 0 });
    setDynamicStats([]);
    if (tab === 'disciplinas') setCargoPage(1);
    else if (tab === 'modalidades') setModalidadPage(1);
    else setMetodoPage(1);
  };

  // Data states
  const [cargos, setCargos] = useState<CargoItem[]>([]);
  const [modalidades, setModalidades] = useState<ModalidadPago[]>([]);
  const [metodos, setMetodos] = useState<MetodoPagoItem[]>([]);
  const [dynamicStats, setDynamicStats] = useState<{label: string, count: number, rawKey: string}[]>([]);
  const [tabStats, setTabStats] = useState({ total: 0, active: 0, inactive: 0, assigned: 0, unassigned: 0 });
  
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'assigned' | 'unassigned'>('all');

  // Pagination states
  const [cargoPage, setCargoPage] = useState(1);
  const [cargoTotalItems, setCargoTotalItems] = useState(0);
  const [modalidadPage, setModalidadPage] = useState(1);
  const [modalidadTotalItems, setModalidadTotalItems] = useState(0);
  const [metodoPage, setMetodoPage] = useState(1);
  const [metodoTotalItems, setMetodoTotalItems] = useState(0);
  const ITEMS_PER_PAGE = 10;

  // Modals for Disciplinas & Cargos
  const [showCargoModal, setShowCargoModal] = useState(false);
  const [editingCargo, setEditingCargo] = useState<CargoItem | null>(null);
  const [cargoNombre, setCargoNombre] = useState('');
  const [cargoDescripcion, setCargoDescripcion] = useState('');
  const [cargoSueldoBase, setCargoSueldoBase] = useState('0.00');

  const [showDeleteCargoModal, setShowDeleteCargoModal] = useState(false);
  const [cargoToDelete, setCargoToDelete] = useState<CargoItem | null>(null);

  // Modals for Modalidades de Pago
  const [showModalidadModal, setShowModalidadModal] = useState(false);
  const [editingModalidad, setEditingModalidad] = useState<ModalidadPago | null>(null);
  const [modNombre, setModNombre] = useState('');
  const [modDescripcion, setModDescripcion] = useState('');
  const [modDivisor, setModDivisor] = useState('1');

  const [showDeleteModalidadModal, setShowDeleteModalidadModal] = useState(false);
  const [modalidadToDelete, setModalidadToDelete] = useState<ModalidadPago | null>(null);

  // Modals for Métodos de Pago
  const [showMetodoModal, setShowMetodoModal] = useState(false);
  const [editingMetodo, setEditingMetodo] = useState<MetodoPagoItem | null>(null);
  const [metodoNombre, setMetodoNombre] = useState('');
  const [metodoDescripcion, setMetodoDescripcion] = useState('');
  const [metodoAplicaPos, setMetodoAplicaPos] = useState(true);
  const [metodoAplicaNomina, setMetodoAplicaNomina] = useState(true);
  const [metodoRequiereImagen, setMetodoRequiereImagen] = useState(false);
  const [metodoRequiereReferencia, setMetodoRequiereReferencia] = useState(false);

  const [showDeleteMetodoModal, setShowDeleteMetodoModal] = useState(false);
  const [metodoToDelete, setMetodoToDelete] = useState<MetodoPagoItem | null>(null);

  // Modals for Detail View
  const [selectedCargoForDetail, setSelectedCargoForDetail] = useState<CargoItem | null>(null);
  const [selectedModalidadForDetail, setSelectedModalidadForDetail] = useState<ModalidadPago | null>(null);
  const [selectedMetodoForDetail, setSelectedMetodoForDetail] = useState<MetodoPagoItem | null>(null);

  // Estado de error de carga/conexión
  const [loadError, setLoadError] = useState<string | null>(null);

  // Modals for Assigned Personnel View
  const [activeAsignadosModal, setActiveAsignadosModal] = useState<{
    isOpen: boolean;
    title: string;
    categoriaNombre: string;
    tipo: 'cargo' | 'modalidad';
    empleados: EmpleadoAsignado[];
  }>({
    isOpen: false,
    title: '',
    categoriaNombre: '',
    tipo: 'cargo',
    empleados: [],
  });

  const handleOpenAsignadosModal = async (nombre: string, tipo: 'cargo' | 'modalidad', count: number) => {
    if (count === 0) {
      return showToast(`"${nombre}" no cuenta con personal asignado actualmente.`, 'info');
    }
    try {
      let empData = getCachedData('empleados_all');
      if (!empData) {
        const res = await fetchApi('/empleados');
        empData = res.data || [];
        setCachedData('empleados_all', empData);
      }
      const cleanNombre = nombre.trim().toLowerCase();
      const matchingEmpleados = empData.filter((emp: any) => 
        tipo === 'cargo' 
          ? emp.cargo?.trim().toLowerCase() === cleanNombre
          : emp.tipo_pago?.trim().toLowerCase() === cleanNombre
      );
      setActiveAsignadosModal({
        isOpen: true,
        title: tipo === 'cargo' ? 'Personal Asignado por Disciplina / Cargo' : 'Personal Asignado por Modalidad de Pago',
        categoriaNombre: nombre,
        tipo,
        empleados: matchingEmpleados,
      });
    } catch (err: any) {
      showToast('Error al obtener la lista de personal asignado.', 'error');
    }
  };

  const applyDataResponse = (targetTab: string, dataRes: any) => {
    if (targetTab === 'disciplinas') {
      setCargos(dataRes.data || []);
      setCargoTotalItems(dataRes.meta?.total || 0);
    } else if (targetTab === 'modalidades') {
      setModalidades(dataRes.data || []);
      setModalidadTotalItems(dataRes.meta?.total || 0);
    } else {
      setMetodos(dataRes.data || []);
      setMetodoTotalItems(dataRes.meta?.total || 0);
    }

    const statsObj = dataRes.stats || {};
    const sortedStats = Object.entries(statsObj).map(([label, count]) => {
      let displayLabel = label;
      const upperLabel = label.trim().toUpperCase();
      if (targetTab === 'modalidades' || targetTab === 'metodos') {
        displayLabel = upperLabel;
      } else if (upperLabel === 'POR HORA') {
        displayLabel = 'POR HORA';
      } else if (upperLabel === 'DIA' || upperLabel === 'DÍA') {
        displayLabel = 'DÍA';
      } else {
        displayLabel = label.charAt(0).toUpperCase() + label.slice(1).toLowerCase();
      }
      return { label: displayLabel, count: count as number, rawKey: label };
    });

    if (targetTab === 'modalidades') {
      const getTemporalRank = (lbl: string): number => {
        const u = lbl.trim().toUpperCase();
        if (u.includes('HORA')) return 1;
        if (u.includes('DÍA') || u.includes('DIA') || u.includes('DIAR')) return 2;
        if (u.includes('SEMAN')) return 3;
        if (u.includes('QUINCEN')) return 4;
        if (u.includes('MENSU')) return 5;
        return 99;
      };

      sortedStats.sort((a, b) => {
        const rankA = getTemporalRank(a.label);
        const rankB = getTemporalRank(b.label);
        if (rankA !== rankB) return rankA - rankB;
        return (b.count as number) - (a.count as number);
      });
    } else if (targetTab === 'metodos') {
      const getMetodoRank = (lbl: string): number => {
        const u = lbl.trim().toUpperCase();
        if (u.startsWith('EFECTIV') || u.includes('CASH') || u.includes('CAJA')) return 1;
        if (u.startsWith('DEP') || u.includes('DEPÓSIT') || u.includes('DEPOSIT')) return 2;
        if (u.startsWith('TRANSF') || u.includes('BANC') || u.includes('INTERBANC')) return 3;
        if (u.startsWith('CHEQ')) return 4;
        if (u.startsWith('VALE')) return 5;
        if (u.startsWith('PAGAR')) return 6;
        if (u.startsWith('OTR') || u.includes('MEDIO')) return 99;
        return 50;
      };

      sortedStats.sort((a, b) => {
        const rankA = getMetodoRank(a.label);
        const rankB = getMetodoRank(b.label);
        if (rankA !== rankB) return rankA - rankB;
        return (b.count as number) - (a.count as number);
      });
    } else {
      sortedStats.sort((a, b) => (b.count as number) - (a.count as number));
    }
    setDynamicStats(sortedStats);

    if (dataRes.meta?.tabStats) {
      setTabStats(dataRes.meta.tabStats);
    } else {
      const totalCount = dataRes.meta?.total || 0;
      setTabStats({
        total: totalCount,
        active: totalCount,
        inactive: 0,
        assigned: 0,
        unassigned: totalCount,
      });
    }
  };

  const loadData = async (targetTab = activeTab, showLoading = false) => {
    const page = targetTab === 'disciplinas' ? cargoPage : targetTab === 'modalidades' ? modalidadPage : metodoPage;
    const endpoint = targetTab === 'disciplinas' ? '/cargos' : targetTab === 'modalidades' ? '/modalidades-pago' : '/metodos-pago';
    const cacheKey = `${endpoint}?page=${page}&limit=${ITEMS_PER_PAGE}&search=${searchTerm}&status=${statusFilter}&categoria=${selectedCard || ''}`;

    const cached = getCachedData(cacheKey);
    // Si ya existe en caché, renderizar instantáneamente (0ms) sin activar Skeleton
    if (cached) {
      setLoadError(null);
      setIsLoading(false);
      applyDataResponse(targetTab, cached);
      return;
    }

    if (showLoading) setIsLoading(true);
    setLoadError(null);

    try {
      const queryParams = new URLSearchParams({
        page: String(page),
        limit: String(ITEMS_PER_PAGE),
        search: searchTerm,
        status: statusFilter,
        categoria: selectedCard || ''
      }).toString();
      
      const response: any = await fetchApi(`${endpoint}?${queryParams}`);
      setCachedData(cacheKey, response);
      applyDataResponse(targetTab, response);
    } catch (err: any) {
      setLoadError(err.message || 'Error al conectar con el servidor.');
      setTabStats({ total: 0, active: 0, inactive: 0, assigned: 0, unassigned: 0 });
      setDynamicStats([]);
      if (targetTab === 'disciplinas') {
        setCargos([]);
        setCargoTotalItems(0);
      } else if (targetTab === 'modalidades') {
        setModalidades([]);
        setModalidadTotalItems(0);
      } else {
        setMetodos([]);
        setMetodoTotalItems(0);
      }
      const friendlyToast = err.message && !/handler|undefined|endpoint|Route|Prisma|TypeError|servidor/i.test(err.message)
        ? err.message
        : 'Problemas de conexión con el servidor. Por favor, intenta de nuevo.';
      showToast(friendlyToast, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Carga inicial y cambios de filtros mayores
  useEffect(() => {
    loadData(activeTab, true);
  }, [activeTab, searchTerm, selectedCard, statusFilter]);

  // Cambios de página (paginación suave sin pantalla blanca ni parpadeo)
  useEffect(() => {
    loadData(activeTab, false);
  }, [cargoPage, modalidadPage, metodoPage]);

  const invalidateAndReload = () => {
    const ep = activeTab === 'disciplinas' ? '/cargos' : activeTab === 'modalidades' ? '/modalidades-pago' : '/metodos-pago';
    invalidateCache(ep);
    window.dispatchEvent(new CustomEvent('rrhh_catalogos_updated'));
    loadData(activeTab, false);
  };

  /* =========================================
     C R U D :  DISCIPLINAS & CARGOS
  ========================================= */
  const resetCargoForm = () => {
    setEditingCargo(null);
    setCargoNombre('');
    setCargoDescripcion('');
    setCargoSueldoBase('0.00');
  };

  const handleCreateOrEditCargo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNombre = cargoNombre.trim();
    if (cleanNombre.length < 3 || cleanNombre.length > 40) {
      return showToast('El nombre de la disciplina/cargo debe tener entre 3 y 40 caracteres.', 'error');
    }
    const sueldoNum = parseFloat(cargoSueldoBase);
    if (isNaN(sueldoNum) || sueldoNum < 0) {
      return showToast('El sueldo base mensual debe ser un monto numérico válido mayor o igual a 0.', 'error');
    }

    try {
      const payload = {
        nombre: cleanNombre,
        descripcion: cargoDescripcion,
        sueldo_base: Math.round(sueldoNum * 100),
      };

      if (editingCargo) {
        await fetchApi(`/cargos/${editingCargo.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Disciplina/Cargo actualizado exitosamente', 'success');
      } else {
        await fetchApi('/cargos', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Disciplina/Cargo creado exitosamente', 'success');
      }
      setShowCargoModal(false);
      resetCargoForm();
      setCargoPage(1);
      invalidateAndReload();
    } catch (error: any) {
      showToast(error.message || 'Error al guardar el cargo/disciplina', 'error');
    }
  };

  const handleToggleCargoEstado = async (cargo: CargoItem) => {
    const estadoInvertido = cargo.estado === false ? true : false;
    if (!estadoInvertido && (cargo.empleados_count || 0) > 0) {
      return showToast(`No se puede desactivar "${cargo.nombre}" porque tiene personal asignado.`, 'error');
    }
    // Actualización optimista instantánea sin desmontar la tabla ni causar parpadeo
    setCargos((prev) =>
      prev.map((c) => (c.id === cargo.id ? { ...c, estado: estadoInvertido } : c))
    );
    try {
      await fetchApi(`/cargos/${cargo.id}`, {
        method: 'PUT',
        body: JSON.stringify({ nombre: cargo.nombre, descripcion: cargo.descripcion, estado: estadoInvertido }),
      });
      showToast(`Usted ha ${estadoInvertido ? 'activado' : 'desactivado'} el registro de ${cargo.nombre}`, 'success');
      invalidateCache('/cargos');
      window.dispatchEvent(new CustomEvent('rrhh_catalogos_updated'));
      loadData(activeTab, false);
    } catch (error: any) {
      setCargos((prev) =>
        prev.map((c) => (c.id === cargo.id ? { ...c, estado: cargo.estado } : c))
      );
      showToast(error.message || 'Error al actualizar el estado', 'error');
    }
  };

  const handleDeleteCargo = async () => {
    if (!cargoToDelete) return;
    try {
      await fetchApi(`/cargos/${cargoToDelete.id}`, { method: 'DELETE' });
      showToast('Disciplina/Cargo eliminado correctamente', 'success');
      setShowDeleteCargoModal(false);
      setCargoToDelete(null);
      invalidateAndReload();
    } catch (error: any) {
      showToast(error.message || 'Error al eliminar el cargo/disciplina', 'error');
    }
  };

  const cargosColumns: Column<CargoItem>[] = [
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
          onClick={() => handleOpenAsignadosModal(c.nombre, 'cargo', c.empleados_count || 0)}
          onEmptyClick={() => {
            showToast(`La disciplina o cargo "${c.nombre}" no cuenta con personal asignado actualmente.`, 'info');
          }}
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
            onChange={() => handleToggleCargoEstado(c)}
            onDisabledClick={() => showToast(`No se puede desactivar "${c.nombre}" porque tiene personal asignado.`, 'error')}
            title={isBlocked ? 'No se puede desactivar porque tiene personal asignado' : undefined}
          />
        );
      },
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha de Registro',
      width: '12%',
      render: (c) => {
        const formatted = formatDateTime(c.fecha_creacion);
        return (
          <span className="cargo-date-text" title={formatted}>
            {formatted}
          </span>
        );
      },
    },
    {
      key: 'acciones',
      header: 'Acciones',
      width: '8%',
      align: 'right',
      render: (c) => (
        <ActionButtons
          onEdit={() => {
            setEditingCargo(c);
            setCargoNombre(c.nombre);
            setCargoDescripcion(c.descripcion || '');
            setCargoSueldoBase(((c.sueldo_base || 0) / 100).toFixed(2));
            setShowCargoModal(true);
          }}
          onDelete={() => {
            setCargoToDelete(c);
            setShowDeleteCargoModal(true);
          }}
          disableDelete={(c.empleados_count || 0) > 0}
          editTitle="Editar disciplina o cargo"
          deleteTitle="Eliminar registro"
        />
      ),
    },
  ];

  /* =========================================
     C R U D :  MODALIDADES DE PAGO
  ========================================= */
  const resetModalidadForm = () => {
    setEditingModalidad(null);
    setModNombre('');
    setModDescripcion('');
    setModDivisor('1');
  };

  const handleCreateOrEditModalidad = async (e: React.FormEvent) => {
    e.preventDefault();
    // El nombre viene directamente del selector cerrado: siempre es uno de los labels
    // estándar (Mensual, Quincenal, Semanal, Diario, Por Hora) — no hay texto libre.
    const cleanNombre = modNombre.trim();
    if (!cleanNombre) {
      return showToast('Por favor selecciona el tipo de modalidad de pago.', 'error');
    }
    const divVal = parseInt(modDivisor, 10);
    if (isNaN(divVal) || divVal < 1) {
      return showToast('Error interno: el divisor de la modalidad no es válido.', 'error');
    }

    try {
      const payload = {
        nombre: cleanNombre,
        descripcion: modDescripcion,
        divisor: divVal,
      };

      if (editingModalidad) {
        await fetchApi(`/modalidades-pago/${editingModalidad.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Modalidad actualizada exitosamente', 'success');
      } else {
        await fetchApi('/modalidades-pago', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Modalidad creada exitosamente', 'success');
      }
      setShowModalidadModal(false);
      resetModalidadForm();
      setModalidadPage(1);
      invalidateAndReload();
    } catch (error: any) {
      showToast(error.message || 'Error al guardar la modalidad de pago', 'error');
    }
  };

  const handleToggleModalidadEstado = async (modalidad: ModalidadPago) => {
    const nuevoEstado = !modalidad.estado;
    if (!nuevoEstado && (modalidad.empleados_count || 0) > 0) {
      return showToast(`No se puede desactivar "${modalidad.nombre}" porque tiene personal asignado.`, 'error');
    }
    // Actualización optimista instantánea sin desmontar la tabla ni causar parpadeo
    setModalidades((prev) =>
      prev.map((m) => (m.id === modalidad.id ? { ...m, estado: nuevoEstado } : m))
    );
    try {
      await fetchApi(`/modalidades-pago/${modalidad.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          nombre: modalidad.nombre,
          descripcion: modalidad.descripcion,
          divisor: modalidad.divisor || 1,
          estado: nuevoEstado,
        }),
      });
      showToast(`Usted ha ${nuevoEstado ? 'activado' : 'desactivado'} el registro de ${modalidad.nombre}`, 'success');
      invalidateCache('/modalidades-pago');
      window.dispatchEvent(new CustomEvent('rrhh_catalogos_updated'));
      loadData(activeTab, false);
    } catch (error: any) {
      setModalidades((prev) =>
        prev.map((m) => (m.id === modalidad.id ? { ...m, estado: modalidad.estado } : m))
      );
      showToast(error.message || 'Error al actualizar el estado', 'error');
    }
  };

  const handleDeleteModalidad = async () => {
    if (!modalidadToDelete) return;
    try {
      await fetchApi(`/modalidades-pago/${modalidadToDelete.id}`, { method: 'DELETE' });
      showToast('Modalidad de pago eliminada correctamente', 'success');
      setShowDeleteModalidadModal(false);
      setModalidadToDelete(null);
      invalidateAndReload();
    } catch (error: any) {
      showToast(error.message || 'Error al eliminar la modalidad de pago', 'error');
    }
  };

  /* =========================================
     C R U D :  M É T O D O S   D E   P A G O
  ========================================= */
  const resetMetodoForm = () => {
    setEditingMetodo(null);
    setMetodoNombre('');
    setMetodoDescripcion('');
    setMetodoAplicaPos(true);
    setMetodoAplicaNomina(true);
    setMetodoRequiereImagen(false);
    setMetodoRequiereReferencia(false);
  };

  const handleCreateOrEditMetodo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNombre = metodoNombre.trim();

    if (cleanNombre.length < 3 || cleanNombre.length > 50) {
      return showToast('El nombre del método de pago debe tener entre 3 y 50 caracteres.', 'error');
    }

    if (!metodoAplicaPos && !metodoAplicaNomina) {
      return showToast('Debe seleccionar al menos un ámbito de uso (Nómina o Punto de Venta).', 'error');
    }

    try {
      const payload = {
        nombre: cleanNombre,
        descripcion: metodoDescripcion,
        aplica_pos: metodoAplicaPos,
        aplica_nomina: metodoAplicaNomina,
        requiere_imagen: metodoRequiereImagen,
        requiere_comprobante: metodoRequiereImagen,
        requiere_referencia: metodoRequiereReferencia,
        calcula_vuelto: true,
      };

      if (editingMetodo) {
        await fetchApi(`/metodos-pago/${editingMetodo.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Método de pago actualizado exitosamente', 'success');
      } else {
        await fetchApi('/metodos-pago', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Método de pago creado exitosamente', 'success');
      }
      setShowMetodoModal(false);
      resetMetodoForm();
      setMetodoPage(1);
      invalidateAndReload();
    } catch (error: any) {
      showToast(error.message || 'Error al guardar el método de pago', 'error');
    }
  };

  const handleToggleMetodoEstado = async (metodo: MetodoPagoItem) => {
    const nuevoEstado = !metodo.estado;
    // Actualización optimista instantánea
    setMetodos((prev) =>
      prev.map((m) => (m.id === metodo.id ? { ...m, estado: nuevoEstado } : m))
    );
    try {
      await fetchApi(`/metodos-pago/${metodo.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          estado: nuevoEstado,
        }),
      });
      showToast(`Usted ha ${nuevoEstado ? 'activado' : 'desactivado'} el método "${metodo.nombre}"`, 'success');
      invalidateCache('/metodos-pago');
      window.dispatchEvent(new CustomEvent('rrhh_catalogos_updated'));
      loadData(activeTab, false);
    } catch (error: any) {
      setMetodos((prev) =>
        prev.map((m) => (m.id === metodo.id ? { ...m, estado: metodo.estado } : m))
      );
      showToast(error.message || 'Error al actualizar el estado', 'error');
    }
  };

  const handleDeleteMetodo = async () => {
    if (!metodoToDelete) return;
    try {
      await fetchApi(`/metodos-pago/${metodoToDelete.id}`, { method: 'DELETE' });
      showToast('Método de pago eliminado correctamente', 'success');
      setShowDeleteMetodoModal(false);
      setMetodoToDelete(null);
      invalidateAndReload();
    } catch (error: any) {
      showToast(error.message || 'Error al eliminar el método de pago', 'error');
    }
  };

  const getMetodoIcon = (nombre: string, size = 18) => {
    const u = nombre.toLowerCase();
    if (u.includes('efectivo') || u.includes('caja')) return <DollarSign size={size} />;
    if (u.includes('transferencia') || u.includes('banco') || u.includes('interbanc')) return <Building2 size={size} />;
    if (u.includes('cheque')) return <FileCheck size={size} />;
    return <CreditCard size={size} />;
  };

  const metodosColumns: Column<MetodoPagoItem>[] = [
    {
      key: 'nombre',
      header: 'Método de Pago',
      width: '24%',
      render: (row) => (
        <div className="cargo-name-wrapper">
          <div className="cargo-avatar-box">
            {getMetodoIcon(row.nombre, 18)}
          </div>
          <span className="cargo-title-text">{row.nombre.toUpperCase()}</span>
        </div>
      ),
    },
    {
      key: 'descripcion',
      header: 'Descripción',
      width: '26%',
      render: (row) => (
        <span className="cargo-desc-text">
          {row.descripcion || <span className="cargo-desc-empty">Sin descripción</span>}
        </span>
      ),
    },
    {
      key: 'ambito',
      header: 'Ámbito de Uso',
      width: '18%',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          {row.aplica_nomina && (
            <span className="pago-tarifa-badge" title="Disponible para pagos de personal">
              <Users size={14} />
              <span>Nómina</span>
            </span>
          )}
          {row.aplica_pos && (
            <span className="pago-tarifa-badge" title="Disponible para cobros en ventas">
              <Store size={14} />
              <span>POS</span>
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '8%',
      render: (row) => (
        <Toggle
          checked={row.estado !== false}
          onChange={() => handleToggleMetodoEstado(row)}
          title={row.estado !== false ? 'Desactivar método de pago' : 'Activar método de pago'}
        />
      ),
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha de Registro',
      width: '14%',
      render: (row) => {
        const formatted = formatDateTime(row.fecha_creacion);
        return (
          <span className="cargo-date-text" title={formatted}>
            {formatted}
          </span>
        );
      },
    },
    {
      key: 'acciones',
      header: 'Acciones',
      width: '10%',
      align: 'right',
      render: (row) => (
        <ActionButtons
          onEdit={() => {
            setEditingMetodo(row);
            setMetodoNombre(row.nombre);
            setMetodoDescripcion(row.descripcion || '');
            setMetodoAplicaPos(row.aplica_pos !== false);
            setMetodoAplicaNomina(row.aplica_nomina !== false);
            setMetodoRequiereImagen(Boolean(row.requiere_imagen ?? row.requiere_comprobante));
            setMetodoRequiereReferencia(Boolean(row.requiere_referencia));
            setShowMetodoModal(true);
          }}
          onDelete={() => {
            setMetodoToDelete(row);
            setShowDeleteMetodoModal(true);
          }}
          editTitle="Editar método de pago"
          deleteTitle="Eliminar método de pago"
        />
      ),
    },
  ];

  const modalidadesColumns: Column<ModalidadPago>[] = [
    {
      key: 'nombre',
      header: 'Modalidad de Pago',
      width: '22%',
      render: (row) => (
        <div className="cargo-name-wrapper">
          <div className="cargo-avatar-box">
            {row.nombre.trim().charAt(0).toUpperCase()}
          </div>
          <span className="cargo-title-text">{row.nombre.toUpperCase()}</span>
        </div>
      ),
    },
    {
      key: 'descripcion',
      header: 'Descripción',
      width: '24%',
      render: (row) => (
        <span className="cargo-desc-text">
          {row.descripcion || <span className="cargo-desc-empty">Sin descripción</span>}
        </span>
      ),
    },
    {
      key: 'ciclo_pago',
      header: 'Ciclo de Pago',
      width: '28%',
      render: (row) => (
        <span className="cargo-desc-text">
          {getCicloPagoHumano(row.nombre, row.divisor || 1)}
        </span>
      ),
    },
    {
      key: 'empleados_count',
      header: 'Personal Asignado',
      width: '15%',
      render: (row) => (
        <PersonalAsignadoBadge
          count={row.empleados_count || 0}
          onClick={() => handleOpenAsignadosModal(row.nombre, 'modalidad', row.empleados_count || 0)}
          onEmptyClick={() => {
            showToast(`La modalidad de pago "${row.nombre}" no cuenta con personal asignado actualmente.`, 'info');
          }}
        />
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '8%',
      render: (row) => {
        const isLinked = (row.empleados_count || 0) > 0;
        const isBlocked = isLinked && row.estado !== false;
        return (
          <Toggle
            checked={row.estado !== false}
            disabled={isBlocked}
            onChange={() => handleToggleModalidadEstado(row)}
            onDisabledClick={() => showToast(`No se puede desactivar "${row.nombre}" porque tiene personal asignado.`, 'error')}
            title={isBlocked ? 'No se puede desactivar porque tiene personal asignado' : undefined}
          />
        );
      },
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha de Registro',
      width: '13%',
      render: (row) => {
        const formatted = formatDateTime(row.fecha_creacion);
        return (
          <span className="cargo-date-text" title={formatted}>
            {formatted}
          </span>
        );
      },
    },
    {
      key: 'acciones',
      header: 'Acciones',
      width: '8%',
      align: 'right',
      render: (row) => (
        <ActionButtons
          onEdit={() => {
            setEditingModalidad(row);
            // Mapear el nombre almacenado al label canónico del selector cerrado.
            // Si el nombre es exactamente un label de FRECUENCIAS_CICLO se usa directo;
            // de lo contrario se mantiene el nombre original (registros legacy).
            const matched = FRECUENCIAS_CICLO.find(
              (f) => f.label.trim().toLowerCase() === row.nombre.trim().toLowerCase()
            );
            setModNombre(matched ? matched.label : row.nombre);
            setModDescripcion(row.descripcion || '');
            setModDivisor(String(row.divisor || 1));
            setShowModalidadModal(true);
          }}
          onDelete={() => {
            setModalidadToDelete(row);
            setShowDeleteModalidadModal(true);
          }}
          disableDelete={(row.empleados_count || 0) > 0}
          editTitle="Editar modalidad de pago"
          deleteTitle="Eliminar registro"
        />
      ),
    },
  ];

  const renderEmptyState = (type: 'disciplinas' | 'modalidades' | 'metodos') => {
    const isDisciplinas = type === 'disciplinas';
    const isModalidades = type === 'modalidades';
    const totalRegistros = tabStats.total;
    const isSearching = searchTerm.trim().length > 0;
    const isFilteringCard = Boolean(selectedCard);
    const hasSpecificStatus = statusFilter !== 'all';

    // 0. Si ocurrió un error de conexión con el servidor
    if (loadError) {
      return (
        <EmptyState
          icon={<AlertTriangle size={36} color="#F59E0B" />}
          title="Problemas de conexión con el servidor"
          description="¡Ups! Tuvimos un problema al cargar la información. Por favor, intenta nuevamente en unos minutos."
          action={
            <Button
              onClick={() => loadData(activeTab, true)}
            >
              <RotateCcw size={16} />
              <span>Reintentar Conexión</span>
            </Button>
          }
        />
      );
    }

    // 1. Si no hay registros en la base de datos para este catálogo
    if (totalRegistros === 0 && !isSearching && !isFilteringCard && !hasSpecificStatus) {
      return (
        <EmptyState
          icon={isDisciplinas ? <Award size={32} /> : isModalidades ? <Banknote size={32} /> : <CreditCard size={32} />}
          title={
            isDisciplinas
              ? 'No hay disciplinas ni cargos registrados'
              : isModalidades
              ? 'No hay modalidades de pago registradas'
              : 'No hay métodos de pago registrados'
          }
          description={
            isDisciplinas
              ? 'Registra los cargos y disciplinas del personal (ej. Instructor de Boxeo, Recepcionista Planta Uno, etc.) con su sueldo base.'
              : isModalidades
              ? 'Agrega formas de pago (Mensual, Quincenal, Semanal, Diario, Por Hora) con sus respectivos divisores de cálculo.'
              : 'Agrega medios de pago para cobros en caja (POS) y desembolsos de nómina a empleados.'
          }
          action={
            <Button
              onClick={() => {
                if (isDisciplinas) {
                  resetCargoForm();
                  setShowCargoModal(true);
                } else if (isModalidades) {
                  resetModalidadForm();
                  setShowModalidadModal(true);
                } else {
                  resetMetodoForm();
                  setShowMetodoModal(true);
                }
              }}
            >
              <Plus size={16} />
              <span>{isDisciplinas ? 'Crear Primer Registro' : isModalidades ? 'Crear Primera Modalidad' : 'Crear Primer Método'}</span>
            </Button>
          }
        />
      );
    }

    // 2. Si se filtra por Asignados y no hay ninguno
    if (statusFilter === 'assigned') {
      return (
        <EmptyState
          icon={<Users size={32} />}
          title={isDisciplinas ? 'Sin personal asignado a disciplinas/cargos' : isModalidades ? 'Sin personal asignado a modalidades' : 'Sin uso registrado en Nómina'}
          description={`Actualmente no existen ${isDisciplinas ? 'disciplinas o cargos' : isModalidades ? 'modalidades de pago' : 'métodos de pago'} activos asignados.`}
          action={
            <Button
              variant="secondary"
              onClick={() => setStatusFilter('all')}
            >
              <RotateCcw size={16} />
              <span>Ver Todos los Registros</span>
            </Button>
          }
        />
      );
    }

    // 3. Si se filtra por No Asignados y no hay ninguno
    if (statusFilter === 'unassigned') {
      return (
        <EmptyState
          icon={<UserX size={32} />}
          title="Todos los registros cuentan con personal asignado"
          description={`No hay ${isDisciplinas ? 'disciplinas ni cargos' : isModalidades ? 'modalidades' : 'métodos'} sin personal asignado en este momento.`}
          action={
            <Button
              variant="secondary"
              onClick={() => setStatusFilter('all')}
            >
              <RotateCcw size={16} />
              <span>Ver Todos los Registros</span>
            </Button>
          }
        />
      );
    }

    // 4. Si se filtra por Inactivos y no hay ninguno
    if (statusFilter === 'inactive') {
      return (
        <EmptyState
          icon={<XCircle size={32} />}
          title={isDisciplinas ? 'Sin disciplinas ni cargos inactivos' : isModalidades ? 'Sin modalidades de pago inactivas' : 'Sin métodos de pago desactivados'}
          description={`Todos los registros de ${isDisciplinas ? 'disciplinas y cargos' : isModalidades ? 'modalidades de pago' : 'métodos de pago'} se encuentran activos.`}
          action={
            <Button
              variant="secondary"
              onClick={() => setStatusFilter('all')}
            >
              <RotateCcw size={16} />
              <span>Ver Registros Activos</span>
            </Button>
          }
        />
      );
    }

    // 5. Si se filtra por Activos y no hay ninguno
    if (statusFilter === 'active') {
      return (
        <EmptyState
          icon={<CheckCircle2 size={32} />}
          title="Sin registros activos"
          description={`No se encontraron ${isDisciplinas ? 'disciplinas o cargos' : isModalidades ? 'modalidades' : 'métodos de pago'} activos con los criterios actuales.`}
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setStatusFilter('all');
                setSearchTerm('');
                setSelectedCard(null);
              }}
            >
              <RotateCcw size={16} />
              <span>Restablecer Filtros</span>
            </Button>
          }
        />
      );
    }

    // 6. Si es por búsqueda o tarjeta de categoría
    return (
      <EmptyState
        icon={<Search size={32} />}
        title="No se encontraron resultados"
        description={`No hay coincidencias para ${isSearching ? `"${searchTerm}"` : selectedCard ? `la categoría "${selectedCard}"` : 'los filtros seleccionados'}.`}
        action={
          <Button
            variant="secondary"
            onClick={() => {
              setSearchTerm('');
              setSelectedCard(null);
              setStatusFilter('all');
            }}
          >
            <RotateCcw size={16} />
            <span>Limpiar Búsqueda y Filtros</span>
          </Button>
        }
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
          ) : dynamicStats.length > 0 ? (
            dynamicStats.map((stat, idx) => (
              <div 
                key={idx} 
                className={`stat-pill stat-pill-clickable ${selectedCard === stat.label ? 'stat-pill--selected' : ''}`}
                onClick={() => {
                  setSelectedCard(prev => prev === stat.label ? null : stat.label);
                  if (activeTab === 'disciplinas') setCargoPage(1);
                  else if (activeTab === 'modalidades') setModalidadPage(1);
                  else setMetodoPage(1);
                }}
                title={`Filtrar por ${stat.label}`}
              >
                <div className="stat-pill-icon stat-pill-icon--primary">
                  {activeTab === 'disciplinas' ? <Award size={18} /> : activeTab === 'modalidades' ? <Banknote size={18} /> : getMetodoIcon(stat.label, 18)}
                </div>
                <div className="stat-pill-info">
                  <span className="stat-pill-label">{stat.label}</span>
                  <span className="stat-pill-value">{stat.count}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="stat-pill">
              <div className="stat-pill-icon stat-pill-icon--primary">
                 {activeTab === 'disciplinas' ? <Award size={18} /> : activeTab === 'modalidades' ? <Banknote size={18} /> : <CreditCard size={18} />}
              </div>
              <div className="stat-pill-info">
                <span className="stat-pill-label">
                  {activeTab === 'disciplinas' ? 'Disciplinas & Cargos' : activeTab === 'modalidades' ? 'Modalidades de Pago' : 'Métodos de Pago'}
                </span>
                <span className="stat-pill-value">{isLoading ? '...' : '0'}</span>
              </div>
            </div>
          )}
        </StatsScrollContainer>

        {activeTab === 'disciplinas' ? (
          <button 
            className="btn-primary-action" 
            onClick={() => {
              if (loadError) return;
              resetCargoForm();
              setShowCargoModal(true);
            }}
            disabled={Boolean(loadError) || isLoading}
            title={loadError ? 'Servidor sin conexión: No es posible crear registros en este momento' : 'Nuevo Registro'}
          >
            <Plus size={18} />
            <span>Nuevo Registro</span>
          </button>
        ) : activeTab === 'modalidades' ? (
          <button 
            className="btn-primary-action" 
            onClick={() => {
              if (loadError) return;
              resetModalidadForm();
              setShowModalidadModal(true);
            }}
            disabled={Boolean(loadError) || isLoading}
            title={loadError ? 'Servidor sin conexión: No es posible crear registros en este momento' : 'Nueva Modalidad'}
          >
            <Plus size={18} />
            <span>Nueva Modalidad</span>
          </button>
        ) : (
          <button 
            className="btn-primary-action" 
            onClick={() => {
              if (loadError) return;
              resetMetodoForm();
              setShowMetodoModal(true);
            }}
            disabled={Boolean(loadError) || isLoading}
            title={loadError ? 'Servidor sin conexión: No es posible crear registros en este momento' : 'Nuevo Método'}
          >
            <Plus size={18} />
            <span>Nuevo Método</span>
          </button>
        )}
      </div>

      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder={
              activeTab === 'disciplinas' 
                ? 'Buscar disciplina o cargo...' 
                : activeTab === 'modalidades'
                ? 'Buscar modalidad de pago...'
                : 'Buscar método de pago...'
            }
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              if (activeTab === 'disciplinas') setCargoPage(1);
              else if (activeTab === 'modalidades') setModalidadPage(1);
              else setMetodoPage(1);
            }}
            className="page-search-input"
          />
        </div>

        <div className="page-filter-pills">
          <button
            className={`filter-pill-btn ${activeTab === 'disciplinas' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleTabChange('disciplinas')}
          >
            <Award size={16} />
            <span>Disciplinas & Cargos</span>
          </button>
          <button
            className={`filter-pill-btn ${activeTab === 'modalidades' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleTabChange('modalidades')}
          >
            <Banknote size={20} />
            <span>Modalidades de Pago</span>
          </button>
          <button
            className={`filter-pill-btn ${activeTab === 'metodos' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleTabChange('metodos')}
          >
            <CreditCard size={20} />
            <span>Métodos de Pago</span>
          </button>
        </div>
      </div>

      {/* 3. Contenido según la pestaña activa */}
      {activeTab === 'disciplinas' ? (
        <div className="kardex-table-card animate-fade-in">
          <div className="catalogos-card-header mb-sm">
            <div className="catalogos-card-title-group">
              <div className="cargo-title-icon-box">
                <Award size={18} />
              </div>
              <h2 className="catalogos-card-title">Catálogo - Disciplinas & Cargos</h2>
            </div>
            <TableSegmentedFilters 
              statusFilter={statusFilter} 
              setStatusFilter={setStatusFilter} 
              tabStats={tabStats} 
            />
          </div>

          {isLoading ? (
            <TableSpinnerLoader message="Cargando disciplinas y cargos..." />
          ) : cargoTotalItems > 0 ? (
            <>
              <Table
                columns={cargosColumns}
                data={cargos}
                onRowClick={(row) => setSelectedCargoForDetail(row)}
                isLoading={isLoading}
                className="empleados-table"
              />
              <Pagination
                currentPage={cargoPage}
                totalItems={cargoTotalItems}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setCargoPage}
                itemLabel="disciplina & cargos"
              />
            </>
          ) : (
            renderEmptyState('disciplinas')
          )}

        </div>
      ) : activeTab === 'modalidades' ? (
        <div className="kardex-table-card animate-fade-in">
          <div className="catalogos-card-header mb-sm">
            <div className="catalogos-card-title-group">
              <div className="cargo-title-icon-box">
                <CreditCard size={18} />
              </div>
              <h2 className="catalogos-card-title">Catálogo - Modalidades de Pago</h2>
            </div>
            <TableSegmentedFilters 
              statusFilter={statusFilter} 
              setStatusFilter={setStatusFilter} 
              tabStats={tabStats} 
            />
          </div>

          {isLoading ? (
            <TableSpinnerLoader message="Cargando modalidades de pago..." />
          ) : modalidadTotalItems > 0 ? (
            <>
              <Table
                columns={modalidadesColumns}
                data={modalidades}
                onRowClick={(row) => setSelectedModalidadForDetail(row)}
                isLoading={isLoading}
                className="empleados-table"
              />
              <Pagination
                currentPage={modalidadPage}
                totalItems={modalidadTotalItems}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setModalidadPage}
                itemLabel="modalidades"
              />
            </>
          ) : (
            renderEmptyState('modalidades')
          )}

        </div>
      ) : (
        <div className="kardex-table-card animate-fade-in">
          <div className="catalogos-card-header mb-sm">
            <div className="catalogos-card-title-group">
              <div className="cargo-title-icon-box">
                <CreditCard size={18} />
              </div>
              <h2 className="catalogos-card-title">Catálogo - Métodos de Pago (POS & Nómina)</h2>
            </div>
            <TableSegmentedFilters 
              statusFilter={statusFilter} 
              setStatusFilter={setStatusFilter} 
              tabStats={tabStats} 
              hideAssigned
            />
          </div>

          {isLoading ? (
            <TableSpinnerLoader message="Cargando métodos de pago..." />
          ) : metodoTotalItems > 0 ? (
            <>
              <Table
                columns={metodosColumns}
                data={metodos}
                onRowClick={(row) => setSelectedMetodoForDetail(row)}
                isLoading={isLoading}
                className="empleados-table"
              />
              <Pagination
                currentPage={metodoPage}
                totalItems={metodoTotalItems}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setMetodoPage}
                itemLabel="métodos de pago"
              />
            </>
          ) : (
            renderEmptyState('metodos')
          )}

        </div>
      )}

      {/* ================= MODALES DISCIPLINAS/CARGOS ================= */}
      <Modal
        isOpen={showCargoModal}
        onClose={() => setShowCargoModal(false)}
        title={editingCargo ? 'Editar Disciplina / Cargo' : 'Nueva Disciplina / Cargo'}
        icon={<Award size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowCargoModal(false)}>Cancelar</Button>
            <Button type="submit" form="cargoForm">{editingCargo ? 'Guardar Cambios' : 'Guardar'}</Button>
          </>
        }
      >
        <form id="cargoForm" onSubmit={handleCreateOrEditCargo} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Nombre del Cargo / Disciplina: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><Award size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                value={cargoNombre}
                onChange={(e) => setCargoNombre(formatNombreInput(e.target.value))}
                placeholder="Ej. Instructor de Boxeo, Recepcionista Planta Uno..."
                required minLength={3} maxLength={40} autoFocus
              />
            </div>
            <FieldHint variant="inline">
              Debe empezar por el Cargo o Disciplina. Ej: Instructor de Boxeo, Instructor de Karate, Recepcionista Planta Uno o Recepcionista Planta Dos.
            </FieldHint>
          </div>

          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Sueldo Base Mensual ($): <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><DollarSign size={18} /></div>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input input-with-icon input-mono"
                value={cargoSueldoBase}
                onChange={(e) => setCargoSueldoBase(e.target.value)}
                placeholder="400.00"
                required
              />
            </div>
            <FieldHint variant="inline">
              Sueldo mensual de referencia asignado a esta disciplina o cargo en dólares.
            </FieldHint>
          </div>

          <div className="flex-col gap-sm">
            <Textarea
              label="Descripción"
              optional={true}
              icon={<AlignLeft size={18} />}
              value={cargoDescripcion}
              onChange={(e) => setCargoDescripcion(e.target.value)}
              placeholder="Breve descripción del rol o disciplina..."
              rows={3} maxLength={100} showCount={true}
            />
            <FieldHint variant="inline">
              Breve descripción opcional sobre las responsabilidades o alcance del cargo.
            </FieldHint>
          </div>
        </form>
      </Modal>

      {cargoToDelete && (
        <ConfirmDialog
          isOpen={showDeleteCargoModal}
          onClose={() => setShowDeleteCargoModal(false)}
          onConfirm={handleDeleteCargo}
          title="Eliminar Disciplina / Cargo"
          message={<>¿Está seguro de que desea eliminar la disciplina o cargo <strong className="text-main">{cargoToDelete.nombre}</strong>?</>}
          confirmText="Eliminar Disciplina / Cargo"
        />
      )}

      {/* ================= MODALES MODALIDADES PAGO ================= */}
      <Modal
        isOpen={showModalidadModal}
        onClose={() => setShowModalidadModal(false)}
        title={editingModalidad ? 'Editar Modalidad de Pago' : 'Nueva Modalidad de Pago'}
        icon={<CreditCard size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowModalidadModal(false)}>Cancelar</Button>
            <Button type="submit" form="modalidadForm">{editingModalidad ? 'Guardar Cambios' : 'Guardar'}</Button>
          </>
        }
      >
        <form id="modalidadForm" onSubmit={handleCreateOrEditModalidad} className="flex-col gap-xl">
          {/* Campo único: el selector cerrado define el nombre Y el divisor automáticamente */}
          <div className="form-field-z-high flex-col gap-sm">
            <label className="fs-xl fw-700">
              Modalidad de Pago: <span className="text-error">*</span>
            </label>
            <FrecuenciaCicloSelector
              value={modNombre}
              onChange={(frecLabel, divNum) => {
                setModNombre(frecLabel);
                setModDivisor(String(divNum));
              }}
            />
            <FieldHint variant="inline">
              La opción seleccionada define el <strong>nombre</strong> de la modalidad y cómo se fracciona el sueldo base del cargo o disciplina asignado (ej. Quincenal → 2 pagos por mes, Semanal → 4 pagos por mes).
            </FieldHint>
          </div>

          <div className="flex-col gap-sm">
            <Textarea
              label="Descripción"
              optional={true}
              icon={<AlignLeft size={18} />}
              value={modDescripcion}
              onChange={(e) => setModDescripcion(e.target.value)}
              placeholder="Breve descripción de la modalidad de pago..."
              rows={3} maxLength={100} showCount={true}
            />
            <FieldHint variant="inline">
              Breve descripción opcional sobre las condiciones o detalles de esta modalidad de pago.
            </FieldHint>
          </div>
        </form>
      </Modal>

      {modalidadToDelete && (
        <ConfirmDialog
          isOpen={showDeleteModalidadModal}
          onClose={() => setShowDeleteModalidadModal(false)}
          onConfirm={handleDeleteModalidad}
          title="Eliminar Modalidad de Pago"
          message={<>¿Está seguro de que desea eliminar la modalidad de pago <strong className="text-main">{modalidadToDelete.nombre}</strong>?</>}
          confirmText="Eliminar Modalidad"
        />
      )}

      {/* ================= MODAL DETALLE: DISCIPLINA / CARGO ================= */}
      <Modal
        isOpen={Boolean(selectedCargoForDetail)}
        onClose={() => setSelectedCargoForDetail(null)}
        title="Detalle de Disciplinas & Cargos"
        icon={<Award size={20} />}
        maxWidth="560px"
        footer={
          <Button variant="secondary" onClick={() => setSelectedCargoForDetail(null)}>
            Cerrar
          </Button>
        }
      >
        {selectedCargoForDetail && (
          <div className="detail-modal-container">
            <div className="detail-modal-hero">
              <div className="detail-hero-avatar">
                {selectedCargoForDetail.nombre.trim().charAt(0).toUpperCase()}
              </div>
              <div className="detail-hero-info">
                <h4 className="detail-hero-title">{selectedCargoForDetail.nombre.toUpperCase()}</h4>
                <span className="detail-hero-subtitle">Registro del Catálogo de Disciplinas & Cargos</span>
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-card-item">
                <span className="detail-card-label">
                  <CheckCircle2 size={20} />
                  <span>Estado del Registro</span>
                </span>
                <span className={`detail-status-pill ${selectedCargoForDetail.estado !== false ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
                  {selectedCargoForDetail.estado !== false ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                  <span>{selectedCargoForDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Banknote size={20} />
                  <span>Sueldo Base</span>
                </span>
                <span className="detail-card-value detail-card-value--price">
                  ${((selectedCargoForDetail.sueldo_base || 0) / 100).toFixed(2)}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Users size={20} />
                  <span>Personal Asignado</span>
                </span>
                <span className="detail-card-value">
                  {selectedCargoForDetail.empleados_count || 0} empleado(s)
                </span>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <FileText size={20} />
                  <span>Descripción</span>
                </span>
                <span className="detail-card-value">
                  {selectedCargoForDetail.descripcion || <em className="text-dim">Sin descripción registrada</em>}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Calendar size={20} />
                  <span>Fecha de Creación</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedCargoForDetail.fecha_creacion)}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Clock size={20} />
                  <span>Actualización</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedCargoForDetail.fecha_actualizacion || selectedCargoForDetail.fecha_creacion)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ================= MODAL DETALLE: MODALIDAD DE PAGO ================= */}
      <Modal
        isOpen={Boolean(selectedModalidadForDetail)}
        onClose={() => setSelectedModalidadForDetail(null)}
        title="Detalle de Modalidades de Pago"
        icon={<CreditCard size={20} />}
        maxWidth="560px"
        footer={
          <Button variant="secondary" onClick={() => setSelectedModalidadForDetail(null)}>
            Cerrar
          </Button>
        }
      >
        {selectedModalidadForDetail && (
          <div className="detail-modal-container">
            <div className="detail-modal-hero">
              <div className="detail-hero-avatar">
                {selectedModalidadForDetail.nombre.trim().charAt(0).toUpperCase()}
              </div>
              <div className="detail-hero-info">
                <h4 className="detail-hero-title">{selectedModalidadForDetail.nombre.toUpperCase()}</h4>
                <span className="detail-hero-subtitle">Registro del Catálogo de Modalidades de Pago</span>
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-card-item">
                <span className="detail-card-label">
                  <CheckCircle2 size={20} />
                  <span>Estado del Registro</span>
                </span>
                <span className={`detail-status-pill ${selectedModalidadForDetail.estado !== false ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
                  {selectedModalidadForDetail.estado !== false ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                  <span>{selectedModalidadForDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
                </span>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <Calendar size={20} />
                  <span>Ciclo de Pago</span>
                </span>
                <span className="detail-card-value">
                  {getCicloPagoHumano(
                    selectedModalidadForDetail.nombre,
                    selectedModalidadForDetail.divisor || 1
                  )}
                </span>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <Users size={20} />
                  <span>Personal Asignado</span>
                </span>
                <span className="detail-card-value">
                  {selectedModalidadForDetail.empleados_count || 0} empleado(s)
                </span>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <FileText size={20} />
                  <span>Descripción</span>
                </span>
                <span className="detail-card-value">
                  {selectedModalidadForDetail.descripcion || <em className="text-dim">Sin descripción registrada</em>}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Calendar size={20} />
                  <span>Fecha de Creación</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedModalidadForDetail.fecha_creacion)}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Clock size={20} />
                  <span>Actualización</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedModalidadForDetail.fecha_actualizacion || selectedModalidadForDetail.fecha_creacion)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ================= MODALES MÉTODOS DE PAGO ================= */}
      <Modal
        isOpen={showMetodoModal}
        onClose={() => setShowMetodoModal(false)}
        title={editingMetodo ? 'Editar Método de Pago' : 'Nuevo Método de Pago'}
        icon={<CreditCard size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowMetodoModal(false)}>Cancelar</Button>
            <Button type="submit" form="metodoForm">{editingMetodo ? 'Guardar Cambios' : 'Guardar'}</Button>
          </>
        }
      >
        <form id="metodoForm" onSubmit={handleCreateOrEditMetodo} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Nombre del Método de Pago: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><CreditCard size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                value={metodoNombre}
                onChange={(e) => setMetodoNombre(formatNombreInput(e.target.value))}
                placeholder="Ej. Efectivo Administrativo, Transferencia Banco Pichincha, Deuna..."
                required minLength={3} maxLength={50} autoFocus
              />
            </div>
            <FieldHint variant="inline">
              Nombre descriptivo y claro del medio de desembolso o cobro institucional (ej. Efectivo, Transferencia Bancaria, Cheque Corporativo, Deuna).
            </FieldHint>
          </div>

          <div className="flex-col gap-sm">
            <Textarea
              label="Descripción"
              optional={true}
              icon={<AlignLeft size={18} />}
              value={metodoDescripcion}
              onChange={(e) => setMetodoDescripcion(e.target.value)}
              placeholder="Breve descripción o detalle operativo del método..."
              rows={3} maxLength={120} showCount={true}
            />
            <FieldHint variant="inline">
              Información de referencia (ej. datos de cuenta, billetera o condiciones del medio de pago).
            </FieldHint>
          </div>

          {/* Ámbito de uso contextual (Nómina y/o POS) */}
          <div className="flex-col gap-md" style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
            <span className="fw-700 text-main" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem' }}>
              <Layers size={18} style={{ color: 'var(--color-primary, #ff6b00)' }} />
              <span>Ámbitos de Disponibilidad</span>
            </span>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '4px 0' }}>
              <div className="flex-col" style={{ flex: 1, paddingRight: '0.75rem' }}>
                <span className="fw-600" style={{ fontSize: '0.988rem' }}>Disponible en Nómina & RR.HH.</span>
                <span className="text-muted" style={{ fontSize: '0.955rem', marginTop: '2px' }}>Habilitar en el selector de desembolsos a empleados</span>
              </div>
              <div style={{ flexShrink: 0 }}>
                <Toggle
                  checked={metodoAplicaNomina}
                  onChange={() => setMetodoAplicaNomina(!metodoAplicaNomina)}
                />
              </div>
            </div>

            <div className="metodo-toggle-divider" />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '4px 0' }}>
              <div className="flex-col" style={{ flex: 1, paddingRight: '0.75rem' }}>
                <span className="fw-600" style={{ fontSize: '0.988rem' }}>Disponible en Punto de Venta (POS)</span>
                <span className="text-muted" style={{ fontSize: '0.955rem', marginTop: '2px' }}>Habilitar en la caja para cobro de ventas y membresías</span>
              </div>
              <div style={{ flexShrink: 0 }}>
                <Toggle
                  checked={metodoAplicaPos}
                  onChange={() => setMetodoAplicaPos(!metodoAplicaPos)}
                />
              </div>
            </div>
          </div>

          {/* Opciones adicionales */}
          <div className="flex-col gap-md" style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
            <span className="fw-700 text-main" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem' }}>
              <FileCheck size={18} style={{ color: 'var(--color-primary, #ff6b00)' }} />
              <span>Opciones Operativas</span>
            </span>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '4px 0' }}>
              <div className="flex-col" style={{ flex: 1, paddingRight: '0.75rem' }}>
                <span className="fw-600" style={{ fontSize: '0.988rem' }}>Exigir Foto / Comprobante de Pago</span>
                <span className="text-muted" style={{ fontSize: '0.955rem', marginTop: '2px' }}>Obliga a adjuntar la foto o captura del comprobante al procesar la transacción</span>
              </div>
              <div style={{ flexShrink: 0 }}>
                <Toggle
                  checked={metodoRequiereImagen}
                  onChange={() => setMetodoRequiereImagen(!metodoRequiereImagen)}
                />
              </div>
            </div>

            <div className="metodo-toggle-divider" />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '4px 0' }}>
              <div className="flex-col" style={{ flex: 1, paddingRight: '0.75rem' }}>
                <span className="fw-600" style={{ fontSize: '0.988rem' }}>Exigir Descripción / Referencia Escrita</span>
                <span className="text-muted" style={{ fontSize: '0.955rem', marginTop: '2px' }}>Obliga a redactar el código de transacción, motivo o justificación en un campo de texto</span>
              </div>
              <div style={{ flexShrink: 0 }}>
                <Toggle
                  checked={metodoRequiereReferencia}
                  onChange={() => setMetodoRequiereReferencia(!metodoRequiereReferencia)}
                />
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {metodoToDelete && (
        <ConfirmDialog
          isOpen={showDeleteMetodoModal}
          onClose={() => setShowDeleteMetodoModal(false)}
          onConfirm={handleDeleteMetodo}
          title="Eliminar Método de Pago"
          message={<>¿Está seguro de que desea eliminar el método de pago <strong className="text-main">{metodoToDelete.nombre}</strong>?</>}
          confirmText="Eliminar Método de Pago"
        />
      )}

      {/* ================= MODAL DETALLE: MÉTODO DE PAGO ================= */}
      <Modal
        isOpen={Boolean(selectedMetodoForDetail)}
        onClose={() => setSelectedMetodoForDetail(null)}
        title="Detalle del Método de Pago"
        icon={<CreditCard size={20} />}
        maxWidth="560px"
        footer={
          <Button variant="secondary" onClick={() => setSelectedMetodoForDetail(null)}>
            Cerrar
          </Button>
        }
      >
        {selectedMetodoForDetail && (
          <div className="detail-modal-container">
            <div className="detail-modal-hero">
              <div className="detail-hero-avatar">
                {getMetodoIcon(selectedMetodoForDetail.nombre, 24)}
              </div>
              <div className="detail-hero-info">
                <h4 className="detail-hero-title">{selectedMetodoForDetail.nombre.toUpperCase()}</h4>
                <span className="detail-hero-subtitle">Parámetro Central de Métodos de Pago</span>
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-card-item">
                <span className="detail-card-label">
                  <CheckCircle2 size={20} />
                  <span>Estado del Registro</span>
                </span>
                <span className={`detail-status-pill ${selectedMetodoForDetail.estado !== false ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
                  {selectedMetodoForDetail.estado !== false ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                  <span>{selectedMetodoForDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Layers size={20} />
                  <span>Ámbitos Habilitados</span>
                </span>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {selectedMetodoForDetail.aplica_nomina && (
                    <span className="pago-tarifa-badge" style={{ padding: '4px 10px' }}>
                      <Users size={14} />
                      <span>Nómina</span>
                    </span>
                  )}
                  {selectedMetodoForDetail.aplica_pos && (
                    <span className="pago-tarifa-badge" style={{ padding: '4px 10px', marginLeft: selectedMetodoForDetail.aplica_nomina ? 'auto' : undefined }}>
                      <Store size={14} />
                      <span>POS</span>
                    </span>
                  )}
                  {!selectedMetodoForDetail.aplica_nomina && !selectedMetodoForDetail.aplica_pos && (
                    <span className="cargo-desc-empty">Sin ámbito asignado</span>
                  )}
                </div>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <FileCheck size={20} />
                  <span>Características Operativas</span>
                </span>
                <div className="detail-card-value" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.2rem' }}>
                  {(() => {
                    const reqs = [
                      (selectedMetodoForDetail.requiere_imagen || selectedMetodoForDetail.requiere_comprobante)
                        ? 'Requiere Foto / Comprobante Obligatorio'
                        : null,
                      selectedMetodoForDetail.requiere_referencia
                        ? 'Requiere Descripción / Referencia Obligatoria'
                        : null,
                    ].filter(Boolean);

                    if (reqs.length === 0) {
                      return <span>Operación estándar sin requisitos especiales</span>;
                    }

                    return reqs.map((req, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--color-primary, #ff6b00)',
                            flexShrink: 0,
                          }}
                        />
                        <span>{req}</span>
                      </div>
                    ));
                  })()}
                </div>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <FileText size={20} />
                  <span>Descripción</span>
                </span>
                <span className="detail-card-value">
                  {selectedMetodoForDetail.descripcion || <em className="text-dim">Sin descripción registrada</em>}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Calendar size={20} />
                  <span>Fecha de Creación</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedMetodoForDetail.fecha_creacion)}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Clock size={20} />
                  <span>Actualización</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedMetodoForDetail.fecha_actualizacion || selectedMetodoForDetail.fecha_creacion)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ================= MODAL DETALLE: PERSONAL ASIGNADO (REUTILIZABLE) ================= */}
      <PersonalAsignadoModal
        isOpen={activeAsignadosModal.isOpen}
        onClose={() => setActiveAsignadosModal((prev) => ({ ...prev, isOpen: false }))}
        title={activeAsignadosModal.title}
        categoriaNombre={activeAsignadosModal.categoriaNombre}
        tipo={activeAsignadosModal.tipo}
        empleados={activeAsignadosModal.empleados}
      />
    </div>
  );
};
