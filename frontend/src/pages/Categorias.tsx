import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Layers,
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

interface Categoria {
  id: number;
  nombre: string;
  descripcion?: string | null;
  _count?: {
    productos: number;
  };
  productos?: ProductoMini[];
}

export const Categorias: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [data, setData] = useState<Categoria[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingCategoria, setEditingCategoria] = useState<Categoria | null>(null);
  const [categoriaNombre, setCategoriaNombre] = useState('');
  const [categoriaDescripcion, setCategoriaDescripcion] = useState('');

  // 1. Cargar datos
  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApi('/categorias');
      setData(res.data || []);
    } catch (err: any) {
      showToast(err.message || 'Error al cargar categorías', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 2. Métricas Resumen
  const totalCategorias = data.length;
  const totalProductosVinculados = useMemo(() => {
    return data.reduce((acc, c) => acc + (c._count?.productos || c.productos?.length || 0), 0);
  }, [data]);

  // Filtrar
  const filteredCategorias = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return data;
    return data.filter((c) => {
      const matchName = c.nombre.toLowerCase().includes(term);
      const matchDesc = c.descripcion?.toLowerCase().includes(term);
      const matchProd = c.productos?.some((p) => p.nombre.toLowerCase().includes(term));
      return matchName || matchDesc || matchProd;
    });
  }, [data, searchTerm]);

  // 3. Handlers CRUD
  const handleSaveCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoriaNombre.trim()) {
      showToast('El nombre de la categoría es obligatorio', 'warning');
      return;
    }

    try {
      if (editingCategoria) {
        await fetchApi(`/categorias/${editingCategoria.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            nombre: categoriaNombre.trim(),
            descripcion: categoriaDescripcion.trim() || undefined,
          }),
        });
        showToast('Categoría actualizada con éxito', 'success');
      } else {
        await fetchApi('/categorias', {
          method: 'POST',
          body: JSON.stringify({
            nombre: categoriaNombre.trim(),
            descripcion: categoriaDescripcion.trim() || undefined,
          }),
        });
        showToast('Categoría creada exitosamente', 'success');
      }
      setShowModal(false);
      setEditingCategoria(null);
      setCategoriaNombre('');
      setCategoriaDescripcion('');
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al procesar la solicitud', 'error');
    }
  };

  const handleDeleteCategoria = async (id: number, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar la categoría "${nombre}"? Los productos quedarán sin categoría.`)) {
      return;
    }
    try {
      await fetchApi(`/categorias/${id}`, { method: 'DELETE' });
      showToast('Categoría eliminada con éxito', 'success');
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar categoría', 'error');
    }
  };

  return (
    <div className="marcas-page">
      {/* 1. Header & KPIs */}
      <div className="marcas-header-bar">
        <StatsScrollContainer>
          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--primary">
              <Layers size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Categorías Registradas</span>
              <span className="stat-pill-value">{totalCategorias}</span>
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
            setEditingCategoria(null);
            setCategoriaNombre('');
            setCategoriaDescripcion('');
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          <span>Nueva Categoría</span>
        </button>
      </div>

      {/* 2. Toolbar: Búsqueda */}
      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar categoría o artículo vinculado..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="page-search-input"
          />
        </div>
      </div>

      {/* 3. Vista Principal: Tabla Directa */}
      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
          <span className="loader" />
        </div>
      ) : filteredCategorias.length === 0 ? (
        <EmptyState
          icon={<Layers size={40} />}
          title={searchTerm ? 'No se encontraron categorías' : 'No hay categorías creadas'}
          description={
            searchTerm
              ? `No hay registros que coincidan con "${searchTerm}".`
              : 'Organiza tu catálogo de inventario clasificando los artículos en categorías.'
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
                  setEditingCategoria(null);
                  setCategoriaNombre('');
                  setCategoriaDescripcion('');
                  setShowModal(true);
                }}
              >
                Crear Primera Categoría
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
                  <th className="marcas-table-th">Nombre de la Categoría</th>
                  <th className="marcas-table-th">Descripción</th>
                  <th className="marcas-table-th">Productos Vinculados</th>
                  <th className="marcas-table-th--right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategorias.map((c) => (
                  <tr key={c.id} className="marcas-table-row">
                    <td className="marcas-table-td--id">#{c.id}</td>
                    <td className="marcas-table-td--name">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <Layers size={15} style={{ color: 'var(--color-primary)' }} />
                        <span style={{ fontWeight: 600 }}>{c.nombre}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--color-text-dim)', fontSize: '0.85rem' }}>
                      {c.descripcion || '--'}
                    </td>
                    <td className="marcas-table-td--products">
                      {c._count?.productos || c.productos?.length || 0} artículos
                    </td>
                    <td className="marcas-table-td--right">
                      <div className="marcas-actions-wrapper">
                        <button
                          className="btn-card-action"
                          onClick={() => {
                            setEditingCategoria(c);
                            setCategoriaNombre(c.nombre);
                            setCategoriaDescripcion(c.descripcion || '');
                            setShowModal(true);
                          }}
                          title="Editar categoría"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          className="btn-card-action btn-card-action--delete"
                          onClick={() => handleDeleteCategoria(c.id, c.nombre)}
                          title="Eliminar categoría"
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

      {/* 4. Modal: Crear / Editar Categoría */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingCategoria ? 'Editar Categoría' : 'Nueva Categoría de Inventario'}
        icon={<Layers size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="categoriaForm">
              <span>{editingCategoria ? 'Actualizar Categoría' : 'Guardar Categoría'}</span>
              <ArrowRight size={16} />
            </Button>
          </>
        }
      >
        <form id="categoriaForm" onSubmit={handleSaveCategoria} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Nombre de la Categoría *</label>
            <input
              type="text"
              className="enterprise-input"
              placeholder="ej. Suplementación, Uniformes, Protectores, Bebidas..."
              value={categoriaNombre}
              onChange={(e) => setCategoriaNombre(e.target.value)}
              required
            />
          </div>

          <div className="flex-col gap-sm">
            <label className="fs-md fw-600">Descripción (Opcional)</label>
            <textarea
              className="enterprise-input"
              style={{ minHeight: '80px', resize: 'vertical' }}
              placeholder="Detalle sobre el tipo de artículos agrupados..."
              value={categoriaDescripcion}
              onChange={(e) => setCategoriaDescripcion(e.target.value)}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
