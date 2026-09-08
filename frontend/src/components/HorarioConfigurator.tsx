import React, { useState, useMemo, useCallback } from 'react';
import { Clock, Calendar, Check } from 'lucide-react';
import './styles/HorarioConfigurator.css';
import './styles/AsistenciaGrid.css';

export interface HorarioDia {
  dia_semana: number; // 1 = Lunes, ..., 7 = Domingo
  hora_entrada: string;
  hora_salida: string;
  activo: boolean;
}

interface Props {
  horarios: HorarioDia[];
  onChange: (horarios: HorarioDia[]) => void;
  tipoPago?: string;
}

const DIAS = [
  { id: 1, nombre: 'Lunes' },
  { id: 2, nombre: 'Martes' },
  { id: 3, nombre: 'Miércoles' },
  { id: 4, nombre: 'Jueves' },
  { id: 5, nombre: 'Viernes' },
  { id: 6, nombre: 'Sábado' },
  { id: 7, nombre: 'Domingo' },
];

/** Genera franjas horarias consecutivas de 1h entre entrada y salida */
const generateHourlySlots = (entrada: string, salida: string): string[] => {
  const slots: string[] = [];
  if (!entrada || !salida) return slots;
  const [h1, m1] = entrada.split(':').map(Number);
  const [h2, m2] = salida.split(':').map(Number);
  if (isNaN(h1) || isNaN(h2)) return slots;

  const startMin = h1 * 60 + (m1 || 0);
  const endMin   = h2 * 60 + (m2 || 0);
  if (endMin <= startMin) return slots;

  let current = startMin;
  while (current < endMin) {
    const next   = Math.min(current + 60, endMin);
    const startH = Math.floor(current / 60);
    const startM = current % 60;
    const endH   = Math.floor(next / 60);
    const endM   = next % 60;
    slots.push(
      `${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')} - ` +
      `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`
    );
    current = next;
  }
  return slots;
};

/**
 * Inicializa el mapa de franjas marcadas a partir de los horarios persistidos.
 * Si un día activo tiene hora_entrada y hora_salida, reconstruye las franjas
 * que quedaban marcadas en la última sesión de guardado.
 */
const initCheckedFromHorarios = (
  horarios: HorarioDia[]
): Record<number, Set<string>> => {
  const map: Record<number, Set<string>> = {};
  for (const h of horarios) {
    if (h.activo && h.hora_entrada && h.hora_salida) {
      const slots = generateHourlySlots(h.hora_entrada, h.hora_salida);
      if (slots.length > 0) {
        map[h.dia_semana] = new Set(slots);
      }
    }
  }
  return map;
};

export const HorarioConfigurator: React.FC<Props> = ({ horarios, onChange, tipoPago }) => {
  const isHora = (tipoPago || '').toLowerCase().includes('hora');

  // Jornada base global — determina el rango de franjas visibles
  const [bulkEntrada, setBulkEntrada] = useState('08:00');
  const [bulkSalida,  setBulkSalida]  = useState(() => (isHora ? '09:00' : '17:00'));

  // Estado interno de franjas marcadas, inicializado desde los horarios existentes
  const [checkedSlotsByDay, setCheckedSlotsByDay] = useState<Record<number, Set<string>>>(
    () => initCheckedFromHorarios(horarios)
  );

  // Normaliza los 7 días (activo/descanso) desde los props
  const fullWeekHorarios = useMemo<HorarioDia[]>(() => {
    return DIAS.map((d) => {
      const existing = horarios.find((h) => Number(h.dia_semana) === d.id);
      if (existing) {
        return {
          dia_semana: d.id,
          hora_entrada: existing.hora_entrada || '08:00',
          hora_salida:  existing.hora_salida  || (isHora ? '09:00' : '17:00'),
          activo: existing.activo !== false,
        };
      }
      return {
        dia_semana: d.id,
        hora_entrada: '08:00',
        hora_salida:  isHora ? '09:00' : '17:00',
        activo: d.id <= 5, // Lun-Vie activos por defecto
      };
    });
  }, [horarios, isHora]);

  // Franjas visibles = rango de la jornada base
  const allDaySlots = useMemo(
    () => generateHourlySlots(bulkEntrada, bulkSalida),
    [bulkEntrada, bulkSalida]
  );

  // Métricas reactivas
  const activeDaysCount = useMemo(
    () => fullWeekHorarios.filter((h) => h.activo).length,
    [fullWeekHorarios]
  );

  const totalWeeklyHours = useMemo(() => {
    return fullWeekHorarios.reduce((acc, h) => {
      if (!h.activo) return acc;
      const checked = checkedSlotsByDay[h.dia_semana];
      return acc + (checked ? checked.size : 0);
    }, 0);
  }, [fullWeekHorarios, checkedSlotsByDay]);

  // Toggle activo/descanso de un día (clic en cabecera)
  const handleToggleDia = useCallback((diaId: number) => {
    const isCurrentlyActive = fullWeekHorarios.find((h) => h.dia_semana === diaId)?.activo;
    const updated = fullWeekHorarios.map((h) =>
      h.dia_semana === diaId ? { ...h, activo: !h.activo } : h
    );
    // Al desactivar limpia las marcas internas
    if (isCurrentlyActive) {
      setCheckedSlotsByDay((prev) => {
        const copy = { ...prev };
        delete copy[diaId];
        return copy;
      });
    }
    onChange(updated);
  }, [fullWeekHorarios, onChange]);

  // Toggle individual de una franja dentro de un día activo
  const handleToggleSlot = useCallback((diaId: number, slot: string) => {
    setCheckedSlotsByDay((prev) => {
      const daySet = new Set(prev[diaId] || []);
      if (daySet.has(slot)) {
        daySet.delete(slot);
      } else {
        daySet.add(slot);
      }

      // Ordena las franjas marcadas según el orden real de allDaySlots
      const sortedChecked = allDaySlots.filter((s) => daySet.has(s));

      // Deriva hora_entrada / hora_salida del primer y último slot marcado
      const updated = fullWeekHorarios.map((h) => {
        if (h.dia_semana !== diaId) return h;
        if (sortedChecked.length === 0) {
          // Sin franjas → mantiene el último valor pero no afecta el cómputo
          return h;
        }
        const hora_entrada = sortedChecked[0].split(' - ')[0];
        const hora_salida  = sortedChecked[sortedChecked.length - 1].split(' - ')[1];
        return { ...h, hora_entrada, hora_salida };
      });
      onChange(updated);

      return { ...prev, [diaId]: daySet };
    });
  }, [allDaySlots, fullWeekHorarios, onChange]);

  // Aplica la jornada base a los días activos y marca todas las franjas del rango
  const handleApplyBulkTimeToActive = useCallback(() => {
    const newChecked = { ...checkedSlotsByDay };
    const updated = fullWeekHorarios.map((h) => {
      if (!h.activo) return h;
      newChecked[h.dia_semana] = new Set(allDaySlots);
      return { ...h, hora_entrada: bulkEntrada, hora_salida: bulkSalida };
    });
    setCheckedSlotsByDay(newChecked);
    onChange(updated);
  }, [checkedSlotsByDay, fullWeekHorarios, allDaySlots, bulkEntrada, bulkSalida, onChange]);

  return (
    <div className="horario-configurator-container">
      {/* Cabecera / Toolbar */}
      <div className="horario-cfg-toolbar">
        <div className="horario-cfg-title-block">
          <div className="flex-align-center gap-xs">
            {/* Icono naranja */}
            <Calendar size={19} style={{ color: 'var(--color-primary, #f97316)' }} />
            <span className="horario-cfg-title">Calendario Dinámico de Horario Semanal</span>
          </div>
          <span className="horario-cfg-subtitle">
            Selecciona los días laborables y marca las horas de trabajo. Puedes omitir horas de almuerzo u otros recesos.
          </span>
        </div>

        <div className="horario-cfg-stats">
          <div className="horario-cfg-badge horario-cfg-badge--days">
            <Calendar size={14} />
            <span><strong>{activeDaysCount}</strong> días laborales</span>
          </div>
          <div className="horario-cfg-badge horario-cfg-badge--hours">
            <Clock size={14} />
            <span><strong>{totalWeeklyHours}</strong> hrs / semana</span>
          </div>
        </div>
      </div>

      {/* Barra de Jornada Base */}
      <div className="horario-cfg-quick-bar">
        <div className="horario-cfg-global-time">
          <span className="horario-cfg-preset-label">Jornada base:</span>
          <div className="flex-align-center gap-xs">
            <input
              type="time"
              className="horario-time-input-small"
              value={bulkEntrada}
              onChange={(e) => setBulkEntrada(e.target.value)}
            />
            <span className="text-dim fs-xs">a</span>
            <input
              type="time"
              className="horario-time-input-small"
              value={bulkSalida}
              onChange={(e) => setBulkSalida(e.target.value)}
            />
            <button
              type="button"
              className="horario-apply-all-btn"
              onClick={handleApplyBulkTimeToActive}
              title="Marca todas las franjas de este rango en los días activos"
            >
              Aplicar a activos
            </button>
          </div>
        </div>
      </div>

      {/* Cuadrícula Horizontal de 7 Días */}
      <div className="asis-grid-scroll horario-columns-scroll">
        {DIAS.map((dia) => {
          const hor = fullWeekHorarios.find((h) => h.dia_semana === dia.id) || {
            dia_semana: dia.id,
            hora_entrada: '08:00',
            hora_salida: '17:00',
            activo: false,
          };
          const isActivo    = hor.activo;
          const dayChecked  = checkedSlotsByDay[dia.id] || new Set<string>();
          const checkedCount = dayChecked.size;

          return (
            <div
              key={dia.id}
              className={`asis-grid-column horario-day-col ${isActivo ? 'active-col' : 'descanso-col'}`}
            >
              {/* Cabecera clickeable — toggle día completo */}
              <div
                className="asis-grid-col-header"
                onClick={() => handleToggleDia(dia.id)}
                title={isActivo ? 'Clic para marcar como Día de Descanso' : 'Clic para activar como Día Laboral'}
                style={{ cursor: 'pointer' }}
              >
                <div className="asis-grid-col-header-top">
                  <span className="asis-grid-day-name">{dia.nombre}</span>
                </div>
                <div className="horario-col-header-sub">
                  {isActivo ? (
                    <span className="horario-badge-laboral">
                      <Check size={11} /> {checkedCount}h
                    </span>
                  ) : (
                    <span className="horario-badge-descanso">Descanso</span>
                  )}
                </div>
              </div>

              {/* Contenido */}
              {!isActivo ? (
                <div
                  className="horario-descanso-body"
                  onClick={() => handleToggleDia(dia.id)}
                  title="Clic para activar día laboral"
                >
                  <Clock size={20} className="text-muted" />
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#94a3b8' }}>
                    Día de Descanso
                  </span>
                  <span style={{ fontSize: '0.78rem', color: '#64748b', textAlign: 'center' }}>
                    No laboral según horario
                  </span>
                </div>
              ) : (
                /* Franjas horarias: desmarcadas por defecto, clic para marcar */
                <div className="horario-active-body">
                  <div className="asis-grid-slots-list horario-slots-preview">
                    {allDaySlots.length > 0 ? (
                      allDaySlots.map((slot, sIdx) => {
                        const isChecked = dayChecked.has(slot);
                        return (
                          <div
                            key={sIdx}
                            className={`asis-grid-slot-row${isChecked ? ' checked' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleSlot(dia.id, slot);
                            }}
                            title={isChecked ? 'Clic para desmarcar' : 'Clic para marcar como hora trabajada'}
                          >
                            <span className="asis-grid-slot-time" style={{ fontSize: '0.955rem' }}>{slot}</span>
                            <div className="asis-grid-slot-check">
                              {isChecked && <Check size={12} strokeWidth={3} />}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-error fs-xs p-xs text-center">
                        ⚠️ Configura la jornada base
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
