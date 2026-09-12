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
import { DetailModal } from '../components/DetailModal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { Table, type Column } from '../components/Table';
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import { Toggle } from '../components/Toggle';
import './styles/Categorias.css';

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
  estado?: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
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
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingCategoria, setEditingCategoria] = useState<Categoria | null>(null);
  const [categoriaNombre, setCategoriaNombre] = useState('');
  const [categoriaDescripcion, setCategoriaDescripcion] = useState('');
  const [selectedCategoriaForDetail, setSelectedCategoriaForDetail] = useState<Categoria | null>(null);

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
    const term = debouncedSearchTerm.toLowerCase().trim();
    if (!term) return data;
    return data.filter((c) => {
      const matchName = c.nombre.toLowerCase().includes(term);
      const matchDesc = c.descripcion?.toLowerCase().includes(term);
      const matchProd = c.productos?.some((p) => p.nombre.toLowerCase().includes(term));
      return matchName || matchDesc || matchProd;
    });
  }, [data, debouncedSearchTerm]);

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

  const handleToggleEstado = async (c: Categoria) => {
    const nuevoEstado = c.estado === false ? true : false;
    try {
      await fetchApi(`/categorias/${c.id}`, {
        method: 'PUT',
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      showToast(`Categoría ${nuevoEstado ? 'activada' : 'inactivada'} con éxito`, 'success');
      setData((prev) => prev.map((item) => (item.id === c.id ? { ...item, estado: nuevoEstado } : item)));
    } catch (err: any) {
      showToast(err.message || 'Error al cambiar estado de la categoría', 'error');
    }
  };

  const columns: Column<Categoria>[] = [
    {
      key: 'id',
      header: 'ID',
      width: '100px',
      render: (c) => <span className="table-td--id">#{c.id}</span>,
    },
    {
      key: 'nombre',
      header: 'Nombre de la Categoría',
      render: (c) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <Layers size={15} style={{ color: 'var(--color-primary)' }} />
          <span style={{ fontWeight: 600 }}>{c.nombre}</span>
        </div>
      ),
    },
    {
      key: 'descripcion',
      header: 'Descripción',
      render: (c) => (
        <span style={{ color: 'var(--color-text-dim)', fontSize: '0.85rem' }}>
          {c.descripcion || '--'}
        </span>
      ),
    },
    {
      key: 'productos',
      header: 'Productos Vinculados',
      width: '200px',
      render: (c) => (
        <span className="table-td--counter">
          {c._count?.productos || c.productos?.length || 0} artículos
        </span>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '90px',
      render: (c) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Toggle
            checked={c.estado !== false}
            onChange={() => handleToggleEstado(c)}
            title={c.estado !== false ? 'Categoría Activa' : 'Categoría Inactiva'}
          />
        </div>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'right',
      width: '120px',
      render: (c) => (
        <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
          <button
            className="btn-card-action"
            onClick={(e) => {
              e.stopPropagation();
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
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteCategoria(c.id, c.nombre);
            }}
            title="Eliminar categoría"
          >
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="categorias-page">
      {/* 1. Header & KPIs */}
      <div className="categorias-header-bar">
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
      <div className="kardex-table-card animate-fade-in">
        <div className="catalogos-card-header mb-sm">
          <div className="catalogos-card-title-group">
            <div className="cargo-title-icon-box">
              <Layers size={18} />
            </div>
            <h2 className="catalogos-card-title">Catálogo - Categorías de Productos</h2>
          </div>
          {(totalCategorias > 0 || Boolean(debouncedSearchTerm)) && (
            <div className="table-filter-btn table-filter-btn--active" style={{ cursor: 'default' }}>
              <Layers size={14} />
              <span>Total</span>
              <span className="table-filter-badge">{filteredCategorias.length}</span>
            </div>
          )}
        </div>

        {isLoading ? (
          <TableSpinnerLoader message="Cargando categorías de inventario..." />
        ) : filteredCategorias.length === 0 ? (
          <EmptyState
            icon={<Layers size={40} />}
            title={debouncedSearchTerm ? 'No se encontraron categorías' : 'No hay categorías creadas'}
            description={
              debouncedSearchTerm
                ? `No hay registros que coincidan con "${debouncedSearchTerm}".`
                : 'Organiza tu catálogo de inventario clasificando los artículos en categorías.'
            }
            action={
              debouncedSearchTerm ? (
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
                  <Plus size={16} />
                  <span>Crear Primera Categoría</span>
                </Button>
              )
            }
          />
        ) : (
          <Table<Categoria>
            columns={columns}
            data={filteredCategorias}
            onRowClick={(c) => setSelectedCategoriaForDetail(c)}
            className="empleados-table"
          />
        )}
      </div>

      {/* 4. Modal: Detalle de Categoría (Lectura) */}
      {selectedCategoriaForDetail && (
        <DetailModal
          isOpen={Boolean(selectedCategoriaForDetail)}
          onClose={() => setSelectedCategoriaForDetail(null)}
          title="Detalle de Categoría de Inventario"
          icon={<Layers size={20} />}
          avatarText={selectedCategoriaForDetail.nombre}
          heroTitle={selectedCategoriaForDetail.nombre.toUpperCase()}
          heroSubtitle="Clasificación de Productos y Artículos"
          statusBadge={
            <span className="detail-status-pill detail-status-pill--active">
              Activo
            </span>
          }
          fields={[
            {
              label: 'Identificador (ID)',
              value: `#${selectedCategoriaForDetail.id}`,
              icon: <Layers size={16} />,
              isMono: true,
            },
            {
              label: 'Productos Clasificados',
              value: `${selectedCategoriaForDetail._count?.productos ?? selectedCategoriaForDetail.productos?.length ?? 0} artículo(s)`,
              icon: <Package size={16} />,
              highlight: 'success',
            },
            {
              label: 'Descripción de Categoría',
              value: selectedCategoriaForDetail.descripcion || <em className="text-dim">Sin descripción detallada</em>,
              icon: <Layers size={16} />,
              fullWidth: true,
            },
          ]}
          extraContent={
            selectedCategoriaForDetail.productos && selectedCategoriaForDetail.productos.length > 0 ? (
              <div style={{ marginTop: '0.5rem' }}>
                <span className="detail-card-label" style={{ marginBottom: '0.5rem' }}>
                  <Package size={16} />
                  <span>Muestra de Artículos en esta Categoría</span>
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {selectedCategoriaForDetail.productos.slice(0, 5).map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '0.55rem 0.85rem',
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '0.85rem',
                      }}
                    >
                      <span style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>{p.nombre}</span>
                      <span style={{ color: 'var(--color-text-muted)' }}>Stock: {p.stock}</span>
                    </div>
                  ))}
                  {selectedCategoriaForDetail.productos.length > 5 && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', textAlign: 'right' }}>
                      + {selectedCategoriaForDetail.productos.length - 5} artículo(s) más
                    </span>
                  )}
                </div>
              </div>
            ) : undefined
          }
        />
      )}

      {/* 5. Modal: Crear / Editar Categoría */}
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
