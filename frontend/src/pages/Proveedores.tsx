import React, { useEffect, useState } from 'react';
import { Table } from '../components/Table';
import type { Column } from '../components/Table';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { Button } from '../components/Button';

interface Proveedor {
  id: number;
  nombre_empresa: string;
  nombre_proveedor: string;
  telefono_empresa: string;
}

export const Proveedores: React.FC = () => {
  const [data, setData] = useState<Proveedor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast } = useToast();

  const columns: Column<Proveedor>[] = [
    { key: 'id', header: 'ID' },
    { key: 'nombre_empresa', header: 'Empresa' },
    { key: 'nombre_proveedor', header: 'Contacto' },
    { key: 'telefono_empresa', header: 'Teléfono' },
    { 
      key: 'actions', 
      header: 'Acciones', 
      render: (row) => (
        <Button variant="secondary" onClick={(e) => { e.stopPropagation(); alert('Editar ' + row.id); }}>
          Editar
        </Button>
      )
    }
  ];

  const loadData = async () => {
    setIsLoading(true);
    try {
      const response = await fetchApi('/proveedores');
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
        <h2>Proveedores</h2>
        <Button>Nuevo Proveedor</Button>
      </div>
      <Table columns={columns} data={data} isLoading={isLoading} />
    </div>
  );
};
