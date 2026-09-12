import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Boxes,
  Plus,
  Package,
  Search,
  Edit2,
  Trash2,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { DetailModal } from '../components/DetailModal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { Table, type Column } from '../components/Table';
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import { Toggle } from '../components/Toggle';
import './styles/Presentaciones.css';

interface ProductoMini {
  id: number;
  nombre: string;
  stock: number;
  precio_1?: number;
}

interface Presentacion {
  id: number;
  nombre: string;
  estado?: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  _count?: {
    productos: number;
  };
  productos?: ProductoMini[];
}

export const Presentaciones: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [data, setData] = useState<Presentacion[]>([]);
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
  const [editingPresentacion, setEditingPresentacion] = useState<Presentacion | null>(null);
  const [presentacionNombre, setPresentacionNombre] = useState('');
  const [selectedPresentacionForDetail, setSelectedPresentacionForDetail] = useState<Presentacion | null>(null);

  // 1. Cargar datos
  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApi('/presentaciones');
      setData(res.data || []);
    } catch (err: any) {
      showToast(err.message || 'Error al cargar presentaciones', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 2. Métricas Resumen
  const totalPresentaciones = data.length;
  const totalProductosVinculados = useMemo(() => {
    return data.reduce((acc, p) => acc + (p._count?.productos || p.productos?.length || 0), 0);
  }, [data]);

  // Filtrar
  const filteredPresentaciones = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase().trim();
    if (!term) return data;
    return data.filter((p) => {
      const matchName = p.nombre.toLowerCase().includes(term);
      const matchProd = p.productos?.some((pr) => pr.nombre.toLowerCase().includes(term));
      return matchName || matchProd;
    });
  }, [data, debouncedSearchTerm]);

  // 3. Handlers CRUD
  const handleSavePresentacion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!presentacionNombre.trim()) {
      showToast('El nombre de la presentación es obligatorio', 'warning');
      return;
    }

    try {
      if (editingPresentacion) {
        await fetchApi(`/presentaciones/${editingPresentacion.id}`, {
          method: 'PUT',
          body: JSON.stringify({ nombre: presentacionNombre.trim() }),
        });
        showToast('Presentación actualizada con éxito', 'success');
      } else {
        await fetchApi('/presentaciones', {
          method: 'POST',
          body: JSON.stringify({ nombre: presentacionNombre.trim() }),
        });
        showToast('Presentación creada exitosamente', 'success');
      }
      setShowModal(false);
      setEditingPresentacion(null);
      setPresentacionNombre('');
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al procesar la solicitud', 'error');
    }
  };

  const handleDeletePresentacion = async (id: number, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar la presentación "${nombre}"? Los productos quedarán sin presentación.`)) {
      return;
    }
    try {
      await fetchApi(`/presentaciones/${id}`, { method: 'DELETE' });
      showToast('Presentación eliminada con éxito', 'success');
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar presentación', 'error');
    }
  };

  const handleToggleEstado = async (pr: Presentacion) => {
    const nuevoEstado = pr.estado === false ? true : false;
    try {
      await fetchApi(`/presentaciones/${pr.id}`, {
        method: 'PUT',
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      showToast(`Presentación ${nuevoEstado ? 'activada' : 'inactivada'} con éxito`, 'success');
      setData((prev) => prev.map((item) => (item.id === pr.id ? { ...item, estado: nuevoEstado } : item)));
    } catch (err: any) {
      showToast(err.message || 'Error al cambiar estado de la presentación', 'error');
    }
  };

  const columns: Column<Presentacion>[] = [
    {
      key: 'id',
      header: 'ID',
      width: '100px',
      render: (pr) => <span className="table-td--id">#{pr.id}</span>,
    },
    {
      key: 'nombre',
      header: 'Nombre de la Presentación',
      render: (pr) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <Boxes size={15} style={{ color: 'var(--color-primary)' }} />
          <span style={{ fontWeight: 600 }}>{pr.nombre}</span>
        </div>
      ),
    },
    {
      key: 'productos',
      header: 'Productos Vinculados',
      width: '220px',
      render: (pr) => (
        <span className="table-td--counter">
          {pr._count?.productos || pr.productos?.length || 0} artículos
        </span>
      ),
    },
    {
      key: 'estado',
      header: 'Estado',
      width: '90px',
      render: (pr) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Toggle
            checked={pr.estado !== false}
            onChange={() => handleToggleEstado(pr)}
            title={pr.estado !== false ? 'Presentación Activa' : 'Presentación Inactiva'}
          />
        </div>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'right',
      width: '120px',
      render: (pr) => (
        <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
          <button
            className="btn-card-action"
            onClick={(e) => {
              e.stopPropagation();
              setEditingPresentacion(pr);
              setPresentacionNombre(pr.nombre);
              setShowModal(true);
            }}
            title="Editar presentación"
          >
            <Edit2 size={13} />
          </button>
          <button
            className="btn-card-action btn-card-action--delete"
            onClick={(e) => {
              e.stopPropagation();
              handleDeletePresentacion(pr.id, pr.nombre);
            }}
            title="Eliminar presentación"
          >
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="presentaciones-page">
      {/* 1. Header & KPIs */}
      <div className="presentaciones-header-bar">
        <StatsScrollContainer>
          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--primary">
              <Boxes size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Presentaciones</span>
              <span className="stat-pill-value">{totalPresentaciones}</span>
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
            setEditingPresentacion(null);
            setPresentacionNombre('');
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          <span>Nueva Presentación</span>
        </button>
      </div>

      {/* 2. Toolbar: Búsqueda */}
      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar presentación o producto asociado..."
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
              <Boxes size={18} />
            </div>
            <h2 className="catalogos-card-title">Catálogo - Presentaciones y Medidas</h2>
          </div>
          {(totalPresentaciones > 0 || Boolean(debouncedSearchTerm)) && (
            <div className="table-filter-btn table-filter-btn--active" style={{ cursor: 'default' }}>
              <Layers size={14} />
              <span>Total</span>
              <span className="table-filter-badge">{filteredPresentaciones.length}</span>
            </div>
          )}
        </div>

        {isLoading ? (
          <TableSpinnerLoader message="Cargando presentaciones y medidas..." />
        ) : filteredPresentaciones.length === 0 ? (
          <EmptyState
            icon={<Boxes size={40} />}
            title={debouncedSearchTerm ? 'No se encontraron presentaciones' : 'No hay presentaciones registradas'}
            description={
              debouncedSearchTerm
                ? `No hay coincidencias para "${debouncedSearchTerm}".`
                : 'Configura formatos de empaque o volumen: Unidad, Frasco 500g, Botella 750ml, Pack x3, etc.'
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
                    setEditingPresentacion(null);
                    setPresentacionNombre('');
                    setShowModal(true);
                  }}
                >
                  <Plus size={16} />
                  <span>Crear Primera Presentación</span>
                </Button>
              )
            }
          />
        ) : (
          <Table<Presentacion>
            columns={columns}
            data={filteredPresentaciones}
            onRowClick={(pr) => setSelectedPresentacionForDetail(pr)}
            className="empleados-table"
          />
        )}
      </div>

      {/* 4. Modal: Detalle de Presentación (Lectura) */}
      {selectedPresentacionForDetail && (
        <DetailModal
          isOpen={Boolean(selectedPresentacionForDetail)}
          onClose={() => setSelectedPresentacionForDetail(null)}
          title="Detalle de Presentación de Producto"
          icon={<Boxes size={20} />}
          avatarText={selectedPresentacionForDetail.nombre}
          heroTitle={selectedPresentacionForDetail.nombre.toUpperCase()}
          heroSubtitle="Formato de Empaque y Medida"
          statusBadge={
            <span className="detail-status-pill detail-status-pill--active">
              Activo
            </span>
          }
          fields={[
            {
              label: 'Identificador (ID)',
              value: `#${selectedPresentacionForDetail.id}`,
              icon: <Boxes size={16} />,
              isMono: true,
            },
            {
              label: 'Artículos Vinculados',
              value: `${selectedPresentacionForDetail._count?.productos ?? selectedPresentacionForDetail.productos?.length ?? 0} producto(s)`,
              icon: <Package size={16} />,
              highlight: 'success',
            },
            {
              label: 'Formato / Unidad de Medida',
              value: selectedPresentacionForDetail.nombre,
              icon: <Boxes size={16} />,
              fullWidth: true,
            },
          ]}
          extraContent={
            selectedPresentacionForDetail.productos && selectedPresentacionForDetail.productos.length > 0 ? (
              <div style={{ marginTop: '0.5rem' }}>
                <span className="detail-card-label" style={{ marginBottom: '0.5rem' }}>
                  <Package size={16} />
                  <span>Muestra de Artículos con esta Presentación</span>
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {selectedPresentacionForDetail.productos.slice(0, 5).map((p) => (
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
                  {selectedPresentacionForDetail.productos.length > 5 && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', textAlign: 'right' }}>
                      + {selectedPresentacionForDetail.productos.length - 5} artículo(s) más
                    </span>
                  )}
                </div>
              </div>
            ) : undefined
          }
        />
      )}

      {/* 5. Modal: Crear / Editar Presentación */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingPresentacion ? 'Editar Presentación' : 'Nueva Presentación de Producto'}
        icon={<Boxes size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="presentacionForm">
              <span>{editingPresentacion ? 'Actualizar Presentación' : 'Guardar Presentación'}</span>
              <ArrowRight size={16} />
            </Button>
          </>
        }
      >
        <form id="presentacionForm" onSubmit={handleSavePresentacion} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Nombre de la Presentación *</label>
            <input
              type="text"
              className="enterprise-input"
              placeholder="ej. Frasco 500g, Botella 1L, Unidad, Caja x12, Pack..."
              value={presentacionNombre}
              onChange={(e) => setPresentacionNombre(e.target.value)}
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
