import React, { useState, useMemo, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Check, Plus, Trash2, Clock, Calendar } from 'lucide-react';
import './styles/AsistenciaGrid.css';

export interface ExtraHourSlot {
  id: string;
  entrada: string;
  salida: string;
  checked: boolean;
}

export interface DayAttendanceData {
  fecha: string;
  normalSlots: string[]; // franjas regulares marcadas, ej. ["08:00 - 09:00"]
  extraSlots: ExtraHourSlot[]; // franjas extras
  totalHorasNormales: number;
  totalHorasExtras: number;
  totalHoras: number;
}

interface AsistenciaGridProps {
  horarioLaboral?: string | null;
  tarifaHora?: number;
  isModalidadHora?: boolean;
  selectedDate?: string;
  onSaveDay?: (data: {
    fecha: string;
    hora_entrada: string | null;
    hora_salida: string | null;
    horas_trabajadas: number;
    detalles_horas: string[];
  }) => Promise<void>;
  existingHistory?: any[];
  onAttendanceUpdated?: () => void;
}

const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// Genera franjas consecutivas de exactamente 1 hora entre entrada y salida
export const generateHourlySlots = (entrada: string, salida: string): string[] => {
  const slots: string[] = [];
  if (!entrada || !salida) return slots;

  const [h1, m1] = entrada.split(':').map(Number);
  const [h2, m2] = salida.split(':').map(Number);
  if (isNaN(h1) || isNaN(h2)) return slots;

  const startMin = h1 * 60 + (m1 || 0);
  const endMin = h2 * 60 + (m2 || 0);
  if (endMin <= startMin) return slots;

  let current = startMin;
  while (current < endMin) {
    let next = current + 60;
    if (next > endMin) next = endMin;

    const startH = Math.floor(current / 60);
    const startM = current % 60;
    const endH = Math.floor(next / 60);
    const endM = next % 60;

    const str1 = `${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')}`;
    const str2 = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

    slots.push(`${str1} - ${str2}`);
    current = next;
  }

  return slots;
};

// Calcula la hora consecutiva (+1h) sin fugas
export const getNextConsecutiveHour = (lastHourStr: string): { entrada: string; salida: string } => {
  if (!lastHourStr) return { entrada: '17:00', salida: '18:00' };

  let [h, m] = lastHourStr.split(':').map(Number);
  if (isNaN(h)) return { entrada: '17:00', salida: '18:00' };

  const entrada = `${String(h).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`;
  const nextH = (h + 1) % 24;
  const salida = `${String(nextH).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`;

  return { entrada, salida };
};

export const AsistenciaGrid: React.FC<AsistenciaGridProps> = ({
  horarioLaboral,
  tarifaHora = 0,
  isModalidadHora = false,
  selectedDate,
  onSaveDay,
  existingHistory = [],
  onAttendanceUpdated,
}) => {
  // Manejo de la semana activa (referencia de fecha)
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => {
    const d = selectedDate ? new Date(selectedDate) : new Date();
    // Ajustar al lunes de la semana
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday;
  });

  // Estado de franjas seleccionadas por fecha: { "2026-09-06": ["08:00 - 09:00", ...] }
  const [checkedNormalSlots, setCheckedNormalSlots] = useState<Record<string, string[]>>({});
  // Estado de horas extras por fecha: { "2026-09-06": [{ id, entrada, salida, checked }, ...] }
  const [extraHoursByDay, setExtraHoursByDay] = useState<Record<string, ExtraHourSlot[]>>({});

  // Desglosar turnos del horario del empleado
  const turnos = useMemo(() => {
    const raw = horarioLaboral || '08:00 - 17:00';
    const result: { id: number; label: string; entrada: string; salida: string; slots: string[] }[] = [];

    if (raw.includes('/')) {
      const parts = raw.split('/');
      const t1 = parts[0].trim().split('-');
      const t2 = parts[1].trim().split('-');
      if (t1.length === 2) {
        result.push({
          id: 1,
          label: 'Turno 1',
          entrada: t1[0].trim(),
          salida: t1[1].trim(),
          slots: generateHourlySlots(t1[0].trim(), t1[1].trim()),
        });
      }
      if (t2.length === 2) {
        result.push({
          id: 2,
          label: 'Turno 2',
          entrada: t2[0].trim(),
          salida: t2[1].trim(),
          slots: generateHourlySlots(t2[0].trim(), t2[1].trim()),
        });
      }
    } else {
      const parts = raw.trim().split('-');
      if (parts.length === 2) {
        result.push({
          id: 1,
          label: 'Jornada Regular',
          entrada: parts[0].trim(),
          salida: parts[1].trim(),
          slots: generateHourlySlots(parts[0].trim(), parts[1].trim()),
        });
      }
    }

    return result;
  }, [horarioLaboral]);

  // Lista de días de la semana actual (7 días)
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }).map((_, idx) => {
      const d = new Date(currentWeekStart);
      d.setDate(d.getDate() + idx);
      const dateStr = d.toISOString().split('T')[0];
      return {
        diaNombre: DIAS_SEMANA[idx],
        dateStr,
        dayNum: d.getDate(),
        monthNum: d.getMonth() + 1,
        fullDate: d,
      };
    });
  }, [currentWeekStart]);

  // Inicializar estados con el historial existente si existe
  useEffect(() => {
    if (!existingHistory || existingHistory.length === 0) return;

    const normalMap: Record<string, string[]> = {};
    const extraMap: Record<string, ExtraHourSlot[]> = {};

    existingHistory.forEach((rec) => {
      const dateStr = String(rec.fecha).split('T')[0];
      let details: string[] = [];
      try {
        if (rec.detalles_horas) {
          const parsed = JSON.parse(rec.detalles_horas);
          details = Array.isArray(parsed) ? parsed : [rec.detalles_horas];
        }
      } catch {
        details = rec.detalles_horas ? [rec.detalles_horas] : [];
      }

      const regularSlots: string[] = [];
      const extras: ExtraHourSlot[] = [];

      details.forEach((item: string) => {
        if (item.includes('Hora Extra')) {
          const match = item.match(/\((.*?)\)/);
          const range = match ? match[1].split(' - ') : null;
          if (range && range.length === 2) {
            extras.push({
              id: `${dateStr}_${Date.now()}_${Math.random()}`,
              entrada: range[0].trim(),
              salida: range[1].replace(/- \d+(\.\d+)?h/, '').trim(),
              checked: true,
            });
          } else {
            extras.push({
              id: `${dateStr}_${Date.now()}_${Math.random()}`,
              entrada: '17:00',
              salida: '18:00',
              checked: true,
            });
          }
        } else {
          regularSlots.push(item.trim());
        }
      });

      if (regularSlots.length > 0) {
        normalMap[dateStr] = regularSlots;
      }
      if (extras.length > 0) {
        extraMap[dateStr] = extras;
      }
    });

    setCheckedNormalSlots((prev) => ({ ...prev, ...normalMap }));
    setExtraHoursByDay((prev) => ({ ...prev, ...extraMap }));
  }, [existingHistory]);

  // Toggle de un slot regular
  const handleToggleNormalSlot = (dateStr: string, slot: string) => {
    setCheckedNormalSlots((prev) => {
      const current = prev[dateStr] || [];
      const updated = current.includes(slot) ? current.filter((s) => s !== slot) : [...current, slot];
      return { ...prev, [dateStr]: updated };
    });
  };

  // Toggle de todo el día
  const handleToggleFullDay = (dateStr: string) => {
    const allSlots = turnos.flatMap((t) => t.slots);
    const current = checkedNormalSlots[dateStr] || [];
    const isAllSelected = allSlots.length > 0 && current.length >= allSlots.length;

    setCheckedNormalSlots((prev) => ({
      ...prev,
      [dateStr]: isAllSelected ? [] : [...allSlots],
    }));

    // También toggleamos las horas extras del día si hay
    setExtraHoursByDay((prev) => {
      const dayExtras = prev[dateStr] || [];
      return {
        ...prev,
        [dateStr]: dayExtras.map((e) => ({ ...e, checked: !isAllSelected })),
      };
    });
  };

  // Agregar Hora Extra Consecutiva al final de la columna
  const handleAddExtraHour = (dateStr: string) => {
    const dayExtras = extraHoursByDay[dateStr] || [];

    // Determinar la última hora registrada para ese día
    let lastSalida = '';
    if (dayExtras.length > 0) {
      lastSalida = dayExtras[dayExtras.length - 1].salida;
    } else if (turnos.length > 0) {
      lastSalida = turnos[turnos.length - 1].salida;
    }

    const { entrada, salida } = getNextConsecutiveHour(lastSalida);

    const newExtra: ExtraHourSlot = {
      id: `${dateStr}_${Date.now()}_${Math.random()}`,
      entrada,
      salida,
      checked: true,
    };

    setExtraHoursByDay((prev) => ({
      ...prev,
      [dateStr]: [...(prev[dateStr] || []), newExtra],
    }));
  };

  // Eliminar hora extra
  const handleDeleteExtraHour = (dateStr: string, extraId: string) => {
    setExtraHoursByDay((prev) => ({
      ...prev,
      [dateStr]: (prev[dateStr] || []).filter((e) => e.id !== extraId),
    }));
  };

  // Toggle hora extra individual
  const handleToggleExtraHour = (dateStr: string, extraId: string) => {
    setExtraHoursByDay((prev) => ({
      ...prev,
      [dateStr]: (prev[dateStr] || []).map((e) => (e.id === extraId ? { ...e, checked: !e.checked } : e)),
    }));
  };

  // Cálculo de métricas de la semana actual
  const weekTotals = useMemo(() => {
    let normales = 0;
    let extras = 0;

    weekDays.forEach((wd) => {
      const nSlots = checkedNormalSlots[wd.dateStr] || [];
      normales += nSlots.length;

      const eSlots = (extraHoursByDay[wd.dateStr] || []).filter((e) => e.checked);
      extras += eSlots.length;
    });

    return {
      normales,
      extras,
      total: normales + extras,
      montoEstimado: (normales + extras) * tarifaHora,
    };
  }, [weekDays, checkedNormalSlots, extraHoursByDay, tarifaHora]);

  // Guardar asistencia del día seleccionado
  const handleSaveCurrentDay = async (dateStr: string) => {
    if (!onSaveDay) return;

    const normal = checkedNormalSlots[dateStr] || [];
    const extras = (extraHoursByDay[dateStr] || []).filter((e) => e.checked);
    const totalHoras = normal.length + extras.length;

    const detalles: string[] = [...normal];
    extras.forEach((e) => {
      detalles.push(`Hora Extra (${e.entrada} a ${e.salida} - 1h)`);
    });

    let minEntrada: string | null = null;
    let maxSalida: string | null = null;

    if (normal.length > 0) {
      const first = normal[0].split(' - ')[0];
      const last = normal[normal.length - 1].split(' - ')[1];
      minEntrada = first;
      maxSalida = last;
    }
    if (extras.length > 0) {
      if (!minEntrada) minEntrada = extras[0].entrada;
      maxSalida = extras[extras.length - 1].salida;
    }

    await onSaveDay({
      fecha: dateStr,
      hora_entrada: minEntrada,
      hora_salida: maxSalida,
      horas_trabajadas: totalHoras,
      detalles_horas: detalles,
    });

    if (onAttendanceUpdated) onAttendanceUpdated();
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="asis-grid-container">
      {/* Barra Superior con Navegación de Semanas y Métricas */}
      <div className="asis-grid-header-toolbar">
        <div className="asis-grid-nav">
          <button
            type="button"
            className="asis-grid-nav-btn"
            onClick={() => {
              const prev = new Date(currentWeekStart);
              prev.setDate(prev.getDate() - 7);
              setCurrentWeekStart(prev);
            }}
            title="Semana Anterior"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="asis-grid-week-title flex-align-center gap-xs">
            <Calendar size={16} className="text-primary" />
            Semana del {weekDays[0].dayNum}/{weekDays[0].monthNum} al {weekDays[6].dayNum}/{weekDays[6].monthNum}
          </span>
          <button
            type="button"
            className="asis-grid-nav-btn"
            onClick={() => {
              const next = new Date(currentWeekStart);
              next.setDate(next.getDate() + 7);
              setCurrentWeekStart(next);
            }}
            title="Semana Siguiente"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="asis-grid-stats">
          <div className="asis-grid-stat-badge asis-grid-stat-badge--normal">
            <Clock size={13} />
            <span>Regulares: <strong>{weekTotals.normales}h</strong></span>
          </div>
          <div className="asis-grid-stat-badge asis-grid-stat-badge--extra">
            <Plus size={13} />
            <span>Extras: <strong>{weekTotals.extras}h</strong></span>
          </div>
          {isModalidadHora && tarifaHora > 0 && (
            <div className="asis-grid-stat-badge" style={{ color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.25)' }}>
              <span>Total Est.: <strong>${weekTotals.montoEstimado.toFixed(2)}</strong></span>
            </div>
          )}
        </div>
      </div>

      {/* Cuadrícula Horizontal de Días (Columnas) */}
      <div className="asis-grid-scroll">
        {weekDays.map((wd) => {
          const isToday = wd.dateStr === todayStr;
          const checkedNormals = checkedNormalSlots[wd.dateStr] || [];
          const dayExtras = extraHoursByDay[wd.dateStr] || [];
          const checkedExtras = dayExtras.filter((e) => e.checked);
          const totalDayHoras = checkedNormals.length + checkedExtras.length;

          return (
            <div key={wd.dateStr} className={`asis-grid-column ${isToday ? 'today' : ''}`}>
              {/* Cabecera del Día */}
              <div className="asis-grid-col-header">
                <div className="asis-grid-col-header-top">
                  <span className="asis-grid-day-name">{wd.diaNombre}</span>
                  <button
                    type="button"
                    className="asis-grid-col-toggle-btn"
                    onClick={() => handleToggleFullDay(wd.dateStr)}
                  >
                    Marcar/Desmarcar
                  </button>
                </div>
                <div className="flex-align-center justify-between">
                  <span className="asis-grid-day-date">
                    {wd.dayNum} / {wd.monthNum} {isToday ? '(Hoy)' : ''}
                  </span>
                  <div className="asis-grid-col-substats">
                    <span className="text-primary-light fw-700">{checkedNormals.length}h</span>
                    {checkedExtras.length > 0 && (
                      <span className="text-success fw-700">+{checkedExtras.length}h ext</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Lista de Filas de 1 Hora Consecutiva */}
              <div className="asis-grid-slots-list">
                {turnos.map((turno, tIdx) => (
                  <React.Fragment key={turno.id}>
                    {tIdx > 0 && (
                      <div className="asis-grid-receso-divider">
                        <span>Receso / Intermedio</span>
                      </div>
                    )}
                    {turno.slots.map((slot) => {
                      const isChecked = checkedNormals.includes(slot);
                      return (
                        <div
                          key={slot}
                          className={`asis-grid-slot-row ${isChecked ? 'checked' : ''}`}
                          onClick={() => handleToggleNormalSlot(wd.dateStr, slot)}
                        >
                          <span className="asis-grid-slot-time">{slot}</span>
                          <div className="asis-grid-slot-check">
                            {isChecked && <Check size={12} strokeWidth={3} />}
                          </div>
                        </div>
                      );
                    })}
                  </React.Fragment>
                ))}

                {/* Filas de Horas Extras Consecutivas */}
                {dayExtras.map((extra, eIdx) => (
                  <div
                    key={extra.id}
                    className={`asis-grid-slot-row asis-grid-slot-row--extra ${extra.checked ? 'checked' : ''}`}
                  >
                    <div
                      className="flex-align-center"
                      style={{ flex: 1 }}
                      onClick={() => handleToggleExtraHour(wd.dateStr, extra.id)}
                    >
                      <span className="asis-grid-slot-time">{extra.entrada} - {extra.salida}</span>
                      <span className="asis-grid-extra-tag">Extra #{eIdx + 1}</span>
                    </div>
                    <div className="flex-align-center gap-xs">
                      <div
                        className="asis-grid-slot-check"
                        onClick={() => handleToggleExtraHour(wd.dateStr, extra.id)}
                      >
                        {extra.checked && <Check size={12} strokeWidth={3} />}
                      </div>
                      <button
                        type="button"
                        className="asis-grid-delete-extra-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteExtraHour(wd.dateStr, extra.id);
                        }}
                        title="Eliminar hora extra"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Botón Ancho de Columna para Agregar Hora Extra Consecutiva */}
                <button
                  type="button"
                  className="asis-grid-add-extra-btn"
                  onClick={() => handleAddExtraHour(wd.dateStr)}
                  title="Añadir siguiente hora consecutiva sin saltos de tiempo"
                >
                  <Plus size={13} />
                  <span>Agregar hora extra</span>
                </button>

                {/* Botón de Guardar Asistencia de este Día */}
                {totalDayHoras > 0 && onSaveDay && (
                  <button
                    type="button"
                    className="btn btn-primary btn-small mt-xs"
                    style={{ fontSize: '0.72rem', padding: '0.35rem 0.5rem', width: '100%' }}
                    onClick={() => handleSaveCurrentDay(wd.dateStr)}
                  >
                    <Check size={13} /> Guardar ({totalDayHoras}h)
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
