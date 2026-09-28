import React, { useMemo } from 'react';
import { Users } from 'lucide-react';
import { EnterpriseSelect, type SelectOption } from './EnterpriseSelect';

interface Cliente {
  id: number;
  nombre: string;
  cedula: string;
  telefono: string;
  contador_membresias?: number;
}

interface ClientSelectorProps {
  clientes: Cliente[];
  selectedCliente: Cliente | null;
  onSelectCliente: (cliente: Cliente | null) => void;
  id?: string;
}

export const ClientSelector: React.FC<ClientSelectorProps> = ({
  clientes,
  selectedCliente,
  onSelectCliente,
  id,
}) => {
  const options: SelectOption<Cliente | null>[] = useMemo(() => {
    const list: SelectOption<Cliente | null>[] = [
      {
        value: 'CF',
        label: 'Consumidor Final',
        subtitle: 'Venta mostrador sin registro',
        icon: <span>CF</span>,
        data: null,
      },
    ];

    clientes.forEach((c) => {
      const initial = c.nombre.trim().charAt(0).toUpperCase();
      const meta = `CI: ${c.cedula}${c.telefono ? ` · Tel: ${c.telefono}` : ''}`;
      list.push({
        value: String(c.id),
        label: c.nombre,
        subtitle: meta,
        icon: <span>{initial}</span>,
        data: c,
      });
    });

    return list;
  }, [clientes]);

  const currentValue = selectedCliente ? String(selectedCliente.id) : 'CF';

  return (
    <EnterpriseSelect<Cliente | null>
      id={id}
      options={options}
      value={currentValue}
      onChange={(_val, opt) => {
        onSelectCliente(opt?.data ?? null);
      }}
      placeholder="Consumidor Final"
      searchPlaceholder="Buscar por nombre, cédula o teléfono..."
      defaultIcon={<Users size={16} />}
      minDropdownWidth={320}
      maxDropdownHeight={320}
      emptyText="No se encontró ningún alumno o cliente"
    />
  );
};
