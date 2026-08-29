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
  ArrowRight,
  Package,
  LayoutGrid,
  ListOrdered,
} from 'lucide-react';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { formatRucCedulaInput } from '../utils/formatters';
import { validateCedulaEcuador } from '../utils/validators';
import './styles/Proveedores.css';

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

    const doc = rucCedula.trim();
    if (doc) {
      if (doc.length !== 10 && doc.length !== 13) {
        showToast('El RUC o Cédula debe tener 10 o 13 dígitos numéricos', 'warning');
        return;
      }
      
      const cedulaPart = doc.substring(0, 10);
      if (!validateCedulaEcuador(cedulaPart)) {
        showToast('La Cédula o RUC ingresado no es válido.', 'warning');
        return;
      }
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

  

  return (
    <div className="proveedores-page">
      {/* 1. Header Bar & KPIs */}
      <div className="proveedores-header-bar">
        <StatsScrollContainer>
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
        </StatsScrollContainer>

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
      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar por empresa, contacto, RUC, teléfono, correo o ciudad..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="page-search-input"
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
          <div className="grid-cards-md">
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

                    <div className="proveedor-actions-group">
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
                      <FileText size={12} className="proveedor-ruc-icon" />
                      RUC: {p.ruc_cedula || 'No registrado'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : isLoading ? (
          <div className="proveedores-loading-box">
            <span className="loader" />
          </div>
        ) : (
          <EmptyState
            icon={<Truck size={32} />}
            title="No hay proveedores registrados"
            description="Lleva el control de tus distribuidores de material marcial, fabricantes de tatamis, uniformes y equipamiento deportivo."
            action={
              <Button onClick={() => setShowModal(true)}>
                <Plus size={16} />
                <span>Registrar Primer Proveedor</span>
              </Button>
            }
          />
        )
      ) : isLoading ? (
        <div className="kardex-table-card animate-fade-in proveedores-loading-box">
          <span className="loader" />
        </div>
      ) : (
        <div className="kardex-table-card">
          <div className="proveedores-table-container">
            <table className="proveedores-table">
              <thead>
                <tr className="proveedores-table-header-row">
                  <th className="proveedores-table-th">Empresa</th>
                  <th className="proveedores-table-th">Contacto</th>
                  <th className="proveedores-table-th">RUC / Cédula</th>
                  <th className="proveedores-table-th">Teléfono</th>
                  <th className="proveedores-table-th">Correo</th>
                  <th className="proveedores-table-th">Ubicación</th>
                  <th className="proveedores-table-th--right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredProveedores.map((p) => (
                  <tr key={p.id} className="proveedores-table-row">
                    <td className="proveedores-table-td--company">
                      {p.nombre_empresa}
                    </td>
                    <td className="proveedores-table-td">{p.nombre_proveedor}</td>
                    <td className="proveedores-table-td--mono">
                      {p.ruc_cedula || '---'}
                    </td>
                    <td className="proveedores-table-td">
                      <a href={`tel:${p.telefono_empresa}`} className="proveedores-phone-link">
                        {p.telefono_empresa}
                      </a>
                    </td>
                    <td className="proveedores-table-td--muted">
                      {p.correo_empresa || '---'}
                    </td>
                    <td className="proveedores-table-td--dim">
                      {p.ubicacion_empresa || '---'}
                    </td>
                    <td className="proveedores-table-td--right">
                      <div className="proveedores-actions-wrapper">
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
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingProveedor ? 'Editar Proveedor' : 'Nuevo Proveedor Aliado'}
        icon={<Truck size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="proveedorForm">
              <span>{editingProveedor ? 'Actualizar Proveedor' : 'Guardar Proveedor'}</span>
              <ArrowRight size={16} />
            </Button>
          </>
        }
      >
        <form id="proveedorForm" onSubmit={handleSaveProveedor} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Razón Social / Nombre de la Empresa:</label>
            <input
              type="text"
              className="enterprise-input"
              placeholder="ej. Distribuidora Marcial S.A."
              value={nombreEmpresa}
              onChange={(e) => setNombreEmpresa(e.target.value)}
              required
            />
          </div>
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Persona de Contacto / Asesor:</label>
              <input
                type="text"
                className="enterprise-input"
                placeholder="ej. Carlos Mendoza"
                value={nombreProveedor}
                onChange={(e) => setNombreProveedor(e.target.value)}
                required
              />
            </div>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">RUC / Cédula Fiscal:</label>
              <input
                type="text"
                className="enterprise-input"
                placeholder="ej. 1792345678001"
                value={rucCedula}
                onChange={(e) => setRucCedula(formatRucCedulaInput(e.target.value))}
              />
            </div>
          </div>
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Teléfono / Celular:</label>
              <input
                type="tel"
                className="enterprise-input"
                placeholder="ej. 0987654321"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                required
              />
            </div>
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">Correo Electrónico:</label>
              <input
                type="email"
                className="enterprise-input"
                placeholder="ej. ventas@empresa.com"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
              />
            </div>
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Dirección / Ubicación:</label>
            <input
              type="text"
              className="enterprise-input"
              placeholder="ej. Av. Principal #123 y Secundaria, Guayaquil"
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
