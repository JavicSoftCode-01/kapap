import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Users,
  Plus,
  CreditCard,
  Search,
  Edit2,
  Trash2,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { Button } from '../components/Button';
import { formatNombreInput, formatCedulaInput } from '../utils/formatters';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import './styles/Clientes.css';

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
}

interface Servicio {
  id: number;
  nombre: string;
  planes?: Plan[];
  horarios?: Horario[];
}

export const Clientes: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [data, setData] = useState<Cliente[]>([]);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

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
    return data.filter((c) => {
      // Filtro de texto
      const term = searchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        c.nombre.toLowerCase().includes(term) ||
        c.cedula.includes(term) ||
        c.telefono.includes(term);

      // Filtro de membresía
      const hasActive = c.membresias && c.membresias.some((m) => m.estado === 'ACTIVA');
      let matchStatus = true;
      if (statusFilter === 'ACTIVE') matchStatus = Boolean(hasActive);
      if (statusFilter === 'INACTIVE') matchStatus = !hasActive;

      return matchSearch && matchStatus;
    });
  }, [data, searchTerm, statusFilter]);

  // 4. Crear / Editar Cliente
  const handleSaveCliente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateNombreCompleto(nombre)) {
      showToast('El nombre debe tener entre 3 y 40 caracteres (solo letras y hasta 4 palabras).', 'warning');
      return;
    }

    if (!validateCedulaEcuador(cedula)) {
      showToast('Cédula inválida, solo se acepta cédula ecuatoriana.', 'warning');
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

  return (
    <div className="clientes-page">
      {/* 1. Header Bar & KPIs */}
      <div className="clientes-header-bar">
        <StatsScrollContainer>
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
        </StatsScrollContainer>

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

      {/* 2. Toolbar: Búsqueda y Filtros de Estado */}
      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar alumno por nombre, cédula o teléfono..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="page-search-input"
          />
        </div>

        <div className="page-filter-pills">
          <button
            className={`filter-pill-btn ${statusFilter === 'ALL' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setStatusFilter('ALL')}
          >
            Todos ({totalAlumnos})
          </button>
          <button
            className={`filter-pill-btn ${statusFilter === 'ACTIVE' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setStatusFilter('ACTIVE')}
          >
            Membresía Activa ({membresiasActivasCount})
          </button>
          <button
            className={`filter-pill-btn ${statusFilter === 'INACTIVE' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setStatusFilter('INACTIVE')}
          >
            Inactivos ({sinMembresiaCount})
          </button>
        </div>
      </div>

      {/* 3. Vista Principal: Tabla Directa */}
      {isLoading ? (
        <div className="kardex-table-card animate-fade-in clientes-loading-box">
          <span className="loader" />
        </div>
      ) : filteredClientes.length === 0 ? (
        <EmptyState
          icon={<Users size={40} />}
          title={searchTerm ? 'No se encontraron alumnos' : 'No hay alumnos registrados'}
          description={
            searchTerm
              ? `No hay coincidencias para "${searchTerm}".`
              : 'Lleva el control de inscripciones, disciplinas marciales activas, horarios y vigencia de cuotas de todos los alumnos de la academia.'
          }
          action={
            searchTerm ? (
              <Button variant="secondary" onClick={() => setSearchTerm('')}>
                Limpiar Búsqueda
              </Button>
            ) : (
              <Button onClick={() => setShowClienteModal(true)}>
                <Plus size={16} />
                <span>Registrar Primer Alumno</span>
              </Button>
            )
          }
        />
      ) : (
        <div className="kardex-table-card">
          <div className="clientes-table-container">
            <table className="clientes-table">
              <thead>
                <tr className="clientes-table-header-row">
                  <th className="clientes-table-th">Alumno</th>
                  <th className="clientes-table-th">Cédula</th>
                  <th className="clientes-table-th">Teléfono</th>
                  <th className="clientes-table-th">Estado Membresía</th>
                  <th className="clientes-table-th">Disciplina & Plan</th>
                  <th className="clientes-table-th">Vencimiento</th>
                  <th className="clientes-table-th--right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredClientes.map((c) => {
                  const activeMembresia = c.membresias?.find((m) => m.estado === 'ACTIVA');
                  const initials = c.nombre
                    .split(' ')
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase();

                  return (
                    <tr key={c.id} className="clientes-table-row">
                      <td className="clientes-table-td--name">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <div className="cliente-avatar" style={{ width: 32, height: 32, fontSize: '0.8rem' }}>
                            {initials}
                          </div>
                          <span style={{ fontWeight: 600 }}>{c.nombre}</span>
                        </div>
                      </td>
                      <td className="clientes-table-td--mono">{c.cedula}</td>
                      <td className="clientes-table-td">
                        <a href={`tel:${c.telefono}`} className="clientes-phone-link">
                          {c.telefono}
                        </a>
                      </td>
                      <td className="clientes-table-td">
                        <span
                          className={`membership-pill ${
                            activeMembresia ? 'membership-pill--active' : 'membership-pill--inactive'
                          }`}
                        >
                          {activeMembresia ? 'ACTIVA' : 'INACTIVA'}
                        </span>
                      </td>
                      <td className="clientes-table-td--secondary">
                        {activeMembresia?.plan?.servicio?.nombre
                          ? `${activeMembresia.plan.servicio.nombre} (${activeMembresia.plan.tipo_plan})`
                          : '---'}
                      </td>
                      <td className="clientes-table-td--dim">
                        {activeMembresia?.fecha_fin
                          ? new Date(activeMembresia.fecha_fin).toLocaleDateString('es-EC')
                          : '---'}
                      </td>
                      <td className="clientes-table-td--right">
                        <div className="clientes-actions-wrapper">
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
                            title="Editar alumno"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            className="btn-card-action btn-card-action--delete"
                            onClick={() => handleDeleteCliente(c.id, c.nombre)}
                            title="Dar de baja"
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
      <Modal
        isOpen={showClienteModal}
        onClose={() => setShowClienteModal(false)}
        title={editingCliente ? 'Editar Alumno' : 'Nuevo Alumno en Directorio'}
        icon={<Users size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowClienteModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="clienteForm">
              <span>{editingCliente ? 'Actualizar Alumno' : 'Guardar Alumno'}</span>
              <ArrowRight size={16} />
            </Button>
          </>
        }
      >
        <form id="clienteForm" onSubmit={handleSaveCliente} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Nombres y Apellidos Completos:</label>
            <input
              type="text"
              className="enterprise-input"
              placeholder="ej. Mateo Alejandro Vera"
              value={nombre}
              onChange={(e) => setNombre(formatNombreInput(e.target.value))}
              required
            />
          </div>
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Cédula / Identificación:</label>
              <input
                type="text"
                className="enterprise-input"
                placeholder="ej. 0928345612"
                value={cedula}
                onChange={(e) => setCedula(formatCedulaInput(e.target.value))}
                required
              />
            </div>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Teléfono / WhatsApp:</label>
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
        </form>
      </Modal>

      {/* 5. Modal: Asignar / Renovar Membresía */}
      {targetCliente && (
        <Modal
          isOpen={showMembresiaModal}
          onClose={() => setShowMembresiaModal(false)}
          title="Asignar / Renovar Membresía"
          icon={<CreditCard size={20} />}
          footer={
            <>
              <Button variant="secondary" type="button" onClick={() => setShowMembresiaModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" form="membresiaForm">
                <CreditCard size={16} />
                <span>Confirmar Membresía</span>
              </Button>
            </>
          }
        >
          <div className="mb-md">
            <span className="fs-sm text-primary">
              Alumno: {targetCliente.nombre} (CI: {targetCliente.cedula})
            </span>
          </div>
          <form id="membresiaForm" onSubmit={handleAssignMembresia} className="flex-col gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Disciplina & Plan de Membresía:</label>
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
            <div className="grid-2-cols gap-xl">
              <div className="flex-col gap-sm">
                <label className="fs-xl fw-700">Horario de Entrenamiento:</label>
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
              <div className="flex-col gap-sm">
                <label className="fs-xl fw-700">Duración (Meses):</label>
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
          </form>
        </Modal>
      )}
    </div>
  );
};
