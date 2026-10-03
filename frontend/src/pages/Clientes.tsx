import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Users,
  User,
  Plus,
  CreditCard,
  Search,
  Edit2,
  Trash2,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Phone,
  Calendar,
  Clock,
  Dumbbell,
  CheckCircle2,
  XCircle,
  DollarSign,
} from 'lucide-react';
import { Button } from '../components/Button';
import { FieldHint } from '../components/FieldHint';
import { formatNombreInput, formatCedulaInput, formatPhoneInput } from '../utils/formatters';
import { validateNombreCompleto, validateCedulaEcuador } from '../utils/validators';
import { Modal } from '../components/Modal';
import { DetailModal } from '../components/DetailModal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { Table, type Column } from '../components/Table';
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import { Pagination } from '../components/Pagination';
import { TableSegmentedFilters, type FilterStatus, type TabStats } from '../components/TableSegmentedFilters';
import { Toggle } from '../components/Toggle';
import { ReembolsoMembresiaModal } from '../features/servicios/components/ReembolsoMembresiaModal';
import '../styles/features/Clientes.css';

const ITEMS_PER_PAGE = 10;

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

export interface DevolucionDocente {
  membresia_id: number;
  instructor_id: number;
  instructor_nombre: string;
  servicio_nombre: string;
  semanas_no_impartidas: number;
  dias_restantes?: number;
  monto_devolucion: number;
  motivo: string;
  fecha_cese: string;
}

interface Cliente {
  id: number;
  nombre: string;
  cedula: string;
  telefono: string;
  estado?: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  membresias?: Membresia[];
  devolucion_pendiente?: DevolucionDocente | null;
}

export const Clientes: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [data, setData] = useState<Cliente[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Reembolso por cese docente / contingencia modal
  const [showReembolsoModal, setShowReembolsoModal] = useState(false);
  const [devolucionTarget, setDevolucionTarget] = useState<{
    membresia_id: number;
    cliente_nombre: string;
    servicio_nombre: string;
    semanas_no_impartidas?: number;
    dias_restantes?: number;
    monto_devolucion: number;
    motivo?: string;
  } | null>(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchTerm, statusFilter]);

  // Modal 1: Nuevo / Editar Cliente
  const [showClienteModal, setShowClienteModal] = useState(false);
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null);
  const [nombre, setNombre] = useState('');
  const [cedula, setCedula] = useState('');
  const [telefono, setTelefono] = useState('');

  // Modal 2: Detalle de Alumno / Cliente
  const [selectedClienteForDetail, setSelectedClienteForDetail] = useState<Cliente | null>(null);

  // 1. Cargar datos
  const loadData = async () => {
    setIsLoading(true);
    try {
      const cliRes = await fetchApi('/clientes');
      setData(cliRes.data || []);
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

  const tabStats: TabStats = useMemo(() => {
    const active = data.filter((c) => c.estado !== false).length;
    const inactive = data.filter((c) => c.estado === false).length;
    return {
      total: data.length,
      active,
      inactive,
      assigned: 0,
      unassigned: 0,
    };
  }, [data]);

  // 3. Filtrar clientes
  const filteredClientes = useMemo(() => {
    return data.filter((c) => {
      if (statusFilter === 'active' && c.estado === false) return false;
      if (statusFilter === 'inactive' && c.estado !== false) return false;

      // Filtro de texto
      const term = debouncedSearchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        c.nombre.toLowerCase().includes(term) ||
        c.cedula.includes(term) ||
        c.telefono.includes(term);

      return matchSearch;
    });
  }, [data, debouncedSearchTerm, statusFilter]);

  const paginatedClientes = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredClientes.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredClientes, currentPage]);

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

    // Validar teléfono: debe tener 9 dígitos
    const phoneDigits = telefono.replace(/\D/g, '');
    if (phoneDigits.length !== 9) {
      showToast('El teléfono celular debe tener 9 dígitos numéricos.', 'warning');
      return;
    }

    const fullPhone = `+593 ${telefono.trim()}`;

    try {
      const payload = {
        nombre: nombre.trim(),
        cedula: cedula.trim(),
        telefono: fullPhone,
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

  const handleOpenEdit = (c: Cliente) => {
    setEditingCliente(c);
    setNombre(c.nombre);
    setCedula(c.cedula);
    const rawTel = (c.telefono || '').replace(/^\+?593\s*/, '').trim();
    setTelefono(formatPhoneInput(rawTel));
    setShowClienteModal(true);
  };

  const handleToggleEstado = async (c: Cliente) => {
    const nuevoEstado = c.estado === false ? true : false;
    try {
      await fetchApi(`/clientes/${c.id}`, {
        method: 'PUT',
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      showToast(`Alumno ${nuevoEstado ? 'activado' : 'inactivado'} con éxito`, 'success');
      setData((prev) => prev.map((item) => (item.id === c.id ? { ...item, estado: nuevoEstado } : item)));
    } catch (err: any) {
      showToast(err.message || 'Error al cambiar estado del alumno', 'error');
    }
  };

  const columns: Column<Cliente>[] = [
    {
      key: 'nombre',
      header: 'Alumno',
      render: (c) => {
        const initials = c.nombre
          .split(' ')
          .slice(0, 2)
          .map((w) => w[0])
          .join('')
          .toUpperCase();
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <div className="cliente-avatar" style={{ width: 32, height: 32, fontSize: '0.8rem', flexShrink: 0 }}>
              {initials}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ fontWeight: 600 }}>{c.nombre}</span>
              {c.devolucion_pendiente && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDevolucionTarget({
                      membresia_id: c.devolucion_pendiente!.membresia_id,
                      cliente_nombre: c.nombre,
                      servicio_nombre: c.devolucion_pendiente!.servicio_nombre,
                      semanas_no_impartidas: c.devolucion_pendiente!.semanas_no_impartidas,
                      dias_restantes: c.devolucion_pendiente!.dias_restantes,
                      monto_devolucion: c.devolucion_pendiente!.monto_devolucion,
                      motivo: c.devolucion_pendiente!.motivo,
                    });
                    setShowReembolsoModal(true);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: 'rgba(239, 68, 68, 0.14)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    color: '#EF4444',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    width: 'fit-content',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  title={`Docente ${c.devolucion_pendiente.instructor_nombre} retirado. Clic para procesar reembolso de $${Number(c.devolucion_pendiente.monto_devolucion).toFixed(2)} en caja`}
                >
                  <DollarSign size={12} />
                  <span>Reembolso Pendiente: ${Number(c.devolucion_pendiente.monto_devolucion).toFixed(2)}</span>
                </button>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'cedula',
      header: 'Cédula',
      render: (c) => <span className="clientes-table-td--mono">{c.cedula}</span>,
    },
    {
      key: 'telefono',
      header: 'Teléfono',
      render: (c) => (
        <a href={`tel:${c.telefono}`} className="clientes-phone-link" onClick={(e) => e.stopPropagation()}>
          {c.telefono}
        </a>
      ),
    },
    {
      key: 'membresia',
      header: 'Estado Membresía',
      render: (c) => {
        const activeMembresia = c.membresias?.find((m) => m.estado === 'ACTIVA');
        return (
          <span
            className={`membership-pill ${
              activeMembresia ? 'membership-pill--active' : 'membership-pill--inactive'
            }`}
          >
            {activeMembresia ? 'ACTIVA' : 'INACTIVA'}
          </span>
        );
      },
    },
    {
      key: 'disciplina',
      header: 'Disciplina & Plan',
      render: (c) => {
        const activeMembresia = c.membresias?.find((m) => m.estado === 'ACTIVA');
        return (
          <span className="clientes-table-td--secondary">
            {activeMembresia?.plan?.servicio?.nombre
              ? `${activeMembresia.plan.servicio.nombre} (${activeMembresia.plan.tipo_plan})`
              : '---'}
          </span>
        );
      },
    },
    {
      key: 'vencimiento',
      header: 'Vencimiento',
      render: (c) => {
        const activeMembresia = c.membresias?.find((m) => m.estado === 'ACTIVA');
        return (
          <span className="clientes-table-td--dim">
            {activeMembresia?.fecha_fin
              ? new Date(activeMembresia.fecha_fin).toLocaleDateString('es-EC')
              : '---'}
          </span>
        );
      },
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '90px',
      render: (c) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Toggle
            checked={c.estado !== false}
            onChange={() => handleToggleEstado(c)}
            title={c.estado !== false ? 'Alumno Activo' : 'Alumno Inactivo'}
          />
        </div>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'right',
      width: '100px',
      render: (c) => (
        <div className="clientes-actions-wrapper" style={{ justifyContent: 'flex-end' }}>
          <button
            className="btn-card-action"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenEdit(c);
            }}
            title="Editar alumno"
          >
            <Edit2 size={13} />
          </button>
          <button
            className="btn-card-action btn-card-action--delete"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteCliente(c.id, c.nombre);
            }}
            title="Eliminar alumno"
          >
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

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

      {/* 2. Toolbar: Búsqueda */}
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
      </div>

      {/* 3. Vista Principal: Tabla Directa */}
      <div className="kardex-table-card animate-fade-in">
        <div className="catalogos-card-header mb-sm">
          <div className="catalogos-card-title-group">
            <div className="cargo-title-icon-box">
              <Users size={18} />
            </div>
            <h2 className="catalogos-card-title">Directorio de Alumnos / Clientes</h2>
          </div>
          {(totalAlumnos > 0 || statusFilter !== 'all') && (
            <TableSegmentedFilters
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              tabStats={tabStats}
              hideAssigned
            />
          )}
        </div>

        {isLoading ? (
          <TableSpinnerLoader message="Cargando directorio de alumnos..." />
        ) : filteredClientes.length === 0 ? (
          <EmptyState
            icon={<Users size={40} />}
            title={debouncedSearchTerm ? 'No se encontraron alumnos' : statusFilter !== 'all' ? 'No hay alumnos con este filtro' : 'No hay alumnos registrados'}
            description={
              debouncedSearchTerm
                ? `No hay coincidencias para "${debouncedSearchTerm}".`
                : statusFilter !== 'all'
                ? 'Intenta cambiar el filtro de estado para visualizar otros alumnos.'
                : 'Lleva el control de inscripciones, disciplinas marciales activas, horarios y vigencia de cuotas de todos los alumnos de la academia.'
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
                <Button onClick={() => setShowClienteModal(true)}>
                  <Plus size={16} />
                  <span>Registrar Primer Alumno</span>
                </Button>
              )
            }
          />
        ) : (
          <>
            <Table<Cliente>
              columns={columns}
              data={paginatedClientes}
              onRowClick={(c) => setSelectedClienteForDetail(c)}
              className="empleados-table"
            />
            <Pagination
              currentPage={currentPage}
              totalItems={filteredClientes.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setCurrentPage}
              itemLabel="alumnos"
            />
          </>
        )}
      </div>

      {/* Modal Detalle de Alumno (Lectura) */}
      {selectedClienteForDetail && (() => {
        const activeMem = selectedClienteForDetail.membresias?.find((m) => m.estado === 'ACTIVA');
        const latestMem = activeMem || selectedClienteForDetail.membresias?.[0];
        const isActivo = Boolean(activeMem);

        return (
          <DetailModal
            isOpen={Boolean(selectedClienteForDetail)}
            onClose={() => setSelectedClienteForDetail(null)}
            title="Detalle del Alumno / Cliente"
            icon={<Users size={20} />}
            avatarText={selectedClienteForDetail.nombre}
            heroTitle={selectedClienteForDetail.nombre.toUpperCase()}
            heroSubtitle={
              latestMem?.plan?.servicio?.nombre
                ? `Disciplina: ${latestMem.plan.servicio.nombre} • ${latestMem.plan.tipo_plan}`
                : 'Directorio de Alumnos Registrados'
            }
            statusBadge={
              <span className={`detail-status-pill ${isActivo ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
                {isActivo ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                <span>{isActivo ? 'Membresía Activa' : 'Sin Membresía / Vencido'}</span>
              </span>
            }
            fields={[
              {
                label: 'Cédula de Identidad',
                value: selectedClienteForDetail.cedula,
                icon: <ShieldCheck size={16} />,
                isMono: true,
              },
              {
                label: 'Teléfono / Celular',
                value: (
                  <a
                    href={`tel:${selectedClienteForDetail.telefono}`}
                    style={{ color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 600 }}
                  >
                    {selectedClienteForDetail.telefono}
                  </a>
                ),
                icon: <Phone size={16} />,
              },
              {
                label: 'Plan Actual',
                value: latestMem?.plan ? (
                  `${latestMem.plan.tipo_plan} ($${Number(latestMem.plan.precio).toFixed(2)})`
                ) : (
                  <em className="text-dim">Ninguno asignado</em>
                ),
                icon: <CreditCard size={16} />,
              },
              {
                label: 'Horario Asignado',
                value: latestMem?.horario ? (
                  `${latestMem.horario.dias} (${latestMem.horario.hora_inicio} - ${latestMem.horario.hora_fin})`
                ) : (
                  <em className="text-dim">Horario Libre / Sin asignar</em>
                ),
                icon: <Clock size={16} />,
              },
              {
                label: 'Vigencia de Membresía',
                value: latestMem?.fecha_fin ? (
                  `Hasta el ${new Date(latestMem.fecha_fin).toLocaleDateString('es-EC', { dateStyle: 'long' })}`
                ) : latestMem?.fecha_inicio ? (
                  `Inició: ${new Date(latestMem.fecha_inicio).toLocaleDateString('es-EC')}`
                ) : (
                  'No registra fechas activas'
                ),
                icon: <Calendar size={16} />,
                fullWidth: true,
              },
            ]}
            extraContent={
              (selectedClienteForDetail.devolucion_pendiente || (selectedClienteForDetail.membresias && selectedClienteForDetail.membresias.length > 0)) ? (
                <div>
                {selectedClienteForDetail.devolucion_pendiente && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.85rem',
                      padding: '0.85rem 1rem',
                      borderRadius: '10px',
                      background: 'rgba(239, 68, 68, 0.08)',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      color: '#EF4444',
                      marginBottom: '1rem',
                    }}
                  >
                    <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.86rem', width: '100%' }}>
                      <strong style={{ color: '#F87171' }}>Devolución Pendiente por Retiro de Docente</strong>
                      <span>
                        El docente titular <strong>{selectedClienteForDetail.devolucion_pendiente.instructor_nombre}</strong> se retiró de la disciplina <strong>{selectedClienteForDetail.devolucion_pendiente.servicio_nombre}</strong>.
                      </span>
                      <span style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>
                        Corresponde reembolso a favor del alumno de <strong>${Number(selectedClienteForDetail.devolucion_pendiente.monto_devolucion).toFixed(2)}</strong> por {selectedClienteForDetail.devolucion_pendiente.semanas_no_impartidas} semana(s) no dictadas.
                      </span>
                      <div style={{ marginTop: '0.4rem' }}>
                        <Button
                          size="sm"
                          variant="danger"
                          type="button"
                          onClick={() => {
                            setDevolucionTarget({
                              membresia_id: selectedClienteForDetail.devolucion_pendiente!.membresia_id,
                              cliente_nombre: selectedClienteForDetail.nombre,
                              servicio_nombre: selectedClienteForDetail.devolucion_pendiente!.servicio_nombre,
                              semanas_no_impartidas: selectedClienteForDetail.devolucion_pendiente!.semanas_no_impartidas,
                              dias_restantes: selectedClienteForDetail.devolucion_pendiente!.dias_restantes,
                              monto_devolucion: selectedClienteForDetail.devolucion_pendiente!.monto_devolucion,
                              motivo: selectedClienteForDetail.devolucion_pendiente!.motivo,
                            });
                            setShowReembolsoModal(true);
                          }}
                        >
                          <DollarSign size={14} />
                          <span>Efectuar Reembolso en Caja</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                  {selectedClienteForDetail.membresias && selectedClienteForDetail.membresias.length > 0 && (
                    <div style={{ marginTop: '0.5rem' }}>
                      <span className="detail-card-label" style={{ marginBottom: '0.5rem' }}>
                        <Dumbbell size={16} />
                        <span>Historial de Planes Registrados ({selectedClienteForDetail.membresias.length})</span>
                      </span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                        {selectedClienteForDetail.membresias.map((m) => (
                          <div
                            key={m.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '0.6rem 0.85rem',
                              background: 'rgba(255,255,255,0.02)',
                              border: '1px solid var(--color-border)',
                              borderRadius: 'var(--radius-md)',
                              fontSize: '0.85rem',
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>
                                {m.plan?.servicio?.nombre || 'Disciplina'} — {m.plan?.tipo_plan || 'Plan'}
                              </span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)' }}>
                                {m.fecha_fin ? `Vence: ${new Date(m.fecha_fin).toLocaleDateString('es-EC')}` : 'Sin fecha fin'}
                              </span>
                            </div>
                            <span
                              className={`detail-status-pill ${m.estado === 'ACTIVA' ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}
                              style={{ padding: '2px 8px', fontSize: '0.7rem' }}
                            >
                              {m.estado}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : undefined
            }
          />
        );
      })()}

      {/* 4. Modal: Crear / Editar Alumno */}
      <Modal
        isOpen={showClienteModal}
        onClose={() => setShowClienteModal(false)}
        title={editingCliente ? 'Editar Alumno' : 'Nuevo Alumno en Directorio'}
        icon={<Users size={20} />}
        maxWidth="600px"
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
          {/* Nombres y Apellidos */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Nombres y Apellidos Completos: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><User size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                placeholder="ej. Mateo Alejandro Vera"
                value={nombre}
                onChange={(e) => setNombre(formatNombreInput(e.target.value))}
                required
                minLength={3}
                maxLength={40}
                autoFocus
              />
            </div>
            <FieldHint variant="inline">
              De 3 a 40 caracteres (solo letras y hasta 4 palabras).
            </FieldHint>
          </div>

          <div className="grid-2-cols gap-xl">
            {/* Cédula / Identificación */}
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Cédula / Identificación: <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><CreditCard size={18} /></div>
                <input
                  type="text"
                  className="enterprise-input input-with-icon input-mono"
                  placeholder="ej. 0928345612"
                  value={cedula}
                  onChange={(e) => setCedula(formatCedulaInput(e.target.value))}
                  required
                  maxLength={10}
                />
              </div>
              <FieldHint variant="inline">
                10 dígitos numéricos (Cédula ecuatoriana válida).
              </FieldHint>
            </div>

            {/* Teléfono / WhatsApp */}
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
                  value={telefono}
                  onChange={(e) => setTelefono(formatPhoneInput(e.target.value))}
                  required
                />
              </div>
              <FieldHint variant="inline">
                Número celular (ej: 99 999 9999). Prefijo +593 automático.
              </FieldHint>
            </div>
          </div>
        </form>
      </Modal>

      {/* 5. Modal: Reembolso Formal en Caja por Retiro de Docente */}
      <ReembolsoMembresiaModal
        isOpen={showReembolsoModal}
        onClose={() => {
          setShowReembolsoModal(false);
          setDevolucionTarget(null);
        }}
        onSuccess={() => {
          setShowReembolsoModal(false);
          setDevolucionTarget(null);
          setSelectedClienteForDetail(null);
          loadData();
        }}
        devolucionData={devolucionTarget}
      />
    </div>
  );
};
