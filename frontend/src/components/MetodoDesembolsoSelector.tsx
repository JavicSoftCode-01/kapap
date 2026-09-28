import React, { useState, useEffect, useMemo } from 'react';
import {
  CreditCard,
  Building2,
  DollarSign,
  FileCheck,
  Layers,
} from 'lucide-react';
import { fetchApi } from '../services/api';
import { EnterpriseSelect, type SelectOption } from './EnterpriseSelect';

export interface MetodoDesembolsoOption {
  id: string;
  nombre: string;
  descripcion: string;
  requiere_imagen?: boolean;
  requiere_comprobante?: boolean;
  requiere_referencia?: boolean;
}

export const METODOS_DESEMBOLSO: MetodoDesembolsoOption[] = [
  {
    id: 'EFECTIVO',
    nombre: 'Efectivo Administrativo',
    descripcion: 'Desembolso en dinero físico corporativo',
  },
  {
    id: 'TRANSFERENCIA',
    nombre: 'Transferencia Bancaria',
    descripcion: 'Canal bancario directo / Transferencia interbancaria',
  },
  {
    id: 'CHEQUE',
    nombre: 'Cheque Corporativo',
    descripcion: 'Emisión de cheque empresarial o de gerencia',
  },
  {
    id: 'OTRO',
    nombre: 'Otro Medio',
    descripcion: 'Cuentas corporativas, billeteras o plataformas',
  },
];

const getIconForMethod = (idOrName: string, size = 16) => {
  const u = (idOrName || '').toLowerCase();
  if (u.includes('efectivo') || u.includes('caja')) return <DollarSign size={size} />;
  if (u.includes('transferencia') || u.includes('banco') || u.includes('interbanc')) return <Building2 size={size} />;
  if (u.includes('cheque')) return <FileCheck size={size} />;
  if (u.includes('tarjeta') || u.includes('debito') || u.includes('credito')) return <CreditCard size={size} />;
  return <Layers size={size} />;
};

interface MetodoDesembolsoSelectorProps {
  value: string;
  onChange: (val: string, option?: MetodoDesembolsoOption) => void;
  options?: MetodoDesembolsoOption[];
  placeholder?: string;
  id?: string;
}

export const MetodoDesembolsoSelector: React.FC<MetodoDesembolsoSelectorProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Seleccionar Método de Pago',
  id,
}) => {
  const [dynamicOptions, setDynamicOptions] = useState<MetodoDesembolsoOption[]>([]);

  // Carga de métodos de pago activos para nómina
  const fetchMetodos = async () => {
    try {
      const res: any = await fetchApi('/metodos-pago?all=true&scope=nomina');
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped: MetodoDesembolsoOption[] = res.data.map((m: any) => ({
          id: m.nombre,
          nombre: m.nombre,
          descripcion: m.descripcion || 'Medio de pago autorizado para nómina',
          requiere_imagen: Boolean(m.requiere_imagen ?? m.requiere_comprobante),
          requiere_comprobante: Boolean(m.requiere_imagen ?? m.requiere_comprobante),
          requiere_referencia: Boolean(m.requiere_referencia),
        }));
        setDynamicOptions(mapped);
      } else {
        setDynamicOptions(METODOS_DESEMBOLSO);
      }
    } catch (e) {
      setDynamicOptions(METODOS_DESEMBOLSO);
    }
  };

  useEffect(() => {
    if (!options) {
      fetchMetodos();
      const onCatalogosUpdated = () => fetchMetodos();
      window.addEventListener('rrhh_catalogos_updated', onCatalogosUpdated);
      return () => window.removeEventListener('rrhh_catalogos_updated', onCatalogosUpdated);
    }
  }, [options]);

  const effectiveOptions = useMemo(() => {
    if (options && options.length > 0) return options;
    return dynamicOptions.length > 0 ? dynamicOptions : METODOS_DESEMBOLSO;
  }, [options, dynamicOptions]);

  const selectOptions: SelectOption<MetodoDesembolsoOption>[] = useMemo(() => {
    return effectiveOptions.map((m) => ({
      value: m.nombre,
      label: m.nombre,
      subtitle: m.descripcion,
      icon: getIconForMethod(m.nombre, 16),
      data: m,
    }));
  }, [effectiveOptions]);

  return (
    <EnterpriseSelect<MetodoDesembolsoOption>
      id={id}
      options={selectOptions}
      value={value}
      onChange={(val, opt) => onChange(String(val), opt?.data)}
      placeholder={placeholder}
      searchPlaceholder="Buscar método de pago..."
      defaultIcon={<CreditCard size={16} />}
      minDropdownWidth={320}
      maxDropdownHeight={280}
    />
  );
};
