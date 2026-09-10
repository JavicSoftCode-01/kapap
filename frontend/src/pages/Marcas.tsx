import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Tag,
  Plus,
  Package,
  Search,
  Edit2,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import './styles/Marcas.css';

interface ProductoMini {
  id: number;
  nombre: string;
  stock: number;
  precio_1?: number;
}

interface Marca {
  id: number;
  nombre: string;
  _count?: {
    productos: number;
  };
  productos?: ProductoMini[];
}

export const Marcas: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [data, setData] = useState<Marca[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingMarca, setEditingMarca] = useState<Marca | null>(null);
  const [marcaNombre, setMarcaNombre] = useState('');

  // 1. Cargar datos
  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApi('/marcas');
      setData(res.data || []);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 2. Métricas Resumen
  const totalMarcas = data.length;
  const totalProductosVinculados = useMemo(() => {
    return data.reduce((acc, m) => acc + (m._count?.productos || m.productos?.length || 0), 0);
  }, [data]);

  // Filtrar marcas
  const filteredMarcas = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return data;
    return data.filter((m) => {
      const matchBrand = m.nombre.toLowerCase().includes(term);
      const matchProduct = m.productos?.some((p) => p.nombre.toLowerCase().includes(term));
      return matchBrand || matchProduct;
    });
  }, [data, searchTerm]);

  // 3. Crear / Editar Marca
  const handleSaveMarca = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!marcaNombre.trim()) {
      showToast('Ingresa el nombre de la marca', 'warning');
      return;
    }

    try {
      if (editingMarca) {
        await fetchApi(`/marcas/${editingMarca.id}`, {
          method: 'PUT',
          body: JSON.stringify({ nombre: marcaNombre.trim() }),
        });
        showToast('Marca actualizada con éxito', 'success');
      } else {
        await fetchApi('/marcas', {
          method: 'POST',
          body: JSON.stringify({ nombre: marcaNombre.trim() }),
        });
        showToast('Marca creada exitosamente', 'success');
      }
      setShowModal(false);
      setEditingMarca(null);
      setMarcaNombre('');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // 4. Eliminar Marca
  const handleDeleteMarca = async (id: number, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar la marca "${nombre}"? Los productos vinculados quedarán sin marca.`)) {
      return;
    }
    try {
      await fetchApi(`/marcas/${id}`, { method: 'DELETE' });
      showToast('Marca eliminada con éxito', 'success');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="marcas-page">
      {/* 1. Header & KPIs */}
      <div className="marcas-header-bar">
        <StatsScrollContainer>
          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--primary">
              <Tag size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Marcas Registradas</span>
              <span className="stat-pill-value">{totalMarcas}</span>
            </div>
          </div>

          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--cyan">
              <Package size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Artículos Asociados</span>
              <span className="stat-pill-value">{totalProductosVinculados}</span>
            </div>
          </div>
        </StatsScrollContainer>

        <button
          className="btn-primary-action"
          onClick={() => {
            setEditingMarca(null);
            setMarcaNombre('');
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          <span>Nueva Marca</span>
        </button>
      </div>

      {/* 2. Toolbar: Búsqueda */}
      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar marca o producto asociado..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="page-search-input"
          />
        </div>
      </div>

      {/* 3. Vista Principal: Tabla Directa */}
      {isLoading ? (
        <div className="kardex-table-card animate-fade-in marcas-loading-box">
          <span className="loader" />
        </div>
      ) : filteredMarcas.length === 0 ? (
        <EmptyState
          icon={<Tag size={40} />}
          title={searchTerm ? 'No se encontraron marcas' : 'No hay marcas registradas'}
          description={
            searchTerm
              ? `No hay coincidencias para "${searchTerm}".`
              : 'Empieza registrando las firmas comerciales de tus productos para organizarlos en el catálogo.'
          }
          action={
            searchTerm ? (
              <Button variant="secondary" onClick={() => setSearchTerm('')}>
                Limpiar Filtro
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  setEditingMarca(null);
                  setMarcaNombre('');
                  setShowModal(true);
                }}
              >
                Crear Primera Marca
              </Button>
            )
          }
        />
      ) : (
        <div className="kardex-table-card">
          <div className="marcas-table-container">
            <table className="marcas-table">
              <thead>
                <tr className="marcas-table-header-row">
                  <th className="marcas-table-th">ID</th>
                  <th className="marcas-table-th">Nombre de la Marca</th>
                  <th className="marcas-table-th">Productos Vinculados</th>
                  <th className="marcas-table-th--right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredMarcas.map((m) => (
                  <tr key={m.id} className="marcas-table-row">
                    <td className="marcas-table-td--id">#{m.id}</td>
                    <td className="marcas-table-td--name">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <Tag size={15} style={{ color: 'var(--color-primary)' }} />
                        <span style={{ fontWeight: 600 }}>{m.nombre}</span>
                      </div>
                    </td>
                    <td className="marcas-table-td--products">
                      {m._count?.productos || m.productos?.length || 0} artículos
                    </td>
                    <td className="marcas-table-td--right">
                      <div className="marcas-actions-wrapper">
                        <button
                          className="btn-card-action"
                          onClick={() => {
                            setEditingMarca(m);
                            setMarcaNombre(m.nombre);
                            setShowModal(true);
                          }}
                          title="Editar marca"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          className="btn-card-action btn-card-action--delete"
                          onClick={() => handleDeleteMarca(m.id, m.nombre)}
                          title="Eliminar marca"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Modal: Crear / Editar Marca */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingMarca ? 'Editar Marca' : 'Nueva Marca Comercial'}
        icon={<Tag size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="marcaForm">
              <span>{editingMarca ? 'Actualizar Marca' : 'Guardar Marca'}</span>
              <ArrowRight size={16} />
            </Button>
          </>
        }
      >
        <form id="marcaForm" onSubmit={handleSaveMarca} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Nombre de la Marca:</label>
            <input
              type="text"
              className="enterprise-input"
              placeholder="ej. Venum Fightwear, Hayabusa, Everlast..."
              value={marcaNombre}
              onChange={(e) => setMarcaNombre(e.target.value)}
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
