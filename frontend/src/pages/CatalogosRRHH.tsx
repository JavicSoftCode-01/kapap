import React, { useEffect, useState, useMemo } from 'react';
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
import './styles/CatalogosRRHH.css';

interface ModalidadPago {
  id: number;
  nombre: string;
  descripcion?: string | null;
  valor_defecto: number | string;
  estado: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  empleados_count?: number;
}



export const CatalogosRRHH: React.FC = () => {
  const location = useLocation();
  const stateTab = (location.state as any)?.tab;
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'disciplinas' | 'modalidades'>(() => {
    if (stateTab === 'modalidades' || stateTab === 'disciplinas') return stateTab;
    const saved = localStorage.getItem('catalogos_active_tab');
    return saved === 'modalidades' || saved === 'disciplinas' ? saved : 'disciplinas';
  });

  const handleTabChange = (tab: 'disciplinas' | 'modalidades') => {
    setActiveTab(tab);
    localStorage.setItem('catalogos_active_tab', tab);
  };

  // Data states
  const [cargos, setCargos] = useState<CargoItem[]>([]);
  const [modalidades, setModalidades] = useState<ModalidadPago[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'assigned' | 'unassigned'>('all');

  // Pagination states
  const [cargoPage, setCargoPage] = useState(1);
  const [modalidadPage, setModalidadPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Modals for Disciplinas & Cargos
  const [showCargoModal, setShowCargoModal] = useState(false);
  const [editingCargo, setEditingCargo] = useState<CargoItem | null>(null);
  const [cargoNombre, setCargoNombre] = useState('');
  const [cargoDescripcion, setCargoDescripcion] = useState('');

  const [showDeleteCargoModal, setShowDeleteCargoModal] = useState(false);
  const [cargoToDelete, setCargoToDelete] = useState<CargoItem | null>(null);

  // Modals for Modalidades de Pago
  const [showModalidadModal, setShowModalidadModal] = useState(false);
  const [editingModalidad, setEditingModalidad] = useState<ModalidadPago | null>(null);
  const [modNombre, setModNombre] = useState('');
  const [modDescripcion, setModDescripcion] = useState('');
  const [modValor, setModValor] = useState('0.00');

  const [showDeleteModalidadModal, setShowDeleteModalidadModal] = useState(false);
  const [modalidadToDelete, setModalidadToDelete] = useState<ModalidadPago | null>(null);

  // Modals for Detail View
  const [selectedCargoForDetail, setSelectedCargoForDetail] = useState<CargoItem | null>(null);
  const [selectedModalidadForDetail, setSelectedModalidadForDetail] = useState<ModalidadPago | null>(null);

  // Modals for Assigned Personnel View
  const [allEmpleados, setAllEmpleados] = useState<EmpleadoAsignado[]>([]);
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

  const loadData = async (showLoading = false) => {
    if (showLoading) setIsLoading(true);
    try {
      const [cargosRes, modalidadesRes, empleadosRes] = await Promise.all([
        fetchApi('/cargos'),
        fetchApi('/modalidades-pago'),
        fetchApi('/empleados'),
      ]);
      setCargos(cargosRes.data || []);
      setModalidades(modalidadesRes.data || []);
      setAllEmpleados(empleadosRes.data || []);
    } catch (err: any) {
      showToast(err.message || 'Error al cargar los catálogos.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
  }, []);

  useEffect(() => {
    setSearchTerm('');
    setSelectedCard(null);
    setStatusFilter('all');
    setCargoPage(1);
    setModalidadPage(1);
  }, [activeTab]);

  // Normalización inteligente para categorías de Modalidad de Pago (Hora/Por Hora, Diario, etc.)
  const normalizeModalidadCategory = (nombre?: string | null): string => {
    if (!nombre) return '';
    const clean = nombre.trim();
    const upper = clean.toUpperCase();

    // Si empieza por 'POR HORA', 'POR HORAS' o solo 'HORA', 'HORAS' -> 'POR HORA'
    if (/^(POR\s+)?HORAS?(\b|_|\s|$)/i.test(upper)) {
      return 'POR HORA';
    }
    // Si empieza por 'DIARIO' o 'DIARIA' -> 'DIARIO'
    if (/^DIARI[OA]S?(\b|_|\s|$)/i.test(upper)) {
      return 'DIARIO';
    }
    // Si empieza por 'SEMANAL' o 'SEMANALES' -> 'SEMANAL'
    if (/^SEMANAL(ES)?(\b|_|\s|$)/i.test(upper)) {
      return 'SEMANAL';
    }
    // Si empieza por 'QUINCENAL' o 'QUINCENALES' -> 'QUINCENAL'
    if (/^QUINCENAL(ES)?(\b|_|\s|$)/i.test(upper)) {
      return 'QUINCENAL';
    }
    // Si empieza por 'MENSUAL' o 'MENSUALES' -> 'MENSUAL'
    if (/^MENSUAL(ES)?(\b|_|\s|$)/i.test(upper)) {
      return 'MENSUAL';
    }
    // Si empieza por 'PAGO POR' o 'PAGO' -> unificar si es por hora
    if (/^PAGO\s+(POR\s+)?HORAS?(\b|_|\s|$)/i.test(upper)) {
      return 'POR HORA';
    }

    // Por defecto, primera palabra en mayúsculas
    return clean.split(/\s+/)[0].toUpperCase();
  };

  // Dynamic stats calculation
  const dynamicStats = useMemo(() => {
    const stats: Record<string, number> = {};
    if (activeTab === 'disciplinas') {
      cargos.forEach((c) => {
        if (!c.nombre) return;
        const firstWord = c.nombre.trim().split(/\s+/)[0].toUpperCase();
        if (firstWord) {
          stats[firstWord] = (stats[firstWord] || 0) + 1;
        }
      });
    } else {
      modalidades.forEach((m) => {
        if (!m.nombre) return;
        const categoryKey = normalizeModalidadCategory(m.nombre);
        if (categoryKey) {
          stats[categoryKey] = (stats[categoryKey] || 0) + 1;
        }
      });
    }

    const sortedStats = Object.entries(stats).map(([label, count]) => {
      // Para POR HORA mantener mayúsculas/formato limpio, para otros capitalizar
      let displayLabel = label;
      if (label === 'POR HORA') {
        displayLabel = 'POR HORA';
      } else {
        displayLabel = label.charAt(0).toUpperCase() + label.slice(1).toLowerCase();
      }
      return { label: displayLabel, count, rawKey: label };
    });

    if (activeTab === 'modalidades') {
      const timeOrder = ['POR HORA', 'Diario', 'Semanal', 'Quincenal', 'Mensual'];
      sortedStats.sort((a, b) => {
        const indexA = timeOrder.indexOf(a.label);
        const indexB = timeOrder.indexOf(b.label);
        
        if (indexA !== -1 && indexB !== -1) return indexA - indexB;
        if (indexA !== -1) return -1;
        if (indexB !== -1) return 1;
        return b.count - a.count; // fallback
      });
    } else {
      sortedStats.sort((a, b) => b.count - a.count);
    }

    return sortedStats;
  }, [activeTab, cargos, modalidades]);

  // Base de elementos filtrados por tarjeta (card) seleccionada y término de búsqueda
  const baseCargos = useMemo(() => {
    let result = cargos;
    if (selectedCard) {
      result = result.filter(c => {
        const firstWord = c.nombre?.trim().split(/\s+/)[0].toUpperCase();
        return firstWord === selectedCard.toUpperCase();
      });
    }
    const term = searchTerm.toLowerCase().trim();
    if (term) {
      result = result.filter((c) => c.nombre.toLowerCase().includes(term));
    }
    return result;
  }, [cargos, selectedCard, searchTerm]);

  const baseModalidades = useMemo(() => {
    let result = modalidades;
    if (selectedCard) {
      result = result.filter(m => {
        const categoryKey = normalizeModalidadCategory(m.nombre);
        return categoryKey === selectedCard.toUpperCase() || categoryKey === normalizeModalidadCategory(selectedCard);
      });
    }
    const term = searchTerm.toLowerCase().trim();
    if (term) {
      result = result.filter((m) => m.nombre.toLowerCase().includes(term));
    }
    return result;
  }, [modalidades, selectedCard, searchTerm]);

  // Computed stats for the current tab (reactivo dinámicamente al filtro de card y búsqueda)
  const tabStats = useMemo(() => {
    const list = activeTab === 'disciplinas' ? baseCargos : baseModalidades;
    let active = 0, inactive = 0, assigned = 0, unassigned = 0;
    
    list.forEach(item => {
      if (item.estado !== false) active++; else inactive++;
      if ((item.empleados_count || 0) > 0) assigned++; else unassigned++;
    });
    
    return {
      total: list.length,
      active,
      inactive,
      assigned,
      unassigned
    };
  }, [activeTab, baseCargos, baseModalidades]);

  // Filtros finales por estado (Total, Activos, Inactivos, Asignados, No Asignados)
  const filteredCargos = useMemo(() => {
    let result = baseCargos;
    if (statusFilter === 'active') result = result.filter(c => c.estado !== false);
    if (statusFilter === 'inactive') result = result.filter(c => c.estado === false);
    if (statusFilter === 'assigned') result = result.filter(c => (c.empleados_count || 0) > 0);
    if (statusFilter === 'unassigned') result = result.filter(c => (c.empleados_count || 0) === 0);
    return result;
  }, [baseCargos, statusFilter]);

  const filteredModalidades = useMemo(() => {
    let result = baseModalidades;
    if (statusFilter === 'active') result = result.filter(m => m.estado !== false);
    if (statusFilter === 'inactive') result = result.filter(m => m.estado === false);
    if (statusFilter === 'assigned') result = result.filter(m => (m.empleados_count || 0) > 0);
    if (statusFilter === 'unassigned') result = result.filter(m => (m.empleados_count || 0) === 0);
    return result;
  }, [baseModalidades, statusFilter]);

  // Paginación
  const paginatedCargos = useMemo(() => {
    const start = (cargoPage - 1) * ITEMS_PER_PAGE;
    return filteredCargos.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCargos, cargoPage]);

  const paginatedModalidades = useMemo(() => {
    const start = (modalidadPage - 1) * ITEMS_PER_PAGE;
    return filteredModalidades.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredModalidades, modalidadPage]);

  /* =========================================
     C R U D :  DISCIPLINAS & CARGOS
  ========================================= */
  const resetCargoForm = () => {
    setEditingCargo(null);
    setCargoNombre('');
    setCargoDescripcion('');
  };

  const handleCreateOrEditCargo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNombre = cargoNombre.trim();
    if (cleanNombre.length < 3 || cleanNombre.length > 40) {
      return showToast('El nombre de la disciplina/cargo debe tener entre 3 y 40 caracteres.', 'error');
    }
    try {
      const payload = {
        nombre: cleanNombre,
        descripcion: cargoDescripcion,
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
      loadData();
    } catch (error: any) {
      showToast(error.message || 'Error al guardar el cargo/disciplina', 'error');
    }
  };

  const handleToggleCargoEstado = async (cargo: CargoItem) => {
    const estadoInvertido = cargo.estado === false ? true : false;
    if (!estadoInvertido && (cargo.empleados_count || 0) > 0) {
      return showToast(`No se puede desactivar "${cargo.nombre}" porque tiene personal asignado.`, 'error');
    }
    try {
      await fetchApi(`/cargos/${cargo.id}`, {
        method: 'PUT',
        body: JSON.stringify({ nombre: cargo.nombre, descripcion: cargo.descripcion, estado: estadoInvertido }),
      });
      showToast(`Usted ha ${estadoInvertido ? 'activado' : 'desactivado'} el registro de ${cargo.nombre}`, 'success');
      loadData();
    } catch (error: any) {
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
      loadData();
    } catch (error: any) {
      showToast(error.message || 'Error al eliminar el cargo/disciplina', 'error');
    }
  };

  const cargosColumns: Column<CargoItem>[] = [
    {
      key: 'nombre',
      header: 'Disciplina / Cargo',
      width: '22%',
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
      width: '34%',
      render: (c) => (
        <span className="cargo-desc-text">
          {c.descripcion || <span className="cargo-desc-empty">Sin descripción</span>}
        </span>
      ),
    },
    {
      key: 'empleados_count',
      header: 'Personal Asignado',
      width: '15%',
      render: (c) => {
        const count = c.empleados_count || 0;
        const matchingEmpleados = allEmpleados.filter(
          (emp) => emp.cargo?.trim().toLowerCase() === c.nombre?.trim().toLowerCase()
        );
        return (
          <PersonalAsignadoBadge
            count={count}
            onClick={() => {
              setActiveAsignadosModal({
                isOpen: true,
                title: 'Personal Asignado por Disciplina / Cargo',
                categoriaNombre: c.nombre,
                tipo: 'cargo',
                empleados: matchingEmpleados,
              });
            }}
            onEmptyClick={() => {
              showToast(`La disciplina o cargo "${c.nombre}" no cuenta con personal asignado actualmente.`, 'info');
            }}
          />
        );
      },
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '8%',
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
      width: '13%',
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
    setModValor('1.00');
  };

  const handleCreateOrEditModalidad = async (e: React.FormEvent) => {
    e.preventDefault();
    let cleanNombre = modNombre.trim();

    // Auto-estandarización inteligente: si el usuario solo ingresa 'HORA' o 'HORAS' al inicio, estandarizar a 'POR HORA'
    if (/^HORAS?(\b|_|\s|$)/i.test(cleanNombre) && !/^POR\s+HORAS?/i.test(cleanNombre)) {
      cleanNombre = cleanNombre.replace(/^HORAS?/i, 'POR HORA');
    }

    if (cleanNombre.length < 3 || cleanNombre.length > 40) {
      return showToast('El nombre de la modalidad de pago debe tener entre 3 y 40 caracteres.', 'error');
    }
    const val = parseFloat(modValor);
    if (isNaN(val) || val < 1 || val > 700) {
      return showToast('La tarifa base debe ser un valor entre $1 y $700', 'error');
    }
    
    try {
      const payload = {
        nombre: cleanNombre,
        descripcion: modDescripcion,
        valor_defecto: val,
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
      loadData();
    } catch (error: any) {
      showToast(error.message || 'Error al guardar la modalidad de pago', 'error');
    }
  };

  const handleToggleModalidadEstado = async (modalidad: ModalidadPago) => {
    const nuevoEstado = !modalidad.estado;
    if (!nuevoEstado && (modalidad.empleados_count || 0) > 0) {
      return showToast(`No se puede desactivar "${modalidad.nombre}" porque tiene personal asignado.`, 'error');
    }
    try {
      await fetchApi(`/modalidades-pago/${modalidad.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          nombre: modalidad.nombre,
          descripcion: modalidad.descripcion,
          valor_defecto: modalidad.valor_defecto,
          estado: nuevoEstado,
        }),
      });
      showToast(`Usted ha ${nuevoEstado ? 'activado' : 'desactivado'} el registro de ${modalidad.nombre}`, 'success');
      loadData();
    } catch (error: any) {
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
      loadData();
    } catch (error: any) {
      showToast(error.message || 'Error al eliminar la modalidad de pago', 'error');
    }
  };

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
      key: 'tarifa',
      header: 'Tarifa Base',
      width: '10%',
      render: (row) => (
        <span className="pago-tarifa-badge">
          <Banknote size={15} />
          <span>${Number(row.valor_defecto).toFixed(2)}</span>
        </span>
      ),
    },
    {
      key: 'empleados_count',
      header: 'Personal Asignado',
      width: '15%',
      render: (row) => {
        const count = row.empleados_count || 0;
        const matchingEmpleados = allEmpleados.filter(
          (emp) => emp.tipo_pago?.trim().toLowerCase() === row.nombre?.trim().toLowerCase()
        );
        return (
          <PersonalAsignadoBadge
            count={count}
            onClick={() => {
              setActiveAsignadosModal({
                isOpen: true,
                title: 'Personal Asignado por Modalidad de Pago',
                categoriaNombre: row.nombre,
                tipo: 'modalidad',
                empleados: matchingEmpleados,
              });
            }}
            onEmptyClick={() => {
              showToast(`La modalidad de pago "${row.nombre}" no cuenta con personal asignado actualmente.`, 'info');
            }}
          />
        );
      },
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
            setModNombre(row.nombre);
            setModDescripcion(row.descripcion || '');
            setModValor(String(row.valor_defecto));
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

  return (
    <div className="empleados-page">
      {/* 1. Header Bar & KPIs */}
      <div className="empleados-header-bar">
        <StatsScrollContainer>
          {dynamicStats.length > 0 ? (
            dynamicStats.map((stat, idx) => (
              <div 
                key={idx} 
                className={`stat-pill stat-pill-clickable ${selectedCard === stat.label ? 'stat-pill--selected' : ''}`}
                onClick={() => {
                  setSelectedCard(prev => prev === stat.label ? null : stat.label);
                  if (activeTab === 'disciplinas') setCargoPage(1);
                  else setModalidadPage(1);
                }}
                title={`Filtrar por ${stat.label}`}
              >
                <div className="stat-pill-icon stat-pill-icon--primary">
                  {activeTab === 'disciplinas' ? <Award size={18} /> : <CreditCard size={18} />}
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
                 {activeTab === 'disciplinas' ? <Award size={18} /> : <CreditCard size={18} />}
              </div>
              <div className="stat-pill-info">
                <span className="stat-pill-label">
                  {activeTab === 'disciplinas' ? 'Sin Disciplinas' : 'Sin Modalidades'}
                </span>
                <span className="stat-pill-value">0</span>
              </div>
            </div>
          )}
        </StatsScrollContainer>

        {activeTab === 'disciplinas' ? (
          <button 
            className="btn-primary-action" 
            onClick={() => {
              resetCargoForm();
              setShowCargoModal(true);
            }}
          >
            <Plus size={18} />
            <span>Nuevo Registro</span>
          </button>
        ) : (
          <button 
            className="btn-primary-action" 
            onClick={() => {
              resetModalidadForm();
              setShowModalidadModal(true);
            }}
          >
            <Plus size={18} />
            <span>Nueva Modalidad</span>
          </button>
        )}
      </div>

      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder={activeTab === 'disciplinas' ? 'Buscar disciplina o cargo...' : 'Buscar modalidad de pago...'}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              if (activeTab === 'disciplinas') setCargoPage(1);
              else setModalidadPage(1);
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
              <h3 className="catalogos-card-title">Catálogo - Disciplinas & Cargos</h3>
            </div>
            <TableSegmentedFilters 
              statusFilter={statusFilter} 
              setStatusFilter={setStatusFilter} 
              tabStats={tabStats} 
            />
          </div>

          {filteredCargos.length > 0 ? (
            <>
              <Table
                columns={cargosColumns}
                data={paginatedCargos}
                onRowClick={(row) => setSelectedCargoForDetail(row)}
                isLoading={isLoading}
                className="empleados-table"
              />
              <Pagination
                currentPage={cargoPage}
                totalItems={filteredCargos.length}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setCargoPage}
                itemLabel="disciplina & cargos"
              />
            </>
          ) : (
            <EmptyState
              icon={<Award size={32} />}
              title={cargos.length === 0 ? 'No hay disciplinas ni cargos registrados' : 'No se encontraron resultados'}
              description={cargos.length === 0 ? 'Registra los cargos y disciplinas del personal (ej. Instructor de Boxeo, Recepcionista Planta Uno, etc.).' : 'Intenta con otros términos de búsqueda.'}
              action={cargos.length === 0 ? (
                <Button onClick={() => { resetCargoForm(); setShowCargoModal(true); }}>
                  <Plus size={16} />
                  <span>Crear Primer Registro</span>
                </Button>
              ) : undefined}
            />
          )}
        </div>
      ) : (
        <div className="kardex-table-card animate-fade-in">
          <div className="catalogos-card-header mb-sm">
            <div className="catalogos-card-title-group">
              <div className="cargo-title-icon-box">
                <CreditCard size={18} />
              </div>
              <h3 className="catalogos-card-title">Catálogo - Modalidades de Pago</h3>
            </div>
            <TableSegmentedFilters 
              statusFilter={statusFilter} 
              setStatusFilter={setStatusFilter} 
              tabStats={tabStats} 
            />
          </div>

          {filteredModalidades.length > 0 ? (
            <>
              <Table
                columns={modalidadesColumns}
                data={paginatedModalidades}
                onRowClick={(row) => setSelectedModalidadForDetail(row)}
                isLoading={isLoading}
                className="empleados-table"
              />
              <Pagination
                currentPage={modalidadPage}
                totalItems={filteredModalidades.length}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setModalidadPage}
                itemLabel="modalidades"
              />
            </>
          ) : (
            <EmptyState
              icon={<CreditCard size={32} />}
              title={modalidades.length === 0 ? 'No hay modalidades de pago registradas' : 'No se encontraron resultados'}
              description={modalidades.length === 0 ? 'Agrega formas de pago (Mensual, Quincenal, Semanal, Diario, Por Hora) con sus respectivos valores base.' : 'Intenta con otros términos de búsqueda.'}
              action={modalidades.length === 0 ? (
                <Button onClick={() => { resetModalidadForm(); setShowModalidadModal(true); }}>
                  <Plus size={16} />
                  <span>Crear Primera Modalidad</span>
                </Button>
              ) : undefined}
            />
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
            <label className="fs-xl fw-700">Nombre del Cargo / Disciplina:</label>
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
            <FieldHint>
              Debe empezar por el Cargo o Disciplina. Ej: <strong>Instructor de Boxeo</strong>, <strong>Instructor de Karate</strong>, <strong>Recepcionista Planta Uno</strong> o <strong>Recepcionista Planta Dos</strong>.
            </FieldHint>
          </div>
          <Textarea
            label="Descripción"
            optional={true}
            icon={<AlignLeft size={18} />}
            value={cargoDescripcion}
            onChange={(e) => setCargoDescripcion(e.target.value)}
            placeholder="Breve descripción del rol o disciplina..."
            rows={3} maxLength={100} showCount={true}
          />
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
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Nombre de la Modalidad:</label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><CreditCard size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                value={modNombre}
                onChange={(e) => setModNombre(formatNombreInput(e.target.value))}
                placeholder="Ej. Mensual, Quincenal, Semanal, Diario, Por Hora..."
                required minLength={3} maxLength={40} autoFocus
              />
            </div>
            <FieldHint>
              Debe empezar por el tipo de frecuencia temporal. Ej: <strong>Hora</strong> (o <em>Por Hora</em>), <strong>Diario</strong>, <strong>Semanal</strong>, <strong>Quincenal</strong> o <strong>Mensual</strong>. (Ej: <em>Quincenal Administrativo</em>, <em>Hora de Clase</em>, etc.).
            </FieldHint>
          </div>

          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Tarifa Base Estándar ($):</label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><DollarSign size={18} /></div>
              <input
                type="number"
                step="0.01"
                min="1"
                max="700"
                className="enterprise-input input-with-icon"
                value={modValor}
                onChange={(e) => setModValor(e.target.value)}
                placeholder="1.00"
                required
              />
            </div>
          </div>
          <Textarea
            label="Descripción"
            optional={true}
            icon={<AlignLeft size={18} />}
            value={modDescripcion}
            onChange={(e) => setModDescripcion(e.target.value)}
            placeholder="Breve descripción de la modalidad de pago..."
            rows={3} maxLength={100} showCount={true}
          />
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
                  <CheckCircle2 size={15} />
                  <span>Estado del Registro</span>
                </span>
                <span className={`detail-status-pill ${selectedCargoForDetail.estado !== false ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
                  {selectedCargoForDetail.estado !== false ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                  <span>{selectedCargoForDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Users size={15} />
                  <span>Personal Asignado</span>
                </span>
                <span className="detail-card-value">
                  {selectedCargoForDetail.empleados_count || 0} empleado(s)
                </span>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <FileText size={15} />
                  <span>Descripción</span>
                </span>
                <span className="detail-card-value">
                  {selectedCargoForDetail.descripcion || <em className="text-dim">Sin descripción registrada</em>}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Calendar size={15} />
                  <span>Fecha de Creación</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedCargoForDetail.fecha_creacion)}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Clock size={15} />
                  <span>Última Actualización</span>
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
                  <Banknote size={15} />
                  <span>Tarifa Base Estándar</span>
                </span>
                <span className="detail-card-value detail-card-value--price">
                  ${Number(selectedModalidadForDetail.valor_defecto).toFixed(2)}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <CheckCircle2 size={15} />
                  <span>Estado del Registro</span>
                </span>
                <span className={`detail-status-pill ${selectedModalidadForDetail.estado !== false ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
                  {selectedModalidadForDetail.estado !== false ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                  <span>{selectedModalidadForDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Users size={15} />
                  <span>Personal Asignado</span>
                </span>
                <span className="detail-card-value">
                  {selectedModalidadForDetail.empleados_count || 0} empleado(s)
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Calendar size={15} />
                  <span>Fecha de Creación</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedModalidadForDetail.fecha_creacion)}
                </span>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <FileText size={15} />
                  <span>Descripción</span>
                </span>
                <span className="detail-card-value">
                  {selectedModalidadForDetail.descripcion || <em className="text-dim">Sin descripción registrada</em>}
                </span>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <Clock size={15} />
                  <span>Última Actualización</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedModalidadForDetail.fecha_actualizacion || selectedModalidadForDetail.fecha_creacion)}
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
