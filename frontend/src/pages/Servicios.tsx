import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Dumbbell,
  Plus,
  Calendar,
  Layers,
  Clock,
  Trash2,
  Edit2,
  DollarSign,
  Users,
  Search,
  CheckCircle2,
  X,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  Flame,
  Swords,
  Shield,
  LayoutGrid,
} from 'lucide-react';
import { Button } from '../components/Button';
import './Servicios.css';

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
  const [activeView, setActiveView] = useState<'CARDS' | 'CALENDAR'>('CARDS');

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

  // 7. Generar Disciplinas de Demostración si la BD está vacía
  const handleSeedDemoData = async () => {
    setIsLoading(true);
    try {
      // 1. Krav Maga Táctico
      const s1 = await fetchApi('/servicios', {
        method: 'POST',
        body: JSON.stringify({
          nombre: 'Krav Maga Táctico',
          descripcion: 'Defensa personal israelí para situaciones reales y combate urbano.',
        }),
      });
      if (s1.data?.id) {
        await fetchApi(`/servicios/${s1.data.id}/planes`, {
          method: 'POST',
          body: JSON.stringify({ tipo_plan: 'MENSUAL', precio: 50.0, matricula: 20.0 }),
        });
        await fetchApi(`/servicios/${s1.data.id}/planes`, {
          method: 'POST',
          body: JSON.stringify({ tipo_plan: 'TRIMESTRAL', precio: 135.0, matricula: 0.0 }),
        });
        await fetchApi(`/servicios/${s1.data.id}/horarios`, {
          method: 'POST',
          body: JSON.stringify({ dias: 'Lunes, Miércoles, Viernes', hora_inicio: '18:00', hora_fin: '19:30', cupo_maximo: 25 }),
        });
      }

      // 2. Brazilian Jiu-Jitsu (BJJ)
      const s2 = await fetchApi('/servicios', {
        method: 'POST',
        body: JSON.stringify({
          nombre: 'Brazilian Jiu-Jitsu (BJJ)',
          descripcion: 'Lucha en suelo, sumisiones, palancas y control posicional.',
        }),
      });
      if (s2.data?.id) {
        await fetchApi(`/servicios/${s2.data.id}/planes`, {
          method: 'POST',
          body: JSON.stringify({ tipo_plan: 'MENSUAL', precio: 55.0, matricula: 20.0 }),
        });
        await fetchApi(`/servicios/${s2.data.id}/horarios`, {
          method: 'POST',
          body: JSON.stringify({ dias: 'Martes, Jueves, Sábado', hora_inicio: '19:00', hora_fin: '20:30', cupo_maximo: 20 }),
        });
      }

      // 3. Kickboxing / Muay Thai
      const s3 = await fetchApi('/servicios', {
        method: 'POST',
        body: JSON.stringify({
          nombre: 'Kickboxing & Muay Thai',
          descripcion: 'Golpeo de pie, combinaciones de puños, patadas, rodillas y codos.',
        }),
      });
      if (s3.data?.id) {
        await fetchApi(`/servicios/${s3.data.id}/planes`, {
          method: 'POST',
          body: JSON.stringify({ tipo_plan: 'MENSUAL', precio: 45.0, matricula: 15.0 }),
        });
        await fetchApi(`/servicios/${s3.data.id}/horarios`, {
          method: 'POST',
          body: JSON.stringify({ dias: 'Lunes a Viernes', hora_inicio: '07:00', hora_fin: '08:15', cupo_maximo: 30 }),
        });
      }

      showToast('¡Disciplinas de ejemplo creadas con éxito!', 'success');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="servicios-page animate-fade-in">
      {/* 1. Header Bar & KPI Counters */}
      <div className="servicios-header-bar">
        <div className="servicios-stats-row">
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
        </div>

        <div className="servicios-actions">
          <button
            className="btn-secondary-action"
            onClick={() => setActiveView(activeView === 'CARDS' ? 'CALENDAR' : 'CARDS')}
          >
            <Calendar size={16} />
            <span>{activeView === 'CARDS' ? 'Ver Horarios Semanales' : 'Ver Catálogo de Tarjetas'}</span>
          </button>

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

      {/* 2. Toolbar: Búsqueda & Selector de Vista */}
      <div className="servicios-toolbar">
        <div className="servicios-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar por disciplina, plan o descripción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="servicios-search-input"
          />
        </div>

        <div className="servicios-view-pills">
          <button
            className={`view-pill-btn ${activeView === 'CARDS' ? 'view-pill-btn--active' : ''}`}
            onClick={() => setActiveView('CARDS')}
          >
            <LayoutGrid size={15} />
            <span>Tarjetas</span>
          </button>
          <button
            className={`view-pill-btn ${activeView === 'CALENDAR' ? 'view-pill-btn--active' : ''}`}
            onClick={() => setActiveView('CALENDAR')}
          >
            <Calendar size={15} />
            <span>Horarios</span>
          </button>
        </div>
      </div>

      {/* 3. Vista Principal: Tarjetas o Calendario */}
      {isLoading ? (
        <div className="servicios-cards-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="servicio-card skeleton-loading" style={{ height: '320px' }}></div>
          ))}
        </div>
      ) : activeView === 'CARDS' ? (
        filteredServicios.length > 0 ? (
          <div className="servicios-cards-grid">
            {filteredServicios.map((s) => (
              <div key={s.id} className="servicio-card">
                {/* Header de la tarjeta */}
                <div className="servicio-card-header">
                  <div className="servicio-title-group">
                    <div className="servicio-icon-circle">
                      {s.nombre.toLowerCase().includes('krav') || s.nombre.toLowerCase().includes('combate') ? (
                        <Shield size={22} />
                      ) : s.nombre.toLowerCase().includes('jiu') || s.nombre.toLowerCase().includes('bjj') ? (
                        <Swords size={22} />
                      ) : (
                        <Flame size={22} />
                      )}
                    </div>
                    <div className="servicio-header-text">
                      <h3 className="servicio-title">{s.nombre}</h3>
                      <p className="servicio-desc">{s.descripcion || 'Sin descripción asignada'}</p>
                    </div>
                  </div>

                  <div className="servicio-actions-menu">
                    <button
                      className="btn-card-action"
                      onClick={() => {
                        setEditingServicio(s);
                        setServicioNombre(s.nombre);
                        setServicioDesc(s.descripcion || '');
                        setShowServicioModal(true);
                      }}
                      title="Editar disciplina"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      className="btn-card-action btn-card-action--delete"
                      onClick={() => handleDeleteServicio(s.id, s.nombre)}
                      title="Eliminar disciplina"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Bloque de Planes de Membresía */}
                <div className="card-section-block">
                  <div className="card-section-header">
                    <span className="card-section-label">
                      <Layers size={13} />
                      <span>Planes & Cuotas ({s.planes?.length || 0})</span>
                    </span>
                    <button
                      className="btn-add-mini"
                      onClick={() => {
                        setTargetServicioId(s.id);
                        setShowPlanModal(true);
                      }}
                    >
                      <Plus size={12} />
                      <span>Agregar Plan</span>
                    </button>
                  </div>

                  {s.planes && s.planes.length > 0 ? (
                    <div className="planes-pills-list">
                      {s.planes.map((p) => (
                        <div key={p.id} className="plan-item-row">
                          <span className="plan-item-name">{p.tipo_plan}</span>
                          <div className="plan-item-prices">
                            <span className="plan-price-tag">${Number(p.precio).toFixed(2)}</span>
                            {Number(p.matricula || 0) > 0 && (
                              <span className="plan-matricula-tag">(Matrícula: ${Number(p.matricula).toFixed(2)})</span>
                            )}
                            <button
                              className="btn-delete-item-mini"
                              onClick={() => handleDeletePlan(p.id)}
                              title="Eliminar plan"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.78rem', color: 'var(--color-text-dim)' }}>
                      No tiene planes configurados. Haz clic en "Agregar Plan".
                    </span>
                  )}
                </div>

                {/* Bloque de Horarios & Clases */}
                <div className="card-section-block">
                  <div className="card-section-header">
                    <span className="card-section-label">
                      <Clock size={13} />
                      <span>Horarios & Cupos ({s.horarios?.length || 0})</span>
                    </span>
                    <button
                      className="btn-add-mini"
                      onClick={() => {
                        setTargetServicioId(s.id);
                        setShowHorarioModal(true);
                      }}
                    >
                      <Plus size={12} />
                      <span>Asignar Horario</span>
                    </button>
                  </div>

                  {s.horarios && s.horarios.length > 0 ? (
                    <div className="horarios-list">
                      {s.horarios.map((h) => (
                        <div key={h.id} className="horario-item-row">
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
                            <span className="horario-days-badge">{h.dias}</span>
                            <span className="horario-time-text">
                              {h.hora_inicio} - {h.hora_fin}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span className="horario-capacity-tag">{h.cupo_maximo} cupos</span>
                            <button
                              className="btn-delete-item-mini"
                              onClick={() => handleDeleteHorario(h.id)}
                              title="Eliminar horario"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.78rem', color: 'var(--color-text-dim)' }}>
                      Sin horarios semanales asignados.
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="servicios-empty-state">
            <div className="empty-icon-orb">
              <Dumbbell size={32} />
            </div>
            <div className="empty-state-text">
              <h3>No hay disciplinas o servicios registrados</h3>
              <p>
                Configura los programas de artes marciales de tu academia (Krav Maga, Jiu-Jitsu, Kickboxing) con sus
                planes de cobro y horarios semanales.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button onClick={() => setShowServicioModal(true)}>
                <Plus size={16} />
                <span>Crear Primera Disciplina</span>
              </Button>
              <Button variant="secondary" onClick={handleSeedDemoData}>
                <Sparkles size={16} />
                <span>Cargar Disciplinas de Demostración</span>
              </Button>
            </div>
          </div>
        )
      ) : (
        /* Vista de Calendario Semanal */
        <div className="weekly-calendar-grid">
          {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((dia) => {
            // Filtrar clases que incluyan este día
            const clasesDia: Array<{ servicio: string; horario: Horario }> = [];
            data.forEach((s) => {
              s.horarios.forEach((h) => {
                if (h.dias.toLowerCase().includes(dia.toLowerCase()) || (dia !== 'Sábado' && dia !== 'Domingo' && h.dias.toLowerCase().includes('lunes a viernes'))) {
                  clasesDia.push({ servicio: s.nombre, horario: h });
                }
              });
            });

            return (
              <div key={dia} className="calendar-day-column">
                <span className="calendar-day-header">{dia}</span>
                <div className="calendar-classes-list">
                  {clasesDia.length > 0 ? (
                    clasesDia.map((c, idx) => (
                      <div key={idx} className="calendar-class-pill">
                        <span className="class-pill-title">{c.servicio}</span>
                        <span className="class-pill-time">
                          {c.horario.hora_inicio} - {c.horario.hora_fin}
                        </span>
                        <span className="class-pill-cupos">Cupo: {c.horario.cupo_maximo} alumnos</span>
                      </div>
                    ))
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', textAlign: 'center', marginTop: '1rem' }}>
                      Sin clases
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Modal: Crear / Editar Disciplina */}
      {showServicioModal && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <h3>{editingServicio ? 'Editar Disciplina' : 'Nueva Disciplina / Servicio'}</h3>
              <button className="pos-modal-close-btn" onClick={() => setShowServicioModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveServicio}>
              <div className="pos-modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Nombre de la Disciplina:</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. Krav Maga Táctico, Boxeo, BJJ..."
                    value={servicioNombre}
                    onChange={(e) => setServicioNombre(e.target.value)}
                    required
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Descripción / Enfoque:</label>
                  <textarea
                    className="enterprise-input"
                    rows={3}
                    placeholder="ej. Entrenamiento enfocado en defensa personal y acondicionamiento..."
                    value={servicioDesc}
                    onChange={(e) => setServicioDesc(e.target.value)}
                  />
                </div>
              </div>
              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowServicioModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <span>{editingServicio ? 'Actualizar Disciplina' : 'Guardar Disciplina'}</span>
                  <ArrowRight size={16} />
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Modal: Agregar Plan de Precios */}
      {showPlanModal && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <h3>Añadir Plan de Membresía</h3>
              <button className="pos-modal-close-btn" onClick={() => setShowPlanModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddPlan}>
              <div className="pos-modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Tipo de Plan:</label>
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
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Precio ($ USD):</label>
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
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Matrícula ($):</label>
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
              </div>
              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowPlanModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <span>Guardar Plan</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Modal: Asignar Horario */}
      {showHorarioModal && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <h3>Asignar Horario de Clase</h3>
              <button className="pos-modal-close-btn" onClick={() => setShowHorarioModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddHorario}>
              <div className="pos-modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Días de Entrenamiento:</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. Lunes, Miércoles, Viernes o Martes y Jueves"
                    value={horarioDias}
                    onChange={(e) => setHorarioDias(e.target.value)}
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Hora Inicio:</label>
                    <input
                      type="time"
                      className="enterprise-input"
                      value={horarioInicio}
                      onChange={(e) => setHorarioInicio(e.target.value)}
                      required
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Hora Fin:</label>
                    <input
                      type="time"
                      className="enterprise-input"
                      value={horarioFin}
                      onChange={(e) => setHorarioFin(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Cupo Máximo de Alumnos:</label>
                  <input
                    type="number"
                    min="1"
                    className="enterprise-input"
                    value={horarioCupo}
                    onChange={(e) => setHorarioCupo(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowHorarioModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <span>Asignar Horario</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
