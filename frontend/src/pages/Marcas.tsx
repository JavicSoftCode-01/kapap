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
  X,
  Sparkles,
  ArrowRight,
  LayoutGrid,
  ListOrdered,
} from 'lucide-react';
import { Button } from '../components/Button';
import './Marcas.css';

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

  // 5. Cargar datos de demostración
  const handleSeedDemoData = async () => {
    setIsLoading(true);
    try {
      const demoMarcas = [
        'KAPAP Pro Gear',
        'Venum Fightwear',
        'Hayabusa Tactical',
        'Everlast Pro Combat',
        'Kingz Kimonos BJJ',
        'Fairtex Muay Thai',
      ];

      const existing = await fetchApi('/marcas');
      const existingNames = new Set((existing.data || []).map((m: any) => m.nombre.toLowerCase()));

      let created = 0;
      for (const m of demoMarcas) {
        if (!existingNames.has(m.toLowerCase())) {
          await fetchApi('/marcas', {
            method: 'POST',
            body: JSON.stringify({ nombre: m }),
          });
          created++;
        }
      }

      if (created > 0) {
        showToast(`¡${created} marcas de demostración creadas con éxito!`, 'success');
      } else {
        showToast('Las marcas de demostración ya se encontraban creadas.', 'info');
      }
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="marcas-page">
      {/* 1. Header Bar & KPIs */}
      <div className="marcas-header-bar">
        <div className="marcas-stats-row">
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
        </div>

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
      <div className="marcas-toolbar">
        <div className="marcas-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar marca o producto asociado..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="marcas-search-input"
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
          <div className="marcas-cards-grid">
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

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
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
                    <span className="preview-header-label">Productos Vinculados</span>
                    {m.productos && m.productos.length > 0 ? (
                      <div className="preview-products-list">
                        {m.productos.slice(0, 3).map((p) => (
                          <div key={p.id} className="preview-product-item">
                            <span className="preview-product-name" title={p.nombre}>
                              • {p.nombre}
                            </span>
                            <span className="preview-product-stock">
                              ${Number(p.pvp).toFixed(2)} ({p.stock} disp.)
                            </span>
                          </div>
                        ))}
                        {m.productos.length > 3 && (
                          <span style={{ fontSize: '0.725rem', color: 'var(--color-primary)', marginTop: '0.2rem' }}>
                            + {m.productos.length - 3} productos adicionales
                          </span>
                        )}
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.78rem', color: 'var(--color-text-dim)' }}>
                        Sin artículos asignados a esta marca todavía.
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : isLoading ? (
          <div className="marcas-cards-grid" style={{ minHeight: '340px' }} />
        ) : (
          <div className="servicios-empty-state">
            <div className="empty-icon-orb">
              <Tag size={32} />
            </div>
            <div className="empty-state-text">
              <h3>No hay marcas comerciales registradas</h3>
              <p>
                Organiza tu tienda y catálogo asociando guantes, uniformes y accesorios a sus marcas oficiales
                (KAPAP, Venum, Hayabusa, Everlast...).
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button onClick={() => setShowModal(true)}>
                <Plus size={16} />
                <span>Registrar Primera Marca</span>
              </Button>
              <Button variant="secondary" onClick={handleSeedDemoData}>
                <Sparkles size={16} />
                <span>Cargar Marcas de Demostración</span>
              </Button>
            </div>
          </div>
        )
      ) : isLoading ? (
        <div className="kardex-table-card" style={{ minHeight: '340px' }} />
      ) : (
        <div className="kardex-table-card">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '0.75rem 0.5rem' }}>ID</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Nombre de la Marca</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Productos Vinculados</th>
                  <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredMarcas.map((m) => (
                  <tr key={m.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-text-dim)' }}>#{m.id}</td>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: 800, color: 'var(--color-text-main)' }}>
                      {m.nombre}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-primary)', fontWeight: 700 }}>
                      {m._count?.productos || m.productos?.length || 0} artículos
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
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
      {showModal && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <h3>{editingMarca ? 'Editar Marca' : 'Nueva Marca Comercial'}</h3>
              <button className="pos-modal-close-btn" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveMarca}>
              <div className="pos-modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Nombre de la Marca:</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. Venum Fightwear, Hayabusa, Everlast..."
                    value={marcaNombre}
                    onChange={(e) => setMarcaNombre(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <span>{editingMarca ? 'Actualizar Marca' : 'Guardar Marca'}</span>
                  <ArrowRight size={16} />
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
