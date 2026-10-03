import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';

import {
  Dumbbell,
  Plus,
  Layers,
  Clock,
  Trash2,
  Edit2,
  Search,
  ArrowRight,
  DollarSign,
  Users,
  Sparkles,
} from 'lucide-react';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { DetailModal } from '../components/DetailModal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { Table, type Column } from '../components/Table';
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import { Pagination } from '../components/Pagination';
import { TableSegmentedFilters, type FilterStatus, type TabStats } from '../components/TableSegmentedFilters';
import { Toggle } from '../components/Toggle';
import { Textarea } from '../components/Textarea';
import { FieldHint } from '../components/FieldHint';
import { EnterpriseSelect } from '../components/EnterpriseSelect';
import { ClaseHorarioConfigurator, type BloqueHorarioClase } from '../components/ClaseHorarioConfigurator';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatNombreInput, formatDescripcionInput } from '../utils/formatters';
import { validateNombreCompleto, validateDescripcionTextarea } from '../utils/validators';
import { AlignLeft } from 'lucide-react';
import { TraspasoAlumnosModal } from '../features/servicios/components/TraspasoAlumnosModal';
import '../styles/features/Servicios.css';

const ITEMS_PER_PAGE = 10;

interface Plan {
  id: number;
  servicio_id: number;
  tipo_plan: string;
  precio: number | string;
  matricula?: number | string | null;
  estado?: boolean;
}

interface Horario {
  id: number;
  servicio_id: number;
  instructor_id?: number | null;
  instructor?: {
    id: number;
    nombre: string;
    cargo?: string | null;
    estado?: boolean;
    fecha_cese?: string | null;
    horarios?: Array<{
      dia_semana: number;
      hora_entrada: string;
      hora_salida: string;
    }>;
  } | null;
  dias: string;
  hora_inicio: string;
  hora_fin: string;
  cupo_maximo: number;
  estado?: boolean;
}

interface Instructor {
  id: number;
  nombre: string;
  cargo?: string | null;
  estado?: boolean;
  fecha_cese?: string | null;
  horarios?: Array<{
    dia_semana: number;
    hora_entrada: string;
    hora_salida: string;
  }>;
}

interface Servicio {
  id: number;
  nombre: string;
  descripcion?: string | null;
  cupo_maximo?: number;
  estado?: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  planes: Plan[];
  horarios: Horario[];
}

export const Servicios: React.FC = () => {
  const { showToast } = useToast();
  const [data, setData] = useState<Servicio[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [showServicioModal, setShowServicioModal] = useState(false);
  const [editingServicio, setEditingServicio] = useState<Servicio | null>(null);
  const [servicioNombre, setServicioNombre] = useState('');
  const [servicioDesc, setServicioDesc] = useState('');
  const [servicioCupo, setServicioCupo] = useState('0');
  const [selectedServicioForDetail, setSelectedServicioForDetail] = useState<Servicio | null>(null);

  const [showPlanModal, setShowPlanModal] = useState(false);
  const [targetServicioId, setTargetServicioId] = useState<number | null>(null);
  const [planTipo, setPlanTipo] = useState('');
  const [planPrecio, setPlanPrecio] = useState('');
  const [planMatricula, setPlanMatricula] = useState('');
  const [planKit, setPlanKit] = useState('');

  const [showHorarioModal, setShowHorarioModal] = useState(false);
  const [bloquesHorario, setBloquesHorario] = useState<BloqueHorarioClase[]>([]);
  const [diasHorarioCount, setDiasHorarioCount] = useState<number>(4);
  const [instructores, setInstructores] = useState<Instructor[]>([]);
  const [selectedInstructorId, setSelectedInstructorId] = useState<number | null>(null);
  const [selectedDocenteFilter, setSelectedDocenteFilter] = useState<number | null>(null);
  const [showTraspasoModal, setShowTraspasoModal] = useState(false);
  const [traspasoOrigenHorarioId, setTraspasoOrigenHorarioId] = useState<number | null>(null);

  const esCargoDocente = (cargo?: string | null) => {
    if (!cargo) return false;
    const c = cargo.trim().toLowerCase();
    return c.startsWith('instructor') || c.startsWith('entrenador');
  };

  const instructoresHabilitados = useMemo(() => {
    return instructores.filter((i) => esCargoDocente(i.cargo));
  }, [instructores]);

  const selectedInstructor = useMemo(() => {
    if (!selectedInstructorId) return null;
    return instructoresHabilitados.find((i) => i.id === selectedInstructorId) || null;
  }, [instructoresHabilitados, selectedInstructorId]);

  const docentesConClases = useMemo(() => {
    const map = new Map<number, { id: number; nombre: string; activo: boolean }>();
    for (const s of data) {
      for (const h of s.horarios || []) {
        if (h.instructor) {
          const activo = h.instructor.estado !== false && !h.instructor.fecha_cese;
          map.set(h.instructor.id, {
            id: h.instructor.id,
            nombre: h.instructor.nombre,
            activo,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [data]);

  const [confirmSinHorasState, setConfirmSinHorasState] = useState<{
    isOpen: boolean;
    diasSinHoras: string[];
    onConfirm: () => void;
  } | null>(null);

  const targetServicio = useMemo(() => {
    return data.find((s) => s.id === targetServicioId) || null;
  }, [data, targetServicioId]);

  const horarioModalTitle = useMemo(() => {
    if (targetServicio?.nombre) {
      return `Configurar Horarios de Clase — ${targetServicio.nombre}`;
    }
    return 'Configurar Horarios de Clase';
  }, [targetServicio]);

  const horarioModalMaxWidth = useMemo(() => {
    switch (diasHorarioCount) {
      case 4:
        return '1020px';
      case 5:
        return '1190px';
      case 6:
        return '1370px';
      case 7:
        return '1540px';
      default:
        return '1020px';
    }
  }, [diasHorarioCount]);

  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);

  const handleStatusFilterChange = (status: FilterStatus) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setCurrentPage(1);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // 1. Cargar servicios y catálogo de personal activo del backend
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [response, empRes] = await Promise.all([
        fetchApi('/servicios'),
        fetchApi('/empleados?status=active').catch(() => ({ data: [] })),
      ]);
      setData(response.data || []);
      setInstructores(empRes.data || []);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 2. Métricas Resumen
  const totalDisciplinas = data.length;
  const totalPlanes = useMemo(() => data.reduce((acc, s) => acc + (s.planes?.length || 0), 0), [data]);
  const totalHorarios = useMemo(() => data.reduce((acc, s) => acc + (s.horarios?.length || 0), 0), [data]);

  const tabStats: TabStats = useMemo(() => {
    const active = data.filter((s) => s.estado !== false).length;
    const inactive = data.filter((s) => s.estado === false).length;
    return {
      total: data.length,
      active,
      inactive,
      assigned: 0,
      unassigned: 0,
    };
  }, [data]);

  // 3. Filtrar servicios
  const filteredServicios = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase().trim();
    return data.filter((s) => {
      if (statusFilter === 'active' && s.estado === false) return false;
      if (statusFilter === 'inactive' && s.estado !== false) return false;
      if (selectedDocenteFilter) {
        const matchesDocente = s.horarios?.some((h) => h.instructor_id === selectedDocenteFilter || h.instructor?.id === selectedDocenteFilter);
        if (!matchesDocente) return false;
      }
      if (!term) return true;
      return (
        s.nombre.toLowerCase().includes(term) ||
        (s.descripcion && s.descripcion.toLowerCase().includes(term)) ||
        s.planes.some((p) => p.tipo_plan.toLowerCase().includes(term))
      );
    });
  }, [data, debouncedSearchTerm, statusFilter, selectedDocenteFilter]);

  const paginatedServicios = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredServicios.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredServicios, currentPage]);

  // 4. Crear / Editar Servicio
  const handleSaveServicio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateNombreCompleto(servicioNombre)) {
      showToast('El nombre de la disciplina debe tener entre 3 y 40 caracteres (solo letras).', 'warning');
      return;
    }

    if (!validateDescripcionTextarea(servicioDesc, 150)) {
      showToast('La descripción no puede superar los 150 caracteres.', 'warning');
      return;
    }

    const numCupo = Number(servicioCupo);
    if (servicioCupo === '' || isNaN(numCupo) || !Number.isInteger(numCupo) || numCupo < 0 || numCupo > 200) {
      showToast('El cupo máximo de alumnos por clase debe ser un número entero entre 0 y 200.', 'warning');
      return;
    }

    try {
      if (editingServicio) {
        await fetchApi(`/servicios/${editingServicio.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            nombre: servicioNombre.trim(),
            descripcion: servicioDesc.trim() || undefined,
            cupo_maximo: numCupo,
          }),
        });
        showToast('Disciplina actualizada correctamente', 'success');
      } else {
        await fetchApi('/servicios', {
          method: 'POST',
          body: JSON.stringify({
            nombre: servicioNombre.trim(),
            descripcion: servicioDesc.trim() || undefined,
            cupo_maximo: numCupo,
          }),
        });
        showToast('Disciplina registrada exitosamente', 'success');
      }

      setShowServicioModal(false);
      setEditingServicio(null);
      setServicioNombre('');
      setServicioDesc('');
      setServicioCupo('0');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteServicio = async (id: number, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar la disciplina "${nombre}"?`)) return;
    try {
      await fetchApi(`/servicios/${id}`, { method: 'DELETE' });
      showToast(`Disciplina "${nombre}" eliminada`, 'info');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // 5. Gestión de Planes
  const handleOpenAddPlan = (servicioId: number) => {
    setTargetServicioId(servicioId);
    setPlanTipo('');
    setPlanPrecio('');
    setPlanMatricula('');
    setPlanKit('');
    setShowPlanModal(true);
  };

  const handleAddPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetServicioId) return;

    if (!planTipo) {
      showToast('Selecciona un tipo de plan para la disciplina', 'warning');
      return;
    }

    const numPrecio = parseFloat(planPrecio);
    if (planPrecio.trim() === '' || isNaN(numPrecio) || numPrecio < 0) {
      showToast('Ingresa un precio válido mayor o igual a $0.00', 'warning');
      return;
    }

    const isHourly = planTipo === 'CLASE_INDIVIDUAL' || planTipo === 'CLASE_POR_HORA';
    const numMatricula = isHourly ? 0 : parseFloat(planMatricula);
    if (!isHourly && (planMatricula.trim() === '' || isNaN(numMatricula) || numMatricula < 0)) {
      showToast('La matrícula es obligatoria (ingresa 0 si no aplica)', 'warning');
      return;
    }

    try {
      await fetchApi(`/servicios/${targetServicioId}/planes`, {
        method: 'POST',
        body: JSON.stringify({
          tipo_plan: planTipo,
          precio: numPrecio,
          matricula: numMatricula,
          kit_incluido: !isHourly && numMatricula > 0 ? planKit.trim() || null : null,
        }),
      });
      showToast('Plan de precio añadido exitosamente', 'success');
      setShowPlanModal(false);
      setPlanTipo('');
      setPlanPrecio('');
      setPlanMatricula('');
      setPlanKit('');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeletePlan = async (planId: number) => {
    if (!window.confirm('¿Eliminar este plan de membresía?')) return;
    try {
      await fetchApi(`/servicios/planes/${planId}`, { method: 'DELETE' });
      showToast('Plan eliminado', 'info');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // 6. Gestión Masiva de Horarios con Calendario Interactivo
  const handleOpenEditHorarios = (s: Servicio) => {
    setTargetServicioId(s.id);

    // Precargar las franjas existentes de la disciplina
    const franjasExistentes: BloqueHorarioClase[] = (s.horarios || []).map((h) => ({
      dia: h.dias,
      hora_inicio: h.hora_inicio,
      hora_fin: h.hora_fin,
    }));

    // Precargar instructor ya asignado en los horarios de esta disciplina
    const existingInstructorId =
      s.horarios && s.horarios.length > 0
        ? s.horarios[0].instructor_id || s.horarios[0].instructor?.id || null
        : null;
    setSelectedInstructorId(existingInstructorId);

    setBloquesHorario(franjasExistentes);
    setShowHorarioModal(true);
  };

  const DIAS_NOMBRES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  const executeSaveHorarios = async () => {
    if (!targetServicioId) return;

    try {
      const res = await fetchApi(`/servicios/${targetServicioId}/horarios`, {
        method: 'PUT',
        body: JSON.stringify({
          franjas: bloquesHorario,
          instructor_id: selectedInstructorId,
        }),
      });

      showToast(res.message || 'Horarios semanales e instructor actualizados exitosamente', 'success');
      setShowHorarioModal(false);
      setBloquesHorario([]);
      setSelectedInstructorId(null);
      setConfirmSinHorasState(null);
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al guardar los horarios', 'error');
    }
  };

  const handleSaveHorariosMasivo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetServicioId) return;

    // Detectar días visibles en la cuadrícula que no tienen ninguna hora seleccionada
    const diasEnCuadricula = DIAS_NOMBRES.slice(0, diasHorarioCount);
    const diasConHoras = new Set(
      bloquesHorario.map((b) => (b.dia || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim())
    );

    const diasSinHoras = diasEnCuadricula.filter((d) => {
      const norm = d.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      return !diasConHoras.has(norm);
    });

    if (diasSinHoras.length > 0) {
      // Mostrar modal reutilizable de confirmación informando al usuario
      setConfirmSinHorasState({
        isOpen: true,
        diasSinHoras,
        onConfirm: () => {
          executeSaveHorarios();
        },
      });
      return;
    }

    await executeSaveHorarios();
  };

  const handleOpenEdit = (s: Servicio) => {
    setEditingServicio(s);
    setServicioNombre(s.nombre);
    setServicioDesc(s.descripcion || '');
    setServicioCupo(String(s.cupo_maximo ?? 0));
    setShowServicioModal(true);
  };

  const handleToggleEstado = async (s: Servicio) => {
    const nuevoEstado = s.estado === false ? true : false;
    try {
      await fetchApi(`/servicios/${s.id}`, {
        method: 'PUT',
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      showToast(`Disciplina ${nuevoEstado ? 'activada' : 'inactivada'} con éxito`, 'success');
      setData((prev) => prev.map((item) => (item.id === s.id ? { ...item, estado: nuevoEstado } : item)));
    } catch (err: any) {
      showToast(err.message || 'Error al cambiar estado de la disciplina', 'error');
    }
  };

  const columns: Column<Servicio>[] = [
    {
      key: 'nombre',
      header: 'Disciplina',
      width: '230px',
      render: (s) => (
        <div className="servicio-table-title-cell">
          <div className="servicio-icon-circle-sm">
            <Dumbbell size={16} />
          </div>
          <div className="servicio-name-col">
            <strong className="servicio-name-text">{s.nombre}</strong>
            <span className="servicio-desc-text">{s.descripcion || 'Sin descripción'}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'planes',
      header: 'Planes de Membresía',
      render: (s) => (
        <div className="servicios-subitems-block">
          <div className="servicios-subitems-header">
            <span className="subitems-badge">
              <Layers size={11} />
              <span>{s.planes?.length || 0} Planes</span>
            </span>
            <button
              className="btn-add-table-mini"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenAddPlan(s.id);
              }}
              title="Añadir nuevo plan a esta disciplina"
            >
              <Plus size={12} />
              <span>Añadir</span>
            </button>
          </div>

          {s.planes && s.planes.length > 0 ? (
            <div className="servicios-chips-wrap">
              {s.planes.map((p) => (
                <div key={p.id} className="subitem-chip subitem-chip--plan">
                  <span className="chip-name">{p.tipo_plan}</span>
                  <span className="chip-price">${Number(p.precio).toFixed(2)}</span>
                  {Number(p.matricula || 0) > 0 && (
                    <span className="chip-matricula">+{Number(p.matricula).toFixed(2)} mat.</span>
                  )}
                  <button
                    className="chip-delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeletePlan(p.id);
                    }}
                    title="Eliminar este plan"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <span className="subitems-empty-text">Sin planes definidos</span>
          )}
        </div>
      ),
    },
    {
      key: 'cupo',
      header: 'Cupos',
      width: '120px',
      align: 'center',
      render: (s) => (
        <div className="servicios-cupo-badge-box">
          <div className="servicios-cupo-indicator">
            <Users size={14} className="cupo-icon" />
            <span className="cupo-number">{s.cupo_maximo ?? 0}</span>
          </div>
          <span className="cupo-label">alumnos / clase</span>
        </div>
      ),
    },
    {
      key: 'horarios',
      header: 'Horarios de Clase & Instructor',
      width: '240px',
      render: (s) => {
        const count = s.horarios?.length || 0;
        const instructorAsignado = s.horarios?.[0]?.instructor;
        const isDocenteInactivo = instructorAsignado && (instructorAsignado.estado === false || Boolean(instructorAsignado.fecha_cese));

        return (
          <div className="servicios-horario-summary-box">
            {count > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <span className="servicios-horario-count-text">
                  <strong>{count}</strong> franja{count === 1 ? '' : 's'} programada{count === 1 ? '' : 's'}
                </span>
                {instructorAsignado ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11px', color: isDocenteInactivo ? '#f87171' : '#60a5fa', display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <span>🥋</span>
                      <strong style={{ fontWeight: 600 }}>{instructorAsignado.nombre}</strong>
                    </span>
                    {isDocenteInactivo && (
                      <span
                        style={{
                          fontSize: '10px',
                          color: '#ef4444',
                          background: 'rgba(239, 68, 68, 0.12)',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          padding: '1px 5px',
                          borderRadius: '4px',
                          fontWeight: 700,
                        }}
                      >
                        ⚠️ Cese Docente
                      </span>
                    )}
                  </div>
                ) : (
                  <span
                    style={{
                      fontSize: '10px',
                      color: '#f59e0b',
                      background: 'rgba(245, 158, 11, 0.12)',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                      padding: '2px 5px',
                      borderRadius: '4px',
                      fontWeight: 700,
                      display: 'inline-block',
                      width: 'fit-content',
                    }}
                  >
                    ⚠️ Sin Docente Asignado
                  </span>
                )}
              </div>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#F59E0B',
                  background: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid rgba(245, 158, 11, 0.25)',
                  padding: '2px 7px',
                  borderRadius: '6px',
                }}
                title="Esta disciplina no tiene horarios de entrenamiento configurados. Por seguridad, no se mostrará en el Punto de Venta hasta asignar al menos un horario."
              >
                ⚠️ Sin horario (Oculto en POS)
              </span>
            )}
            <div>
              <button
                type="button"
                className="btn-horario-table-outline"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenEditHorarios(s);
                }}
                title={count > 0 ? "Configurar y editar las franjas horarias en el calendario" : "Asignar horario para habilitar esta disciplina en el Punto de Venta"}
              >
                <span>🗓️</span>
                <span>{count > 0 ? 'Ver / Editar Horario' : 'Asignar Horario'}</span>
              </button>
            </div>
          </div>
        );
      },
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '90px',
      render: (s) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Toggle
            checked={s.estado !== false}
            onChange={() => handleToggleEstado(s)}
            title={s.estado !== false ? 'Disciplina Activa' : 'Disciplina Inactiva'}
          />
        </div>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'right',
      width: '120px',
      render: (s) => (
        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
          <button
            className="btn-action-table"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenEdit(s);
            }}
            title="Editar disciplina"
          >
            <Edit2 size={15} />
          </button>
          <button
            className="btn-action-table btn-action-table--delete"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteServicio(s.id, s.nombre);
            }}
            title="Eliminar disciplina"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="servicios-page">
      {/* 1. Header Bar & KPI Counters */}
      <div className="servicios-header-bar">
        <StatsScrollContainer>
          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--primary">
              <Dumbbell size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Disciplinas</span>
              <span className="stat-pill-value">{totalDisciplinas}</span>
            </div>
          </div>

          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--cyan">
              <Layers size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Planes Activos</span>
              <span className="stat-pill-value">{totalPlanes}</span>
            </div>
          </div>

          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--amber">
              <Clock size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Clases Semanales</span>
              <span className="stat-pill-value">{totalHorarios}</span>
            </div>
          </div>
        </StatsScrollContainer>

        <div className="servicios-actions">
          <button
            className="btn-primary-action"
            onClick={() => {
              setEditingServicio(null);
              setServicioNombre('');
              setServicioDesc('');
              setServicioCupo('0');
              setShowServicioModal(true);
            }}
          >
            <Plus size={18} />
            <span>Nueva Disciplina</span>
          </button>
        </div>
      </div>

      {/* 2. Toolbar: Búsqueda y Filtro de Docentes */}
      <div className="page-toolbar-glass" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <div className="page-search-box" style={{ flex: 1 }}>
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar por disciplina, plan o descripción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="page-search-input"
          />
        </div>

        {/* Filtro Select Reutilizable de Docentes al lado derecho del buscador */}
        <div style={{ minWidth: '240px' }}>
          <select
            value={selectedDocenteFilter || ''}
            onChange={(e) => setSelectedDocenteFilter(e.target.value ? Number(e.target.value) : null)}
            className="enterprise-input"
            style={{ fontSize: '0.88rem', padding: '0.55rem 0.85rem' }}
          >
            <option value="">👤 Todos los Docentes de Dojo</option>
            {docentesConClases.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.nombre} {!doc.activo ? '⚠️ (Docente Cesado)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Botón Traspasar Alumnos */}
        <Button
          variant="secondary"
          onClick={() => {
            setTraspasoOrigenHorarioId(null);
            setShowTraspasoModal(true);
          }}
          title="Abrir panel de traspaso masivo de alumnos entre clases o instructores"
          style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <Users size={16} />
          <span>🔄 Traspasar Alumnos</span>
        </Button>
      </div>

      {/* 3. Vista Principal: Tabla Directa de Disciplinas, Planes y Horarios */}
      <div className="kardex-table-card animate-fade-in">
        <div className="catalogos-card-header mb-sm">
          <div className="catalogos-card-title-group">
            <div className="cargo-title-icon-box">
              <Dumbbell size={18} />
            </div>
            <h2 className="catalogos-card-title">Catálogo - Disciplinas y Servicios</h2>
          </div>
          {(totalDisciplinas > 0 || statusFilter !== 'all') && (
            <TableSegmentedFilters
              statusFilter={statusFilter}
              setStatusFilter={handleStatusFilterChange}
              tabStats={tabStats}
              hideAssigned
            />
          )}
        </div>

        {isLoading ? (
          <TableSpinnerLoader message="Cargando disciplinas y planes..." />
        ) : filteredServicios.length === 0 ? (
          <EmptyState
            icon={<Dumbbell size={36} />}
            title={debouncedSearchTerm ? 'No se encontraron resultados' : statusFilter !== 'all' ? 'No hay disciplinas con este filtro' : 'No hay disciplinas registradas'}
            description={
              debouncedSearchTerm
                ? `No se encontró información que coincida con "${debouncedSearchTerm}".`
                : statusFilter !== 'all'
                ? 'Intenta cambiar el filtro de estado para visualizar otros registros.'
                : 'Configura las disciplinas marciales (Krav Maga, BJJ, Kickboxing), sus planes de pago y los horarios de entrenamiento.'
            }
            action={
              debouncedSearchTerm || statusFilter !== 'all' ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                  }}
                >
                  Restablecer Filtros
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    setEditingServicio(null);
                    setServicioNombre('');
                    setServicioDesc('');
                    setShowServicioModal(true);
                  }}
                >
                  <Plus size={16} />
                  <span>Registrar Primera Disciplina</span>
                </Button>
              )
            }
          />
        ) : (
          <>
            <Table<Servicio>
              columns={columns}
              data={paginatedServicios}
              onRowClick={(s) => setSelectedServicioForDetail(s)}
              className="empleados-table"
            />
            <Pagination
              currentPage={currentPage}
              totalItems={filteredServicios.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setCurrentPage}
              itemLabel="disciplinas"
            />
          </>
        )}
      </div>

      {/* Modal Detalle de Disciplina (Lectura) */}
      {selectedServicioForDetail && (
        <DetailModal
          isOpen={Boolean(selectedServicioForDetail)}
          onClose={() => setSelectedServicioForDetail(null)}
          title="Detalle de Disciplina & Planes"
          icon={<Dumbbell size={20} />}
          avatarText={selectedServicioForDetail.nombre}
          heroTitle={selectedServicioForDetail.nombre.toUpperCase()}
          heroSubtitle="Catálogo de Servicios y Disciplinas Marciales"
          statusBadge={
            <span className="detail-status-pill detail-status-pill--active">
              Activo
            </span>
          }
          fields={[
            {
              label: 'Identificador (ID)',
              value: `#${selectedServicioForDetail.id}`,
              icon: <Dumbbell size={16} />,
              isMono: true,
            },
            {
              label: 'Planes Tarifarios',
              value: `${selectedServicioForDetail.planes?.length ?? 0} plan(es) configurado(s)`,
              icon: <DollarSign size={16} />,
              highlight: 'success',
            },
            {
              label: 'Cupo Máximo por Clase',
              value: `${selectedServicioForDetail.cupo_maximo ?? 0} alumno(s)`,
              icon: <Users size={16} />,
              highlight: 'warning',
            },
            {
              label: 'Horarios Semanales',
              value: `${selectedServicioForDetail.horarios?.length ?? 0} clase(s) programada(s)`,
              icon: <Clock size={16} />,
            },
            {
              label: 'Descripción del Servicio',
              value: selectedServicioForDetail.descripcion || <em className="text-dim">Sin descripción registrada</em>,
              icon: <Dumbbell size={16} />,
              fullWidth: true,
            },
          ]}
          extraContent={
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
              {/* Planes asociados */}
              <div>
                <span className="detail-card-label" style={{ marginBottom: '0.5rem' }}>
                  <DollarSign size={16} />
                  <span>Planes y Tarifas</span>
                </span>
                {selectedServicioForDetail.planes && selectedServicioForDetail.planes.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {selectedServicioForDetail.planes.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.55rem 0.85rem',
                          background: 'rgba(255,255,255,0.02)',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-md)',
                          fontSize: '0.85rem',
                        }}
                      >
                        <span style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>{p.tipo_plan}</span>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                          {p.matricula && Number(p.matricula) > 0 && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                              Matrícula: ${Number(p.matricula).toFixed(2)}
                            </span>
                          )}
                          <span style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
                            ${Number(p.precio).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span style={{ fontSize: '0.82rem', color: 'var(--color-text-dim)' }}>
                    No hay planes configurados aún para esta disciplina.
                  </span>
                )}
              </div>

              {/* Horarios asociados */}
              <div>
                <span className="detail-card-label" style={{ marginBottom: '0.5rem' }}>
                  <Clock size={16} />
                  <span>Horarios de Entrenamiento</span>
                </span>
                {selectedServicioForDetail.horarios && selectedServicioForDetail.horarios.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {selectedServicioForDetail.horarios.map((h) => (
                      <div
                        key={h.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.55rem 0.85rem',
                          background: 'rgba(255,255,255,0.02)',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-md)',
                          fontSize: '0.85rem',
                        }}
                      >
                        <div>
                          <span style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>{h.dias}</span>
                          <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginLeft: '0.5rem' }}>
                            ({h.hora_inicio} - {h.hora_fin})
                          </span>
                        </div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)' }}>
                          Cupo: {h.cupo_maximo} alumnos
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span style={{ fontSize: '0.82rem', color: 'var(--color-text-dim)' }}>
                    No hay horarios fijados aún para esta disciplina.
                  </span>
                )}
              </div>
            </div>
          }
        />
      )}

      {/* 4. Modal: Crear / Editar Disciplina */}
      <Modal
        isOpen={showServicioModal}
        onClose={() => setShowServicioModal(false)}
        title={editingServicio ? 'Editar Disciplina' : 'Nueva Disciplina / Servicio'}
        icon={<Dumbbell size={20} />}
        maxWidth="560px"
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowServicioModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="servicioForm">
              <span>{editingServicio ? 'Actualizar Disciplina' : 'Guardar Disciplina'}</span>
              <ArrowRight size={16} />
            </Button>
          </>
        }
      >
        <form id="servicioForm" onSubmit={handleSaveServicio} className="flex-col gap-xl">
          {/* Nombre de la Disciplina */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Nombre de la Disciplina: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><Dumbbell size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                placeholder="ej. Krav Maga Táctico, Boxeo, BJJ..."
                value={servicioNombre}
                onChange={(e) => setServicioNombre(formatNombreInput(e.target.value))}
                required
                minLength={3}
                maxLength={40}
                autoFocus
              />
            </div>
            <FieldHint variant="inline">
              Nombre oficial de la disciplina marcial o servicio de combate (de 3 a 40 caracteres, solo letras).
            </FieldHint>
          </div>

           {/* Cupo Máximo de Alumnos por Clase (Campo 3) */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Cupo Máximo de Alumnos por Clase: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><Users size={18} /></div>
              <input
                type="text"
                inputMode="numeric"
                className="enterprise-input input-with-icon"
                placeholder="0"
                value={servicioCupo}
                onChange={(e) => {
                  const clean = e.target.value.replace(/\D/g, '');
                  if (clean === '') {
                    setServicioCupo('');
                    return;
                  }
                  const num = Number(clean);
                  if (num <= 200) {
                    setServicioCupo(String(num));
                  } else {
                    setServicioCupo('200');
                  }
                }}
                required
              />
            </div>
            <FieldHint variant="inline">
              Aforo general de alumnos por clase (entero entre 0 y 200 alumnos como protección máxima).
            </FieldHint>
          </div>

          {/* Descripción */}
          <div className="flex-col gap-sm">
            <Textarea
              label="Descripción"
              optional={true}
              icon={<AlignLeft size={18} />}
              value={servicioDesc}
              onChange={(e) => setServicioDesc(formatDescripcionInput(e.target.value, 150))}
              placeholder="ej. Entrenamiento enfocado en defensa personal y acondicionamiento..."
              rows={3}
              maxLength={150}
              showCount={true}
            />
            <FieldHint variant="inline">
              Información de referencia sobre la disciplina, objetivos o enfoque (opcional, máx 150 caracteres).
            </FieldHint>
          </div>
        </form>
      </Modal>

      {/* 5. Modal: Agregar Plan de Precios */}
      <Modal
        isOpen={showPlanModal}
        onClose={() => setShowPlanModal(false)}
        title="Añadir Plan de Membresía"
        icon={<Layers size={20} />}
        maxWidth="560px"
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowPlanModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="planForm">
              <span>Guardar Plan</span>
            </Button>
          </>
        }
      >
        <form id="planForm" onSubmit={handleAddPlan} className="flex-col gap-xl">
          {/* Tipo de Plan con EnterpriseSelect */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Tipo de Plan: <span className="text-error">*</span>
            </label>
            <EnterpriseSelect
              options={[
                { value: 'MENSUAL', label: 'Plan Mensual', subtitle: 'Cobro recurrente cada 30 días' },
                { value: 'BIMESTRAL', label: 'Plan Bimestral', subtitle: 'Suscripción por 2 meses' },
                { value: 'TRIMESTRAL', label: 'Plan Trimestral', subtitle: 'Suscripción por 3 meses' },
                { value: 'SEMESTRAL', label: 'Plan Semestral', subtitle: 'Suscripción por 6 meses' },
                { value: 'ANUAL', label: 'Plan Anual', subtitle: 'Suscripción completa por 1 año' },
                { value: 'CLASE_INDIVIDUAL', label: 'Clase Individual (1 a 1)', subtitle: 'Sesión personalizada directa y única con el instructor' },
                { value: 'CLASE_POR_HORA', label: 'Clase por Hora (Grupal)', subtitle: 'Pase por hora de clase para múltiples alumnos' },
              ]}
              value={planTipo}
              onChange={(val) => {
                const tipo = String(val);
                setPlanTipo(tipo);
                if (tipo === 'CLASE_INDIVIDUAL' || tipo === 'CLASE_POR_HORA') {
                  setPlanMatricula('0');
                  setPlanKit('');
                }
              }}
              placeholder="Seleccionar tipo de plan..."
              searchPlaceholder="Buscar tipo de plan..."
              defaultIcon={<Layers size={18} />}
            />
            <FieldHint variant="inline">
              Periodicidad de suscripción y cálculo automático de vigencia en POS.
            </FieldHint>
          </div>

          <div className="grid-2-cols gap-xl">
            {/* Precio */}
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Precio ($ USD): <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><DollarSign size={18} /></div>
                <input
                  type="text"
                  inputMode="decimal"
                  className="enterprise-input input-with-icon"
                  placeholder="0.00"
                  value={planPrecio}
                  onChange={(e) => {
                    let v = e.target.value.replace(/[^0-9.]/g, '');
                    const parts = v.split('.');
                    if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
                    if (parts[1] && parts[1].length > 2) v = parts[0] + '.' + parts[1].substring(0, 2);
                    setPlanPrecio(v);
                  }}
                  required
                />
              </div>
              <FieldHint variant="inline">
                Valor monetario mensual o por hora de clase.
              </FieldHint>
            </div>

            {/* Matrícula (solo aplica a membresías periódicas, no a clases por hora) */}
            {planTipo !== 'CLASE_INDIVIDUAL' && planTipo !== 'CLASE_POR_HORA' ? (
              <div className="flex-col gap-sm">
                <label className="fs-xl fw-700">
                  Matrícula ($): <span className="text-error">*</span>
                </label>
                <div className="input-icon-wrapper">
                  <div className="input-icon"><DollarSign size={18} /></div>
                  <input
                    type="text"
                    inputMode="decimal"
                    className="enterprise-input input-with-icon"
                    placeholder="0.00 (0 si no aplica)"
                    value={planMatricula}
                    onChange={(e) => {
                      let v = e.target.value.replace(/[^0-9.]/g, '');
                      const parts = v.split('.');
                      if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
                      if (parts[1] && parts[1].length > 2) v = parts[0] + '.' + parts[1].substring(0, 2);
                      setPlanMatricula(v);
                    }}
                    required
                  />
                </div>
                <FieldHint variant="inline">
                  Inscripción inicial (0 si no aplica).
                </FieldHint>
              </div>
            ) : (
              <div className="flex-col gap-sm justify-center">
                <span className="fs-sm text-muted">
                  ℹ️ Las clases por hora no requieren cobro de matrícula.
                </span>
              </div>
            )}
          </div>

          {/* Kit / Ropa incluida con la matrícula si aplica */}
          {planTipo !== 'CLASE_INDIVIDUAL' && planTipo !== 'CLASE_POR_HORA' && Number(planMatricula) > 0 && (
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Kit / Ropa Incluida con la Matrícula:
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><Sparkles size={18} /></div>
                <input
                  type="text"
                  className="enterprise-input input-with-icon"
                  placeholder="ej. Camiseta Oficial Kapap, Pantalón táctico, etc."
                  value={planKit}
                  onChange={(e) => setPlanKit(e.target.value)}
                  maxLength={100}
                />
              </div>
              <FieldHint variant="inline">
                Indumentaria o accesorios que se entregan al alumno al momento de cancelar su matrícula.
              </FieldHint>
            </div>
          )}
        </form>
      </Modal>

      {/* 6. Modal: Configurar Horarios de Clase con Calendario Dinámico Adaptativo */}
      <Modal
        isOpen={showHorarioModal}
        onClose={() => setShowHorarioModal(false)}
        title={horarioModalTitle}
        icon={<Clock size={20} />}
        maxWidth={horarioModalMaxWidth}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowHorarioModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="horarioForm">
              <span>Guardar {bloquesHorario.length > 0 ? `(${bloquesHorario.length}) Horario(s)` : 'Horarios'}</span>
            </Button>
          </>
        }
      >
        <form id="horarioForm" onSubmit={handleSaveHorariosMasivo} className="flex-col gap-lg">
          {/* Selector de Instructor / Personal responsable de impartir la clase */}
          <div className="instructor-selector-card">
            <div className="instructor-selector-header">
              <div className="instructor-selector-title">
                <Users size={16} style={{ color: 'var(--color-primary)' }} />
                <span>Instructor / Personal Asignado</span>
              </div>
              {selectedInstructor && selectedInstructor.horarios && selectedInstructor.horarios.length > 0 && (
                <span className="horario-instructor-jornada-badge">
                  {selectedInstructor.horarios.length} día(s) laborales registrados
                </span>
              )}
            </div>

            <div style={{ maxWidth: '420px' }}>
              <EnterpriseSelect
                placeholder="Seleccionar Instructor..."
                value={selectedInstructorId ? String(selectedInstructorId) : ''}
                onChange={(val) => {
                  setSelectedInstructorId(val ? Number(val) : null);
                }}
                options={
                  selectedInstructorId
                    ? instructores.map((emp) => ({
                        value: String(emp.id),
                        label: `${emp.nombre}${emp.cargo ? ` (${emp.cargo})` : ''}`,
                      }))
                    : [
                        { value: '', label: '— Sin instructor asignado —' },
                        ...instructoresHabilitados.map((emp) => ({
                          value: String(emp.id),
                          label: `${emp.nombre}${emp.cargo ? ` (${emp.cargo})` : ''}`,
                        })),
                      ]
                }
              />
            </div>

            {selectedInstructor && (
              <div className="instructor-shift-summary-pill">
                <span>
                  💡 <strong>Jornada Laboral de {selectedInstructor.nombre}:</strong>{' '}
                  {selectedInstructor.horarios && selectedInstructor.horarios.length > 0
                    ? selectedInstructor.horarios
                        .map((h) => {
                          const dName = DIAS_NOMBRES[h.dia_semana - 1] || `Día ${h.dia_semana}`;
                          return `${dName} (${h.hora_entrada} - ${h.hora_salida})`;
                        })
                        .join(', ')
                    : 'Sin horarios laborales configurados en su ficha de RRHH.'}
                </span>
              </div>
            )}
          </div>

          {/* Calendario Dinámico Interactivo con Respaldo de Disponibilidad del Instructor */}
          <ClaseHorarioConfigurator
            value={bloquesHorario}
            onChange={setBloquesHorario}
            onDiasCountChange={setDiasHorarioCount}
            instructor={selectedInstructor}
          />
        </form>
      </Modal>

      {/* 7. Modal Reutilizable de Confirmación: Días añadidos sin horas seleccionadas */}
      <ConfirmDialog
        isOpen={Boolean(confirmSinHorasState?.isOpen)}
        onClose={() => setConfirmSinHorasState(null)}
        onConfirm={async () => {
          if (confirmSinHorasState?.onConfirm) {
            confirmSinHorasState.onConfirm();
          }
        }}
        title="Días sin horas seleccionadas"
        variant="primary"
        confirmText="Guardar"
        cancelText="Seleccionar"
        message={
          confirmSinHorasState ? (() => {
            const diasEstablecidosNombres = ['Lunes', 'Martes', 'Miércoles', 'Jueves'];
            const estSinHoras = confirmSinHorasState.diasSinHoras.filter((d) => diasEstablecidosNombres.includes(d));
            const extraSinHoras = confirmSinHorasState.diasSinHoras.filter((d) => !diasEstablecidosNombres.includes(d));

            return (
              <div style={{ textAlign: 'left', lineHeight: 1.6, fontSize: '0.92rem' }}>
                {estSinHoras.length > 0 && (
                  <p style={{ margin: '0 0 0.75rem 0', color: 'var(--color-text-main)' }}>
                    Los días establecidos de clases:{' '}
                    <strong style={{ color: 'var(--color-primary)' }}>
                      {estSinHoras.join(' - ')}
                    </strong>
                    , no se visualizarán en el calendario de clases del POS, por el motivo de no haber seleccionado horas de Clases.
                  </p>
                )}

                {extraSinHoras.length > 0 && (
                  <p style={{ margin: '0 0 0.75rem 0', color: 'var(--color-text-muted)' }}>
                    {extraSinHoras.length === 1 ? 'El día añadido' : 'Los días añadidos'}:{' '}
                    <strong style={{ color: 'var(--color-warning)' }}>
                      {extraSinHoras.join(' - ')}
                    </strong>
                    , no se {extraSinHoras.length === 1 ? 'mostrará' : 'mostrarán'} en el horario al no registrar horas.
                  </p>
                )}

                <p style={{ margin: 0, fontWeight: 600, color: 'var(--color-text-main)' }}>
                  ¿Desea guardar sin esos días, o prefiere seleccionar horas?
                </p>
              </div>
            );
          })() : null
        }
      />

      {/* 8. Modal de Traspaso Inteligente de Alumnos entre Clases */}
      {showTraspasoModal && (
        <TraspasoAlumnosModal
          isOpen={showTraspasoModal}
          onClose={() => {
            setShowTraspasoModal(false);
            setTraspasoOrigenHorarioId(null);
          }}
          onSuccess={() => {
            setShowTraspasoModal(false);
            setTraspasoOrigenHorarioId(null);
            loadData();
          }}
          servicios={data}
          initialHorarioOrigenId={traspasoOrigenHorarioId}
        />
      )}
    </div>
  );
};
