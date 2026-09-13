import React, { useEffect, useState, useMemo } from 'react';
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
  Info,
} from 'lucide-react';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { DetailModal } from '../components/DetailModal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { Table, type Column } from '../components/Table';
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import { Toggle } from '../components/Toggle';
import { Textarea } from '../components/Textarea';
import { FieldHint } from '../components/FieldHint';
import { EnterpriseSelect } from '../components/EnterpriseSelect';
import { ClaseHorarioConfigurator, type BloqueHorarioClase } from '../components/ClaseHorarioConfigurator';
import { formatNombreInput, formatDescripcionInput } from '../utils/formatters';
import { validateNombreCompleto, validateDescripcionTextarea } from '../utils/validators';
import { AlignLeft } from 'lucide-react';
import './styles/Servicios.css';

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
  dias: string;
  hora_inicio: string;
  hora_fin: string;
  cupo_maximo: number;
  estado?: boolean;
}

interface Servicio {
  id: number;
  nombre: string;
  descripcion?: string | null;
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
  const [selectedServicioForDetail, setSelectedServicioForDetail] = useState<Servicio | null>(null);

  const [showPlanModal, setShowPlanModal] = useState(false);
  const [targetServicioId, setTargetServicioId] = useState<number | null>(null);
  const [planTipo, setPlanTipo] = useState('MENSUAL');
  const [planPrecio, setPlanPrecio] = useState('');
  const [planMatricula, setPlanMatricula] = useState('');

  const [showHorarioModal, setShowHorarioModal] = useState(false);
  const [bloquesHorario, setBloquesHorario] = useState<BloqueHorarioClase[]>([]);
  const [horarioCupo, setHorarioCupo] = useState('');
  const [diasHorarioCount, setDiasHorarioCount] = useState<number>(4);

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

  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // 1. Cargar servicios del backend
  const loadData = async () => {
    setIsLoading(true);
    try {
      const response = await fetchApi('/servicios');
      setData(response.data || []);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 2. Métricas Resumen
  const totalDisciplinas = data.length;
  const totalPlanes = useMemo(() => data.reduce((acc, s) => acc + (s.planes?.length || 0), 0), [data]);
  const totalHorarios = useMemo(() => data.reduce((acc, s) => acc + (s.horarios?.length || 0), 0), [data]);

  // 3. Filtrar servicios
  const filteredServicios = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase().trim();
    if (!term) return data;
    return data.filter(
      (s) =>
        s.nombre.toLowerCase().includes(term) ||
        (s.descripcion && s.descripcion.toLowerCase().includes(term)) ||
        s.planes.some((p) => p.tipo_plan.toLowerCase().includes(term))
    );
  }, [data, debouncedSearchTerm]);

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

    try {
      if (editingServicio) {
        await fetchApi(`/servicios/${editingServicio.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            nombre: servicioNombre.trim(),
            descripcion: servicioDesc.trim() || undefined,
          }),
        });
        showToast('Disciplina actualizada correctamente', 'success');
      } else {
        await fetchApi('/servicios', {
          method: 'POST',
          body: JSON.stringify({
            nombre: servicioNombre.trim(),
            descripcion: servicioDesc.trim() || undefined,
          }),
        });
        showToast('Disciplina registrada exitosamente', 'success');
      }

      setShowServicioModal(false);
      setEditingServicio(null);
      setServicioNombre('');
      setServicioDesc('');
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
  const handleAddPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetServicioId) return;

    const numPrecio = parseFloat(planPrecio);
    if (planPrecio.trim() === '' || isNaN(numPrecio) || numPrecio < 0) {
      showToast('Ingresa un precio válido mayor o igual a $0.00', 'warning');
      return;
    }

    const numMatricula = parseFloat(planMatricula);
    if (planMatricula.trim() === '' || isNaN(numMatricula) || numMatricula < 0) {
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
        }),
      });
      showToast('Plan de precio añadido', 'success');
      setShowPlanModal(false);
      setPlanPrecio('');
      setPlanMatricula('');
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

  // 6. Gestión de Horarios
  const handleAddHorario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetServicioId) return;

    if (bloquesHorario.length === 0) {
      showToast('Selecciona al menos una franja horaria en el calendario', 'warning');
      return;
    }

    if (!horarioCupo || isNaN(Number(horarioCupo)) || Number(horarioCupo) <= 0) {
      showToast('Ingresa un cupo máximo de alumnos válido (mayor a 0)', 'warning');
      return;
    }

    try {
      const res = await fetchApi(`/servicios/${targetServicioId}/horarios`, {
        method: 'POST',
        body: JSON.stringify({
          franjas: bloquesHorario,
          cupo_maximo: Number(horarioCupo),
        }),
      });

      showToast(res.message || `${bloquesHorario.length} clase(s) asignada(s) correctamente`, 'success');
      setShowHorarioModal(false);
      setBloquesHorario([]);
      setHorarioCupo('');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteHorario = async (horarioId: number) => {
    if (!window.confirm('¿Eliminar este horario?')) return;
    try {
      await fetchApi(`/servicios/horarios/${horarioId}`, { method: 'DELETE' });
      showToast('Horario eliminado', 'info');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleOpenEdit = (s: Servicio) => {
    setEditingServicio(s);
    setServicioNombre(s.nombre);
    setServicioDesc(s.descripcion || '');
    setShowServicioModal(true);
  };

  const handleOpenAddPlan = (servicioId: number) => {
    setTargetServicioId(servicioId);
    setPlanTipo('MENSUAL');
    setPlanPrecio('');
    setPlanMatricula('');
    setShowPlanModal(true);
  };

  const handleOpenAddHorario = (servicioId: number) => {
    setTargetServicioId(servicioId);
    setBloquesHorario([]);
    setHorarioCupo('');
    setDiasHorarioCount(4);
    setShowHorarioModal(true);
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
      key: 'id',
      header: 'ID',
      width: '70px',
      render: (s) => <span className="servicios-table-td--id">#{s.id}</span>,
    },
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
      key: 'horarios',
      header: 'Horarios y Cupos',
      render: (s) => (
        <div className="servicios-subitems-block">
          <div className="servicios-subitems-header">
            <span className="subitems-badge">
              <Clock size={11} />
              <span>{s.horarios?.length || 0} Horarios</span>
            </span>
            <button
              className="btn-add-table-mini"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenAddHorario(s.id);
              }}
              title="Asignar horario y cupo"
            >
              <Plus size={12} />
              <span>Asignar</span>
            </button>
          </div>

          {s.horarios && s.horarios.length > 0 ? (
            <div className="servicios-chips-wrap">
              {s.horarios.map((h) => (
                <div key={h.id} className="subitem-chip subitem-chip--schedule">
                  <span className="chip-days">{h.dias}</span>
                  <span className="chip-time">
                    {h.hora_inicio} - {h.hora_fin}
                  </span>
                  <span className="chip-capacity">{h.cupo_maximo} cupos</span>
                  <button
                    className="chip-delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteHorario(h.id);
                    }}
                    title="Eliminar este horario"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <span className="subitems-empty-text">Sin horarios definidos</span>
          )}
        </div>
      ),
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
              setShowServicioModal(true);
            }}
          >
            <Plus size={18} />
            <span>Nueva Disciplina</span>
          </button>
        </div>
      </div>

      {/* 2. Toolbar: Búsqueda */}
      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar por disciplina, plan o descripción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="page-search-input"
          />
        </div>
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
          {(totalDisciplinas > 0 || Boolean(debouncedSearchTerm)) && (
            <div className="table-filter-btn table-filter-btn--active" style={{ cursor: 'default' }}>
              <Layers size={14} />
              <span>Total</span>
              <span className="table-filter-badge">{filteredServicios.length}</span>
            </div>
          )}
        </div>

        {isLoading ? (
          <TableSpinnerLoader message="Cargando disciplinas y planes..." />
        ) : filteredServicios.length === 0 ? (
          <EmptyState
            icon={<Dumbbell size={36} />}
            title={debouncedSearchTerm ? 'No se encontraron resultados' : 'No hay disciplinas registradas'}
            description={
              debouncedSearchTerm
                ? `No se encontró información que coincida con "${debouncedSearchTerm}".`
                : 'Configura las disciplinas marciales (Krav Maga, BJJ, Kickboxing), sus planes de pago y los horarios de entrenamiento.'
            }
            action={
              debouncedSearchTerm ? (
                <Button variant="secondary" onClick={() => setSearchTerm('')}>
                  Limpiar Filtro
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
          <Table<Servicio>
            columns={columns}
            data={filteredServicios}
            onRowClick={(s) => setSelectedServicioForDetail(s)}
            className="empleados-table"
          />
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
                { value: 'CLASE_SUELTA', label: 'Clase Individual / Suelta', subtitle: 'Pase por sesión única de entrenamiento' },
              ]}
              value={planTipo}
              onChange={(val) => setPlanTipo(String(val))}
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
                Valor monetario mensual o por ciclo.
              </FieldHint>
            </div>

            {/* Matrícula */}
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
          </div>
        </form>
      </Modal>

      {/* 6. Modal: Asignar Horario de Clase con Calendario Dinámico Adaptativo */}
      <Modal
        isOpen={showHorarioModal}
        onClose={() => setShowHorarioModal(false)}
        title="Asignar Horario de Clase"
        icon={<Clock size={20} />}
        maxWidth={horarioModalMaxWidth}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowHorarioModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="horarioForm">
              <span>Asignar {bloquesHorario.length > 0 ? `(${bloquesHorario.length}) Horario(s)` : 'Horario'}</span>
            </Button>
          </>
        }
      >
        <form id="horarioForm" onSubmit={handleAddHorario} className="flex-col gap-lg">
          {/* Fila superior: Cupo Máximo estilizado con icono naranja, validación de dígitos y texto de información con icon info */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'rgba(255, 255, 255, 0.025)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-xl)',
              padding: '1rem 1.25rem',
              gap: '1.25rem',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1, minWidth: '280px' }}>
              <label className="fs-md fw-700" style={{ color: 'var(--color-text-main)' }}>
                Cupo Máximo de Alumnos por Clase: <span style={{ color: 'var(--color-primary)' }}>*</span>
              </label>
              <FieldHint variant="inline" icon={<Info size={15} />}>
                Capacidad máxima permitida para reservar o entrenar en cada franja seleccionada.
              </FieldHint>
            </div>

            <div style={{ width: '180px', flexShrink: 0 }}>
              <div className="input-icon-wrapper">
                <div className="input-icon">
                  <Users size={18} />
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  className="enterprise-input input-with-icon"
                  placeholder="Ej. 15"
                  value={horarioCupo}
                  onChange={(e) => {
                    const cleanDigits = e.target.value.replace(/\D/g, '').slice(0, 3);
                    setHorarioCupo(cleanDigits);
                  }}
                  required
                  style={{ fontWeight: 700, fontSize: '0.95rem' }}
                />
              </div>
            </div>
          </div>

          {/* Calendario Dinámico Interactivo (Por defecto Lunes a Jueves, expansión a Viernes, Sábado y Domingo) */}
          <ClaseHorarioConfigurator
            value={bloquesHorario}
            onChange={setBloquesHorario}
            onDiasCountChange={setDiasHorarioCount}
          />
        </form>
      </Modal>
    </div>
  );
};
