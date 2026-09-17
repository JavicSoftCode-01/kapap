import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Calendar, Clock, Check, Layers, RotateCcw, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import './styles/HorarioConfigurator.css';
import './styles/AsistenciaGrid.css';

export interface BloqueHorarioClase {
  dia: string;
  hora_inicio: string;
  hora_fin: string;
}

interface Props {
  value: BloqueHorarioClase[];
  onChange?: (bloques: BloqueHorarioClase[]) => void;
  onDiasCountChange?: (count: number) => void;
  readOnly?: boolean;
  showVisibleHoursControls?: boolean;
}

interface ConfirmState {
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  confirmText?: string;
  onConfirm: () => void;
}

const DIAS_CLASE = [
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

/** Formatea hora 24h acompañada de sufijo AM o PM (ej. 10:00 AM, 13:00 PM, 14:00 PM) */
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

// Generar una única vez las franjas completas (00:00 a 24:00) para indexación segura y persistencia
const ALL_DAY_SLOTS = generateSlots(0, 24);

export const ClaseHorarioConfigurator: React.FC<Props> = ({
  value,
  onChange,
  onDiasCountChange,
  readOnly = false,
  showVisibleHoursControls = true,
}) => {
  // Inicializa en 4 días (Lunes a Jueves) o en el día máximo presente en value
  const calculateInitialDias = useCallback((val: BloqueHorarioClase[]) => {
    let maxDayIdx = 4;
    val.forEach((b) => {
      const idx = DIAS_CLASE.findIndex((d) => d.nombre.toLowerCase() === b.dia.toLowerCase());
      if (idx >= 0 && idx + 1 > maxDayIdx) {
        maxDayIdx = idx + 1;
      }
    });
    return maxDayIdx;
  }, []);

  const [numDias, setNumDias] = useState<number>(() => calculateInitialDias(value));

  // Estados de Horas Visibles dinámicas: Mañana (AM) y Tarde / Noche (PM)
  const [horaInicioAM, setHoraInicioAM] = useState<string>('06:00');
  const [horaFinAM, setHoraFinAM] = useState<string>('08:00');
  const [horaInicioPM, setHoraInicioPM] = useState<string>('16:00');
  const [horaFinPM, setHoraFinPM] = useState<string>('22:00');

  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  // Validaciones de límites automáticos para inputs AM (00:00 a 11:59)
  const handleAMInicioChange = (val: string) => {
    if (!val) return;
    const [h] = val.split(':').map(Number);
    if (h >= 12) {
      setHoraInicioAM('11:59');
    } else {
      setHoraInicioAM(val);
    }
  };

  const handleAMFinChange = (val: string) => {
    if (!val) return;
    const [h] = val.split(':').map(Number);
    if (h >= 12) {
      // Si seleccionan 12:00 (que ya es PM), ajustar automáticamente a 11:59 AM
      setHoraFinAM('11:59');
    } else {
      setHoraFinAM(val);
    }
  };

  // Validaciones de límites automáticos para inputs PM (12:00 a 23:59)
  const handlePMInicioChange = (val: string) => {
    if (!val) return;
    const [h] = val.split(':').map(Number);
    if (h < 12) {
      // Si seleccionan hora de la mañana (ej. 01:00 AM), ajustar al inicio de la tarde 12:00 PM
      setHoraInicioPM('12:00');
    } else {
      setHoraInicioPM(val);
    }
  };

  const handlePMFinChange = (val: string) => {
    if (!val) return;
    const [h] = val.split(':').map(Number);
    if (h < 12) {
      // Si seleccionan hora de la madrugada del día siguiente, ajustar a 23:59 PM
      setHoraFinPM('23:59');
    } else {
      setHoraFinPM(val);
    }
  };

  // Cálculo reactivo de slots visibles combinando franjas válidas de AM y PM
  const allSlots = useMemo(() => {
    // Si los controles de horas visibles están ocultos (modo consulta POS),
    // mostrar ÚNICAMENTE las horas exactas que tienen clases asignadas en value
    if (!showVisibleHoursControls && value.length > 0) {
      const rawSlotMap = new Map<string, SlotItem>();
      value.forEach((b) => {
        const startH = parseInt(b.hora_inicio.split(':')[0], 10);
        const endH = parseInt(b.hora_fin.split(':')[0], 10);
        if (!isNaN(startH) && !isNaN(endH)) {
          const generated = generateSlots(startH, endH);
          generated.forEach((s) => rawSlotMap.set(s.raw24, s));
        }
      });

      if (rawSlotMap.size > 0) {
        return Array.from(rawSlotMap.values()).sort((a, b) => a.horaNumero - b.horaNumero);
      }
    }

    const slotsMap = new Map<string, SlotItem>();

    const parseHours = (timeStr: string) => {
      const [h] = timeStr.split(':').map(Number);
      return isNaN(h) ? 0 : h;
    };

    const startAM = parseHours(horaInicioAM);
    let endAM = parseHours(horaFinAM);
    // Si horaFinAM tiene minutos (ej. 11:59 o 08:30), redondear hacia arriba para incluir la franja
    const endAMMin = Number(horaFinAM.split(':')[1] || 0);
    if (endAMMin > 0 && endAM < 24) {
      endAM += 1;
    }

    if (endAM > startAM) {
      const amSlots = generateSlots(startAM, Math.min(endAM, 12));
      amSlots.forEach((s) => slotsMap.set(s.raw24, s));
    }

    const startPM = Math.max(12, parseHours(horaInicioPM));
    let endPM = parseHours(horaFinPM);
    const endPMMin = Number(horaFinPM.split(':')[1] || 0);
    if (endPMMin > 0 && endPM < 24) {
      endPM += 1;
    }

    if (endPM > startPM) {
      const pmSlots = generateSlots(startPM, Math.min(endPM, 24));
      pmSlots.forEach((s) => slotsMap.set(s.raw24, s));
    }

    // Si por alguna configuración cruzada queda vacío, devolver respaldo 06:00 a 22:00
    if (slotsMap.size === 0) {
      return generateSlots(6, 22);
    }

    return Array.from(slotsMap.values()).sort((a, b) => a.horaNumero - b.horaNumero);
  }, [horaInicioAM, horaFinAM, horaInicioPM, horaFinPM, showVisibleHoursControls, value]);

  // Ajustar numDias si ingresan valores con días posteriores (ej. Viernes, Sábado o Domingo)
  useEffect(() => {
    const needed = calculateInitialDias(value);
    setNumDias((prev) => {
      const finalCount = Math.max(prev, needed);
      if (onDiasCountChange) {
        onDiasCountChange(finalCount);
      }
      return finalCount;
    });
  }, [value, calculateInitialDias, onDiasCountChange]);

  // Notificar al contenedor del modal el cambio de días para ajustar maxWidth
  const updateNumDias = useCallback(
    (newCount: number) => {
      setNumDias(newCount);
      if (onDiasCountChange) {
        onDiasCountChange(newCount);
      }
    },
    [onDiasCountChange]
  );

  const diasVisibles = useMemo(() => {
    const list = DIAS_CLASE.slice(0, numDias);
    if (readOnly) {
      // En modo solo lectura / consulta (POS), solo mostrar los días que realmente tienen clases configuradas
      const activeDayNames = new Set(value.map((b) => b.dia.trim().toLowerCase()));
      const filtered = list.filter((dia) => activeDayNames.has(dia.nombre.toLowerCase()));
      return filtered.length > 0 ? filtered : list;
    }
    return list;
  }, [numDias, readOnly, value]);

  // Texto del siguiente día a agregar
  const nextDayName = useMemo(() => {
    if (numDias < DIAS_CLASE.length) {
      return DIAS_CLASE[numDias].nombre;
    }
    return null;
  }, [numDias]);

  const handleAddNextDay = () => {
    if (numDias < 7) {
      updateNumDias(numDias + 1);
    }
  };

  // Protección al retroceder día: si tiene horas seleccionadas, requerir confirmación
  const handleRemoveLastDay = () => {
    if (numDias > 4) {
      const dayToRemove = DIAS_CLASE[numDias - 1].nombre;
      const hoursInDayCount = value.filter((b) => b.dia === dayToRemove).length;

      const executeRemoval = () => {
        const updated = value.filter((b) => b.dia !== dayToRemove);
        onChange?.(updated);
        updateNumDias(numDias - 1);
        setConfirmState(null);
      };

      if (hoursInDayCount > 0) {
        setConfirmState({
          isOpen: true,
          title: `Quitar día ${dayToRemove}`,
          message: (
            <>
              El día <strong className="text-main">{dayToRemove}</strong> tiene <strong className="text-main">{hoursInDayCount} clase(s) seleccionada(s)</strong>.
              <br /><br />
              ¿Está seguro de quitar este día de la cuadrícula? Se eliminarán todas sus horas seleccionadas.
            </>
          ),
          confirmText: `Quitar ${dayToRemove}`,
          onConfirm: executeRemoval,
        });
      } else {
        executeRemoval();
      }
    }
  };

  // Mapa interno día -> Set de slots "HH:00 - HH:00"
  const selectedSlotsMap = useMemo(() => {
    const map: Record<string, Set<string>> = {};
    for (const b of value) {
      const slotStr = `${b.hora_inicio} - ${b.hora_fin}`;
      if (!map[b.dia]) {
        map[b.dia] = new Set();
      }
      map[b.dia].add(slotStr);
    }
    return map;
  }, [value]);

  const totalBloquesSeleccionados = value.length;

  const emitChanges = (newMap: Record<string, Set<string>>) => {
    if (readOnly || !onChange) return;
    const bloques: BloqueHorarioClase[] = [];
    DIAS_CLASE.forEach((d) => {
      const daySet = newMap[d.nombre];
      if (daySet && daySet.size > 0) {
        // Orden cronológico según ALL_DAY_SLOTS
        ALL_DAY_SLOTS.forEach((slot) => {
          if (daySet.has(slot.raw24)) {
            bloques.push({
              dia: d.nombre,
              hora_inicio: slot.inicio24,
              hora_fin: slot.fin24,
            });
          }
        });
      }
    });
    onChange(bloques);
  };

  // Toggle de celda individual
  const handleToggleSlot = useCallback(
    (diaNombre: string, slotRaw24: string) => {
      if (readOnly) return;
      const newMap: Record<string, Set<string>> = {};
      Object.keys(selectedSlotsMap).forEach((d) => {
        newMap[d] = new Set(selectedSlotsMap[d]);
      });

      if (!newMap[diaNombre]) {
        newMap[diaNombre] = new Set();
      }

      if (newMap[diaNombre].has(slotRaw24)) {
        newMap[diaNombre].delete(slotRaw24);
      } else {
        newMap[diaNombre].add(slotRaw24);
      }

      emitChanges(newMap);
    },
    [selectedSlotsMap]
  );

  // Protección: Limpiar todas las horas de un único día
  const promptClearDay = useCallback(
    (diaNombre: string) => {
      if (readOnly || !onChange) return;
      const daySlotsCount = (selectedSlotsMap[diaNombre] || new Set()).size;
      if (daySlotsCount === 0) return;

      setConfirmState({
        isOpen: true,
        title: `Eliminar horas de ${diaNombre}`,
        message: (
          <>
            ¿Está seguro de eliminar todas las horas seleccionadas del día <strong className="text-main">{diaNombre}</strong> ({daySlotsCount} hora clase)?
          </>
        ),
        confirmText: `Eliminar horas de ${diaNombre}`,
        onConfirm: () => {
          const updated = value.filter((b) => b.dia !== diaNombre);
          onChange(updated);
          setConfirmState(null);
        },
      });
    },
    [selectedSlotsMap, value, onChange, readOnly]
  );

  // Selección Rápida en Cabecera:
  // - Si tiene horas seleccionadas: Despliega el modal de confirmación para eliminar las horas de ese día
  // - Si no tiene horas seleccionadas: Selecciona todas las horas visibles de este día
  const handleToggleColumn = useCallback(
    (diaNombre: string) => {
      if (readOnly) return;
      const currentSet = selectedSlotsMap[diaNombre] || new Set();

      if (currentSet.size > 0) {
        promptClearDay(diaNombre);
      } else {
        // Seleccionar todas las horas visibles de este día
        const newMap: Record<string, Set<string>> = {};
        Object.keys(selectedSlotsMap).forEach((d) => {
          newMap[d] = new Set(selectedSlotsMap[d]);
        });
        const updated = new Set(currentSet);
        allSlots.forEach((s) => updated.add(s.raw24));
        newMap[diaNombre] = updated;
        emitChanges(newMap);
      }
    },
    [selectedSlotsMap, allSlots, promptClearDay, emitChanges]
  );

  // Protección: Limpiar toda la selección semanal
  const promptClearAll = () => {
    if (totalBloquesSeleccionados === 0) return;

    setConfirmState({
      isOpen: true,
      title: 'Limpiar selección completa',
      message: (
        <>
          ¿Desea eliminar todas las horas seleccionadas de los días activos?
          <br /><br />
          Se desmarcarán un total de <strong className="text-main">{totalBloquesSeleccionados} clase(s) programada(s)</strong>.
        </>
      ),
      confirmText: 'Limpiar Todo',
      onConfirm: () => {
        onChange?.([]);
        setConfirmState(null);
      },
    });
  };

  return (
    <div className="horario-configurator-container" style={{ margin: 0 }}>
      {/* Barra de Control y Resumen */}
      <div className="horario-cfg-toolbar">
        <div className="horario-cfg-title-block">
          <div className="flex-align-center gap-xs">
            <Calendar size={18} style={{ color: 'var(--color-primary)' }} />
            <span className="horario-cfg-title">Calendario de Clases Semanales</span>
          </div>
          <span className="horario-cfg-subtitle">
            Haz clic en el día para seleccionar toda la columna, o en cada franja de 1 hora para marcar clases específicas.
          </span>
        </div>

        <div className="horario-cfg-stats">
          <div className="horario-cfg-badge horario-cfg-badge--days">
            <Layers size={14} />
            <span><strong>{diasVisibles.length}</strong> días en cuadrícula</span>
          </div>
          <div className="horario-cfg-badge horario-cfg-badge--hours">
            <Clock size={14} />
            <span><strong>{totalBloquesSeleccionados}</strong> clase(s) marcada(s)</span>
          </div>
        </div>
      </div>

      {/* Barra Rápida de Filtros / Rango Horario con Inputs Dinámicos AM y PM */}
      {(showVisibleHoursControls || !readOnly) && (
        <div className="horario-cfg-quick-bar">
          {showVisibleHoursControls && (
            <div className="horario-cfg-presets">
              <span className="horario-cfg-preset-label">Horas visibles:</span>

              {/* Sección Mañana AM */}
              <div className="horario-time-group" title="Horario de clase matutino (AM)">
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

              {/* Sección Tarde / Noche PM */}
              <div className="horario-time-group" title="Horario de clase vespertino / nocturno (PM)">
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
          )}

          {!readOnly && (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              {/* Botón Circular SVG para Retroceder Día (aparece a partir del 5to día) */}
              {numDias > 4 && (
                <button
                  type="button"
                  className="horario-btn-circle-step"
                  onClick={handleRemoveLastDay}
                  title={`Quitar ${DIAS_CLASE[numDias - 1].nombre} y volver a ${numDias - 1} días`}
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

              {totalBloquesSeleccionados > 0 && (
                <button
                  type="button"
                  className="horario-btn-clear-selection"
                  onClick={promptClearAll}
                  title="Limpiar todas las horas seleccionadas"
                >
                  <Trash2 size={13} />
                  <span>Limpiar </span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Cuadrícula de Días y Horas en formato 12h AM/PM */}
      <div className="horario-columns-scroll">
        {diasVisibles.map((dia) => {
          const daySlots = selectedSlotsMap[dia.nombre] || new Set();
          const count = daySlots.size;
          const isColAllSelected = allSlots.length > 0 && allSlots.every((s) => daySlots.has(s.raw24));

          return (
            <div
              key={dia.id}
              className={`horario-day-col ${count > 0 ? 'active-col' : ''}`}
            >
              {/* Encabezado Clickeable: Selecciona/Deselecciona la columna completa */}
              <div
                className="asis-grid-col-header"
                onClick={() => !readOnly && handleToggleColumn(dia.nombre)}
                title={readOnly ? `${dia.nombre} - Clases programadas` : `Clic para ${isColAllSelected ? 'desmarcar' : 'marcar'} todas las horas de ${dia.nombre}`}
                style={{
                  cursor: readOnly ? 'default' : 'pointer',
                  userSelect: 'none',
                }}
              >
                <div className="horario-col-header-top">
                  <span className="asis-grid-day-name">{dia.nombre}</span>
                </div>
                <div className="horario-col-header-sub" style={{ marginTop: '0.2rem' }}>
                  {count > 0 ? (
                    <span className="horario-badge-laboral">
                      <Check size={11} /> {count} hora clase
                    </span>
                  ) : (
                    <span className="horario-badge-descanso" style={{ opacity: 0.65 }}>
                      0 seleccionadas
                    </span>
                  )}
                </div>
              </div>

              {/* Lista de franjas horarias con scroll vertical independiente por cada día */}
              <div className="clase-horario-slots-list">
                {allSlots.map((slot, index) => {
                  const isChecked = daySlots.has(slot.raw24);
                  // Determinar si debemos renderizar la celda separadora inteligente AM / PM
                  const isFirstPMSlot = slot.horaNumero >= 12 && (index === 0 || allSlots[index - 1].horaNumero < 12);
                  const hasPriorAMSlots = index > 0 && allSlots[0].horaNumero < 12;

                  return (
                    <React.Fragment key={slot.raw24}>
                      {isFirstPMSlot && hasPriorAMSlots && (
                        <div className="clase-grid-slot-divider" title="Separación de turnos Mañana / Tarde">
                          <span>AM / PM</span>
                        </div>
                      )}
                      <div
                        className={`clase-grid-slot-row${isChecked ? ' checked' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!readOnly) handleToggleSlot(dia.nombre, slot.raw24);
                        }}
                        title={readOnly ? `${dia.nombre} ${slot.label} ${isChecked ? '(Clase Activa)' : ''}` : isChecked ? `Desmarcar ${dia.nombre} ${slot.label}` : `Seleccionar ${dia.nombre} ${slot.label}`}
                        style={{ cursor: readOnly ? (isChecked ? 'default' : 'not-allowed') : 'pointer' }}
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

      {/* Modal Reutilizable de Confirmación y Protección contra Errores */}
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
