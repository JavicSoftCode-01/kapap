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
import { Pagination } from '../components/Pagination';
import { TableSegmentedFilters, type FilterStatus, type TabStats } from '../components/TableSegmentedFilters';
import { Toggle } from '../components/Toggle';
import { Textarea } from '../components/Textarea';
import { FieldHint } from '../components/FieldHint';
import { formatNombreInput, formatDescripcionInput } from '../utils/formatters';
import { validateNombreCompleto, validateDescripcionTextarea } from '../utils/validators';
import { AlignLeft } from 'lucide-react';
import '../styles/features/Categorias.css';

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

const ITEMS_PER_PAGE = 10;

export const Categorias: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [data, setData] = useState<Categoria[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchTerm, statusFilter]);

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

  // 2. Métricas Resumen y TabStats
  const totalCategorias = data.length;
  const totalProductosVinculados = useMemo(() => {
    return data.reduce((acc, c) => acc + (c._count?.productos || c.productos?.length || 0), 0);
  }, [data]);

  const tabStats: TabStats = useMemo(() => {
    const active = data.filter((c) => c.estado !== false).length;
    const inactive = data.filter((c) => c.estado === false).length;
    return {
      total: data.length,
      active,
      inactive,
      assigned: 0,
      unassigned: 0,
    };
  }, [data]);

  // Filtrar
  const filteredCategorias = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase().trim();
    return data.filter((c) => {
      if (statusFilter === 'active' && c.estado === false) return false;
      if (statusFilter === 'inactive' && c.estado !== false) return false;
      if (!term) return true;
      const matchName = c.nombre.toLowerCase().includes(term);
      const matchDesc = c.descripcion?.toLowerCase().includes(term);
      const matchProd = c.productos?.some((p) => p.nombre.toLowerCase().includes(term));
      return matchName || matchDesc || matchProd;
    });
  }, [data, debouncedSearchTerm, statusFilter]);

  // Paginación
  const paginatedCategorias = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredCategorias.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCategorias, currentPage]);

  // 3. Handlers CRUD
  const handleSaveCategoria = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateNombreCompleto(categoriaNombre)) {
      showToast('El nombre de la categoría debe tener entre 3 y 40 caracteres (solo letras).', 'warning');
      return;
    }

    if (!validateDescripcionTextarea(categoriaDescripcion, 150)) {
      showToast('La descripción no puede superar los 150 caracteres.', 'warning');
      return;
    }

    try {
      const payload = {
        nombre: categoriaNombre.trim(),
        descripcion: categoriaDescripcion.trim() || undefined,
      };

      if (editingCategoria) {
        await fetchApi(`/categorias/${editingCategoria.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Categoría actualizada con éxito', 'success');
      } else {
        await fetchApi('/categorias', {
          method: 'POST',
          body: JSON.stringify(payload),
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
          {(totalCategorias > 0 || statusFilter !== 'all') && (
            <TableSegmentedFilters
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              tabStats={tabStats}
              hideAssigned
            />
          )}
        </div>

        {isLoading ? (
          <TableSpinnerLoader message="Cargando categorías de inventario..." />
        ) : filteredCategorias.length === 0 ? (
          <EmptyState
            icon={<Layers size={40} />}
            title={debouncedSearchTerm ? 'No se encontraron categorías' : statusFilter !== 'all' ? 'No hay categorías con este filtro' : 'No hay categorías creadas'}
            description={
              debouncedSearchTerm
                ? `No hay registros que coincidan con "${debouncedSearchTerm}".`
                : statusFilter !== 'all'
                ? 'Intenta cambiar el filtro de estado para visualizar otros registros.'
                : 'Organiza tu catálogo de inventario clasificando los artículos en categorías.'
            }
            action={
              debouncedSearchTerm || statusFilter !== 'all' ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                  }}
                >
                  Restablecer Filtros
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
          <>
            <Table<Categoria>
              columns={columns}
              data={paginatedCategorias}
              onRowClick={(c) => setSelectedCategoriaForDetail(c)}
              className="empleados-table"
            />
            <Pagination
              currentPage={currentPage}
              totalItems={filteredCategorias.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setCurrentPage}
              itemLabel="categorías"
            />
          </>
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
        maxWidth="560px"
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
          {/* Nombre de la Categoría */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Nombre de la Categoría: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><Layers size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                placeholder="ej. Suplementación, Uniformes, Protectores, Bebidas..."
                value={categoriaNombre}
                onChange={(e) => setCategoriaNombre(formatNombreInput(e.target.value))}
                required
                minLength={3}
                maxLength={40}
                autoFocus
              />
            </div>
            <FieldHint variant="inline">
              Nombre descriptivo de la categoría (de 3 a 40 caracteres).
            </FieldHint>
          </div>

          {/* Descripción */}
          <div className="flex-col gap-sm">
            <Textarea
              label="Descripción"
              optional={true}
              icon={<AlignLeft size={18} />}
              value={categoriaDescripcion}
              onChange={(e) => setCategoriaDescripcion(formatDescripcionInput(e.target.value, 150))}
              placeholder="Detalle sobre el tipo de artículos agrupados o especificación de catálogo..."
              rows={3}
              maxLength={150}
              showCount={true}
            />
            <FieldHint variant="inline">
              Información de referencia sobre la categoría o catálogo asociado (opcional, máx 150 caracteres).
            </FieldHint>
          </div>
        </form>
      </Modal>
    </div>
  );
};
