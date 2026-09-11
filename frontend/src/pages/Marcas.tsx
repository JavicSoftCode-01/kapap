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

  const columns: Column<Marca>[] = [
    {
      key: 'id',
      header: 'ID',
      width: '100px',
      render: (m) => <span className="marcas-table-td--id">#{m.id}</span>,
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
        <span className="marcas-table-td--products">
          {m._count?.productos || m.productos?.length || 0} artículos
        </span>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'right',
      width: '120px',
      render: (m) => (
        <div className="marcas-actions-wrapper" style={{ justifyContent: 'flex-end' }}>
          <button
            className="btn-card-action"
            onClick={(e) => {
              e.stopPropagation();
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
        <Table<Marca>
          columns={columns}
          data={filteredMarcas}
          onRowClick={(m) => setSelectedMarcaForDetail(m)}
        />
      )}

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
