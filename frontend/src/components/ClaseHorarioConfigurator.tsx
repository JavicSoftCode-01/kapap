import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Calendar, Clock, Check, Layers, RotateCcw, Plus } from 'lucide-react';
import './styles/HorarioConfigurator.css';
import './styles/AsistenciaGrid.css';

export interface BloqueHorarioClase {
  dia: string;
  hora_inicio: string;
  hora_fin: string;
}

interface Props {
  value: BloqueHorarioClase[];
  onChange: (bloques: BloqueHorarioClase[]) => void;
  onDiasCountChange?: (count: number) => void;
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
  label: string;      // ej. "06:00 AM - 07:00 AM"
  inicio24: string;   // ej. "06:00"
  fin24: string;      // ej. "07:00"
}

const formatHour12 = (h: number): string => {
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:00 ${period}`;
};

/** Genera franjas horarias estrictas de 1 hora en formato único 12h con AM / PM */
const generateSlots = (inicio: number = 6, fin: number = 22): SlotItem[] => {
  const slots: SlotItem[] = [];
  for (let h = inicio; h < fin; h++) {
    const start24 = `${String(h).padStart(2, '0')}:00`;
    const end24 = `${String(h + 1).padStart(2, '0')}:00`;
    slots.push({
      raw24: `${start24} - ${end24}`,
      label: `${formatHour12(h)} - ${formatHour12(h + 1)}`,
      inicio24: start24,
      fin24: end24,
    });
  }
  return slots;
};

// Generar una única vez las franjas para evitar recálculos en renders
const ALL_DAY_SLOTS = generateSlots(6, 22);
const MANANA_SLOTS = generateSlots(6, 13);
const TARDE_NOCHE_SLOTS = generateSlots(13, 22);

export const ClaseHorarioConfigurator: React.FC<Props> = ({
  value,
  onChange,
  onDiasCountChange,
}) => {
  // Inicializa en 4 días (Lunes a Jueves) o en el día máximo presente en value
  const calculateInitialDias = (val: BloqueHorarioClase[]) => {
    let maxDayIdx = 4;
    val.forEach((b) => {
      const idx = DIAS_CLASE.findIndex((d) => d.nombre.toLowerCase() === b.dia.toLowerCase());
      if (idx >= 0 && idx + 1 > maxDayIdx) {
        maxDayIdx = idx + 1;
      }
    });
    return maxDayIdx;
  };

  const [numDias, setNumDias] = useState<number>(() => calculateInitialDias(value));
  const [rangoHorario, setRangoHorario] = useState<'TODO' | 'MANANA' | 'TARDE_NOCHE'>('TODO');

  // Ajustar numDias si ingresan valores con días posteriores (ej. Viernes, Sábado o Domingo)
  useEffect(() => {
    const needed = calculateInitialDias(value);
    if (needed > numDias) {
      setNumDias(needed);
      if (onDiasCountChange) {
        onDiasCountChange(needed);
      }
    }
  }, [value, numDias, onDiasCountChange]);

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
    return DIAS_CLASE.slice(0, numDias);
  }, [numDias]);

  const allSlots = useMemo(() => {
    if (rangoHorario === 'MANANA') return MANANA_SLOTS;
    if (rangoHorario === 'TARDE_NOCHE') return TARDE_NOCHE_SLOTS;
    return ALL_DAY_SLOTS;
  }, [rangoHorario]);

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

  const handleRemoveLastDay = () => {
    if (numDias > 4) {
      const dayToRemove = DIAS_CLASE[numDias - 1].nombre;
      // Remover también los bloques seleccionados del día que se oculta
      const updated = value.filter((b) => b.dia !== dayToRemove);
      onChange(updated);
      updateNumDias(numDias - 1);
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

  // Selección Rápida: Al hacer clic en el encabezado de un día, selecciona/deselecciona toda la columna
  const handleToggleColumn = useCallback(
    (diaNombre: string) => {
      const currentSet = selectedSlotsMap[diaNombre] || new Set();
      const allSelected = allSlots.every((s) => currentSet.has(s.raw24));

      const newMap: Record<string, Set<string>> = {};
      Object.keys(selectedSlotsMap).forEach((d) => {
        newMap[d] = new Set(selectedSlotsMap[d]);
      });

      if (allSelected) {
        // Deseleccionar todas las horas visibles de este día
        const updated = new Set(currentSet);
        allSlots.forEach((s) => updated.delete(s.raw24));
        newMap[diaNombre] = updated;
      } else {
        // Seleccionar todas las horas visibles de este día
        const updated = new Set(currentSet);
        allSlots.forEach((s) => updated.add(s.raw24));
        newMap[diaNombre] = updated;
      }

      emitChanges(newMap);
    },
    [selectedSlotsMap, allSlots]
  );

  const handleClearAll = () => {
    onChange([]);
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

      {/* Barra Rápida de Filtros / Rango Horario */}
      <div className="horario-cfg-quick-bar">
        <div className="horario-cfg-presets">
          <span className="horario-cfg-preset-label">Franjas visibles:</span>
          <button
            type="button"
            className={`horario-preset-btn ${rangoHorario === 'TODO' ? 'horario-preset-btn--active' : ''}`}
            onClick={() => setRangoHorario('TODO')}
          >
            Día Completo (06:00 - 22:00)
          </button>
          <button
            type="button"
            className={`horario-preset-btn ${rangoHorario === 'MANANA' ? 'horario-preset-btn--active' : ''}`}
            onClick={() => setRangoHorario('MANANA')}
          >
            Mañana (06:00 - 13:00)
          </button>
          <button
            type="button"
            className={`horario-preset-btn ${rangoHorario === 'TARDE_NOCHE' ? 'horario-preset-btn--active' : ''}`}
            onClick={() => setRangoHorario('TARDE_NOCHE')}
          >
            Tarde / Noche (13:00 - 22:00)
          </button>
        </div>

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
              <span> Incluir {nextDayName}</span>
            </button>
          )}

          {totalBloquesSeleccionados > 0 && (
            <button
              type="button"
              className="horario-preset-btn"
              style={{ color: 'var(--color-error)' }}
              onClick={handleClearAll}
            >
              Limpiar Selección
            </button>
          )}
        </div>
      </div>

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
                onClick={() => handleToggleColumn(dia.nombre)}
                title={`Clic para ${isColAllSelected ? 'desmarcar' : 'marcar'} todas las horas de ${dia.nombre}`}
                style={{
                  cursor: 'pointer',
                  userSelect: 'none',
                  background: count > 0 ? 'rgba(255, 107, 0, 0.08)' : undefined,
                }}
              >
                <div className="asis-grid-col-header-top">
                  <span className="asis-grid-day-name">{dia.nombre}</span>
                </div>
                <div className="horario-col-header-sub" style={{ marginTop: '0.2rem' }}>
                  {count > 0 ? (
                    <span className="horario-badge-laboral" style={{ color: 'var(--color-primary)' }}>
                      <Check size={11} /> {count} clase(s)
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
                {allSlots.map((slot) => {
                  const isChecked = daySlots.has(slot.raw24);
                  return (
                    <div
                      key={slot.raw24}
                      className={`clase-grid-slot-row${isChecked ? ' checked' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleSlot(dia.nombre, slot.raw24);
                      }}
                      title={isChecked ? `Desmarcar ${dia.nombre} ${slot.label}` : `Seleccionar ${dia.nombre} ${slot.label}`}
                    >
                      <span className="clase-slot-time-primary">
                        {slot.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
