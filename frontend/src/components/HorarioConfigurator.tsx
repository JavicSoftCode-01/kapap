import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Calendar, Clock, Check, Layers, RotateCcw, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import '../styles/components/HorarioConfigurator.css';
import '../styles/components/AsistenciaGrid.css';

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
  onDiasCountChange?: (count: number) => void;
  fechaInicio?: string;
  isNewRecord?: boolean;
}

interface ConfirmState {
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  confirmText?: string;
  onConfirm: () => void;
}

const DIAS_SEMANA = [
  { id: 1, nombre: 'Lunes' },
  { id: 2, nombre: 'Martes' },
  { id: 3, nombre: 'Miércoles' },
  { id: 4, nombre: 'Jueves' },
  { id: 5, nombre: 'Viernes' },
  { id: 6, nombre: 'Sábado' },
  { id: 7, nombre: 'Domingo' },
];

interface SlotItem {
  raw24: string;      // ej. "06:00 - 07:00"
  label: string;      // ej. "06:00 AM - 07:00 AM", "13:00 PM - 14:00 PM"
  inicio24: string;   // ej. "06:00"
  fin24: string;      // ej. "07:00"
  horaNumero: number; // 6, 7, ... 22
}

/** Formatea hora 24h acompañada de sufijo AM o PM */
const formatHour24WithSuffix = (h: number): string => {
  const period = h >= 12 ? 'PM' : 'AM';
  return `${String(h).padStart(2, '0')}:00 ${period}`;
};

/** Genera franjas horarias estrictas de 1 hora entre inicio y fin con formato 24h + AM/PM */
const generateSlots = (inicio: number = 6, fin: number = 22): SlotItem[] => {
  const slots: SlotItem[] = [];
  const start = Math.max(0, Math.min(inicio, 23));
  const end = Math.max(start + 1, Math.min(fin, 24));
  for (let h = start; h < end; h++) {
    const start24 = `${String(h).padStart(2, '0')}:00`;
    const end24 = `${String(h + 1).padStart(2, '0')}:00`;
    slots.push({
      raw24: `${start24} - ${end24}`,
      label: `${formatHour24WithSuffix(h)} - ${formatHour24WithSuffix(h + 1)}`,
      inicio24: start24,
      fin24: end24,
      horaNumero: h,
    });
  }
  return slots;
};

// Generar una única vez las franjas completas (00:00 a 24:00) para orden cronológico
const ALL_DAY_SLOTS = generateSlots(0, 24);

/** Convierte rango hora_entrada / hora_salida en array de slots "HH:00 - HH:00" */
const generateHourlySlots = (entrada: string, salida: string): string[] => {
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
    const next = Math.min(current + 60, endMin);
    const startH = Math.floor(current / 60);
    const startM = current % 60;
    const endH = Math.floor(next / 60);
    const endM = next % 60;
    slots.push(
      `${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')} - ` +
      `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`
    );
    current = next;
  }
  return slots;
};

/** Inicializa mapa de franjas marcadas a partir de los horarios recibidos */
const initCheckedFromHorarios = (
  horarios: HorarioDia[]
): Record<number, Set<string>> => {
  const map: Record<number, Set<string>> = {};
  if (!horarios || !Array.isArray(horarios)) return map;
  for (const h of horarios) {
    const isActivo = h.activo !== false;
    if (isActivo && h.hora_entrada && h.hora_salida) {
      const slots = generateHourlySlots(h.hora_entrada, h.hora_salida);
      if (slots.length > 0) {
        const diaId = Number(h.dia_semana);
        if (!map[diaId]) {
          map[diaId] = new Set();
        }
        slots.forEach((s) => map[diaId].add(s));
      }
    }
  }
  return map;
};

export const HorarioConfigurator: React.FC<Props> = ({
  horarios,
  onChange,
  onDiasCountChange,
  fechaInicio,
  isNewRecord = false,
}) => {
  // Comprueba si la fecha de inicio laboral corresponde exactamente al día de hoy
  const isStartDateToday = useMemo(() => {
    if (!fechaInicio) return false;
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const todayStr = `${y}-${m}-${d}`;
    return fechaInicio === todayStr;
  }, [fechaInicio]);

  // Día de la semana actual (1=Lunes, ..., 7=Domingo)
  const currentDayOfWeek = useMemo(() => {
    const jsDay = new Date().getDay();
    return jsDay === 0 ? 7 : jsDay;
  }, []);

  // Hora actual en formato 24h "HH:mm" para comparar franjas
  const currentHour24 = useMemo(() => {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }, []);

  // Inicializa en mínimo 4 días (Lunes a Jueves), o el día máximo que tenga activo
  const calculateInitialDias = useCallback((items: HorarioDia[]) => {
    let maxDay = 4;
    if (Array.isArray(items)) {
      items.forEach((h) => {
        const isActivo = h.activo !== false;
        const d = Number(h.dia_semana);
        if (isActivo && d > maxDay) {
          maxDay = Math.min(7, d);
        }
      });
    }
    return maxDay;
  }, []);

  const [numDias, setNumDias] = useState<number>(() => calculateInitialDias(horarios));

  // Estados de Horas Visibles dinámicas: Turno Mañana (AM) y Turno Tarde/Noche (PM)
  // Por defecto abarca la jornada completa (06:00 - 12:00 AM y 12:00 - 22:00 PM) para visibilidad total de horarios configurados
  const [horaInicioAM, setHoraInicioAM] = useState<string>(() => {
    if (Array.isArray(horarios) && horarios.length > 0) {
      let minH = 6;
      horarios.forEach(h => {
        if (h.activo !== false && h.hora_entrada) {
          const [h1] = h.hora_entrada.split(':').map(Number);
          if (!isNaN(h1) && h1 < minH) minH = h1;
        }
      });
      return `${String(minH).padStart(2, '0')}:00`;
    }
    return '06:00';
  });

  const [horaFinAM, setHoraFinAM] = useState<string>(() => {
    if (Array.isArray(horarios) && horarios.length > 0) {
      let maxAM = 8;
      horarios.forEach(h => {
        if (h.activo !== false && h.hora_salida) {
          const [h2] = h.hora_salida.split(':').map(Number);
          if (!isNaN(h2) && h2 <= 12 && h2 > maxAM) maxAM = h2;
        }
      });
      return `${String(maxAM).padStart(2, '0')}:00`;
    }
    return '08:00';
  });

  const [horaInicioPM, setHoraInicioPM] = useState<string>(() => {
    if (Array.isArray(horarios) && horarios.length > 0) {
      let minPM = 16;
      horarios.forEach(h => {
        if (h.activo !== false && h.hora_entrada) {
          const [h1] = h.hora_entrada.split(':').map(Number);
          if (!isNaN(h1) && h1 >= 12 && h1 < minPM) minPM = h1;
        }
      });
      return `${String(minPM).padStart(2, '0')}:00`;
    }
    return '16:00';
  });

  const [horaFinPM, setHoraFinPM] = useState<string>(() => {
    if (Array.isArray(horarios) && horarios.length > 0) {
      let maxH = 22;
      horarios.forEach(h => {
        if (h.activo !== false && h.hora_salida) {
          const [h2] = h.hora_salida.split(':').map(Number);
          if (!isNaN(h2) && h2 > maxH) maxH = Math.min(24, h2);
        }
      });
      return `${String(maxH).padStart(2, '0')}:00`;
    }
    return '22:00';
  });

  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  // Validaciones de límites automáticos para inputs AM (00:00 a 11:59)
  const handleAMInicioChange = (val: string) => {
    if (!val) return;
    const [h] = val.split(':').map(Number);
    if (h >= 12) setHoraInicioAM('11:59');
    else setHoraInicioAM(val);
  };

  const handleAMFinChange = (val: string) => {
    if (!val) return;
    const [h] = val.split(':').map(Number);
    if (h >= 12) setHoraFinAM('11:59');
    else setHoraFinAM(val);
  };

  // Validaciones de límites automáticos para inputs PM (12:00 a 23:59)
  const handlePMInicioChange = (val: string) => {
    if (!val) return;
    const [h] = val.split(':').map(Number);
    if (h < 12) setHoraInicioPM('12:00');
    else setHoraInicioPM(val);
  };

  const handlePMFinChange = (val: string) => {
    if (!val) return;
    const [h] = val.split(':').map(Number);
    if (h < 12) setHoraFinPM('23:59');
    else setHoraFinPM(val);
  };

  // Cálculo reactivo de slots visibles combinando franjas válidas de AM y PM
  const allSlots = useMemo(() => {
    const slotsMap = new Map<string, SlotItem>();

    const parseHours = (timeStr: string) => {
      const [h] = timeStr.split(':').map(Number);
      return isNaN(h) ? 0 : h;
    };

    const startAM = parseHours(horaInicioAM);
    let endAM = parseHours(horaFinAM);
    const endAMMin = Number(horaFinAM.split(':')[1] || 0);
    if (endAMMin > 0 && endAM < 24) endAM += 1;

    if (endAM > startAM) {
      const amSlots = generateSlots(startAM, Math.min(endAM, 12));
      amSlots.forEach((s) => slotsMap.set(s.raw24, s));
    }

    const startPM = Math.max(12, parseHours(horaInicioPM));
    let endPM = parseHours(horaFinPM);
    const endPMMin = Number(horaFinPM.split(':')[1] || 0);
    if (endPMMin > 0 && endPM < 24) endPM += 1;

    if (endPM > startPM) {
      const pmSlots = generateSlots(startPM, Math.min(endPM, 24));
      pmSlots.forEach((s) => slotsMap.set(s.raw24, s));
    }

    if (slotsMap.size === 0) {
      return generateSlots(6, 22);
    }

    return Array.from(slotsMap.values()).sort((a, b) => a.horaNumero - b.horaNumero);
  }, [horaInicioAM, horaFinAM, horaInicioPM, horaFinPM]);

  // Actualizar días visibles cuando cambien los horarios entrantes
  useEffect(() => {
    const needed = calculateInitialDias(horarios);
    setNumDias(needed);
    if (onDiasCountChange) onDiasCountChange(needed);
  }, [horarios, calculateInitialDias, onDiasCountChange]);

  const updateNumDias = useCallback(
    (newCount: number) => {
      setNumDias(newCount);
      if (onDiasCountChange) onDiasCountChange(newCount);
    },
    [onDiasCountChange]
  );

  const diasVisibles = useMemo(() => {
    return DIAS_SEMANA.slice(0, numDias);
  }, [numDias]);

  const nextDayName = useMemo(() => {
    if (numDias < DIAS_SEMANA.length) {
      return DIAS_SEMANA[numDias].nombre;
    }
    return null;
  }, [numDias]);

  // Estado interno de franjas seleccionadas por día
  const [checkedSlotsByDay, setCheckedSlotsByDay] = useState<Record<number, Set<string>>>(
    () => initCheckedFromHorarios(horarios)
  );

  // Ref para rastrear la última versión emitida y evitar bucles de sobreescritura
  const lastEmittedJsonRef = useRef<string>('');

  // Sincronizar si cambian los horarios externos (ej: al abrir modal de edición o nuevo personal)
  useEffect(() => {
    const currentSerialized = JSON.stringify(horarios);
    if (currentSerialized !== lastEmittedJsonRef.current) {
      setCheckedSlotsByDay(initCheckedFromHorarios(horarios));

      const hasActiveDays = Array.isArray(horarios) && horarios.some((h) => h.activo !== false && h.hora_entrada && h.hora_salida);
      if (!hasActiveDays) {
        setHoraInicioAM('06:00');
        setHoraFinAM('08:00');
        setHoraInicioPM('16:00');
        setHoraFinPM('22:00');
        setNumDias(4);
        if (onDiasCountChange) onDiasCountChange(4);
      } else {
        const needed = calculateInitialDias(horarios);
        setNumDias(needed);
        if (onDiasCountChange) onDiasCountChange(needed);
      }
    }
  }, [horarios, calculateInitialDias, onDiasCountChange]);

  // Convierte el mapa de slots en la lista de HorarioDia para emitir al formulario
  const emitScheduleChanges = useCallback(
    (newCheckedMap: Record<number, Set<string>>) => {
      const result: HorarioDia[] = [];

      DIAS_SEMANA.forEach((d) => {
        const setForDay = newCheckedMap[d.id];
        const isActivo = Boolean(setForDay && setForDay.size > 0);

        if (!isActivo) {
          result.push({
            dia_semana: d.id,
            hora_entrada: '08:00',
            hora_salida: '17:00',
            activo: false,
          });
          return;
        }

        // Ordenar franjas cronológicamente
        const sortedSlots = ALL_DAY_SLOTS.filter((s) => setForDay.has(s.raw24));
        if (sortedSlots.length === 0) return;

        // Agrupar franjas contiguas consecutivas (ej: 06:00-08:00 y 16:00-22:00)
        let blockStart = sortedSlots[0].inicio24;
        let prevEnd = sortedSlots[0].fin24;

        for (let i = 1; i < sortedSlots.length; i++) {
          const currentSlot = sortedSlots[i];
          if (currentSlot.inicio24 === prevEnd) {
            // Es continuo con el bloque actual
            prevEnd = currentSlot.fin24;
          } else {
            // Hay un salto de hora (ej: fin turno AM a inicio turno PM) -> emitir bloque anterior
            result.push({
              dia_semana: d.id,
              hora_entrada: blockStart,
              hora_salida: prevEnd,
              activo: true,
            });
            blockStart = currentSlot.inicio24;
            prevEnd = currentSlot.fin24;
          }
        }

        // Emitir el último bloque del día
        result.push({
          dia_semana: d.id,
          hora_entrada: blockStart,
          hora_salida: prevEnd,
          activo: true,
        });
      });

      lastEmittedJsonRef.current = JSON.stringify(result);
      onChange(result);
    },
    [onChange]
  );

  // Agregar siguiente día (Viernes -> Sábado -> Domingo)
  const handleAddNextDay = () => {
    if (numDias < 7) {
      updateNumDias(numDias + 1);
    }
  };

  // Quitar último día con confirmación de seguridad si tiene horas marcadas
  const handleRemoveLastDay = () => {
    if (numDias > 4) {
      const dayIndex = numDias - 1;
      const dayObj = DIAS_SEMANA[dayIndex];
      const hoursCount = (checkedSlotsByDay[dayObj.id] || new Set()).size;

      const executeRemoval = () => {
        const copy = { ...checkedSlotsByDay };
        delete copy[dayObj.id];
        setCheckedSlotsByDay(copy);
        emitScheduleChanges(copy);
        updateNumDias(numDias - 1);
        setConfirmState(null);
      };

      if (hoursCount > 0) {
        setConfirmState({
          isOpen: true,
          title: `Quitar día ${dayObj.nombre}`,
          message: (
            <>
              El día <strong className="text-main">{dayObj.nombre}</strong> tiene <strong className="text-main">{hoursCount} hora(s) de turno seleccionada(s)</strong>.
              <br /><br />
              ¿Está seguro de quitar este día del horario laboral? Se eliminarán sus horas programadas.
            </>
          ),
          confirmText: `Quitar ${dayObj.nombre}`,
          onConfirm: executeRemoval,
        });
      } else {
        executeRemoval();
      }
    }
  };

  // Toggle de celda individual de 1h
  const handleToggleSlot = useCallback(
    (diaId: number, slotRaw24: string) => {
      // Si el personal inicia hoy, bloquear franjas horarias que ya concluyeron hoy
      if (isNewRecord && isStartDateToday && diaId === currentDayOfWeek) {
        const slotObj = ALL_DAY_SLOTS.find((s) => s.raw24 === slotRaw24);
        if (slotObj && slotObj.fin24 <= currentHour24) {
          return;
        }
      }

      const newMap: Record<number, Set<string>> = {};
      Object.keys(checkedSlotsByDay).forEach((k) => {
        const id = Number(k);
        newMap[id] = new Set(checkedSlotsByDay[id]);
      });

      if (!newMap[diaId]) {
        newMap[diaId] = new Set();
      }

      if (newMap[diaId].has(slotRaw24)) {
        newMap[diaId].delete(slotRaw24);
      } else {
        newMap[diaId].add(slotRaw24);
      }

      setCheckedSlotsByDay(newMap);
      emitScheduleChanges(newMap);
    },
    [checkedSlotsByDay, emitScheduleChanges, isNewRecord, isStartDateToday, currentDayOfWeek, currentHour24]
  );

  // Modal para limpiar horas de un día específico
  const promptClearDay = useCallback(
    (diaId: number, diaNombre: string) => {
      const daySlotsCount = (checkedSlotsByDay[diaId] || new Set()).size;
      if (daySlotsCount === 0) return;

      setConfirmState({
        isOpen: true,
        title: `Eliminar horas de ${diaNombre}`,
        message: (
          <>
            ¿Está seguro de eliminar todas las horas de jornada laboral del día <strong className="text-main">{diaNombre}</strong> ({daySlotsCount} hrs)?
          </>
        ),
        confirmText: `Eliminar horas de ${diaNombre}`,
        onConfirm: () => {
          const newMap = { ...checkedSlotsByDay };
          delete newMap[diaId];
          setCheckedSlotsByDay(newMap);
          emitScheduleChanges(newMap);
          setConfirmState(null);
        },
      });
    },
    [checkedSlotsByDay, emitScheduleChanges]
  );

  // Clic en la cabecera del día: Si tiene horas, pide confirmación; si no, marca todas las horas visibles no-pasadas
  const handleToggleColumn = useCallback(
    (diaId: number, diaNombre: string) => {
      const currentSet = checkedSlotsByDay[diaId] || new Set();

      if (currentSet.size > 0) {
        promptClearDay(diaId, diaNombre);
      } else {
        const newMap: Record<number, Set<string>> = {};
        Object.keys(checkedSlotsByDay).forEach((k) => {
          const id = Number(k);
          newMap[id] = new Set(checkedSlotsByDay[id]);
        });
        const updated = new Set(currentSet);
        allSlots.forEach((s) => {
          const isSlotPast = isNewRecord && isStartDateToday && diaId === currentDayOfWeek && s.fin24 <= currentHour24;
          if (!isSlotPast) {
            updated.add(s.raw24);
          }
        });
        newMap[diaId] = updated;
        setCheckedSlotsByDay(newMap);
        emitScheduleChanges(newMap);
      }
    },
    [checkedSlotsByDay, allSlots, promptClearDay, emitScheduleChanges, isNewRecord, isStartDateToday, currentDayOfWeek, currentHour24]
  );

  // Métricas reactivas
  const activeDaysCount = useMemo(() => {
    return Object.values(checkedSlotsByDay).filter((s) => s && s.size > 0).length;
  }, [checkedSlotsByDay]);

  const totalWeeklyHours = useMemo(() => {
    return Object.values(checkedSlotsByDay).reduce((acc, s) => acc + (s ? s.size : 0), 0);
  }, [checkedSlotsByDay]);

  // Limpiar toda la semana
  const promptClearAll = () => {
    if (totalWeeklyHours === 0) return;

    setConfirmState({
      isOpen: true,
      title: 'Limpiar selección completa',
      message: (
        <>
          ¿Desea eliminar todas las horas de jornada programadas para la semana?
          <br /><br />
          Se desmarcarán un total de <strong className="text-main">{totalWeeklyHours} hora(s) laborales</strong>.
        </>
      ),
      confirmText: 'Limpiar Todo',
      onConfirm: () => {
        setCheckedSlotsByDay({});
        emitScheduleChanges({});
        setConfirmState(null);
      },
    });
  };

  return (
    <div className="horario-configurator-container" style={{ margin: 0 }}>
      {/* Cabecera / Toolbar */}
      <div className="horario-cfg-toolbar">
        <div className="horario-cfg-title-block">
          <div className="flex-align-center gap-xs">
            <Calendar size={18} style={{ color: 'var(--color-primary, #f97316)' }} />
            <span className="horario-cfg-title">Calendario Dinámico de Horario Laboral</span>
          </div>
          <span className="horario-cfg-subtitle">
            Haz clic en el día para seleccionar la jornada completa, o en cada franja horaria para marcar turnos AM / PM.
          </span>
        </div>

        <div className="horario-cfg-stats">
          <div className="horario-cfg-badge horario-cfg-badge--days">
            <Layers size={14} />
            <span><strong>{diasVisibles.length}</strong> días en cuadrícula</span>
          </div>
          <div className="horario-cfg-badge horario-cfg-badge--active-days">
            <span><strong>{activeDaysCount}</strong> laborables</span>
          </div>
          <div className="horario-cfg-badge horario-cfg-badge--hours">
            <Clock size={14} />
            <span><strong>{totalWeeklyHours}</strong> hrs / semana</span>
          </div>
        </div>
      </div>

      {/* Barra Rápida de Configuración de Franjas Visibles AM y PM + Añadir/Quitar Días */}
      <div className="horario-cfg-quick-bar">
        <div className="horario-cfg-presets">
          <span className="horario-cfg-preset-label">Horas visibles:</span>

          {/* Turno Mañana AM */}
          <div className="horario-time-group" title="Turno laboral matutino (AM)">
            <span className="horario-time-group-label horario-time-group-label--am">AM</span>
            <input
              type="time"
              className="horario-time-input-styled"
              value={horaInicioAM}
              onChange={(e) => handleAMInicioChange(e.target.value)}
              title="Hora inicio mañana"
            />
            <span className="horario-time-separator">a</span>
            <input
              type="time"
              className="horario-time-input-styled"
              value={horaFinAM}
              onChange={(e) => handleAMFinChange(e.target.value)}
              title="Hora fin mañana (máximo 11:59 AM)"
            />
          </div>

          {/* Turno Tarde / Noche PM */}
          <div className="horario-time-group" title="Turno laboral vespertino / nocturno (PM)">
            <span className="horario-time-group-label horario-time-group-label--pm">PM</span>
            <input
              type="time"
              className="horario-time-input-styled"
              value={horaInicioPM}
              onChange={(e) => handlePMInicioChange(e.target.value)}
              title="Hora inicio tarde (a partir de 12:00 PM)"
            />
            <span className="horario-time-separator">a</span>
            <input
              type="time"
              className="horario-time-input-styled"
              value={horaFinPM}
              onChange={(e) => handlePMFinChange(e.target.value)}
              title="Hora fin tarde / noche (máximo 23:59 PM)"
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {/* Botón Circular SVG para Retroceder Día (aparece a partir del 5to día) */}
          {numDias > 4 && (
            <button
              type="button"
              className="horario-btn-circle-step"
              onClick={handleRemoveLastDay}
              title={`Quitar ${DIAS_SEMANA[numDias - 1].nombre} y volver a ${numDias - 1} días`}
              aria-label="Retroceder día"
            >
              <RotateCcw size={18} />
            </button>
          )}

          {/* Botón Dinámico para Añadir Siguiente Día (Viernes -> Sábado -> Domingo) */}
          {nextDayName && (
            <button
              type="button"
              className="horario-btn-add-step"
              onClick={handleAddNextDay}
              title={`Añadir columna para ${nextDayName}`}
            >
              <Plus size={18} />
              <span> {nextDayName}</span>
            </button>
          )}

          {totalWeeklyHours > 0 && (
            <button
              type="button"
              className="horario-btn-clear-selection"
              onClick={promptClearAll}
              title="Limpiar todas las horas seleccionadas"
            >
              <Trash2 size={13} />
              <span>Limpiar</span>
            </button>
          )}
        </div>
      </div>

      {/* Cuadrícula de Días y Horas en formato AM/PM */}
      <div className="horario-columns-scroll">
        {diasVisibles.map((dia) => {
          const daySlots = checkedSlotsByDay[dia.id] || new Set();
          const count = daySlots.size;
          const isColAllSelected = allSlots.length > 0 && allSlots.every((s) => daySlots.has(s.raw24));

          return (
            <div
              key={dia.id}
              className={`horario-day-col ${count > 0 ? 'active-col' : ''}`}
            >
              {/* Encabezado Clickeable */}
              <div
                className="asis-grid-col-header"
                onClick={() => handleToggleColumn(dia.id, dia.nombre)}
                title={`Clic para ${isColAllSelected ? 'desmarcar' : 'marcar'} todas las horas de ${dia.nombre}`}
                style={{ cursor: 'pointer', userSelect: 'none' }}
              >
                <div className="horario-col-header-top">
                  <span className="asis-grid-day-name">{dia.nombre}</span>
                </div>
                <div className="horario-col-header-sub" style={{ marginTop: '0.2rem' }}>
                  {count > 0 ? (
                    <span className="horario-badge-laboral">
                      <Check size={11} /> {count} hrs laborables
                    </span>
                  ) : (
                    <span className="horario-badge-descanso" style={{ opacity: 0.65 }}>
                      0 seleccionadas
                    </span>
                  )}
                </div>
              </div>

              {/* Lista de franjas horarias con scroll vertical y separador AM / PM */}
              <div className="clase-horario-slots-list">
                {allSlots.map((slot, index) => {
                  const isChecked = daySlots.has(slot.raw24);
                  const isFirstPMSlot = slot.horaNumero >= 12 && (index === 0 || allSlots[index - 1].horaNumero < 12);
                  const hasPriorAMSlots = index > 0 && allSlots[0].horaNumero < 12;

                  const isPastSlot = isNewRecord && isStartDateToday && dia.id === currentDayOfWeek && slot.fin24 <= currentHour24;

                  return (
                    <React.Fragment key={slot.raw24}>
                      {isFirstPMSlot && hasPriorAMSlots && (
                        <div className="clase-grid-slot-divider" title="Separación de turnos Mañana / Tarde">
                          <span>AM / PM</span>
                        </div>
                      )}
                      <div
                        className={`clase-grid-slot-row${isChecked ? ' checked' : ''}${isPastSlot ? ' clase-grid-slot-row--disabled' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isPastSlot) return;
                          handleToggleSlot(dia.id, slot.raw24);
                        }}
                        style={isPastSlot ? { opacity: 0.35, cursor: 'not-allowed', filter: 'grayscale(1)' } : undefined}
                        title={
                          isPastSlot
                            ? `Franja horaria ya concluida en la fecha de inicio actual (Hora actual: ${currentHour24})`
                            : isChecked
                            ? `Desmarcar ${dia.nombre} ${slot.label}`
                            : `Seleccionar ${dia.nombre} ${slot.label}`
                        }
                      >
                        <span className="clase-slot-time-primary">
                          {slot.label}
                        </span>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Reutilizable de Confirmación */}
      {confirmState && (
        <ConfirmDialog
          isOpen={confirmState.isOpen}
          onClose={() => setConfirmState(null)}
          onConfirm={confirmState.onConfirm}
          title={confirmState.title}
          message={confirmState.message}
          confirmText={confirmState.confirmText || 'Eliminar'}
          cancelText="Cancelar"
          variant="danger"
        />
      )}
    </div>
  );
};

