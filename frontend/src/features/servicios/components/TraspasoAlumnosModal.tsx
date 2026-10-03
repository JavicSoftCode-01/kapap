import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from '../../../components/Modal';
import { Button } from '../../../components/Button';
import { useToast } from '../../../components/ToastContext';
import { fetchApi } from '../../../services/api';
import { 
  Users, 
  ArrowRight, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  UserCheck, 
  Sparkles,
  Calendar,
  Layers
} from 'lucide-react';
import '../../../styles/features/Servicios.css';

interface AlumnoMembresia {
  membresia_id: number;
  cliente_id: number;
  cliente: {
    id: number;
    nombre: string;
    cedula: string;
    telefono?: string | null;
  };
  plan?: {
    id: number;
    tipo_plan: string;
    servicio?: {
      id: number;
      nombre: string;
    };
  };
  horario?: {
    id: number;
    dias: string;
    hora_inicio: string;
    hora_fin: string;
    instructor?: {
      id: number;
      nombre: string;
      cargo?: string | null;
    } | null;
  } | null;
}

interface TraspasoAlumnosModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  servicios: Array<{
    id: number;
    nombre: string;
    cupo_maximo?: number;
    horarios: Array<{
      id: number;
      dias: string;
      hora_inicio: string;
      hora_fin: string;
      cupo_maximo: number;
      cupos_ocupados?: number;
      cupos_disponibles?: number;
      instructor_id?: number | null;
      instructor?: {
        id: number;
        nombre: string;
        cargo?: string | null;
        estado?: boolean;
        fecha_cese?: string | null;
      } | null;
    }>;
  }>;
  initialHorarioOrigenId?: number | null;
  initialDocenteOrigenId?: number | null;
}

export const TraspasoAlumnosModal: React.FC<TraspasoAlumnosModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  servicios,
  initialHorarioOrigenId,
  initialDocenteOrigenId,
}) => {
  const { showToast } = useToast();

  const [origenHorarioId, setOrigenHorarioId] = useState<number | null>(initialHorarioOrigenId || null);
  const [destinoHorarioId, setDestinoHorarioId] = useState<number | null>(null);

  const [alumnosOrigen, setAlumnosOrigen] = useState<AlumnoMembresia[]>([]);
  const [alumnosDestino, setAlumnosDestino] = useState<AlumnoMembresia[]>([]);
  const [selectedAlumnoIds, setSelectedAlumnoIds] = useState<number[]>([]);
  const [transferredAlumnoIds, setTransferredAlumnoIds] = useState<number[]>([]);

  const [loadingOrigen, setLoadingOrigen] = useState(false);
  const [loadingDestino, setLoadingDestino] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Lista aplanada de todos los horarios con su servicio e instructor
  const allHorarios = useMemo(() => {
    const list: Array<{
      horario_id: number;
      servicio_id: number;
      servicio_nombre: string;
      dias: string;
      hora_inicio: string;
      hora_fin: string;
      cupo_maximo: number;
      cupos_disponibles: number;
      instructor_id: number | null;
      instructor_nombre: string;
      instructor_activo: boolean;
    }> = [];

    for (const s of servicios) {
      for (const h of s.horarios || []) {
        const inst = h.instructor;
        const activo = Boolean(inst && inst.estado !== false && !inst.fecha_cese);
        list.push({
          horario_id: h.id,
          servicio_id: s.id,
          servicio_nombre: s.nombre,
          dias: h.dias,
          hora_inicio: h.hora_inicio,
          hora_fin: h.hora_fin,
          cupo_maximo: h.cupo_maximo,
          cupos_disponibles: h.cupos_disponibles ?? Math.max(0, h.cupo_maximo - (h.cupos_ocupados || 0)),
          instructor_id: h.instructor_id || null,
          instructor_nombre: inst ? inst.nombre : 'Sin docente asignado',
          instructor_activo: activo,
        });
      }
    }
    return list;
  }, [servicios]);

  // Si se pasa un initialHorarioOrigenId, sincronizar
  useEffect(() => {
    if (initialHorarioOrigenId) {
      setOrigenHorarioId(initialHorarioOrigenId);
    } else if (allHorarios.length > 0 && !origenHorarioId) {
      setOrigenHorarioId(allHorarios[0].horario_id);
    }
  }, [initialHorarioOrigenId, allHorarios]);

  // Cargar alumnos de la clase de origen
  useEffect(() => {
    if (!origenHorarioId) {
      setAlumnosOrigen([]);
      setSelectedAlumnoIds([]);
      return;
    }

    let isMounted = true;
    setLoadingOrigen(true);
    fetchApi(`/servicios/horarios/${origenHorarioId}/alumnos`)
      .then((res) => {
        if (!isMounted) return;
        const list = res.data || [];
        setAlumnosOrigen(list);
        // Por defecto, seleccionar todos los alumnos de la clase afectada
        setSelectedAlumnoIds(list.map((m: any) => m.cliente_id));
      })
      .catch((err) => {
        if (!isMounted) return;
        showToast(err.message || 'Error al cargar alumnos de origen', 'error');
      })
      .finally(() => {
        if (isMounted) setLoadingOrigen(false);
      });

    return () => {
      isMounted = false;
    };
  }, [origenHorarioId, showToast]);

  // Cargar alumnos del horario de destino
  useEffect(() => {
    if (!destinoHorarioId) {
      setAlumnosDestino([]);
      return;
    }

    let isMounted = true;
    setLoadingDestino(true);
    fetchApi(`/servicios/horarios/${destinoHorarioId}/alumnos`)
      .then((res) => {
        if (!isMounted) return;
        setAlumnosDestino(res.data || []);
      })
      .catch((err) => {
        if (!isMounted) return;
        showToast(err.message || 'Error al cargar alumnos de destino', 'error');
      })
      .finally(() => {
        if (isMounted) setLoadingDestino(false);
      });

    return () => {
      isMounted = false;
    };
  }, [destinoHorarioId, showToast]);

  const origenInfo = useMemo(() => {
    return allHorarios.find((h) => h.horario_id === origenHorarioId) || null;
  }, [allHorarios, origenHorarioId]);

  const destinoInfo = useMemo(() => {
    return allHorarios.find((h) => h.horario_id === destinoHorarioId) || null;
  }, [allHorarios, destinoHorarioId]);

  // Opciones de destino válidas (excluye el horario de origen y horarios sin instructor activo)
  const destinosDisponibles = useMemo(() => {
    return allHorarios.filter((h) => h.horario_id !== origenHorarioId && h.instructor_activo);
  }, [allHorarios, origenHorarioId]);

  const toggleSelectAll = () => {
    if (selectedAlumnoIds.length === alumnosOrigen.length) {
      setSelectedAlumnoIds([]);
    } else {
      setSelectedAlumnoIds(alumnosOrigen.map((a) => a.cliente_id));
    }
  };

  const toggleSelectAlumno = (clienteId: number) => {
    setSelectedAlumnoIds((prev) =>
      prev.includes(clienteId) ? prev.filter((id) => id !== clienteId) : [...prev, clienteId]
    );
  };

  const handleExecuteTransfer = async () => {
    if (!origenHorarioId || !destinoHorarioId) {
      showToast('Seleccione el horario de origen y el horario de destino.', 'error');
      return;
    }
    if (selectedAlumnoIds.length === 0) {
      showToast('Seleccione al menos un alumno para traspasar.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetchApi('/servicios/traspasar-alumnos', {
        method: 'POST',
        body: JSON.stringify({
          horario_origen_id: origenHorarioId,
          horario_destino_id: destinoHorarioId,
          alumno_ids: selectedAlumnoIds,
        }),
      });

      showToast(res.message || 'Alumnos traspasados exitosamente', 'success');
      setTransferredAlumnoIds([...selectedAlumnoIds]);

      // Refrescar ambas columnas
      const [resOrigen, resDestino] = await Promise.all([
        fetchApi(`/servicios/horarios/${origenHorarioId}/alumnos`),
        fetchApi(`/servicios/horarios/${destinoHorarioId}/alumnos`),
      ]);
      setAlumnosOrigen(resOrigen.data || []);
      setAlumnosDestino(resDestino.data || []);
      setSelectedAlumnoIds([]);

      setTimeout(() => {
        onSuccess();
      }, 1800);
    } catch (err: any) {
      showToast(err.message || 'No fue posible completar el traspaso', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Traspaso Inteligente de Alumnos entre Clases & Docentes"
      icon={<Users size={22} />}
      maxWidth="1100px"
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
          <span style={{ fontSize: '0.9rem', color: '#94a3b8' }}>
            {selectedAlumnoIds.length} alumno(s) seleccionado(s) para traspasar
          </span>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cerrar
            </Button>
            <Button
              variant="primary"
              onClick={handleExecuteTransfer}
              disabled={submitting || !destinoHorarioId || selectedAlumnoIds.length === 0}
            >
              {submitting ? 'Procesando Traspaso...' : `Confirmar Traspaso (${selectedAlumnoIds.length})`}
            </Button>
          </div>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Banner explicativo */}
        <div
          style={{
            background: 'rgba(59, 130, 246, 0.08)',
            border: '1px solid rgba(59, 130, 246, 0.25)',
            borderRadius: '10px',
            padding: '0.85rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
          }}
        >
          <Sparkles size={22} style={{ color: '#38bdf8', flexShrink: 0 }} />
          <div style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: '1.4' }}>
            <strong>Reubicación de Clientes sin Costo:</strong> Transfiere alumnos afectados por cese/salida de docente o cambio de horario. Su período pagado se mantiene intacto sin alterar ventas ni generar descuadres contables.
          </div>
        </div>

        {/* Panel Dual: Origen (Izquierda) y Destino (Derecha) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            gap: '1rem',
            alignItems: 'stretch',
          }}
        >
          {/* COLUMNA IZQUIERDA: ORIGEN */}
          <div
            style={{
              background: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: '10px',
              padding: '1.1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#f87171' }}>
                1. Clase de Origen (Afectada / Actual)
              </span>
              {alumnosOrigen.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#38bdf8',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    textDecoration: 'underline',
                  }}
                >
                  {selectedAlumnoIds.length === alumnosOrigen.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
                </button>
              )}
            </div>

            {/* Selector de Horario Origen */}
            <select
              value={origenHorarioId || ''}
              onChange={(e) => setOrigenHorarioId(Number(e.target.value))}
              className="enterprise-input"
              style={{ fontSize: '0.88rem', padding: '0.5rem 0.75rem' }}
            >
              {allHorarios.map((h) => (
                <option key={h.horario_id} value={h.horario_id}>
                  {h.servicio_nombre} | {h.dias} ({h.hora_inicio} - {h.hora_fin}) — {h.instructor_nombre} {!h.instructor_activo ? '⚠️ CESE' : ''}
                </option>
              ))}
            </select>

            {/* Tarjeta resumen origen */}
            {origenInfo && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  borderRadius: '8px',
                  padding: '0.65rem 0.85rem',
                  fontSize: '0.82rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.3rem',
                }}
              >
                <div><strong>Disciplina:</strong> {origenInfo.servicio_nombre}</div>
                <div><strong>Horario:</strong> {origenInfo.dias} ({origenInfo.hora_inicio} - {origenInfo.hora_fin})</div>
                <div>
                  <strong>Docente Titular:</strong> {origenInfo.instructor_nombre}{' '}
                  {!origenInfo.instructor_activo && (
                    <span style={{ color: '#ef4444', fontWeight: 700 }}>(Docente Cesado / Inactivo)</span>
                  )}
                </div>
                <div><strong>Alumnos Inscritos:</strong> {alumnosOrigen.length}</div>
              </div>
            )}

            {/* Lista de Alumnos en Origen */}
            <div style={{ flex: 1, minHeight: '260px', maxHeight: '340px', overflowY: 'auto' }}>
              {loadingOrigen ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                  Cargando alumnos de la clase...
                </div>
              ) : alumnosOrigen.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748b' }}>
                  No hay alumnos activos inscritos en esta clase.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {alumnosOrigen.map((al) => {
                    const isSelected = selectedAlumnoIds.includes(al.cliente_id);
                    return (
                      <div
                        key={al.membresia_id}
                        onClick={() => toggleSelectAlumno(al.cliente_id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem',
                          padding: '0.6rem 0.85rem',
                          background: isSelected ? 'rgba(56, 189, 248, 0.12)' : 'rgba(30, 41, 59, 0.6)',
                          border: isSelected ? '1px solid #38bdf8' : '1px solid #334155',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          style={{ cursor: 'pointer' }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#f8fafc' }}>
                            {al.cliente.nombre}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                            CI: {al.cliente.cedula} • Plan: {al.plan?.tipo_plan || 'Mensual'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* FLECHA DIVISORIA CENTRAL */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              color: '#38bdf8',
            }}
          >
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                background: 'rgba(56, 189, 248, 0.15)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ArrowRight size={22} />
            </div>
          </div>

          {/* COLUMNA DERECHA: DESTINO */}
          <div
            style={{
              background: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: '10px',
              padding: '1.1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#10b981' }}>
                2. Horario / Docente Destino (Receptor)
              </span>
              <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                {destinoInfo ? `Cupos disponibles: ${destinoInfo.cupos_disponibles}` : ''}
              </span>
            </div>

            {/* Selector de Horario Destino */}
            <select
              value={destinoHorarioId || ''}
              onChange={(e) => setDestinoHorarioId(Number(e.target.value) || null)}
              className="enterprise-input"
              style={{ fontSize: '0.88rem', padding: '0.5rem 0.75rem' }}
            >
              <option value="">-- Seleccionar horario / docente receptor --</option>
              {destinosDisponibles.map((h) => (
                <option key={h.horario_id} value={h.horario_id}>
                  {h.servicio_nombre} | {h.dias} ({h.hora_inicio} - {h.hora_fin}) — {h.instructor_nombre}
                </option>
              ))}
            </select>

            {/* Tarjeta resumen destino */}
            {destinoInfo && (
              <div
                style={{
                  background: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  borderRadius: '8px',
                  padding: '0.65rem 0.85rem',
                  fontSize: '0.82rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.3rem',
                }}
              >
                <div><strong>Disciplina:</strong> {destinoInfo.servicio_nombre}</div>
                <div><strong>Horario:</strong> {destinoInfo.dias} ({destinoInfo.hora_inicio} - {destinoInfo.hora_fin})</div>
                <div><strong>Docente:</strong> {destinoInfo.instructor_nombre} <span style={{ color: '#10b981' }}>✓ Activo</span></div>
                <div><strong>Aforo Total:</strong> {destinoInfo.cupo_maximo} alumnos (Libres: {destinoInfo.cupos_disponibles})</div>
              </div>
            )}

            {/* Lista de Alumnos en Destino */}
            <div style={{ flex: 1, minHeight: '260px', maxHeight: '340px', overflowY: 'auto' }}>
              {loadingDestino ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                  Cargando alumnos del horario destino...
                </div>
              ) : !destinoHorarioId ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748b' }}>
                  Selecciona una clase receptora para previsualizar los alumnos y disponibilidad.
                </div>
              ) : alumnosDestino.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748b' }}>
                  Esta clase no tiene alumnos aún. ¡Lista para recibir los traspasos!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {alumnosDestino.map((al) => {
                    const isNewTransfer = transferredAlumnoIds.includes(al.cliente_id);
                    return (
                      <div
                        key={al.membresia_id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.6rem 0.85rem',
                          background: isNewTransfer ? 'rgba(16, 185, 129, 0.14)' : 'rgba(30, 41, 59, 0.4)',
                          border: isNewTransfer ? '2px solid #10b981' : '1px solid #334155',
                          borderRadius: '8px',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#f8fafc' }}>
                            {al.cliente.nombre}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                            CI: {al.cliente.cedula} • Plan: {al.plan?.tipo_plan || 'Mensual'}
                          </div>
                        </div>
                        {isNewTransfer && (
                          <span
                            style={{
                              background: '#10b981',
                              color: '#ffffff',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              padding: '0.2rem 0.5rem',
                              borderRadius: '4px',
                            }}
                          >
                            ✨ Nuevo Transferido
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
