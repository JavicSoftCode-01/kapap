import React, { useMemo } from 'react';
import { Calendar, CalendarDays, CalendarRange } from 'lucide-react';
import { EnterpriseSelect, type SelectOption } from './EnterpriseSelect';

export interface FrecuenciaCicloOption {
  value: string;
  label: string;
  divisor: number;
  descripcion: string;
  icon: React.ReactNode;
}

export const FRECUENCIAS_CICLO: FrecuenciaCicloOption[] = [
  {
    value: 'MENSUAL',
    label: 'Mensual',
    divisor: 1,
    descripcion: 'Pago completo al término de cada mes',
    icon: <Calendar size={16} />,
  },
  {
    value: 'QUINCENAL',
    label: 'Quincenal',
    divisor: 2,
    descripcion: 'Dos pagos por mes, uno cada quincena',
    icon: <CalendarRange size={16} />,
  },
  {
    value: 'SEMANAL',
    label: 'Semanal',
    divisor: 4,
    descripcion: 'Cuatro pagos por mes, uno cada semana',
    icon: <CalendarDays size={16} />,
  },
];

interface FrecuenciaCicloSelectorProps {
  value: string;
  onChange: (frecuencia: string, divisor: number) => void;
  placeholder?: string;
  id?: string;
}

export const FrecuenciaCicloSelector: React.FC<FrecuenciaCicloSelectorProps> = ({
  value,
  onChange,
  placeholder = 'Seleccionar modalidad de pago...',
  id,
}) => {
  const options: SelectOption<FrecuenciaCicloOption>[] = useMemo(() => {
    return FRECUENCIAS_CICLO.map((f) => ({
      value: f.value,
      label: f.label,
      subtitle: f.descripcion,
      icon: f.icon,
      data: f,
    }));
  }, []);

  const currentValue = useMemo(() => {
    if (!value) return '';
    const clean = value.trim().toUpperCase();
    const found = FRECUENCIAS_CICLO.find(
      (f) => f.value === clean || f.label.toUpperCase() === clean || clean.includes(f.value)
    );
    return found ? found.value : value;
  }, [value]);

  return (
    <EnterpriseSelect<FrecuenciaCicloOption>
      id={id}
      options={options}
      value={currentValue}
      onChange={(_val, opt) => {
        if (opt?.data) {
          onChange(opt.data.label, opt.data.divisor);
        }
      }}
      placeholder={placeholder}
      searchPlaceholder="Buscar frecuencia (Mensual, Semanal...)..."
      defaultIcon={<Calendar size={16} />}
      minDropdownWidth={300}
      maxDropdownHeight={260}
    />
  );
};
