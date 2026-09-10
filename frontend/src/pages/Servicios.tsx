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
} from 'lucide-react';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import './styles/Servicios.css';

interface Plan {
  id: number;
  servicio_id: number;
  tipo_plan: string;
  precio: number | string;
  matricula?: number | string | null;
}

interface Horario {
  id: number;
  servicio_id: number;
  dias: string;
  hora_inicio: string;
  hora_fin: string;
  cupo_maximo: number;
}

interface Servicio {
  id: number;
  nombre: string;
  descripcion?: string | null;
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

  const [showPlanModal, setShowPlanModal] = useState(false);
  const [targetServicioId, setTargetServicioId] = useState<number | null>(null);
  const [planTipo, setPlanTipo] = useState('MENSUAL');
  const [planPrecio, setPlanPrecio] = useState('45.00');
  const [planMatricula, setPlanMatricula] = useState('15.00');

  const [showHorarioModal, setShowHorarioModal] = useState(false);
  const [horarioDias, setHorarioDias] = useState('Lunes, Miércoles, Viernes');
  const [horarioInicio, setHorarioInicio] = useState('18:00');
  const [horarioFin, setHorarioFin] = useState('19:30');
  const [horarioCupo, setHorarioCupo] = useState('20');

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
    const term = searchTerm.toLowerCase().trim();
    if (!term) return data;
    return data.filter(
      (s) =>
        s.nombre.toLowerCase().includes(term) ||
        (s.descripcion && s.descripcion.toLowerCase().includes(term)) ||
        s.planes.some((p) => p.tipo_plan.toLowerCase().includes(term))
    );
  }, [data, searchTerm]);

  // 4. Crear / Editar Servicio
  const handleSaveServicio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!servicioNombre.trim()) {
      showToast('Ingresa el nombre de la disciplina', 'warning');
      return;
    }

    try {
      if (editingServicio) {
        await fetchApi(`/servicios/${editingServicio.id}`, {
          method: 'PUT',
          body: JSON.stringify({ nombre: servicioNombre.trim(), descripcion: servicioDesc.trim() }),
        });
        showToast('Disciplina actualizada correctamente', 'success');
      } else {
        const nuevo = await fetchApi('/servicios', {
          method: 'POST',
          body: JSON.stringify({ nombre: servicioNombre.trim(), descripcion: servicioDesc.trim() }),
        });

        // Opcional: pre-crear un plan mensual por defecto
        if (nuevo.data?.id) {
          await fetchApi(`/servicios/${nuevo.data.id}/planes`, {
            method: 'POST',
            body: JSON.stringify({ tipo_plan: 'MENSUAL', precio: 45.0, matricula: 15.0 }),
          }).catch(() => {});
        }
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

    try {
      await fetchApi(`/servicios/${targetServicioId}/planes`, {
        method: 'POST',
        body: JSON.stringify({
          tipo_plan: planTipo,
          precio: Number(planPrecio),
          matricula: planMatricula ? Number(planMatricula) : 0,
        }),
      });
      showToast('Plan de precio añadido', 'success');
      setShowPlanModal(false);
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

    try {
      await fetchApi(`/servicios/${targetServicioId}/horarios`, {
        method: 'POST',
        body: JSON.stringify({
          dias: horarioDias,
          hora_inicio: horarioInicio,
          hora_fin: horarioFin,
          cupo_maximo: Number(horarioCupo),
        }),
      });
      showToast('Horario y cupo asignado', 'success');
      setShowHorarioModal(false);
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
      {isLoading ? (
        <div className="kardex-table-card animate-fade-in servicios-loading-box">
          <span className="loader" />
        </div>
      ) : filteredServicios.length === 0 ? (
        <EmptyState
          icon={<Dumbbell size={36} />}
          title={searchTerm ? 'No se encontraron resultados' : 'No hay disciplinas registradas'}
          description={
            searchTerm
              ? `No se encontró información que coincida con "${searchTerm}".`
              : 'Configura las disciplinas marciales (Krav Maga, BJJ, Kickboxing), sus planes de pago y los horarios de entrenamiento.'
          }
          action={
            searchTerm ? (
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
        <div className="kardex-table-card">
          <div className="servicios-table-container">
            <table className="servicios-table">
              <thead>
                <tr className="servicios-table-header-row">
                  <th className="servicios-table-th" style={{ width: '60px' }}>ID</th>
                  <th className="servicios-table-th" style={{ width: '220px' }}>Disciplina</th>
                  <th className="servicios-table-th">Planes de Membresía</th>
                  <th className="servicios-table-th">Horarios y Cupos</th>
                  <th className="servicios-table-th--right" style={{ width: '130px' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredServicios.map((s) => (
                  <tr key={s.id} className="servicios-table-row">
                    <td className="servicios-table-td--id">#{s.id}</td>
                    <td className="servicios-table-td--main">
                      <div className="servicio-table-title-cell">
                        <div className="servicio-icon-circle-sm">
                          <Dumbbell size={16} />
                        </div>
                        <div className="servicio-name-col">
                          <strong className="servicio-name-text">{s.nombre}</strong>
                          <span className="servicio-desc-text">
                            {s.descripcion || 'Sin descripción'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Planes */}
                    <td className="servicios-table-td">
                      <div className="servicios-subitems-block">
                        <div className="servicios-subitems-header">
                          <span className="subitems-badge">
                            <Layers size={11} />
                            <span>{s.planes?.length || 0} Planes</span>
                          </span>
                          <button
                            className="btn-add-table-mini"
                            onClick={() => {
                              setTargetServicioId(s.id);
                              setShowPlanModal(true);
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
                                  onClick={() => handleDeletePlan(p.id)}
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
                    </td>

                    {/* Horarios */}
                    <td className="servicios-table-td">
                      <div className="servicios-subitems-block">
                        <div className="servicios-subitems-header">
                          <span className="subitems-badge">
                            <Clock size={11} />
                            <span>{s.horarios?.length || 0} Horarios</span>
                          </span>
                          <button
                            className="btn-add-table-mini"
                            onClick={() => {
                              setTargetServicioId(s.id);
                              setShowHorarioModal(true);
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
                                <span className="chip-time">{h.hora_inicio} - {h.hora_fin}</span>
                                <span className="chip-capacity">{h.cupo_maximo} cupos</span>
                                <button
                                  className="chip-delete-btn"
                                  onClick={() => handleDeleteHorario(h.id)}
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
                    </td>

                    {/* Acciones principales */}
                    <td className="servicios-table-td--actions">
                      <button
                        className="btn-action-table"
                        onClick={() => {
                          setEditingServicio(s);
                          setServicioNombre(s.nombre);
                          setServicioDesc(s.descripcion || '');
                          setShowServicioModal(true);
                        }}
                        title="Editar disciplina"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        className="btn-action-table btn-action-table--delete"
                        onClick={() => handleDeleteServicio(s.id, s.nombre)}
                        title="Eliminar disciplina"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Modal: Crear / Editar Disciplina */}
      <Modal
        isOpen={showServicioModal}
        onClose={() => setShowServicioModal(false)}
        title={editingServicio ? 'Editar Disciplina' : 'Nueva Disciplina / Servicio'}
        icon={<Dumbbell size={20} />}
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
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Nombre de la Disciplina:</label>
            <input
              type="text"
              className="enterprise-input"
              placeholder="ej. Krav Maga Táctico, Boxeo, BJJ..."
              value={servicioNombre}
              onChange={(e) => setServicioNombre(e.target.value)}
              required
            />
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Descripción / Enfoque:</label>
            <textarea
              className="enterprise-input"
              rows={3}
              placeholder="ej. Entrenamiento enfocado en defensa personal y acondicionamiento..."
              value={servicioDesc}
              onChange={(e) => setServicioDesc(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* 5. Modal: Agregar Plan de Precios */}
      <Modal
        isOpen={showPlanModal}
        onClose={() => setShowPlanModal(false)}
        title="Añadir Plan de Membresía"
        icon={<Layers size={20} />}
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
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Tipo de Plan:</label>
            <select
              className="enterprise-input"
              value={planTipo}
              onChange={(e) => setPlanTipo(e.target.value)}
            >
              <option value="MENSUAL">Plan Mensual</option>
              <option value="BIMESTRAL">Plan Bimestral</option>
              <option value="TRIMESTRAL">Plan Trimestral</option>
              <option value="SEMESTRAL">Plan Semestral</option>
              <option value="ANUAL">Plan Anual</option>
              <option value="CLASE_SUELTA">Clase Individual / Suelta</option>
            </select>
          </div>
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Precio ($ USD):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input"
                value={planPrecio}
                onChange={(e) => setPlanPrecio(e.target.value)}
                required
              />
            </div>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Matrícula ($):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input"
                value={planMatricula}
                onChange={(e) => setPlanMatricula(e.target.value)}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* 6. Modal: Asignar Horario */}
      <Modal
        isOpen={showHorarioModal}
        onClose={() => setShowHorarioModal(false)}
        title="Asignar Horario de Clase"
        icon={<Clock size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowHorarioModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="horarioForm">
              <span>Asignar Horario</span>
            </Button>
          </>
        }
      >
        <form id="horarioForm" onSubmit={handleAddHorario} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Días de Entrenamiento:</label>
            <input
              type="text"
              className="enterprise-input"
              placeholder="ej. Lunes, Miércoles, Viernes o Martes y Jueves"
              value={horarioDias}
              onChange={(e) => setHorarioDias(e.target.value)}
              required
            />
          </div>
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Hora Inicio:</label>
              <input
                type="time"
                className="enterprise-input"
                value={horarioInicio}
                onChange={(e) => setHorarioInicio(e.target.value)}
                required
              />
            </div>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Hora Fin:</label>
              <input
                type="time"
                className="enterprise-input"
                value={horarioFin}
                onChange={(e) => setHorarioFin(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Cupo Máximo de Alumnos:</label>
            <input
              type="number"
              min="1"
              className="enterprise-input"
              value={horarioCupo}
              onChange={(e) => setHorarioCupo(e.target.value)}
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
