import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Users,
  Plus,
  CreditCard,
  FileText,
  Search,
  Edit2,
  Trash2,
  X,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  LayoutGrid,
  ListOrdered,
  AlertCircle,
} from 'lucide-react';
import { Button } from '../components/Button';
import './Clientes.css';

interface Horario {
  id: number;
  dias: string;
  hora_inicio: string;
  hora_fin: string;
}

interface Plan {
  id: number;
  tipo_plan: string;
  precio: number | string;
  servicio?: { id: number; nombre: string };
}

interface Membresia {
  id: number;
  cliente_id: number;
  plan_id: number;
  horario_id?: number | null;
  fecha_inicio: string;
  fecha_fin?: string | null;
  estado: string;
  plan?: Plan;
  horario?: Horario | null;
}

interface Cliente {
  id: number;
  nombre: string;
  cedula: string;
  telefono: string;
  membresias?: Membresia[];
  _count?: {
    ventas: number;
  };
}

interface ServicioConPlanes {
  id: number;
  nombre: string;
  planes: Plan[];
  horarios: Horario[];
}

export const Clientes: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [data, setData] = useState<Cliente[]>([]);
  const [servicios, setServicios] = useState<ServicioConPlanes[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Views
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [activeView, setActiveView] = useState<'CARDS' | 'TABLE'>('CARDS');

  // Modal 1: Nuevo / Editar Cliente
  const [showClienteModal, setShowClienteModal] = useState(false);
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null);
  const [nombre, setNombre] = useState('');
  const [cedula, setCedula] = useState('');
  const [telefono, setTelefono] = useState('');

  // Modal 2: Asignar / Renovar Membresía
  const [showMembresiaModal, setShowMembresiaModal] = useState(false);
  const [targetCliente, setTargetCliente] = useState<Cliente | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [selectedHorarioId, setSelectedHorarioId] = useState<string>('');
  const [duracionMeses, setDuracionMeses] = useState<string>('1');

  // 1. Cargar datos
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [cliRes, servRes] = await Promise.all([
        fetchApi('/clientes'),
        fetchApi('/servicios').catch(() => ({ data: [] })),
      ]);

      setData(cliRes.data || []);
      setServicios(servRes.data || []);

      // Preseleccionar plan y horario si hay servicios
      if (servRes.data && servRes.data.length > 0) {
        const firstServ = servRes.data[0];
        if (firstServ.planes && firstServ.planes.length > 0 && !selectedPlanId) {
          setSelectedPlanId(String(firstServ.planes[0].id));
        }
        if (firstServ.horarios && firstServ.horarios.length > 0 && !selectedHorarioId) {
          setSelectedHorarioId(String(firstServ.horarios[0].id));
        }
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 2. Métricas
  const totalAlumnos = data.length;
  const membresiasActivasCount = useMemo(
    () => data.filter((c) => c.membresias && c.membresias.some((m) => m.estado === 'ACTIVA')).length,
    [data]
  );
  const sinMembresiaCount = totalAlumnos - membresiasActivasCount;

  // 3. Filtrar clientes
  const filteredClientes = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return data.filter((c) => {
      const matchesSearch =
        !term ||
        c.nombre.toLowerCase().includes(term) ||
        c.cedula.toLowerCase().includes(term) ||
        c.telefono.toLowerCase().includes(term);

      const hasActive = c.membresias && c.membresias.some((m) => m.estado === 'ACTIVA');
      let matchesStatus = true;
      if (statusFilter === 'ACTIVE') matchesStatus = !!hasActive;
      else if (statusFilter === 'INACTIVE') matchesStatus = !hasActive;

      return matchesSearch && matchesStatus;
    });
  }, [data, searchTerm, statusFilter]);

  // 4. Guardar / Editar Cliente
  const handleSaveCliente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !cedula.trim() || !telefono.trim()) {
      showToast('Por favor completa todos los campos obligatorios', 'warning');
      return;
    }

    try {
      const payload = {
        nombre: nombre.trim(),
        cedula: cedula.trim(),
        telefono: telefono.trim(),
      };

      if (editingCliente) {
        await fetchApi(`/clientes/${editingCliente.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Datos del alumno actualizados', 'success');
      } else {
        await fetchApi('/clientes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Alumno registrado en el directorio', 'success');
      }

      setShowClienteModal(false);
      setEditingCliente(null);
      setNombre('');
      setCedula('');
      setTelefono('');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCliente = async (id: number, nombreCliente: string) => {
    if (!window.confirm(`¿Estás seguro de dar de baja al alumno "${nombreCliente}"?`)) return;
    try {
      await fetchApi(`/clientes/${id}`, { method: 'DELETE' });
      showToast(`Alumno "${nombreCliente}" eliminado`, 'info');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // 5. Asignar / Renovar Membresía
  const handleAssignMembresia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetCliente || !selectedPlanId) {
      showToast('Selecciona un plan de membresía válido', 'warning');
      return;
    }

    try {
      await fetchApi(`/clientes/${targetCliente.id}/membresias`, {
        method: 'POST',
        body: JSON.stringify({
          plan_id: Number(selectedPlanId),
          horario_id: selectedHorarioId ? Number(selectedHorarioId) : null,
          meses_duracion: Number(duracionMeses),
        }),
      });

      showToast(`¡Membresía asignada con éxito a ${targetCliente.nombre}!`, 'success');
      setShowMembresiaModal(false);
      setTargetCliente(null);
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // 6. Cargar datos de demostración
  const handleSeedDemoData = async () => {
    setIsLoading(true);
    try {
      // 1. Asegurarnos de que existan servicios
      let servList = servicios;
      if (servList.length === 0) {
        const s = await fetchApi('/servicios', {
          method: 'POST',
          body: JSON.stringify({
            nombre: 'Krav Maga Táctico',
            descripcion: 'Sistema de defensa personal israelí.',
          }),
        });
        if (s.data?.id) {
          await fetchApi(`/servicios/${s.data.id}/planes`, {
            method: 'POST',
            body: JSON.stringify({ tipo_plan: 'MENSUAL', precio: 50.0, matricula: 20.0 }),
          });
          await fetchApi(`/servicios/${s.data.id}/horarios`, {
            method: 'POST',
            body: JSON.stringify({ dias: 'Lunes a Viernes', hora_inicio: '18:00', hora_fin: '19:30', cupo_maximo: 25 }),
          });
        }
        const updatedServ = await fetchApi('/servicios');
        servList = updatedServ.data || [];
      }

      const planDemoId = servList[0]?.planes?.[0]?.id;
      const horarioDemoId = servList[0]?.horarios?.[0]?.id;

      // 2. Crear alumnos
      const demoAlumnos = [
        { nombre: 'Eduardo Javier Quinteros Pacheco', cedula: '0940126212', telefono: '0995336523' },
        { nombre: 'Mateo Alejandro Vera', cedula: '0928345612', telefono: '0981122334' },
        { nombre: 'Valeria Nicole Morales', cedula: '1729485721', telefono: '0994455667' },
        { nombre: 'Esteban Javier Romero', cedula: '0103948572', telefono: '0978899001' },
        { nombre: 'Camila Sofía Benítez', cedula: '0912837465', telefono: '0961234567' },
      ];

      const existingClientes = await fetchApi('/clientes');
      const existingCedulas = new Set((existingClientes.data || []).map((cl: any) => cl.cedula));

      let created = 0;
      for (let i = 0; i < demoAlumnos.length; i++) {
        if (!existingCedulas.has(demoAlumnos[i].cedula)) {
          const c = await fetchApi('/clientes', {
            method: 'POST',
            body: JSON.stringify(demoAlumnos[i]),
          });
          created++;

          // Asignar membresía activa a los 3 primeros
          if (i < 3 && c.data?.id && planDemoId) {
            try {
              await fetchApi(`/clientes/${c.data.id}/membresias`, {
                method: 'POST',
                body: JSON.stringify({
                  plan_id: planDemoId,
                  horario_id: horarioDemoId || null,
                  meses_duracion: 1,
                }),
              });
            } catch (mErr) {
              console.warn('Error asignando membresía inicial:', mErr);
            }
          }
        }
      }

      if (created > 0) {
        showToast(`¡${created} alumnos y membresías de demostración creados con éxito!`, 'success');
      } else {
        showToast('Los alumnos de demostración ya se encontraban registrados.', 'info');
      }
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="clientes-page">
      {/* 1. Header Bar & KPIs */}
      <div className="clientes-header-bar">
        <div className="clientes-stats-row">
          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--primary">
              <Users size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Alumnos / Clientes</span>
              <span className="stat-pill-value">{totalAlumnos}</span>
            </div>
          </div>

          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--cyan">
              <ShieldCheck size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Membresías Activas</span>
              <span className="stat-pill-value">{membresiasActivasCount}</span>
            </div>
          </div>

          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--amber">
              <AlertCircle size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Sin Membresía / Vencidos</span>
              <span className="stat-pill-value">{sinMembresiaCount}</span>
            </div>
          </div>
        </div>

        <button
          className="btn-primary-action"
          onClick={() => {
            setEditingCliente(null);
            setNombre('');
            setCedula('');
            setTelefono('');
            setShowClienteModal(true);
          }}
        >
          <Plus size={18} />
          <span>Nuevo Alumno</span>
        </button>
      </div>

      {/* 2. Toolbar: Búsqueda, Filtros y Switcher */}
      <div className="clientes-toolbar">
        <div className="clientes-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar alumno por nombre, cédula o teléfono..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="clientes-search-input"
          />
        </div>

        <div className="clientes-filter-pills">
          <button
            className={`filter-pill-btn ${statusFilter === 'ALL' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setStatusFilter('ALL')}
          >
            Todos
          </button>
          <button
            className={`filter-pill-btn ${statusFilter === 'ACTIVE' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setStatusFilter('ACTIVE')}
          >
            Membresía Activa
          </button>
          <button
            className={`filter-pill-btn ${statusFilter === 'INACTIVE' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setStatusFilter('INACTIVE')}
          >
            Inactivos
          </button>
        </div>

        <div className="clientes-filter-pills">
          <button
            className={`filter-pill-btn ${activeView === 'CARDS' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveView('CARDS')}
            title="Vista Tarjetas"
          >
            <LayoutGrid size={15} />
            <span>Tarjetas</span>
          </button>
          <button
            className={`filter-pill-btn ${activeView === 'TABLE' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveView('TABLE')}
            title="Vista Directorio"
          >
            <ListOrdered size={15} />
            <span>Directorio</span>
          </button>
        </div>
      </div>

      {/* 3. Vista Principal: Tarjetas o Tabla */}
      {activeView === 'CARDS' ? (
        filteredClientes.length > 0 ? (
          <div className="clientes-cards-grid">
            {filteredClientes.map((c) => {
              const activeMembresia = c.membresias?.find((m) => m.estado === 'ACTIVA');
              const initials = c.nombre
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0])
                .join('')
                .toUpperCase();

              return (
                <div key={c.id} className="cliente-card">
                  {/* Header de la tarjeta */}
                  <div className="cliente-card-header">
                    <div className="cliente-avatar-group">
                      <div className="cliente-avatar">{initials}</div>
                      <div className="cliente-header-info">
                        <h3 className="cliente-name" title={c.nombre}>
                          {c.nombre}
                        </h3>
                        <span className="cliente-id-code">
                          <FileText size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                          CI: {c.cedula} · Tel: {c.telefono}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <button
                        className="btn-card-action"
                        onClick={() => {
                          setEditingCliente(c);
                          setNombre(c.nombre);
                          setCedula(c.cedula);
                          setTelefono(c.telefono);
                          setShowClienteModal(true);
                        }}
                        title="Editar alumno"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn-card-action btn-card-action--delete"
                        onClick={() => handleDeleteCliente(c.id, c.nombre)}
                        title="Eliminar alumno"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Bloque de Membresía */}
                  <div className="cliente-membership-block">
                    <div className="membership-status-row">
                      <span
                        className={`membership-pill ${
                          activeMembresia ? 'membership-pill--active' : 'membership-pill--inactive'
                        }`}
                      >
                        {activeMembresia ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                        <span>{activeMembresia ? 'Membresía Activa' : 'Sin Membresía'}</span>
                      </span>

                      {activeMembresia && (
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--color-primary)' }}>
                          ${Number(activeMembresia.plan?.precio || 0).toFixed(2)}/mes
                        </span>
                      )}
                    </div>

                    {activeMembresia ? (
                      <>
                        <span className="membership-discipline-name">
                          🥋 {activeMembresia.plan?.servicio?.nombre || 'Disciplina'} ({activeMembresia.plan?.tipo_plan})
                        </span>

                        {activeMembresia.horario && (
                          <span className="membership-schedule-text">
                            <Clock size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                            {activeMembresia.horario.dias} ({activeMembresia.horario.hora_inicio} - {activeMembresia.horario.hora_fin})
                          </span>
                        )}

                        <div className="membership-dates-row">
                          <span>
                            Vigente desde: {new Date(activeMembresia.fecha_inicio).toLocaleDateString('es-EC')}
                          </span>
                          {activeMembresia.fecha_fin && (
                            <strong style={{ color: 'var(--color-text-main)' }}>
                              Hasta: {new Date(activeMembresia.fecha_fin).toLocaleDateString('es-EC')}
                            </strong>
                          )}
                        </div>
                      </>
                    ) : (
                      <span style={{ fontSize: '0.78rem', color: 'var(--color-text-dim)' }}>
                        El alumno no tiene un plan activo. Asigna una membresía para habilitar su acceso a clases.
                      </span>
                    )}
                    {/* Footer con botón de asignación */}
                    <div className="cliente-card-footer">
                      <button
                        className="btn-assign-membership"
                        onClick={() => {
                          setTargetCliente(c);
                          setShowMembresiaModal(true);
                        }}
                      >
                        <CreditCard size={13} />
                        <span>{activeMembresia ? 'Renovar / Cambiar Plan' : 'Asignar Membresía'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : isLoading ? (
          <div className="clientes-cards-grid" style={{ minHeight: '340px' }} />
        ) : (
          <div className="servicios-empty-state">
            <div className="empty-icon-orb">
              <Users size={32} />
            </div>
            <div className="empty-state-text">
              <h3>No hay alumnos registrados</h3>
              <p>
                Lleva el control de inscripciones, disciplinas marciales activas, horarios y vigencia de cuotas de
                todos los alumnos de la academia.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button onClick={() => setShowClienteModal(true)}>
                <Plus size={16} />
                <span>Registrar Primer Alumno</span>
              </Button>
              <Button variant="secondary" onClick={handleSeedDemoData}>
                <Sparkles size={16} />
                <span>Cargar Alumnos de Demostración</span>
              </Button>
            </div>
          </div>
        )
      ) : isLoading ? (
        <div className="kardex-table-card" style={{ minHeight: '340px' }} />
      ) : (
        <div className="kardex-table-card">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Alumno</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Cédula</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Teléfono</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Estado Membresía</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Disciplina & Plan</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Vencimiento</th>
                  <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredClientes.map((c) => {
                  const activeMembresia = c.membresias?.find((m) => m.estado === 'ACTIVA');
                  return (
                    <tr key={c.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '0.75rem 0.5rem', fontWeight: 800, color: 'var(--color-text-main)' }}>
                        {c.nombre}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', fontFamily: 'var(--font-mono)' }}>{c.cedula}</td>
                      <td style={{ padding: '0.75rem 0.5rem' }}>
                        <a href={`tel:${c.telefono}`} style={{ color: 'var(--color-primary)', textDecoration: 'none' }}>
                          {c.telefono}
                        </a>
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem' }}>
                        <span
                          className={`membership-pill ${
                            activeMembresia ? 'membership-pill--active' : 'membership-pill--inactive'
                          }`}
                        >
                          {activeMembresia ? 'ACTIVA' : 'INACTIVA'}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-text-secondary)' }}>
                        {activeMembresia?.plan?.servicio?.nombre
                          ? `${activeMembresia.plan.servicio.nombre} (${activeMembresia.plan.tipo_plan})`
                          : '---'}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-text-dim)', fontSize: '0.8rem' }}>
                        {activeMembresia?.fecha_fin
                          ? new Date(activeMembresia.fecha_fin).toLocaleDateString('es-EC')
                          : '---'}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
                          <button
                            className="btn-card-action"
                            onClick={() => {
                              setTargetCliente(c);
                              setShowMembresiaModal(true);
                            }}
                            title="Asignar o renovar membresía"
                          >
                            <CreditCard size={13} />
                          </button>
                          <button
                            className="btn-card-action"
                            onClick={() => {
                              setEditingCliente(c);
                              setNombre(c.nombre);
                              setCedula(c.cedula);
                              setTelefono(c.telefono);
                              setShowClienteModal(true);
                            }}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            className="btn-card-action btn-card-action--delete"
                            onClick={() => handleDeleteCliente(c.id, c.nombre)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Modal: Crear / Editar Alumno */}
      {showClienteModal && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <h3>{editingCliente ? 'Editar Alumno' : 'Nuevo Alumno en Directorio'}</h3>
              <button className="pos-modal-close-btn" onClick={() => setShowClienteModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveCliente}>
              <div className="pos-modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Nombres y Apellidos Completos:</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. Mateo Alejandro Vera"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Cédula / Identificación:</label>
                    <input
                      type="text"
                      className="enterprise-input"
                      placeholder="ej. 0928345612"
                      value={cedula}
                      onChange={(e) => setCedula(e.target.value)}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Teléfono / WhatsApp:</label>
                    <input
                      type="tel"
                      className="enterprise-input"
                      placeholder="ej. 0981122334"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowClienteModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <span>{editingCliente ? 'Actualizar Alumno' : 'Guardar Alumno'}</span>
                  <ArrowRight size={16} />
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Modal: Asignar / Renovar Membresía */}
      {showMembresiaModal && targetCliente && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <div>
                <h3 style={{ margin: 0 }}>Asignar / Renovar Membresía</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--color-primary)' }}>
                  Alumno: {targetCliente.nombre} (CI: {targetCliente.cedula})
                </span>
              </div>
              <button className="pos-modal-close-btn" onClick={() => setShowMembresiaModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAssignMembresia}>
              <div className="pos-modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Disciplina & Plan de Membresía:</label>
                  <select
                    className="enterprise-input"
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    required
                  >
                    {servicios.map((s) => (
                      <optgroup key={s.id} label={`🥋 ${s.nombre}`}>
                        {s.planes?.map((p) => (
                          <option key={p.id} value={p.id}>
                            {s.nombre} — {p.tipo_plan} (${Number(p.precio).toFixed(2)})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Horario de Entrenamiento:</label>
                    <select
                      className="enterprise-input"
                      value={selectedHorarioId}
                      onChange={(e) => setSelectedHorarioId(e.target.value)}
                    >
                      <option value="">Sin horario fijo / Libre</option>
                      {servicios.flatMap((s) =>
                        s.horarios?.map((h) => (
                          <option key={h.id} value={h.id}>
                            {s.nombre}: {h.dias} ({h.hora_inicio}-{h.hora_fin})
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Duración (Meses):</label>
                    <select
                      className="enterprise-input"
                      value={duracionMeses}
                      onChange={(e) => setDuracionMeses(e.target.value)}
                    >
                      <option value="1">1 Mes</option>
                      <option value="2">2 Meses (Bimestral)</option>
                      <option value="3">3 Meses (Trimestral)</option>
                      <option value="6">6 Meses (Semestral)</option>
                      <option value="12">12 Meses (Anual)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowMembresiaModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <CreditCard size={16} />
                  <span>Confirmar Membresía</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
