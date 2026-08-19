import React, { useEffect, useState } from 'react';
import { Table } from '../components/Table';
import type { Column } from '../components/Table';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { Button } from '../components/Button';

interface Servicio {
  id: number;
  nombre: string;
  planes: { tipo_plan: string; precio: string }[];
  horarios: { dias: string; hora_inicio: string; hora_fin: string; cupo_maximo: number }[];
}

export const Servicios: React.FC = () => {
  const [data, setData] = useState<Servicio[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast } = useToast();

  const columns: Column<Servicio>[] = [
    { key: 'id', header: 'ID' },
    { key: 'nombre', header: 'Servicio' },
    { 
      key: 'planes', 
      header: 'Planes', 
      render: (row) => row.planes.map(p => `${p.tipo_plan} ($${p.precio})`).join(', ') 
    },
    { 
      key: 'horarios', 
      header: 'Horarios', 
      render: (row) => row.horarios.map(h => `${h.dias} ${h.hora_inicio}-${h.hora_fin}`).join(' | ') 
    },
    { 
      key: 'actions', 
      header: 'Opciones', 
      render: (row) => (
        <Button variant="secondary" onClick={(e) => { e.stopPropagation(); alert('Ver calendario de ' + row.nombre); }}>
          Calendario
        </Button>
      )
    }
  ];

  const loadData = async () => {
    setIsLoading(true);
    try {
      const response = await fetchApi('/servicios');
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
        <h2>Servicios y Planes</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button variant="secondary">Vista Calendario Global</Button>
          <Button>Nuevo Servicio</Button>
        </div>
      </div>
      <Table columns={columns} data={data} isLoading={isLoading} />
    </div>
  );
};
