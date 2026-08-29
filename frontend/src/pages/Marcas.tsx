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
  LayoutGrid,
  ListOrdered,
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
  pvp: number | string;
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
  const [activeView, setActiveView] = useState<'CARDS' | 'TABLE'>('CARDS');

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
  const totalProductosVinculados = useMemo(
    () => data.reduce((acc, m) => acc + (m._count?.productos || m.productos?.length || 0), 0),
    [data]
  );

  // 3. Filtrar marcas
  const filteredMarcas = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return data;
    return data.filter(
      (m) =>
        m.nombre.toLowerCase().includes(term) ||
        (m.productos && m.productos.some((p) => p.nombre.toLowerCase().includes(term)))
    );
  }, [data, searchTerm]);

  // 4. Guardar / Editar Marca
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
        showToast('Marca comercial actualizada', 'success');
      } else {
        await fetchApi('/marcas', {
          method: 'POST',
          body: JSON.stringify({ nombre: marcaNombre.trim() }),
        });
        showToast('Marca registrada en el catálogo', 'success');
      }

      setShowModal(false);
      setEditingMarca(null);
      setMarcaNombre('');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteMarca = async (id: number, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar la marca "${nombre}"?`)) return;
    try {
      await fetchApi(`/marcas/${id}`, { method: 'DELETE' });
      showToast(`Marca "${nombre}" eliminada`, 'info');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  

  return (
    <div className="marcas-page">
      {/* 1. Header Bar & KPIs */}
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

      {/* 2. Toolbar: Búsqueda y Switcher de Vista */}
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

        <div className="marcas-view-pills">
          <button
            className={`filter-pill-btn ${activeView === 'CARDS' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveView('CARDS')}
            title="Vista Tarjetas"
          >
            <LayoutGrid size={15} />
            <span>Tarjetas</span>
          </button>
          <button
            className={`filter-pill-btn ${activeView === 'TABLE' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => setActiveView('TABLE')}
            title="Vista Tabla"
          >
            <ListOrdered size={15} />
            <span>Tabla</span>
          </button>
        </div>
      </div>

      {/* 3. Vista Principal: Tarjetas o Tabla */}
      {activeView === 'CARDS' ? (
        filteredMarcas.length > 0 ? (
          <div className="grid-cards-md">
            {filteredMarcas.map((m) => {
              const prodCount = m._count?.productos || m.productos?.length || 0;
              return (
                <div key={m.id} className="marca-card">
                  {/* Header de la tarjeta */}
                  <div className="marca-card-header">
                    <div className="marca-brand-group">
                      <div className="marca-icon-circle">
                        <Tag size={20} />
                      </div>
                      <div className="marca-header-info">
                        <h3 className="marca-name">{m.nombre}</h3>
                        <span className="marca-products-count">
                          {prodCount} {prodCount === 1 ? 'artículo en catálogo' : 'artículos en catálogo'}
                        </span>
                      </div>
                    </div>

                    <div className="marca-actions-group">
                      <button
                        className="btn-card-action"
                        onClick={() => {
                          setEditingMarca(m);
                          setMarcaNombre(m.nombre);
                          setShowModal(true);
                        }}
                        title="Editar marca"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn-card-action btn-card-action--delete"
                        onClick={() => handleDeleteMarca(m.id, m.nombre)}
                        title="Eliminar marca"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Vista Previa de Productos Asociados */}
                  <div className="marca-products-preview">
                    <span className="preview-header-label">Catálogo Asociado</span>
                    {m.productos && m.productos.length > 0 ? (
                      <div className="preview-products-list">
                        {m.productos.slice(0, 3).map((p) => (
                          <div key={p.id} className="preview-product-item">
                            <span className="preview-product-name" title={p.nombre}>
                              • {p.nombre}
                            </span>
                            <span className="preview-product-stock">
                              Stock: {p.stock}
                            </span>
                          </div>
                        ))}
                        {m.productos.length > 3 && (
                          <span className="marca-more-products-text">
                            +{m.productos.length - 3} producto(s) más en inventario...
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="marca-no-products-text">
                        No hay productos registrados bajo esta marca.
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : isLoading ? (
          <div className="marcas-loading-box">
            <span className="loader" />
          </div>
        ) : (
          <EmptyState
            icon={<Tag size={32} />}
            title="No hay marcas comerciales registradas"
            description="Organiza tu inventario por fabricantes, distribuidores de equipamiento y líneas de indumentaria deportiva."
            action={
              <Button onClick={() => setShowModal(true)}>
                <Plus size={16} />
                <span>Registrar Primera Marca</span>
              </Button>
            }
          />
        )
      ) : isLoading ? (
        <div className="kardex-table-card animate-fade-in marcas-loading-box">
          <span className="loader" />
        </div>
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
                      {m.nombre}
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
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          className="btn-card-action btn-card-action--delete"
                          onClick={() => handleDeleteMarca(m.id, m.nombre)}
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
