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

interface Presentacion {
  id: number;
  nombre: string;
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

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingPresentacion, setEditingPresentacion] = useState<Presentacion | null>(null);
  const [presentacionNombre, setPresentacionNombre] = useState('');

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
    const term = searchTerm.toLowerCase().trim();
    if (!term) return data;
    return data.filter((p) => {
      const matchName = p.nombre.toLowerCase().includes(term);
      const matchProd = p.productos?.some((pr) => pr.nombre.toLowerCase().includes(term));
      return matchName || matchProd;
    });
  }, [data, searchTerm]);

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

  return (
    <div className="marcas-page">
      {/* 1. Header & KPIs */}
      <div className="marcas-header-bar">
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
      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
          <span className="loader" />
        </div>
      ) : filteredPresentaciones.length === 0 ? (
        <EmptyState
          icon={<Boxes size={40} />}
          title={searchTerm ? 'No se encontraron presentaciones' : 'No hay presentaciones registradas'}
          description={
            searchTerm
              ? `No hay coincidencias para "${searchTerm}".`
              : 'Configura formatos de empaque o volumen: Unidad, Frasco 500g, Botella 750ml, Pack x3, etc.'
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
                  setEditingPresentacion(null);
                  setPresentacionNombre('');
                  setShowModal(true);
                }}
              >
                Crear Primera Presentación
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
                  <th className="marcas-table-th">Nombre de la Presentación</th>
                  <th className="marcas-table-th">Productos Vinculados</th>
                  <th className="marcas-table-th--right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredPresentaciones.map((pr) => (
                  <tr key={pr.id} className="marcas-table-row">
                    <td className="marcas-table-td--id">#{pr.id}</td>
                    <td className="marcas-table-td--name">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <Boxes size={15} style={{ color: 'var(--color-primary)' }} />
                        <span style={{ fontWeight: 600 }}>{pr.nombre}</span>
                      </div>
                    </td>
                    <td className="marcas-table-td--products">
                      {pr._count?.productos || pr.productos?.length || 0} artículos
                    </td>
                    <td className="marcas-table-td--right">
                      <div className="marcas-actions-wrapper">
                        <button
                          className="btn-card-action"
                          onClick={() => {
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
                          onClick={() => handleDeletePresentacion(pr.id, pr.nombre)}
                          title="Eliminar presentación"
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

      {/* 4. Modal: Crear / Editar Presentación */}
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
