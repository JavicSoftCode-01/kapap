import React, { useMemo } from 'react';
import { Award } from 'lucide-react';
import { EnterpriseSelect, type SelectOption } from './EnterpriseSelect';

export interface CargoItem {
  id: number;
  nombre: string;
  descripcion?: string | null;
  sueldo_base?: number; // Centavos enteros (Ej: 40000 = $400.00)
  estado?: boolean;
  empleados_count?: number;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
}

interface CargoSelectorProps {
  cargos: CargoItem[];
  selectedCargo: string;
  onSelectCargo: (cargoNombre: string, cargoObj?: CargoItem) => void;
  placeholder?: string;
  id?: string;
}

export const CargoSelector: React.FC<CargoSelectorProps> = ({
  cargos,
  selectedCargo,
  onSelectCargo,
  placeholder = 'Seleccionar Disciplina o Cargo...',
  id,
}) => {
  const options: SelectOption<CargoItem>[] = useMemo(() => {
    return cargos
      .filter(
        (c) =>
          c.estado !== false ||
          c.nombre.trim().toLowerCase() === selectedCargo.trim().toLowerCase()
      )
      .map((cargo) => {
        const initial = cargo.nombre.trim().charAt(0).toUpperCase();
        const sueldoStr =
          cargo.sueldo_base !== undefined && cargo.sueldo_base > 0
            ? `$${(cargo.sueldo_base / 100).toFixed(2)}`
            : undefined;

        return {
          value: cargo.nombre,
          label: cargo.nombre.toUpperCase(),
          subtitle: cargo.descripcion ? cargo.descripcion.toUpperCase() : undefined,
          badge: sueldoStr,
          badgeSuffix: sueldoStr ? 'mensual' : undefined,
          icon: <span>{initial}</span>,
          data: cargo,
        };
      });
  }, [cargos, selectedCargo]);

  return (
    <EnterpriseSelect<CargoItem>
      id={id}
      options={options}
      value={selectedCargo}
      onChange={(val, opt) => onSelectCargo(String(val), opt?.data)}
      placeholder={placeholder}
      searchPlaceholder="Buscar disciplina o cargo..."
      defaultIcon={<Award size={16} />}
      minDropdownWidth={320}
      maxDropdownHeight={300}
      emptyText={`No se encontraron cargos ni disciplinas`}
    />
  );
};
