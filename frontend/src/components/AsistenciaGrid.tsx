import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Check, Plus, Trash2, Clock, Calendar, AlertCircle } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import { getTodayEcuadorString } from '../utils/formatters';
import '../styles/components/AsistenciaGrid.css';

export interface ExtraHourSlot {
  id: string;
  entrada: string;
  salida: string;
  checked: boolean;
  createdAt?: number; // timestamp para temporizador de protección
}

export interface DayAttendanceData {
  fecha: string;
  normalSlots: string[]; // franjas regulares marcadas, ej. ["06:00 - 07:00"]
  extraSlots: ExtraHourSlot[]; // franjas extras
  totalHorasNormales: number;
  totalHorasExtras: number;
  totalHoras: number;
}

export interface HorarioEmpleadoItem {
  dia_semana: number;
  hora_entrada: string;
  hora_salida: string;
  activo?: boolean;
}

export interface UnsavedDayChange {
  dateStr: string;
  diaNombre: string;
  unsavedExtras: ExtraHourSlot[];
  totalHorasDia: number;
}

interface AsistenciaGridProps {
  horarioLaboral?: string | null;
  horarios?: HorarioEmpleadoItem[];
  tarifaHora?: number;
  isModalidadHora?: boolean;
  selectedDate?: string;
  fechaInicioLabores?: string | null;
  diasLaborales?: number[]; // Array de días permitidos (1=Lun, 2=Mar, ..., 7=Dom). Si no se pasa, todos (1..7) son laborables
  onSummaryChange?: (summary: { normales: number; extras: number; total: number; montoEstimado: number }) => void;
  onUnsavedChangesChange?: (unsavedList: UnsavedDayChange[]) => void;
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
const GRACE_PERIOD_MS = 10 * 60 * 1000; // 10 minutos de ventana para eliminar una hora extra recién agregada

/** Formatea hora 24h a etiqueta amigable con AM o PM */
export const formatHourSlotLabel = (slotRaw: string): string => {
  if (!slotRaw) return slotRaw;
  const parts = slotRaw.split(' - ');
  if (parts.length !== 2) return slotRaw;

  const toLabel = (timeStr: string) => {
    const [hStr, mStr] = timeStr.trim().split(':');
    const h = parseInt(hStr, 10);
    const m = mStr || '00';
    if (isNaN(h)) return timeStr;
    const period = h >= 12 ? 'PM' : 'AM';
    return `${String(h).padStart(2, '0')}:${m} ${period}`;
  };

  return `${toLabel(parts[0])} - ${toLabel(parts[1])}`;
};

// Normaliza horas al formato 24H militar (ej. después de las 12:00: 13, 14, 15, 16, 17, 18, 19, 20...)
export const normalizeTo24H = (timeStr: string, isPMContext: boolean = false): string => {
  if (!timeStr) return timeStr;
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return timeStr;
  let h = parseInt(parts[0], 10);
  const m = parts[1].padStart(2, '0');
  if (isNaN(h)) return timeStr;

  // Si está en contexto de tarde/noche (Turno 2 o después del mediodía) y el número es 1..11, convertir a 13..23
  if (isPMContext && h >= 1 && h <= 11) {
    h += 12;
  }
  return `${String(h).padStart(2, '0')}:${m}`;
};

// Genera franjas consecutivas de exactamente 1 hora en formato 24H militar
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

// Calcula la hora consecutiva (+1h) en estricto formato militar 24H (00, 01, 02 ... 23)
export const getNextConsecutiveHour = (lastHourStr: string): { entrada: string; salida: string } => {
  if (!lastHourStr) return { entrada: '17:00', salida: '18:00' };

  let [h, m] = lastHourStr.split(':').map(Number);
  if (isNaN(h)) return { entrada: '17:00', salida: '18:00' };

  h = h % 24;
  const entrada = `${String(h).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`;
  const nextH = (h + 1) % 24;
  const salida = `${String(nextH).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`;

  return { entrada, salida };
};

export const AsistenciaGrid: React.FC<AsistenciaGridProps> = ({
  horarioLaboral,
  horarios = [],
  tarifaHora = 0,
  isModalidadHora = false,
  selectedDate,
  fechaInicioLabores,
  diasLaborales,
  onSummaryChange,
  onUnsavedChangesChange,
  onSaveDay,
  existingHistory = [],
  onAttendanceUpdated,
}) => {
  // Manejo de la semana activa (referencia de fecha)
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => {
    // Parsear la fecha como LOCAL para evitar desfase UTC (new Date("YYYY-MM-DD") = medianoche UTC)
    let d: Date;
    // Si la fecha actual de hoy es previa a la fecha de inicio laboral, abrir directamente en la semana de inicio laboral
    if (fechaInicioLabores) {
      const inicioClean = String(fechaInicioLabores).split('T')[0];
      const todayClean = getTodayEcuadorString();
      if (todayClean < inicioClean) {
        const [y, mo, day] = inicioClean.split('-').map(Number);
        d = new Date(y, mo - 1, day);
      } else if (selectedDate) {
        const [y, mo, day] = selectedDate.split('-').map(Number);
        d = new Date(y, mo - 1, day);
      } else {
        d = new Date();
      }
    } else if (selectedDate) {
      const [y, mo, day] = selectedDate.split('-').map(Number);
      d = new Date(y, mo - 1, day); // constructor local: sin desfase de zona horaria
    } else {
      d = new Date(); // fecha local actual
    }
    // Ajustar al lunes de la semana (getDay: 0=Dom, 1=Lun ... 6=Sáb)
    const dow = d.getDay();
    const diff = dow === 0 ? -6 : 1 - dow; // si es domingo retrocede 6, si no avanza/retrocede al lunes
    const monday = new Date(d);
    monday.setDate(d.getDate() + diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
  });

  // Reloj local para temporizador de protección de borrado de horas extras (actualiza cada 15s)
  const [now, setNow] = useState<number>(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  // Fecha de inicio de labores en formato YYYY-MM-DD
  const inicioDateStr = useMemo(() => {
    if (!fechaInicioLabores) return '';
    return String(fechaInicioLabores).split('T')[0];
  }, [fechaInicioLabores]);

  // Fecha local de hoy en formato YYYY-MM-DD
  const todayStr = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${mo}-${day}`;
  }, []);

  // Hora actual local en formato militar 24h "HH:mm" reactiva al temporizador
  const currentHourStr = useMemo(() => {
    const d = new Date(now);
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }, [now]);

  // Si cambia el empleado o su fecha de contratación, ajustar automáticamente a la semana correspondiente
  useEffect(() => {
    if (!fechaInicioLabores) return;
    const inicioClean = String(fechaInicioLabores).split('T')[0];
    const todayClean = getTodayEcuadorString();
    let d: Date;
    if (todayClean < inicioClean) {
      const [y, mo, day] = inicioClean.split('-').map(Number);
      d = new Date(y, mo - 1, day);
    } else {
      d = new Date();
    }
    const dow = d.getDay();
    const diff = dow === 0 ? -6 : 1 - dow;
    const monday = new Date(d);
    monday.setDate(d.getDate() + diff);
    monday.setHours(0, 0, 0, 0);
    setCurrentWeekStart(monday);
  }, [fechaInicioLabores]);

  // Estado de franjas seleccionadas por fecha: { "2026-09-06": ["06:00 - 07:00", ...] }
  const [checkedNormalSlots, setCheckedNormalSlots] = useState<Record<string, string[]>>({});
  // Estado de horas extras por fecha: { "2026-09-06": [{ id, entrada, salida, checked, createdAt }, ...] }
  const [extraHoursByDay, setExtraHoursByDay] = useState<Record<string, ExtraHourSlot[]>>({});
  // Días con cambios pendientes por guardar: { "2026-09-06": true }
  const [dirtyDays, setDirtyDays] = useState<Record<string, boolean>>({});

  // Desglosar turnos del horario del empleado: si tiene horarios[], agruparlos por día o turno general
  const getTurnosForDia = useCallback((diaSemanaNum: number) => {
    const diaHorarios = (horarios || []).filter(
      (h) => Number(h.dia_semana) === diaSemanaNum && h.activo !== false && h.hora_entrada && h.hora_salida
    );

    if (diaHorarios.length > 0) {
      // Ordenar por hora de entrada
      const sorted = [...diaHorarios].sort((a, b) => a.hora_entrada.localeCompare(b.hora_entrada));
      return sorted.map((h, idx) => {
        const entH = parseInt(h.hora_entrada.split(':')[0], 10);
        const label = entH < 12 ? 'Turno Mañana (AM)' : 'Turno Tarde/Noche (PM)';
        return {
          id: idx + 1,
          label,
          entrada: h.hora_entrada,
          salida: h.hora_salida,
          slots: generateHourlySlots(h.hora_entrada, h.hora_salida),
        };
      });
    }

    // Si no hay horarios específicos para este día, usar fallback de horarioLaboral o general
    const raw = horarioLaboral || '06:00 - 08:00 / 16:00 - 22:00';
    const result: { id: number; label: string; entrada: string; salida: string; slots: string[] }[] = [];

    if (raw.includes('/')) {
      const parts = raw.split('/');
      const t1 = parts[0].trim().split('-');
      const t2 = parts[1].trim().split('-');
      if (t1.length === 2) {
        const ent1 = normalizeTo24H(t1[0].trim(), false);
        const sal1 = normalizeTo24H(t1[1].trim(), false);
        result.push({
          id: 1,
          label: 'Turno Mañana (AM)',
          entrada: ent1,
          salida: sal1,
          slots: generateHourlySlots(ent1, sal1),
        });
      }
      if (t2.length === 2) {
        const ent2 = normalizeTo24H(t2[0].trim(), true);
        const sal2 = normalizeTo24H(t2[1].trim(), true);
        result.push({
          id: 2,
          label: 'Turno Tarde/Noche (PM)',
          entrada: ent2,
          salida: sal2,
          slots: generateHourlySlots(ent2, sal2),
        });
      }
    } else {
      const parts = raw.trim().split('-');
      if (parts.length === 2) {
        const ent = normalizeTo24H(parts[0].trim(), false);
        const sal = normalizeTo24H(parts[1].trim(), false);
        result.push({
          id: 1,
          label: 'Jornada Regular',
          entrada: ent,
          salida: sal,
          slots: generateHourlySlots(ent, sal),
        });
      }
    }

    return result;
  }, [horarios, horarioLaboral]);

  // Formatea una fecha local como "YYYY-MM-DD" sin desfase de zona horaria
  const toLocalDateStr = (date: Date): string => {
    const y = date.getFullYear();
    const mo = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${mo}-${d}`;
  };

  // Lista de días de la semana actual filtrados estrictamente por los días laborales configurados
  const weekDays = useMemo(() => {
    const all7Days = Array.from({ length: 7 }).map((_, idx) => {
      const d = new Date(currentWeekStart);
      d.setDate(d.getDate() + idx);
      const dateStr = toLocalDateStr(d); // usar fecha local, no UTC
      const isBefore = Boolean(inicioDateStr && dateStr < inicioDateStr);
      // diaSemanaNum: 1=Lunes, 2=Martes ... 7=Domingo
      const diaSemanaNum = idx + 1;
      const isDescanso = Boolean(diasLaborales && diasLaborales.length > 0 && !diasLaborales.includes(diaSemanaNum));

      return {
        diaSemanaNum,
        diaNombre: DIAS_SEMANA[idx],
        dateStr,
        dayNum: d.getDate(),
        monthNum: d.getMonth() + 1,
        fullDate: d,
        isBeforeContract: isBefore,
        isDescanso,
      };
    });

    // Si diasLaborales viene especificado, mostrar ÚNICAMENTE esos días (ej: Lun-Jue, o Lun-Vie, etc.)
    if (diasLaborales && diasLaborales.length > 0) {
      return all7Days.filter((wd) => diasLaborales.includes(wd.diaSemanaNum));
    }

    return all7Days;
  }, [currentWeekStart, inicioDateStr, diasLaborales]);

  // Validar si la semana anterior está completamente antes de la fecha de contratación
  const isPrevWeekDisabled = useMemo(() => {
    if (!inicioDateStr) return false;
    // Si el último día de la semana anterior (domingo previo) es anterior a la fecha de inicio
    const prevSunday = new Date(currentWeekStart);
    prevSunday.setDate(prevSunday.getDate() - 1);
    const prevSundayStr = prevSunday.toISOString().split('T')[0];
    return prevSundayStr < inicioDateStr;
  }, [currentWeekStart, inicioDateStr]);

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
          // Extraer estrictamente las horas HH:mm ignorando cualquier sufijo como "- 1h" o "a 1h"
          const match = item.match(/(\d{2}:\d{2})\s*(?:-|a)\s*(\d{2}:\d{2})/);
          if (match) {
            const ent = match[1];
            const sal = match[2];
            extras.push({
              id: `${dateStr}_${Date.now()}_${Math.random()}`,
              entrada: ent,
              salida: sal,
              checked: true,
            });
          }
        } else {
          // Mantener exactamente el slot regular en formato militar "HH:mm - HH:mm"
          const mReg = item.match(/(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})/);
          if (mReg) {
            regularSlots.push(`${mReg[1]} - ${mReg[2]}`);
          } else {
            regularSlots.push(item.trim());
          }
        }
      });

      if (regularSlots.length > 0) {
        normalMap[dateStr] = regularSlots;
      }
      if (extras.length > 0) {
        extraMap[dateStr] = extras;
      }
    });

    setCheckedNormalSlots((prev) => {
      const next = { ...prev };
      Object.entries(normalMap).forEach(([dateKey, slots]) => {
        if (!dirtyDays[dateKey]) {
          next[dateKey] = slots;
        }
      });
      return next;
    });

    setExtraHoursByDay((prev) => {
      const next = { ...prev };
      Object.entries(extraMap).forEach(([dateKey, extras]) => {
        if (!dirtyDays[dateKey]) {
          next[dateKey] = extras;
        }
      });
      return next;
    });
  }, [existingHistory, dirtyDays]);

  // Toggle de un slot regular
  const handleToggleNormalSlot = (dateStr: string, slot: string, isBeforeContract: boolean) => {
    if (isBeforeContract) return;

    // Si es la fecha de hoy, bloquear si la hora ya concluyó
    if (dateStr === todayStr) {
      const slotSalida = slot.split('-')[1]?.trim() || '';
      if (slotSalida && slotSalida <= currentHourStr) {
        return;
      }
    }

    setCheckedNormalSlots((prev) => {
      const current = prev[dateStr] || [];
      const updated = current.includes(slot) ? current.filter((s) => s !== slot) : [...current, slot];
      return { ...prev, [dateStr]: updated };
    });
    setDirtyDays((prev) => ({ ...prev, [dateStr]: true }));
  };

  // Diálogo de protección para desmarcar día completo
  const [pendingUncheckDay, setPendingUncheckDay] = useState<{ dateStr: string; diaNombre: string; horasCount: number } | null>(null);

  // Ejecuta el desmarcado de las horas normales tras confirmación (las horas extras NUNCA se tocan)
  const executeUncheckFullDay = (dateStr: string) => {
    setCheckedNormalSlots((prev) => ({
      ...prev,
      [dateStr]: [],
    }));
    setDirtyDays((prev) => ({ ...prev, [dateStr]: true }));
    setPendingUncheckDay(null);
  };

  // Toggle de todo el día
  const handleToggleFullDay = (dateStr: string, isBeforeContract: boolean) => {
    if (isBeforeContract) return;

    const [y, mo, day] = dateStr.split('-').map(Number);
    const dObj = new Date(y, mo - 1, day);
    const diaSemanaNum = dObj.getDay() === 0 ? 7 : dObj.getDay();
    const dayTurnos = getTurnosForDia(diaSemanaNum);

    const allSlots = dayTurnos.flatMap((t) => t.slots);
    const isToday = dateStr === todayStr;

    // Si es hoy, las horas elegibles para marcar son exclusivamente las que no hayan concluido
    const eligibleSlots = isToday
      ? allSlots.filter((s) => {
          const slotSalida = s.split('-')[1]?.trim() || '';
          return slotSalida > currentHourStr;
        })
      : allSlots;

    const current = checkedNormalSlots[dateStr] || [];
    const isAllSelected = eligibleSlots.length > 0 && eligibleSlots.every((s) => current.includes(s));

    if (isAllSelected) {
      // PROTECCIÓN: Si ya están todas las horas del día marcadas y vuelve a hacer clic en la cabecera,
      // pedir confirmación antes de desmarcarlas para proteger las horas del trabajador
      const diaIdx = (diaSemanaNum - 1);
      const diaNombre = DIAS_SEMANA[diaIdx] || dateStr;
      setPendingUncheckDay({ dateStr, diaNombre, horasCount: current.length });
      return;
    }

    // Si no estaban todas seleccionadas, marcar las horas elegibles
    setCheckedNormalSlots((prev) => ({
      ...prev,
      [dateStr]: Array.from(new Set([...current, ...eligibleSlots])),
    }));

    // Las horas extras NO se tocan ni se eliminan, se mantienen intactas
    setDirtyDays((prev) => ({ ...prev, [dateStr]: true }));
  };

  // Agregar Hora Extra Consecutiva al final de la columna
  const handleAddExtraHour = (dateStr: string, isBeforeContract: boolean) => {
    if (isBeforeContract) return;

    const dayExtras = extraHoursByDay[dateStr] || [];

    const [y, mo, day] = dateStr.split('-').map(Number);
    const dObj = new Date(y, mo - 1, day);
    const diaSemanaNum = dObj.getDay() === 0 ? 7 : dObj.getDay();
    const dayTurnos = getTurnosForDia(diaSemanaNum);

    // Determinar la última hora registrada para ese día
    let lastSalida = '';
    if (dayExtras.length > 0) {
      lastSalida = dayExtras[dayExtras.length - 1].salida;
    } else if (dayTurnos.length > 0) {
      lastSalida = dayTurnos[dayTurnos.length - 1].salida;
    }

    const { entrada, salida } = getNextConsecutiveHour(lastSalida);

    const newExtra: ExtraHourSlot = {
      id: `${dateStr}_${Date.now()}_${Math.random()}`,
      entrada,
      salida,
      checked: true,
      createdAt: Date.now(),
    };

    setExtraHoursByDay((prev) => ({
      ...prev,
      [dateStr]: [...(prev[dateStr] || []), newExtra],
    }));
    setDirtyDays((prev) => ({ ...prev, [dateStr]: true }));
  };

  // Eliminar hora extra
  const handleDeleteExtraHour = (dateStr: string, extraId: string) => {
    setExtraHoursByDay((prev) => ({
      ...prev,
      [dateStr]: (prev[dateStr] || []).filter((e) => e.id !== extraId),
    }));
    setDirtyDays((prev) => ({ ...prev, [dateStr]: true }));
  };

  // Toggle hora extra individual
  const handleToggleExtraHour = (dateStr: string, extraId: string) => {
    setExtraHoursByDay((prev) => ({
      ...prev,
      [dateStr]: (prev[dateStr] || []).map((e) => (e.id === extraId ? { ...e, checked: !e.checked } : e)),
    }));
    setDirtyDays((prev) => ({ ...prev, [dateStr]: true }));
  };

  // Cálculo de métricas de la semana actual
  const weekTotals = useMemo(() => {
    let normales = 0;
    let extras = 0;

    weekDays.forEach((wd) => {
      if (wd.isBeforeContract) return;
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

  useEffect(() => {
    if (onSummaryChange) {
      onSummaryChange(weekTotals);
    }
  }, [weekTotals, onSummaryChange]);

  // Notificar al componente padre ÚNICAMENTE cuando haya horas extras recién agregadas sin guardar
  useEffect(() => {
    if (!onUnsavedChangesChange) return;
    const unsavedList: UnsavedDayChange[] = [];

    Object.keys(dirtyDays).forEach((dateStr) => {
      if (dirtyDays[dateStr]) {
        const extras = extraHoursByDay[dateStr] || [];
        // Solo considerar horas extras añadidas en esta sesión (con createdAt)
        const uncommittedExtras = extras.filter((e) => e.createdAt && e.createdAt > 0);

        if (uncommittedExtras.length > 0) {
          const [y, mo, day] = dateStr.split('-').map(Number);
          const dObj = new Date(y, mo - 1, day);
          const diaIdx = (dObj.getDay() === 0 ? 7 : dObj.getDay()) - 1;
          const diaNombre = DIAS_SEMANA[diaIdx] || dateStr;
          const normals = checkedNormalSlots[dateStr] || [];

          unsavedList.push({
            dateStr,
            diaNombre,
            unsavedExtras: uncommittedExtras,
            totalHorasDia: normals.length + uncommittedExtras.filter((e) => e.checked).length,
          });
        }
      }
    });

    onUnsavedChangesChange(unsavedList);
  }, [dirtyDays, extraHoursByDay, checkedNormalSlots, onUnsavedChangesChange]);

  // Guardar asistencia del día seleccionado
  const handleSaveCurrentDay = async (dateStr: string) => {
    if (!onSaveDay) return;

    const normal = checkedNormalSlots[dateStr] || [];
    const extras = (extraHoursByDay[dateStr] || []).filter((e) => e.checked);
    const totalHoras = normal.length + extras.length;

    const detalles: string[] = [...normal];
    extras.forEach((e) => {
      detalles.push(`Hora Extra (${e.entrada} - ${e.salida})`);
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

    setDirtyDays((prev) => ({ ...prev, [dateStr]: false }));
    if (onAttendanceUpdated) onAttendanceUpdated();
  };

  const [isSavingAll, setIsSavingAll] = useState(false);

  const handleSaveAllDirtyDays = async () => {
    if (!onSaveDay) return;
    const dirtyDates = Object.keys(dirtyDays).filter((d) => dirtyDays[d]);
    if (dirtyDates.length === 0) return;

    setIsSavingAll(true);
    try {
      for (const dateStr of dirtyDates) {
        const normal = checkedNormalSlots[dateStr] || [];
        const extras = (extraHoursByDay[dateStr] || []).filter((e) => e.checked);
        const totalHoras = normal.length + extras.length;

        const detalles: string[] = [...normal];
        extras.forEach((e) => {
          detalles.push(`Hora Extra (${e.entrada} - ${e.salida})`);
        });

        let minEntrada: string | null = null;
        let maxSalida: string | null = null;

        if (normal.length > 0) {
          minEntrada = normal[0].split(' - ')[0];
          maxSalida = normal[normal.length - 1].split(' - ')[1];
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
      }
      setDirtyDays({});
      if (onAttendanceUpdated) onAttendanceUpdated();
    } finally {
      setIsSavingAll(false);
    }
  };

  const dirtyDaysCount = Object.values(dirtyDays).filter(Boolean).length;

  return (
    <div className="asis-grid-container">
      {/* Barra Superior con Navegación de Semanas y Métricas */}
      <div className="asis-grid-header-toolbar">
        <div className="asis-grid-nav">
          <button
            type="button"
            className="asis-grid-nav-btn"
            disabled={isPrevWeekDisabled}
            style={isPrevWeekDisabled ? { opacity: 0.4, cursor: 'not-allowed' } : {}}
            onClick={() => {
              if (isPrevWeekDisabled) return;
              const prev = new Date(currentWeekStart);
              prev.setDate(prev.getDate() - 7);
              setCurrentWeekStart(prev);
            }}
            title={isPrevWeekDisabled ? `No puedes retroceder antes de la fecha de inicio (${inicioDateStr})` : 'Semana Anterior'}
          >
            <ChevronLeft size={16} />
          </button>
          <span className="asis-grid-week-title flex-align-center gap-xs">
            <Calendar size={16} className="text-primary" />
            Semana del {currentWeekStart.getDate()}/{currentWeekStart.getMonth() + 1} al {(() => {
              const d = new Date(currentWeekStart);
              d.setDate(d.getDate() + 6);
              return `${d.getDate()}/${d.getMonth() + 1}`;
            })()}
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
          {dirtyDaysCount >= 2 && (
            <button
              type="button"
              className="btn-primary-action btn-sm"
              onClick={handleSaveAllDirtyDays}
              disabled={isSavingAll}
              style={{ padding: '0.35rem 0.85rem', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Check size={14} />
              <span>{isSavingAll ? 'Guardando...' : `Guardar Cambios (${dirtyDaysCount})`}</span>
            </button>
          )}
          <div className="asis-grid-stat-badge asis-grid-stat-badge--normal" style={{ fontSize: '0.95rem' }}>
            <Clock size={18} />
            <span>Asistidas: <strong>{weekTotals.normales}h</strong></span>
          </div>
          <div className="asis-grid-stat-badge asis-grid-stat-badge--extra" style={{ fontSize: '0.95rem' }}>
            <Plus size={18} />
            <span>Extras: <strong>{weekTotals.extras}h</strong></span>
          </div>
          {isModalidadHora && tarifaHora > 0 && (
            <div className="asis-grid-stat-badge" style={{ color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.25)', fontSize: '0.95rem' }}>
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
          const isBefore = wd.isBeforeContract;

          return (
            <div
              key={wd.dateStr}
              className={`asis-grid-column ${isToday ? 'today' : ''} ${isBefore ? 'disabled-before-contract' : ''}`}
              style={isBefore ? { opacity: 0.5, filter: 'grayscale(0.6)' } : {}}
            >
              {/* Cabecera del Día */}
              <div
                className="asis-grid-col-header"
                style={{ cursor: !isBefore ? 'pointer' : 'default', userSelect: 'none' }}
                onClick={() => !isBefore && handleToggleFullDay(wd.dateStr, isBefore)}
                title={!isBefore ? 'Clic para marcar o desmarcar todo el día' : `Contratado desde el ${inicioDateStr}`}
              >
                <div className="asis-grid-col-header-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <span className="asis-grid-day-name">
                    {wd.diaNombre}
                  </span>
                  <span
                    className="asis-grid-day-date-badge"
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: isToday ? 'var(--color-primary, #60a5fa)' : '#cbd5e1',
                      background: isToday ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255, 255, 255, 0.08)',
                      border: isToday ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid rgba(255, 255, 255, 0.1)',
                      padding: '2px 6px',
                      borderRadius: '4px',
                    }}
                    title={`Fecha: ${wd.dayNum}/${wd.monthNum}/${wd.dateStr.split('-')[0]}`}
                  >
                    {wd.dayNum}/{wd.monthNum}
                  </span>
                </div>

                <div className="horario-col-header-sub" style={{ marginTop: '0.3rem' }}>
                  {!isBefore ? (
                    totalDayHoras > 0 ? (
                      <span className="horario-badge-laboral">
                        <Check size={11} /> {totalDayHoras}h asistida{totalDayHoras !== 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="horario-badge-descanso" style={{ opacity: 0.65 }}>
                        0h {isToday ? '(Hoy)' : 'descanso'}
                      </span>
                    )
                  ) : (
                    <span className="horario-badge-descanso" style={{ opacity: 0.5 }}>
                      Sin relación
                    </span>
                  )}
                </div>
              </div>

              {/* Si es antes de su contratación */}
              {isBefore ? (
                <div className="p-sm text-center flex-col flex-align-center gap-xs text-dim" style={{ minHeight: '140px', justifyContent: 'center' }}>
                  <AlertCircle size={18} className="text-muted" />
                  <span style={{ fontSize: '0.9rem' }}>Sin relación laboral antes del {inicioDateStr}</span>
                </div>
              ) : wd.isDescanso ? (
                /* Día de Descanso Pactado */
                <div className="p-sm text-center flex-col flex-align-center gap-xs text-dim" style={{ minHeight: '140px', justifyContent: 'center', opacity: 0.7 }}>
                  <Clock size={18} className="text-muted" />
                  <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Día de Descanso</span>
                  <span style={{ fontSize: '0.78rem', color: '#9ca3af' }}>No laboral según horario</span>
                </div>
              ) : (
                /* Lista de Filas de 1 Hora Consecutiva */
                <div className="asis-grid-slots-list">
                  {(() => {
                    const dayTurnos = getTurnosForDia(wd.fullDate.getDay() === 0 ? 7 : wd.fullDate.getDay());
                    const allDaySlots: string[] = [];
                    dayTurnos.forEach(t => allDaySlots.push(...t.slots));

                    return allDaySlots.map((slot, sIdx) => {
                      const isChecked = checkedNormals.includes(slot);
                      const slotSalida = slot.split('-')[1]?.trim() || '';
                      const isSlotPastToday = isToday && Boolean(slotSalida) && slotSalida <= currentHourStr;
                      const startH = parseInt(slot.split(':')[0], 10);
                      const prevStartH = sIdx > 0 ? parseInt(allDaySlots[sIdx - 1].split(':')[0], 10) : 0;
                      const isFirstPMSlot = startH >= 12 && (sIdx === 0 ? false : prevStartH < 12);
                      const hasPriorAMSlots = sIdx > 0 && parseInt(allDaySlots[0].split(':')[0], 10) < 12;

                      return (
                        <React.Fragment key={slot}>
                          {isFirstPMSlot && hasPriorAMSlots && (
                            <div className="asis-grid-receso-divider" style={{ fontSize: '0.85rem' }} title="Separación de turnos Mañana / Tarde">
                              <span>AM / PM</span>
                            </div>
                          )}
                          <div
                            className={`clase-grid-slot-row asis-slot-row-override${isChecked ? ' checked' : ''}${isSlotPastToday ? ' disabled-slot-past' : ''}`}
                            onClick={() => !isSlotPastToday && handleToggleNormalSlot(wd.dateStr, slot, isBefore)}
                            style={isSlotPastToday ? { opacity: 0.35, cursor: 'not-allowed', filter: 'grayscale(1)' } : undefined}
                            title={
                              isSlotPastToday
                                ? `Hora ya concluida hoy (${currentHourStr}). No seleccionable.`
                                : isChecked
                                ? `Desmarcar ${formatHourSlotLabel(slot)}`
                                : `Marcar ${formatHourSlotLabel(slot)}`
                            }
                          >
                            <span className="clase-slot-time-primary">
                              {formatHourSlotLabel(slot)}
                            </span>
                          </div>
                        </React.Fragment>
                      );
                    });
                  })()}

                  {/* Filas de Horas Extras Consecutivas */}
                  {dayExtras.map((extra, eIdx) => {
                    const elapsed = Math.max(0, now - (extra.createdAt || 0));
                    const remainingMs = Math.max(0, GRACE_PERIOD_MS - elapsed);
                    const remainingMins = Math.min(10, Math.max(1, Math.ceil(remainingMs / 60000)));
                    const canDelete = Boolean(extra.createdAt && remainingMs > 0);

                    return (
                      <React.Fragment key={extra.id}>
                        {/* Cuadradito normal idéntico a las horas regulares */}
                        <div
                          className={`clase-grid-slot-row asis-slot-row-override asis-extra-slot-override${extra.checked ? ' checked-extra' : ''}`}
                          onClick={() => handleToggleExtraHour(wd.dateStr, extra.id)}
                          title="Clic para marcar o desmarcar hora extra"
                        >
                          <span className="clase-slot-time-primary">
                            {formatHourSlotLabel(`${extra.entrada} - ${extra.salida}`)}
                          </span>
                        </div>

                        {/* Píldora de gestión con temporizador de protección (se oculta automáticamente tras 10 min) */}
                        {canDelete && (
                          <div className="asis-grid-extra-mini-card">
                            <span className="extra-label flex-align-center gap-xs" style={{ fontSize: '0.9rem' }}>
                              <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>Extra #{eIdx + 1}</span>
                              <span style={{ fontSize: '0.9rem', opacity: 0.85, fontWeight: 600 }}>
                                ({remainingMins}m)
                              </span>
                            </span>
                            <div className="extra-actions">
                              <button
                                type="button"
                                className="asis-grid-delete-extra-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteExtraHour(wd.dateStr, extra.id);
                                }}
                                title="Eliminar hora extra (disponible durante los primeros 10 min)"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}

                  {/* Botón Ancho de Columna para Agregar Hora Extra Consecutiva */}
                  <button
                    type="button"
                    className="asis-grid-add-extra-btn"
                    style={{ fontSize: '0.955rem' }}
                    onClick={() => handleAddExtraHour(wd.dateStr, isBefore)}
                    title="Añadir siguiente hora consecutiva sin saltos de tiempo"
                  >
                    <Plus size={16} />
                    <span>Agregar hora extra</span>
                  </button>

                  {/* Botón de Guardar Asistencia de este Día (se oculta al guardar) */}
                  {dirtyDays[wd.dateStr] && onSaveDay && (
                    <button
                      type="button"
                      className="btn btn-primary btn-small mt-xs"
                      style={{
                        fontSize: '0.955rem',
                        padding: '0.55rem 0.75rem',
                        width: '100%',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.4rem',
                      }}
                      onClick={() => handleSaveCurrentDay(wd.dateStr)}
                    >
                      <Check size={16} strokeWidth={2.5} /> Guardar
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Diálogo de Protección Idéntico a HorarioConfigurator */}
      <ConfirmDialog
        isOpen={Boolean(pendingUncheckDay)}
        onClose={() => setPendingUncheckDay(null)}
        onConfirm={() => {
          if (pendingUncheckDay) {
            executeUncheckFullDay(pendingUncheckDay.dateStr);
          }
        }}
        title={`Eliminar horas de ${pendingUncheckDay?.diaNombre || ''}`}
        confirmText={`Eliminar horas de ${pendingUncheckDay?.diaNombre || ''}`}
        cancelText="Cancelar"
        variant="danger"
        message={
          <>
            ¿Está seguro de eliminar todas las horas de jornada laboral del día <strong className="text-main">{pendingUncheckDay?.diaNombre}</strong> ({pendingUncheckDay?.horasCount || 0} hrs)?
          </>
        }
      />
    </div>
  );
};
