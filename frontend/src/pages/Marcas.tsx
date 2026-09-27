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
import '../styles/features/Marcas.css';

interface ProductoMini {
  id: number;
  nombre: string;
  stock: number;
  precio_1?: number;
}

interface Marca {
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

export const Marcas: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [data, setData] = useState<Marca[]>([]);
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
  const [editingMarca, setEditingMarca] = useState<Marca | null>(null);
  const [marcaNombre, setMarcaNombre] = useState('');
  const [marcaDescripcion, setMarcaDescripcion] = useState('');
  const [selectedMarcaForDetail, setSelectedMarcaForDetail] = useState<Marca | null>(null);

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

  const tabStats: TabStats = useMemo(() => {
    const active = data.filter((m) => m.estado !== false).length;
    const inactive = data.filter((m) => m.estado === false).length;
    return {
      total: data.length,
      active,
      inactive,
      assigned: 0,
      unassigned: 0,
    };
  }, [data]);

  // Filtrar marcas
  const filteredMarcas = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase().trim();
    return data.filter((m) => {
      if (statusFilter === 'active' && m.estado === false) return false;
      if (statusFilter === 'inactive' && m.estado !== false) return false;
      if (!term) return true;
      const matchBrand = m.nombre.toLowerCase().includes(term);
      const matchDesc = m.descripcion && m.descripcion.toLowerCase().includes(term);
      const matchProduct = m.productos?.some((p) => p.nombre.toLowerCase().includes(term));
      return matchBrand || matchDesc || matchProduct;
    });
  }, [data, debouncedSearchTerm, statusFilter]);

  // Paginación
  const paginatedMarcas = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredMarcas.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredMarcas, currentPage]);

  // 3. Crear / Editar Marca
  const handleSaveMarca = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateNombreCompleto(marcaNombre)) {
      showToast('El nombre de la marca debe tener entre 3 y 40 caracteres (solo letras).', 'warning');
      return;
    }

    if (!validateDescripcionTextarea(marcaDescripcion, 150)) {
      showToast('La descripción no puede superar los 150 caracteres.', 'warning');
      return;
    }

    try {
      const payload = {
        nombre: marcaNombre.trim(),
        descripcion: marcaDescripcion.trim() || undefined,
      };

      if (editingMarca) {
        await fetchApi(`/marcas/${editingMarca.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Marca actualizada con éxito', 'success');
      } else {
        await fetchApi('/marcas', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Marca creada exitosamente', 'success');
      }
      setShowModal(false);
      setEditingMarca(null);
      setMarcaNombre('');
      setMarcaDescripcion('');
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

  const handleToggleEstado = async (m: Marca) => {
    const nuevoEstado = m.estado === false ? true : false;
    try {
      await fetchApi(`/marcas/${m.id}`, {
        method: 'PUT',
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      showToast(`Marca ${nuevoEstado ? 'activada' : 'inactivada'} con éxito`, 'success');
      setData((prev) => prev.map((item) => (item.id === m.id ? { ...item, estado: nuevoEstado } : item)));
    } catch (err: any) {
      showToast(err.message || 'Error al cambiar estado de la marca', 'error');
    }
  };

  const columns: Column<Marca>[] = [
    {
      key: 'id',
      header: 'ID',
      width: '100px',
      render: (m) => <span className="table-td--id">#{m.id}</span>,
    },
    {
      key: 'nombre',
      header: 'Nombre de la Marca',
      render: (m) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <Tag size={15} style={{ color: 'var(--color-primary)' }} />
          <span style={{ fontWeight: 600 }}>{m.nombre}</span>
        </div>
      ),
    },
    {
      key: 'productos',
      header: 'Productos Vinculados',
      width: '220px',
      render: (m) => (
        <span className="table-td--counter">
          {m._count?.productos || m.productos?.length || 0} artículos
        </span>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '90px',
      render: (m) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Toggle
            checked={m.estado !== false}
            onChange={() => handleToggleEstado(m)}
            title={m.estado !== false ? 'Marca Activa' : 'Marca Inactiva'}
          />
        </div>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'right',
      width: '120px',
      render: (m) => (
        <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
          <button
            className="btn-card-action"
            onClick={(e) => {
              e.stopPropagation();
              setEditingMarca(m);
              setMarcaNombre(m.nombre);
              setMarcaDescripcion(m.descripcion || '');
              setShowModal(true);
            }}
            title="Editar marca"
          >
            <Edit2 size={13} />
          </button>
          <button
            className="btn-card-action btn-card-action--delete"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteMarca(m.id, m.nombre);
            }}
            title="Eliminar marca"
          >
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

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
      <div className="kardex-table-card animate-fade-in">
        <div className="catalogos-card-header mb-sm">
          <div className="catalogos-card-title-group">
            <div className="cargo-title-icon-box">
              <Tag size={18} />
            </div>
            <h2 className="catalogos-card-title">Catálogo - Marcas Comerciales</h2>
          </div>
          {(totalMarcas > 0 || statusFilter !== 'all') && (
            <TableSegmentedFilters
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              tabStats={tabStats}
              hideAssigned
            />
          )}
        </div>

        {isLoading ? (
          <TableSpinnerLoader message="Cargando marcas comerciales..." />
        ) : filteredMarcas.length === 0 ? (
          <EmptyState
            icon={<Tag size={40} />}
            title={debouncedSearchTerm ? 'No se encontraron marcas' : statusFilter !== 'all' ? 'No hay marcas con este filtro' : 'No hay marcas registradas'}
            description={
              debouncedSearchTerm
                ? `No hay coincidencias para "${debouncedSearchTerm}".`
                : statusFilter !== 'all'
                ? 'Intenta cambiar el filtro de estado para visualizar otras marcas.'
                : 'Empieza registrando las firmas comerciales de tus productos para organizarlos en el catálogo.'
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
                    setEditingMarca(null);
                    setMarcaNombre('');
                    setShowModal(true);
                  }}
                >
                  <Plus size={16} />
                  <span>Crear Primera Marca</span>
                </Button>
              )
            }
          />
        ) : (
          <>
            <Table<Marca>
              columns={columns}
              data={paginatedMarcas}
              onRowClick={(m) => setSelectedMarcaForDetail(m)}
              className="empleados-table"
            />
            <Pagination
              currentPage={currentPage}
              totalItems={filteredMarcas.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setCurrentPage}
              itemLabel="marcas"
            />
          </>
        )}
      </div>

      {/* 4. Modal: Detalle de Marca (Lectura) */}
      {selectedMarcaForDetail && (
        <DetailModal
          isOpen={Boolean(selectedMarcaForDetail)}
          onClose={() => setSelectedMarcaForDetail(null)}
          title="Detalle de Marca Comercial"
          icon={<Tag size={20} />}
          avatarText={selectedMarcaForDetail.nombre}
          heroTitle={selectedMarcaForDetail.nombre.toUpperCase()}
          heroSubtitle="Registro del Catálogo de Marcas"
          statusBadge={
            <span className="detail-status-pill detail-status-pill--active">
              Activo
            </span>
          }
          fields={[
            {
              label: 'Identificador (ID)',
              value: `#${selectedMarcaForDetail.id}`,
              icon: <Tag size={16} />,
              isMono: true,
            },
            {
              label: 'Artículos Vinculados',
              value: `${selectedMarcaForDetail._count?.productos ?? selectedMarcaForDetail.productos?.length ?? 0} producto(s)`,
              icon: <Package size={16} />,
              highlight: 'success',
            },
            {
              label: 'Nombre Comercial',
              value: selectedMarcaForDetail.nombre,
              icon: <Tag size={16} />,
              fullWidth: true,
            },
          ]}
          extraContent={
            selectedMarcaForDetail.productos && selectedMarcaForDetail.productos.length > 0 ? (
              <div style={{ marginTop: '0.5rem' }}>
                <span className="detail-card-label" style={{ marginBottom: '0.5rem' }}>
                  <Package size={16} />
                  <span>Muestra de Productos Asociados</span>
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {selectedMarcaForDetail.productos.slice(0, 5).map((p) => (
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
                  {selectedMarcaForDetail.productos.length > 5 && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', textAlign: 'right' }}>
                      + {selectedMarcaForDetail.productos.length - 5} artículo(s) más
                    </span>
                  )}
                </div>
              </div>
            ) : undefined
          }
        />
      )}

      {/* 5. Modal: Crear / Editar Marca */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingMarca ? 'Editar Marca' : 'Nueva Marca Comercial'}
        icon={<Tag size={20} />}
        maxWidth="560px"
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
          {/* Nombre de la Marca */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Nombre de la Marca: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><Tag size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                placeholder="ej. Venum Fightwear, Hayabusa, Everlast..."
                value={marcaNombre}
                onChange={(e) => setMarcaNombre(formatNombreInput(e.target.value))}
                required
                minLength={3}
                maxLength={40}
                autoFocus
              />
            </div>
            <FieldHint variant="inline">
              Nombre comercial oficial o línea de la marca (de 3 a 40 caracteres).
            </FieldHint>
          </div>

          {/* Descripción */}
          <div className="flex-col gap-sm">
            <Textarea
              label="Descripción"
              optional={true}
              icon={<AlignLeft size={18} />}
              value={marcaDescripcion}
              onChange={(e) => setMarcaDescripcion(formatDescripcionInput(e.target.value, 150))}
              placeholder="Breve reseña sobre el fabricante, procedencia o especialidad de la marca..."
              rows={3}
              maxLength={150}
              showCount={true}
            />
            <FieldHint variant="inline">
              Información de referencia sobre la marca o catálogo asociado (opcional, máx 150 caracteres).
            </FieldHint>
          </div>
        </form>
      </Modal>
    </div>
  );
};
