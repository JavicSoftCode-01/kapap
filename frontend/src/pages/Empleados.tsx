import React, { useEffect, useState } from 'react';
import { Table } from '../components/Table';
import type { Column } from '../components/Table';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { Button } from '../components/Button';

interface Empleado {
  id: number;
  nombre: string;
  cedula: string;
  cargo: string;
  tipo_pago: string;
  salario_base: string;
}

export const Empleados: React.FC = () => {
  const [data, setData] = useState<Empleado[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast } = useToast();

  const columns: Column<Empleado>[] = [
    { key: 'id', header: 'ID' },
    { key: 'nombre', header: 'Nombre' },
    { key: 'cedula', header: 'Cédula' },
    { key: 'cargo', header: 'Cargo' },
    {
      key: 'tipo_pago',
      header: 'Tipo Pago',
      render: (row) => (
        <span style={{
          padding: '2px 8px',
          borderRadius: '12px',
          fontSize: '0.75rem',
          background: row.tipo_pago === 'FIJO' ? 'rgba(129, 140, 248, 0.2)' : 'rgba(251, 146, 60, 0.2)',
          color: row.tipo_pago === 'FIJO' ? '#818cf8' : '#fb923c'
        }}>
          {row.tipo_pago}
        </span>
      )
    },
    {
      key: 'salario_base',
      header: 'Salario / Hora',
      render: (row) => `$${Number(row.salario_base).toFixed(2)}`
    },
    {
      key: 'actions',
      header: 'Acciones',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button variant="secondary" onClick={(e) => { e.stopPropagation(); alert('Asistencia de ' + row.nombre); }}>
            Asistencia
          </Button>
          <Button variant="secondary" onClick={(e) => { e.stopPropagation(); alert('Nómina de ' + row.nombre); }}>
            Nómina
          </Button>
        </div>
      )
    }
  ];

  const loadData = async () => {
    setIsLoading(true);
    try {
      const response = await fetchApi('/empleados');
      setData(response.data);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h2>Empleados y Recursos Humanos</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button variant="secondary">Ver Nómina General</Button>
          <Button>Nuevo Empleado</Button>
        </div>
      </div>
      <Table columns={columns} data={data} isLoading={isLoading} />
    </div>
  );
};
