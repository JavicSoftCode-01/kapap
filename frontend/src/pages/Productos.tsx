import React, { useEffect, useState } from 'react';
import { Table } from '../components/Table';
import type { Column } from '../components/Table';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import { Button } from '../components/Button';

interface Producto {
  id: number;
  nombre: string;
  precio_compra: string;
  pvp: string;
  stock: number;
  marca: { nombre: string };
  proveedor: { nombre_empresa: string };
}

export const Productos: React.FC = () => {
  const [data, setData] = useState<Producto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast } = useToast();

  const columns: Column<Producto>[] = [
    { key: 'id', header: 'ID' },
    { key: 'nombre', header: 'Nombre' },
    { key: 'marca', header: 'Marca', render: (row) => row.marca?.nombre },
    { key: 'proveedor', header: 'Proveedor', render: (row) => row.proveedor?.nombre_empresa },
    { key: 'precio_compra', header: 'Costo', render: (row) => `$${row.precio_compra}` },
    { key: 'pvp', header: 'PVP', render: (row) => `$${row.pvp}` },
    { 
      key: 'stock', 
      header: 'Stock', 
      render: (row) => (
        <span style={{ color: row.stock <= 5 ? 'var(--color-error)' : 'inherit', fontWeight: row.stock <= 5 ? 'bold' : 'normal' }}>
          {row.stock}
        </span>
      ) 
    },
    { 
      key: 'actions', 
      header: 'Kardex', 
      render: (row) => (
        <Button variant="secondary" onClick={(e) => { e.stopPropagation(); alert('Ver movimientos de ' + row.nombre); }}>
          Movimientos
        </Button>
      )
    }
  ];

  const loadData = async () => {
    setIsLoading(true);
    try {
      const response = await fetchApi('/productos');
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
        <h2>Inventario (Productos)</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button variant="secondary">Registrar Entrada/Salida</Button>
          <Button>Nuevo Producto</Button>
        </div>
      </div>
      <Table columns={columns} data={data} isLoading={isLoading} />
    </div>
  );
};
