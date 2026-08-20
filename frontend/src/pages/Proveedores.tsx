import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Truck,
  Plus,
  Building2,
  User,
  Phone,
  Mail,
  MapPin,
  FileText,
  Search,
  Edit2,
  Trash2,
  X,
  Sparkles,
  ArrowRight,
  Package,
  LayoutGrid,
  ListOrdered,
} from 'lucide-react';
import { Button } from '../components/Button';
import './Proveedores.css';

interface Proveedor {
  id: number;
  nombre_empresa: string;
  nombre_proveedor: string;
  ruc_cedula?: string | null;
  telefono_empresa: string;
  correo_empresa?: string | null;
  ubicacion_empresa?: string | null;
  _count?: {
    productos: number;
  };
}

export const Proveedores: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [data, setData] = useState<Proveedor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeView, setActiveView] = useState<'CARDS' | 'TABLE'>('CARDS');

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingProveedor, setEditingProveedor] = useState<Proveedor | null>(null);

  // Form states
  const [nombreEmpresa, setNombreEmpresa] = useState('');
  const [nombreProveedor, setNombreProveedor] = useState('');
  const [rucCedula, setRucCedula] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [ubicacion, setUbicacion] = useState('');

  // 1. Cargar datos
  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApi('/proveedores');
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

  // 2. Métricas
  const totalProveedores = data.length;
  const totalProductosSuministrados = useMemo(
    () => data.reduce((acc, p) => acc + (p._count?.productos || 0), 0),
    [data]
  );

  // 3. Filtrar datos
  const filteredProveedores = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return data;
    return data.filter(
      (p) =>
        p.nombre_empresa.toLowerCase().includes(term) ||
        p.nombre_proveedor.toLowerCase().includes(term) ||
        (p.ruc_cedula && p.ruc_cedula.toLowerCase().includes(term)) ||
        (p.telefono_empresa && p.telefono_empresa.toLowerCase().includes(term)) ||
        (p.correo_empresa && p.correo_empresa.toLowerCase().includes(term)) ||
        (p.ubicacion_empresa && p.ubicacion_empresa.toLowerCase().includes(term))
    );
  }, [data, searchTerm]);

  // 4. Guardar / Editar Proveedor
  const handleSaveProveedor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreEmpresa.trim() || !nombreProveedor.trim() || !telefono.trim()) {
      showToast('Por favor completa el nombre de empresa, contacto y teléfono', 'warning');
      return;
    }

    try {
      const payload = {
        nombre_empresa: nombreEmpresa.trim(),
        nombre_proveedor: nombreProveedor.trim(),
        ruc_cedula: rucCedula.trim() || null,
        telefono_empresa: telefono.trim(),
        correo_empresa: correo.trim() || null,
        ubicacion_empresa: ubicacion.trim() || null,
      };

      if (editingProveedor) {
        await fetchApi(`/proveedores/${editingProveedor.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Proveedor actualizado exitosamente', 'success');
      } else {
        await fetchApi('/proveedores', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Proveedor registrado en el catálogo', 'success');
      }

      setShowModal(false);
      setEditingProveedor(null);
      resetForm();
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteProveedor = async (id: number, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar al proveedor "${nombre}"?`)) return;
    try {
      await fetchApi(`/proveedores/${id}`, { method: 'DELETE' });
      showToast(`Proveedor "${nombre}" eliminado`, 'info');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const resetForm = () => {
    setNombreEmpresa('');
    setNombreProveedor('');
    setRucCedula('');
    setTelefono('');
    setCorreo('');
    setUbicacion('');
  };

  // 5. Cargar datos de demostración
  const handleSeedDemoData = async () => {
    setIsLoading(true);
    try {
      const items = [
        {
          nombre_empresa: 'Distribuidora Marcial S.A.',
          nombre_proveedor: 'Carlos Mendoza (Asesor Comercial)',
          ruc_cedula: '1792345678001',
          telefono_empresa: '0987654321',
          correo_empresa: 'ventas@marcialsupplies.com',
          ubicacion_empresa: 'Av. Juan Tanca Marengo Km 4.5, Guayaquil',
        },
        {
          nombre_empresa: 'Equipamiento Táctico Latam',
          nombre_proveedor: 'Ing. Rodrigo Paz',
          ruc_cedula: '0993456789001',
          telefono_empresa: '0991122334',
          correo_empresa: 'contacto@tacticolatam.ec',
          ubicacion_empresa: 'Sector Norte Industrial, Quito',
        },
        {
          nombre_empresa: 'Tatamis & Suelos Pro Ecuador',
          nombre_proveedor: 'Gabriela Morales',
          ruc_cedula: '0104567890001',
          telefono_empresa: '0978901234',
          correo_empresa: 'pedidos@tatamispro.com',
          ubicacion_empresa: 'Parque Industrial, Cuenca',
        },
      ];

      const existing = await fetchApi('/proveedores');
      const existingRucs = new Set((existing.data || []).map((p: any) => p.ruc_cedula));

      let created = 0;
      for (const item of items) {
        if (!existingRucs.has(item.ruc_cedula)) {
          await fetchApi('/proveedores', {
            method: 'POST',
            body: JSON.stringify(item),
          });
          created++;
        }
      }

      if (created > 0) {
        showToast(`¡${created} proveedores de demostración creados con éxito!`, 'success');
      } else {
        showToast('Los proveedores de demostración ya se encontraban creados.', 'info');
      }
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="proveedores-page">
      {/* 1. Header Bar & KPIs */}
      <div className="proveedores-header-bar">
        <div className="proveedores-stats-row">
          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--primary">
              <Truck size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Proveedores</span>
              <span className="stat-pill-value">{totalProveedores}</span>
            </div>
          </div>

          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--cyan">
              <Building2 size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Empresas Aliadas</span>
              <span className="stat-pill-value">{totalProveedores}</span>
            </div>
          </div>

          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--amber">
              <Package size={18} />
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">Artículos Suministrados</span>
              <span className="stat-pill-value">{totalProductosSuministrados}</span>
            </div>
          </div>
        </div>

        <button
          className="btn-primary-action"
          onClick={() => {
            setEditingProveedor(null);
            resetForm();
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          <span>Nuevo Proveedor</span>
        </button>
      </div>

      {/* 2. Toolbar: Búsqueda y Switcher de Vista */}
      <div className="proveedores-toolbar">
        <div className="proveedores-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar por empresa, contacto, RUC, teléfono, correo o ciudad..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="proveedores-search-input"
          />
        </div>

        <div className="proveedores-view-pills">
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
        filteredProveedores.length > 0 ? (
          <div className="proveedores-cards-grid">
            {filteredProveedores.map((p) => {
              const initials = p.nombre_empresa
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0])
                .join('')
                .toUpperCase();

              return (
                <div key={p.id} className="proveedor-card">
                  {/* Header de la tarjeta */}
                  <div className="proveedor-card-header">
                    <div className="proveedor-brand-group">
                      <div className="proveedor-avatar">{initials}</div>
                      <div className="proveedor-header-info">
                        <h3 className="proveedor-company-name" title={p.nombre_empresa}>
                          {p.nombre_empresa}
                        </h3>
                        <span className="proveedor-products-badge">
                          {p._count?.productos || 0} {p._count?.productos === 1 ? 'producto vinculado' : 'productos vinculados'}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <button
                        className="btn-card-action"
                        onClick={() => {
                          setEditingProveedor(p);
                          setNombreEmpresa(p.nombre_empresa);
                          setNombreProveedor(p.nombre_proveedor);
                          setRucCedula(p.ruc_cedula || '');
                          setTelefono(p.telefono_empresa);
                          setCorreo(p.correo_empresa || '');
                          setUbicacion(p.ubicacion_empresa || '');
                          setShowModal(true);
                        }}
                        title="Editar proveedor"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn-card-action btn-card-action--delete"
                        onClick={() => handleDeleteProveedor(p.id, p.nombre_empresa)}
                        title="Eliminar proveedor"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Bloque de Información de Contacto */}
                  <div className="proveedor-contact-details">
                    <div className="contact-detail-row">
                      <User size={14} className="contact-icon" />
                      <span>{p.nombre_proveedor}</span>
                    </div>

                    <div className="contact-detail-row">
                      <Phone size={14} className="contact-icon" />
                      <a href={`tel:${p.telefono_empresa}`}>{p.telefono_empresa}</a>
                    </div>

                    {p.correo_empresa && (
                      <div className="contact-detail-row">
                        <Mail size={14} className="contact-icon" />
                        <a href={`mailto:${p.correo_empresa}`}>{p.correo_empresa}</a>
                      </div>
                    )}

                    {p.ubicacion_empresa && (
                      <div className="contact-detail-row">
                        <MapPin size={14} className="contact-icon" />
                        <span>{p.ubicacion_empresa}</span>
                      </div>
                    )}
                  </div>

                  {/* Footer con RUC */}
                  <div className="proveedor-card-footer">
                    <span className="proveedor-ruc-tag">
                      <FileText size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                      RUC: {p.ruc_cedula || 'No registrado'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : isLoading ? (
          <div className="proveedores-cards-grid" style={{ minHeight: '340px' }} />
        ) : (
          <div className="servicios-empty-state">
            <div className="empty-icon-orb">
              <Truck size={32} />
            </div>
            <div className="empty-state-text">
              <h3>No hay proveedores registrados</h3>
              <p>
                Lleva el control de tus distribuidores de material marcial, fabricantes de tatamis, uniformes y
                equipamiento deportivo.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button onClick={() => setShowModal(true)}>
                <Plus size={16} />
                <span>Registrar Primer Proveedor</span>
              </Button>
              <Button variant="secondary" onClick={handleSeedDemoData}>
                <Sparkles size={16} />
                <span>Cargar Proveedores de Demostración</span>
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
                  <th style={{ padding: '0.75rem 0.5rem' }}>Empresa</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Contacto</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>RUC / Cédula</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Teléfono</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Correo</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Ubicación</th>
                  <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredProveedores.map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: 800, color: 'var(--color-text-main)' }}>
                      {p.nombre_empresa}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>{p.nombre_proveedor}</td>
                    <td style={{ padding: '0.75rem 0.5rem', fontFamily: 'var(--font-mono)' }}>
                      {p.ruc_cedula || '---'}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <a href={`tel:${p.telefono_empresa}`} style={{ color: 'var(--color-primary)', textDecoration: 'none' }}>
                        {p.telefono_empresa}
                      </a>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-text-muted)' }}>
                      {p.correo_empresa || '---'}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--color-text-dim)' }}>
                      {p.ubicacion_empresa || '---'}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
                        <button
                          className="btn-card-action"
                          onClick={() => {
                            setEditingProveedor(p);
                            setNombreEmpresa(p.nombre_empresa);
                            setNombreProveedor(p.nombre_proveedor);
                            setRucCedula(p.ruc_cedula || '');
                            setTelefono(p.telefono_empresa);
                            setCorreo(p.correo_empresa || '');
                            setUbicacion(p.ubicacion_empresa || '');
                            setShowModal(true);
                          }}
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          className="btn-card-action btn-card-action--delete"
                          onClick={() => handleDeleteProveedor(p.id, p.nombre_empresa)}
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

      {/* 4. Modal: Crear / Editar Proveedor */}
      {showModal && (
        <div className="pos-modal-overlay">
          <div className="pos-modal-card">
            <div className="pos-modal-header">
              <h3>{editingProveedor ? 'Editar Proveedor' : 'Nuevo Proveedor Aliado'}</h3>
              <button className="pos-modal-close-btn" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveProveedor}>
              <div className="pos-modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Razón Social / Nombre de la Empresa:</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. Distribuidora Marcial S.A."
                    value={nombreEmpresa}
                    onChange={(e) => setNombreEmpresa(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Persona de Contacto / Asesor:</label>
                    <input
                      type="text"
                      className="enterprise-input"
                      placeholder="ej. Carlos Mendoza"
                      value={nombreProveedor}
                      onChange={(e) => setNombreProveedor(e.target.value)}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>RUC / Cédula Fiscal:</label>
                    <input
                      type="text"
                      className="enterprise-input"
                      placeholder="ej. 1792345678001"
                      value={rucCedula}
                      onChange={(e) => setRucCedula(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Teléfono / Celular:</label>
                    <input
                      type="tel"
                      className="enterprise-input"
                      placeholder="ej. 0987654321"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Correo Electrónico:</label>
                    <input
                      type="email"
                      className="enterprise-input"
                      placeholder="ej. ventas@empresa.com"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Dirección / Ubicación:</label>
                  <input
                    type="text"
                    className="enterprise-input"
                    placeholder="ej. Av. Principal #123 y Secundaria, Guayaquil"
                    value={ubicacion}
                    onChange={(e) => setUbicacion(e.target.value)}
                  />
                </div>
              </div>

              <div className="pos-modal-footer" style={{ marginTop: '1.5rem' }}>
                <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  <span>{editingProveedor ? 'Actualizar Proveedor' : 'Guardar Proveedor'}</span>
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
