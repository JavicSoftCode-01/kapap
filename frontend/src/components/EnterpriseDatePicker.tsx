import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { useClickOutside } from '../hooks';
import '../styles/components/EnterpriseDatePicker.css';

export interface EnterpriseDatePickerProps {
  value: string; // 'YYYY-MM-DD'
  onChange: (dateStr: string) => void;
  placeholder?: string;
  minDate?: string; // 'YYYY-MM-DD'
  maxDate?: string; // 'YYYY-MM-DD'
  disabled?: boolean;
  required?: boolean;
  id?: string;
  className?: string;
}

const MONTH_NAMES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const DAY_LABELS_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

export const EnterpriseDatePicker: React.FC<EnterpriseDatePickerProps> = ({
  value,
  onChange,
  placeholder = 'Seleccionar fecha...',
  minDate,
  maxDate,
  disabled = false,
  id,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parsear la fecha actual seleccionada
  const parsedValueDate = useMemo(() => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }, [value]);

  // Mes y año que se está visualizando en el calendario
  const [viewDate, setViewDate] = useState<Date>(() => {
    if (parsedValueDate) return new Date(parsedValueDate);
    return new Date();
  });

  // Mantener viewDate sincronizado cuando value cambia externamente
  useEffect(() => {
    if (parsedValueDate) {
      setViewDate(new Date(parsedValueDate));
    }
  }, [value]);

  useClickOutside(containerRef, () => setIsOpen(false), isOpen);

  // Formatear texto a mostrar en el trigger (DD/MM/AAAA)
  const displayValue = useMemo(() => {
    if (!parsedValueDate) return '';
    const day = String(parsedValueDate.getDate()).padStart(2, '0');
    const month = String(parsedValueDate.getMonth() + 1).padStart(2, '0');
    const year = parsedValueDate.getFullYear();
    return `${day}/${month}/${year}`;
  }, [parsedValueDate]);

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(viewYear, viewMonth - 1, 1));
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(viewYear, viewMonth + 1, 1));
  };

  const handleSelectToday = (e: React.MouseEvent) => {
    e.stopPropagation();
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    onChange(dateStr);
    setViewDate(today);
    setIsOpen(false);
  };

  const handleSelectDay = (dayDate: Date) => {
    const y = dayDate.getFullYear();
    const m = String(dayDate.getMonth() + 1).padStart(2, '0');
    const d = String(dayDate.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;

    if (minDate && dateStr < minDate) return;
    if (maxDate && dateStr > maxDate) return;

    onChange(dateStr);
    setIsOpen(false);
  };

  // Generar cuadrícula de días del mes
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const lastDayOfMonth = new Date(viewYear, viewMonth + 1, 0);

    // Ajustar para que la semana empiece en Lunes (0 = Lunes, 6 = Domingo)
    let startDayOfWeek = (firstDayOfMonth.getDay() + 6) % 7;

    const days: {
      date: Date;
      isCurrentMonth: boolean;
      isSelected: boolean;
      isToday: boolean;
      isDisabled: boolean;
      key: string;
    }[] = [];

    // Días del mes anterior
    const prevMonthLastDay = new Date(viewYear, viewMonth, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, prevMonthLastDay - i);
      const str = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days.push({
        date: d,
        isCurrentMonth: false,
        isSelected: value === str,
        isToday: isSameDay(d, new Date()),
        isDisabled: (Boolean(minDate) && str < (minDate as string)) || (Boolean(maxDate) && str > (maxDate as string)),
        key: `prev-${str}`,
      });
    }

    // Días del mes actual
    for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
      const d = new Date(viewYear, viewMonth, i);
      const str = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({
        date: d,
        isCurrentMonth: true,
        isSelected: value === str,
        isToday: isSameDay(d, new Date()),
        isDisabled: (Boolean(minDate) && str < (minDate as string)) || (Boolean(maxDate) && str > (maxDate as string)),
        key: `curr-${str}`,
      });
    }

    // Días del mes siguiente para completar cuadrícula de 35 o 42
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(viewYear, viewMonth + 1, i);
      const str = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days.push({
        date: d,
        isCurrentMonth: false,
        isSelected: value === str,
        isToday: isSameDay(d, new Date()),
        isDisabled: (Boolean(minDate) && str < (minDate as string)) || (Boolean(maxDate) && str > (maxDate as string)),
        key: `next-${str}`,
      });
    }

    return days;
  }, [viewYear, viewMonth, value, minDate, maxDate]);

  return (
    <div
      ref={containerRef}
      className={`enterprise-date-picker-container ${className} ${disabled ? 'is-disabled' : ''} ${isOpen ? 'is-open' : ''}`}
      id={id}
    >
      <button
        type="button"
        className={`enterprise-date-picker-trigger ${displayValue ? 'has-value' : ''}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
      >
        <div className="date-picker-icon-box">
          <CalendarIcon size={16} />
        </div>
        <span className="date-picker-text-value">
          {displayValue || placeholder}
        </span>
      </button>

      {isOpen && (
        <div className="enterprise-date-picker-popover animate-scale-in">
          {/* Cabecera del mes */}
          <div className="date-picker-header">
            <button
              type="button"
              className="date-picker-nav-btn"
              onClick={handlePrevMonth}
              title="Mes anterior"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="date-picker-month-title">
              {MONTH_NAMES_ES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              className="date-picker-nav-btn"
              onClick={handleNextMonth}
              title="Mes siguiente"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Días de la semana */}
          <div className="date-picker-weekdays-row">
            {DAY_LABELS_ES.map((dayLabel, idx) => (
              <span key={idx} className="date-picker-weekday-label">
                {dayLabel}
              </span>
            ))}
          </div>

          {/* Cuadrícula de días */}
          <div className="date-picker-days-grid">
            {calendarDays.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`date-picker-day-btn ${!item.isCurrentMonth ? 'is-other-month' : ''} ${
                  item.isSelected ? 'is-selected' : ''
                } ${item.isToday ? 'is-today' : ''} ${item.isDisabled ? 'is-disabled' : ''}`}
                disabled={item.isDisabled}
                onClick={() => handleSelectDay(item.date)}
              >
                {item.date.getDate()}
              </button>
            ))}
          </div>

          {/* Barra inferior de acción rápida */}
          <div className="date-picker-footer">
            <button
              type="button"
              className="date-picker-today-btn"
              onClick={handleSelectToday}
            >
              Hoy ({new Date().getDate()} {MONTH_NAMES_ES[new Date().getMonth()].slice(0, 3).toLowerCase()})
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}
