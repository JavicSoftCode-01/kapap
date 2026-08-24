import React, { useEffect, useState, useMemo } from 'react';
import { useLocation } from 'react-router-dom';

import {
  Award,
  CreditCard,
  Plus,
  Search,
  Trash2,
  X,
  AlignLeft,
  DollarSign,
  Banknote,
  Users,
  AlertTriangle,
  Layers,
  CheckCircle2,
  XCircle,
  UserX
} from 'lucide-react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { Button } from '../components/Button';
import { Textarea } from '../components/Textarea';
import { Pagination } from '../components/Pagination';
import { Table, type Column } from '../components/Table';
import { ActionButtons } from '../components/ActionButtons';
import type { CargoItem } from '../components/CargoSelector';
import { formatNombreInput } from '../utils/formatters';
import './Empleados.css'; // Reutilizamos los estilos base de Empleados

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

const formatDateTime = (dateStr?: string | null) => {
  if (!dateStr) return '---';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '---';
  const datePart = d.toLocaleDateString('es-EC');
  const timePart = d.toLocaleTimeString('es-EC', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} - ${timePart}`;
};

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

  const [closingModal, setClosingModal] = useState<string | null>(null);

  const closeModal = (modalKey: string, onClose: () => void) => {
    if (closingModal) return;
    setClosingModal(modalKey);
    setTimeout(() => {
      onClose();
      setClosingModal(null);
    }, 250);
  };

  const loadData = async (showLoading = false) => {
    if (showLoading) setIsLoading(true);
    try {
      const [cargosRes, modalidadesRes] = await Promise.all([
        fetchApi('/cargos'),
        fetchApi('/modalidades-pago'),
      ]);
      setCargos(cargosRes.data || []);
      setModalidades(modalidadesRes.data || []);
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
        const firstWord = m.nombre.trim().split(/\s+/)[0].toUpperCase();
        if (firstWord) {
          stats[firstWord] = (stats[firstWord] || 0) + 1;
        }
      });
    }

    const sortedStats = Object.entries(stats).map(([label, count]) => {
      const capitalized = label.charAt(0).toUpperCase() + label.slice(1).toLowerCase();
      return { label: capitalized, count };
    });

    if (activeTab === 'modalidades') {
      const timeOrder = ['Hora', 'Diario', 'Semanal', 'Quincenal', 'Mensual'];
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

  // Computed stats for the current tab
  const tabStats = useMemo(() => {
    const list = activeTab === 'disciplinas' ? cargos : modalidades;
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
  }, [activeTab, cargos, modalidades]);

  // Filtros (Búsqueda estricta por la columna principal y estados)
  const filteredCargos = useMemo(() => {
    let result = cargos;
    
    if (statusFilter === 'active') result = result.filter(c => c.estado !== false);
    if (statusFilter === 'inactive') result = result.filter(c => c.estado === false);
    if (statusFilter === 'assigned') result = result.filter(c => (c.empleados_count || 0) > 0);
    if (statusFilter === 'unassigned') result = result.filter(c => (c.empleados_count || 0) === 0);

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
  }, [cargos, searchTerm, selectedCard, statusFilter]);

  const filteredModalidades = useMemo(() => {
    let result = modalidades;
    
    if (statusFilter === 'active') result = result.filter(m => m.estado !== false);
    if (statusFilter === 'inactive') result = result.filter(m => m.estado === false);
    if (statusFilter === 'assigned') result = result.filter(m => (m.empleados_count || 0) > 0);
    if (statusFilter === 'unassigned') result = result.filter(m => (m.empleados_count || 0) === 0);

    if (selectedCard) {
      result = result.filter(m => {
        const firstWord = m.nombre?.trim().split(/\s+/)[0].toUpperCase();
        return firstWord === selectedCard.toUpperCase();
      });
    }
    const term = searchTerm.toLowerCase().trim();
    if (term) {
      result = result.filter((m) => m.nombre.toLowerCase().includes(term));
    }
    return result;
  }, [modalidades, searchTerm, selectedCard, statusFilter]);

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
      closeModal('cargoForm', () => {
        setShowCargoModal(false);
        resetCargoForm();
      });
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
      closeModal('deleteCargo', () => {
        setShowDeleteCargoModal(false);
        setCargoToDelete(null);
      });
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--color-primary-subtle)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '0.85rem',
              flexShrink: 0,
            }}
          >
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
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', lineHeight: '1.4' }}>
          {c.descripcion || <span style={{ color: 'var(--color-text-dim)' }}>Sin descripción</span>}
        </span>
      ),
    },
    {
      key: 'empleados_count',
      header: 'Personal Asignado',
      width: '15%',
      render: (c) => (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.2rem 0.65rem',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.9rem',
            fontWeight: 700,
            background: (c.empleados_count || 0) > 0 ? 'rgba(56, 189, 248, 0.15)' : 'rgba(148, 163, 184, 0.1)',
            color: (c.empleados_count || 0) > 0 ? '#38BDF8' : 'var(--color-text-dim)',
            border: (c.empleados_count || 0) > 0 ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid var(--color-border)',
          }}
        >
          <Users size={16} />
          <span>{c.empleados_count || 0} asignado(s)</span>
        </span>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '8%',
      render: (c) => {
        const isLinked = (c.empleados_count || 0) > 0;
        const isBlocked = isLinked && c.estado !== false;
        return (
          <div 
            className="custom-toggle-container"
            title={isBlocked ? 'No se puede desactivar porque tiene personal asignado' : undefined}
          >
            <button
              type="button"
              role="switch"
              disabled={isBlocked}
              aria-checked={c.estado !== false}
              className={`custom-toggle-btn ${c.estado !== false ? 'is-active' : ''}`}
              style={isBlocked ? { opacity: 0.6, cursor: 'not-allowed' } : {}}
              onClick={(e) => {
                e.stopPropagation();
                if (isBlocked) {
                  showToast(`No se puede desactivar "${c.nombre}" porque tiene personal asignado.`, 'error');
                  return;
                }
                handleToggleCargoEstado(c);
              }}
            >
              <span className="custom-toggle-thumb" />
            </button>
          </div>
        );
      },
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha de Registro',
      width: '13%',
      render: (c) => (
        <span style={{ color: 'var(--color-text-dim)', fontSize: '0.9rem', whiteSpace: 'nowrap' }}>
          {formatDateTime(c.fecha_creacion)}
        </span>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      width: '8%',
      align: 'right',
      render: (row) => (
        <ActionButtons
          onEdit={() => {
            setEditingCargo(row);
            setCargoNombre(row.nombre);
            setCargoDescripcion(row.descripcion || '');
            setShowCargoModal(true);
          }}
          onDelete={() => {
            setCargoToDelete(row);
            setShowDeleteCargoModal(true);
          }}
          disableDelete={(row.empleados_count || 0) > 0}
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
    const cleanNombre = modNombre.trim();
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
      closeModal('modalidadForm', () => {
        setShowModalidadModal(false);
        resetModalidadForm();
      });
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
      closeModal('deleteModalidad', () => {
        setShowDeleteModalidadModal(false);
        setModalidadToDelete(null);
      });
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-lg)',
              background: 'rgba(56, 189, 248, 0.15)',
              color: '#38BDF8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '0.85rem',
              flexShrink: 0,
            }}
          >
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
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', lineHeight: '1.4' }}>
          {row.descripcion || <span style={{ color: 'var(--color-text-dim)' }}>Sin descripción</span>}
        </span>
      ),
    },
    {
      key: 'tarifa',
      header: 'Tarifa Base',
      width: '10%',
      render: (row) => (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.2rem 0.65rem',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.9rem',
            fontWeight: 700,
            background: 'rgba(16, 185, 129, 0.12)',
            color: '#10B981',
            border: '1px solid rgba(16, 185, 129, 0.25)',
          }}
        >
          <Banknote size={15} />
          <span>${Number(row.valor_defecto).toFixed(2)}</span>
        </span>
      ),
    },
    {
      key: 'empleados_count',
      header: 'Personal Asignado',
      width: '15%',
      render: (row) => (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.2rem 0.65rem',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.9rem',
            fontWeight: 700,
            background: (row.empleados_count || 0) > 0 ? 'rgba(56, 189, 248, 0.15)' : 'rgba(148, 163, 184, 0.1)',
            color: (row.empleados_count || 0) > 0 ? '#38BDF8' : 'var(--color-text-dim)',
            border: (row.empleados_count || 0) > 0 ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid var(--color-border)',
          }}
        >
          <Users size={16} />
          <span>{row.empleados_count || 0} asignado(s)</span>
        </span>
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
          <div 
            className="custom-toggle-container"
            title={isBlocked ? 'No se puede desactivar porque tiene personal asignado' : undefined}
          >
            <button
              type="button"
              role="switch"
              disabled={isBlocked}
              aria-checked={row.estado !== false}
              className={`custom-toggle-btn ${row.estado !== false ? 'is-active' : ''}`}
              style={isBlocked ? { opacity: 0.6, cursor: 'not-allowed' } : {}}
              onClick={(e) => {
                e.stopPropagation();
                if (isBlocked) {
                  showToast(`No se puede desactivar "${row.nombre}" porque tiene personal asignado.`, 'error');
                  return;
                }
                handleToggleModalidadEstado(row);
              }}
            >
              <span className="custom-toggle-thumb" />
            </button>
          </div>
        );
      },
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha de Registro',
      width: '13%',
      render: (row) => (
        <span style={{ color: 'var(--color-text-dim)', fontSize: '0.9rem', whiteSpace: 'nowrap' }}>
          {formatDateTime(row.fecha_creacion)}
        </span>
      ),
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
            setModValor(Number(row.valor_defecto).toFixed(2));
            setShowModalidadModal(true);
          }}
          onDelete={() => {
            setModalidadToDelete(row);
            setShowDeleteModalidadModal(true);
          }}
          disableDelete={(row.empleados_count || 0) > 0}
          editTitle="Editar modalidad"
          deleteTitle="Eliminar modalidad"
        />
      ),
    },
  ];

  return (
    <div className="empleados-page">
      {/* 1. Header Bar & KPIs */}
      <div className="empleados-header-bar">
        <div className="empleados-stats-row" style={{ flexWrap: 'wrap' }}>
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
                <div className={`stat-pill-icon ${activeTab === 'disciplinas' ? 'stat-pill-icon--primary' : 'stat-pill-icon--cyan'}`}>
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
              <div className={`stat-pill-icon ${activeTab === 'disciplinas' ? 'stat-pill-icon--primary' : 'stat-pill-icon--cyan'}`}>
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
        </div>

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

      {/* 2. Toolbar Estandarizada */}
      <div className="empleados-toolbar">
        <div className="empleados-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="empleados-search-input"
            placeholder={
              activeTab === 'disciplinas'
                ? 'Buscar disciplina o cargo...'
                : 'Buscar modalidad de pago...'
            }
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              if (activeTab === 'disciplinas') setCargoPage(1);
              else setModalidadPage(1);
            }}
          />
        </div>

        <div className="empleados-filter-pills">
          <button
            className={`filter-pill-btn ${activeTab === 'disciplinas' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleTabChange('disciplinas')}
          >
            <Award size={17} />
            <span>Disciplinas & Cargos</span>
          </button>
          
          <button
            className={`filter-pill-btn ${activeTab === 'modalidades' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleTabChange('modalidades')}
          >
            <CreditCard size={17} />
            <span>Modalidades de Pago</span>
          </button>
        </div>
      </div>

      {/* 3. Contenido según la pestaña activa */}
      {activeTab === 'disciplinas' ? (
        <div className="kardex-table-card animate-fade-in">
          <div className="flex-justify-between mb-sm">
            <div className="flex-align-center gap-md">
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: 'var(--radius-lg)',
                  background: 'var(--color-primary-subtle)',
                  color: 'var(--color-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Award size={18} />
              </div>
              <h3 className="m-0 fw-800" style={{ fontSize: '1.25rem' }}>Catálogo de Disciplinas & Cargos</h3>
            </div>
            <div className="table-segmented-filters">
              <button 
                type="button"
                className={`table-filter-btn ${statusFilter === 'all' ? 'table-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter('all')}
              >
                <Layers size={14} />
                <span>Total</span>
                <span className="table-filter-badge">{tabStats.total}</span>
              </button>
              <button 
                type="button"
                className={`table-filter-btn ${statusFilter === 'active' ? 'table-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter(statusFilter === 'active' ? 'all' : 'active')}
              >
                <CheckCircle2 size={14} />
                <span>Activos</span>
                <span className="table-filter-badge">{tabStats.active}</span>
              </button>
              <button 
                type="button"
                className={`table-filter-btn ${statusFilter === 'inactive' ? 'table-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter(statusFilter === 'inactive' ? 'all' : 'inactive')}
              >
                <XCircle size={14} />
                <span>Inactivos</span>
                <span className="table-filter-badge">{tabStats.inactive}</span>
              </button>
              <button 
                type="button"
                className={`table-filter-btn ${statusFilter === 'assigned' ? 'table-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter(statusFilter === 'assigned' ? 'all' : 'assigned')}
              >
                <Users size={14} />
                <span>Asignados</span>
                <span className="table-filter-badge">{tabStats.assigned}</span>
              </button>
              <button 
                type="button"
                className={`table-filter-btn ${statusFilter === 'unassigned' ? 'table-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter(statusFilter === 'unassigned' ? 'all' : 'unassigned')}
              >
                <UserX size={14} />
                <span>No Asignados</span>
                <span className="table-filter-badge">{tabStats.unassigned}</span>
              </button>
            </div>
          </div>

          {filteredCargos.length > 0 ? (
            <>
              <Table
                columns={cargosColumns}
                data={paginatedCargos}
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
            <div className="servicios-empty-state" style={{ padding: '3rem 1rem' }}>
              <div className="empty-icon-orb">
                <Award size={32} />
              </div>
              <div className="empty-state-text">
                <h3>
                  {cargos.length === 0
                    ? 'No hay disciplinas ni cargos registrados'
                    : 'No se encontraron resultados'}
                </h3>
                <p>
                  {cargos.length === 0
                    ? 'Registra los cargos y disciplinas del personal (ej. Krav Maga, Boxeo, Recepción, etc.).'
                    : 'Intenta con otros términos de búsqueda.'}
                </p>
              </div>
              {cargos.length === 0 && (
                <div className="flex-justify-center flex-wrap gap-xl">
                  <Button
                    onClick={() => {
                      resetCargoForm();
                      setShowCargoModal(true);
                    }}
                  >
                    <Plus size={16} />
                    <span>Crear Primer Registro</span>
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="kardex-table-card animate-fade-in">
          <div className="flex-justify-between mb-sm">
            <div className="flex-align-center gap-md">
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: 'var(--radius-lg)',
                  background: 'rgba(56, 189, 248, 0.15)',
                  color: '#38BDF8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <CreditCard size={18} />
              </div>
              <h3 className="m-0 fw-800" style={{ fontSize: '1.25rem' }}>Catálogo de Modalidades de Pago</h3>
            </div>
            <div className="table-segmented-filters">
              <button 
                type="button"
                className={`table-filter-btn ${statusFilter === 'all' ? 'table-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter('all')}
              >
                <Layers size={14} />
                <span>Total</span>
                <span className="table-filter-badge">{tabStats.total}</span>
              </button>
              <button 
                type="button"
                className={`table-filter-btn ${statusFilter === 'active' ? 'table-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter(statusFilter === 'active' ? 'all' : 'active')}
              >
                <CheckCircle2 size={14} />
                <span>Activos</span>
                <span className="table-filter-badge">{tabStats.active}</span>
              </button>
              <button 
                type="button"
                className={`table-filter-btn ${statusFilter === 'inactive' ? 'table-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter(statusFilter === 'inactive' ? 'all' : 'inactive')}
              >
                <XCircle size={14} />
                <span>Inactivos</span>
                <span className="table-filter-badge">{tabStats.inactive}</span>
              </button>
              <button 
                type="button"
                className={`table-filter-btn ${statusFilter === 'assigned' ? 'table-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter(statusFilter === 'assigned' ? 'all' : 'assigned')}
              >
                <Users size={14} />
                <span>Asignados</span>
                <span className="table-filter-badge">{tabStats.assigned}</span>
              </button>
              <button 
                type="button"
                className={`table-filter-btn ${statusFilter === 'unassigned' ? 'table-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter(statusFilter === 'unassigned' ? 'all' : 'unassigned')}
              >
                <UserX size={14} />
                <span>No Asignados</span>
                <span className="table-filter-badge">{tabStats.unassigned}</span>
              </button>
            </div>
          </div>

          {filteredModalidades.length > 0 ? (
            <>
              <Table
                columns={modalidadesColumns}
                data={paginatedModalidades}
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
            <div className="servicios-empty-state" style={{ padding: '3rem 1rem' }}>
              <div className="empty-icon-orb">
                <CreditCard size={32} />
              </div>
              <div className="empty-state-text">
                <h3>
                  {modalidades.length === 0
                    ? 'No hay modalidades de pago registradas'
                    : 'No se encontraron resultados'}
                </h3>
                <p>
                  {modalidades.length === 0
                    ? 'Agrega formas de pago (Mensual, Quincenal, Por Hora) con sus respectivos valores base.'
                    : 'Intenta con otros términos de búsqueda.'}
                </p>
              </div>
              {modalidades.length === 0 && (
                <div className="flex-justify-center flex-wrap gap-xl">
                  <Button
                    onClick={() => {
                      resetModalidadForm();
                      setShowModalidadModal(true);
                    }}
                  >
                    <Plus size={16} />
                    <span>Crear Primera Modalidad</span>
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= MODALES DISCIPLINAS/CARGOS ================= */}
      {showCargoModal && (
        <div className={`pos-modal-overlay ${closingModal === 'cargoForm' ? 'is-closing' : ''}`}>
          <div
            className={`pos-modal-card w-full ${closingModal === 'cargoForm' ? 'is-closing' : ''}`}
            style={{ maxWidth: '520px' }}
          >
            <div className="pos-modal-header">
              <div className="flex-align-center gap-lg">
                <Award size={20} className="text-primary" />
                <h3 className="m-0 fs-2xl fw-800">
                  {editingCargo ? 'Editar Disciplina / Cargo' : 'Nueva Disciplina / Cargo'}
                </h3>
              </div>
              <button
                className="pos-modal-close-btn"
                type="button"
                onClick={() => closeModal('cargoForm', () => setShowCargoModal(false))}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateOrEditCargo}>
              <div className="pos-modal-body flex-col gap-xl">
                <div className="flex-col gap-sm">
                  <label className="fs-xl fw-700">Nombre del Cargo / Disciplina:</label>
                  <div className="input-icon-wrapper">
                    <div className="input-icon">
                      <Award size={18} />
                    </div>
                    <input
                      type="text"
                      className="enterprise-input input-with-icon"
                      value={cargoNombre}
                      onChange={(e) => setCargoNombre(formatNombreInput(e.target.value))}
                      placeholder="Ej. KRAV MAGA, BOXEO, RECEPCIÓN"
                      required
                      minLength={3}
                      maxLength={40}
                      autoFocus
                    />
                  </div>
                </div>

                <Textarea
                  label="Descripción"
                  optional={true}
                  icon={<AlignLeft size={18} />}
                  value={cargoDescripcion}
                  onChange={(e) => setCargoDescripcion(e.target.value)}
                  placeholder="Breve descripción del rol o disciplina..."
                  rows={3}
                  maxLength={100}
                  showCount={true}
                />
              </div>

              <div className="pos-modal-footer mt-xl">
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => closeModal('cargoForm', () => setShowCargoModal(false))}
                >
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingCargo ? 'Guardar Cambios' : 'Guardar'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteCargoModal && cargoToDelete && (
        <div className={`pos-modal-overlay ${closingModal === 'deleteCargo' ? 'is-closing' : ''}`}>
          <div
            className={`pos-modal-card w-full ${closingModal === 'deleteCargo' ? 'is-closing' : ''}`}
            style={{ maxWidth: '420px' }}
          >
            <div className="pos-modal-header">
              <div className="flex-align-center gap-lg">
                <AlertTriangle size={20} className="text-error" />
                <h3 className="m-0 fs-2xl fw-800">Eliminar Disciplina / Cargo</h3>
              </div>
              <button
                className="pos-modal-close-btn"
                type="button"
                onClick={() => closeModal('deleteCargo', () => setShowDeleteCargoModal(false))}
              >
                <X size={18} />
              </button>
            </div>

            <div className="pos-modal-body flex-col text-center" style={{ gap: '0.75rem', padding: '0.75rem 0' }}>
              <p className="m-0 fs-lg text-secondary" style={{ lineHeight: 1.5 }}>
                ¿Está seguro de que desea eliminar la disciplina o cargo{' '}
                <strong className="text-main">{cargoToDelete.nombre}</strong>?
              </p>
            </div>

            <div className="pos-modal-footer mt-sm">
              <Button
                variant="secondary"
                type="button"
                onClick={() => closeModal('deleteCargo', () => setShowDeleteCargoModal(false))}
              >
                Cancelar
              </Button>
              <Button variant="danger" type="button" onClick={handleDeleteCargo} icon={<Trash2 size={16} />}>
                Eliminar Disciplina / Cargo
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODALES MODALIDADES PAGO ================= */}
      {showModalidadModal && (
        <div className={`pos-modal-overlay ${closingModal === 'modalidadForm' ? 'is-closing' : ''}`}>
          <div
            className={`pos-modal-card w-full ${closingModal === 'modalidadForm' ? 'is-closing' : ''}`}
            style={{ maxWidth: '520px' }}
          >
            <div className="pos-modal-header">
              <div className="flex-align-center gap-lg">
                <CreditCard size={20} className="text-primary" />
                <h3 className="m-0 fs-2xl fw-800">
                  {editingModalidad ? 'Editar Modalidad de Pago' : 'Nueva Modalidad de Pago'}
                </h3>
              </div>
              <button
                className="pos-modal-close-btn"
                type="button"
                onClick={() => closeModal('modalidadForm', () => setShowModalidadModal(false))}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateOrEditModalidad}>
              <div className="pos-modal-body flex-col gap-xl">
                <div className="grid-2-cols gap-xl">
                  <div className="flex-col gap-sm">
                    <label className="fs-xl fw-700">Nombre de la Modalidad:</label>
                    <div className="input-icon-wrapper">
                      <div className="input-icon">
                        <CreditCard size={18} />
                      </div>
                      <input
                        type="text"
                        className="enterprise-input input-with-icon"
                        value={modNombre}
                        onChange={(e) => setModNombre(formatNombreInput(e.target.value))}
                        placeholder="Ej. MENSUAL, QUINCENAL..."
                        required
                        minLength={3}
                        maxLength={40}
                        autoFocus
                      />
                    </div>
                  </div>

                  <div className="flex-col gap-sm">
                    <label className="fs-xl fw-700">Tarifa Base Estándar ($):</label>
                    <div className="input-icon-wrapper">
                      <div className="input-icon">
                        <DollarSign size={18} />
                      </div>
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
                </div>

                <Textarea
                  label="Descripción"
                  optional={true}
                  icon={<AlignLeft size={18} />}
                  value={modDescripcion}
                  onChange={(e) => setModDescripcion(e.target.value)}
                  placeholder="Breve descripción de la modalidad de pago..."
                  rows={3}
                  maxLength={100}
                  showCount={true}
                />
              </div>

              <div className="pos-modal-footer mt-xl">
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => closeModal('modalidadForm', () => setShowModalidadModal(false))}
                >
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingModalidad ? 'Guardar Cambios' : 'Guardar'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteModalidadModal && modalidadToDelete && (
        <div className={`pos-modal-overlay ${closingModal === 'deleteModalidad' ? 'is-closing' : ''}`}>
          <div
            className={`pos-modal-card w-full ${closingModal === 'deleteModalidad' ? 'is-closing' : ''}`}
            style={{ maxWidth: '420px' }}
          >
            <div className="pos-modal-header">
              <div className="flex-align-center gap-lg">
                <AlertTriangle size={20} className="text-error" />
                <h3 className="m-0 fs-2xl fw-800">Eliminar Modalidad de Pago</h3>
              </div>
              <button
                className="pos-modal-close-btn"
                type="button"
                onClick={() => closeModal('deleteModalidad', () => setShowDeleteModalidadModal(false))}
              >
                <X size={18} />
              </button>
            </div>

            <div className="pos-modal-body flex-col text-center" style={{ gap: '0.75rem', padding: '0.75rem 0' }}>
              <p className="m-0 fs-lg text-secondary" style={{ lineHeight: 1.5 }}>
                ¿Está seguro de que desea eliminar la modalidad de pago{' '}
                <strong className="text-main">{modalidadToDelete.nombre}</strong>?
              </p>
            </div>

            <div className="pos-modal-footer mt-sm">
              <Button
                variant="secondary"
                type="button"
                onClick={() => closeModal('deleteModalidad', () => setShowDeleteModalidadModal(false))}
              >
                Cancelar
              </Button>
              <Button variant="danger" type="button" onClick={handleDeleteModalidad} icon={<Trash2 size={16} />}>
                Eliminar Modalidad
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
