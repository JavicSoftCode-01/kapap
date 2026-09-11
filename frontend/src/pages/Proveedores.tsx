import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api';
import { useToast } from '../components/ToastContext';
import {
  Truck,
  Plus,
  Building2,
  Search,
  Edit2,
  Trash2,
  ArrowRight,
  Package,
  User,
  Phone,
  Mail,
  MapPin,
  FileText,
} from 'lucide-react';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { DetailModal } from '../components/DetailModal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { Table, type Column } from '../components/Table';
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

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingProveedor, setEditingProveedor] = useState<Proveedor | null>(null);
  const [selectedProveedorForDetail, setSelectedProveedorForDetail] = useState<Proveedor | null>(null);

  // Form states
  const [nombreEmpresa, setNombreEmpresa] = useState('');
  const [nombreProveedor, setNombreProveedor] = useState('');
  const [rucCedula, setRucCedula] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [ubicacion, setUbicacion] = useState('');

  const resetForm = () => {
    setNombreEmpresa('');
    setNombreProveedor('');
    setRucCedula('');
    setTelefono('');
    setCorreo('');
    setUbicacion('');
  };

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
        ruc_cedula: doc || undefined,
        telefono_empresa: telefono.trim(),
        correo_empresa: correo.trim() || undefined,
        ubicacion_empresa: ubicacion.trim() || undefined,
      };

      if (editingProveedor) {
        await fetchApi(`/proveedores/${editingProveedor.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Proveedor actualizado con éxito', 'success');
      } else {
        await fetchApi('/proveedores', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Proveedor creado con éxito', 'success');
      }

      setShowModal(false);
      setEditingProveedor(null);
      resetForm();
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // 5. Eliminar Proveedor
  const handleDeleteProveedor = async (id: number, empresa: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar al proveedor "${empresa}"? Los productos asignados quedarán sin proveedor asignado.`)) {
      return;
    }
    try {
      await fetchApi(`/proveedores/${id}`, { method: 'DELETE' });
      showToast('Proveedor eliminado con éxito', 'success');
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleOpenEdit = (p: Proveedor) => {
    setEditingProveedor(p);
    setNombreEmpresa(p.nombre_empresa);
    setNombreProveedor(p.nombre_proveedor);
    setRucCedula(p.ruc_cedula || '');
    setTelefono(p.telefono_empresa);
    setCorreo(p.correo_empresa || '');
    setUbicacion(p.ubicacion_empresa || '');
    setShowModal(true);
  };

  const columns: Column<Proveedor>[] = [
    {
      key: 'nombre_empresa',
      header: 'Empresa',
      render: (p) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Building2 size={16} style={{ color: 'var(--color-primary)' }} />
          <span style={{ fontWeight: 700 }}>{p.nombre_empresa}</span>
        </div>
      ),
    },
    {
      key: 'nombre_proveedor',
      header: 'Contacto',
      render: (p) => <span>{p.nombre_proveedor}</span>,
    },
    {
      key: 'ruc_cedula',
      header: 'RUC / Cédula',
      render: (p) => <span className="proveedores-table-td--mono">{p.ruc_cedula || '---'}</span>,
    },
    {
      key: 'telefono_empresa',
      header: 'Teléfono',
      render: (p) => (
        <a href={`tel:${p.telefono_empresa}`} className="proveedores-phone-link" onClick={(e) => e.stopPropagation()}>
          {p.telefono_empresa}
        </a>
      ),
    },
    {
      key: 'correo_empresa',
      header: 'Correo',
      render: (p) => <span className="proveedores-table-td--muted">{p.correo_empresa || '---'}</span>,
    },
    {
      key: 'ubicacion_empresa',
      header: 'Ubicación',
      render: (p) => <span className="proveedores-table-td--dim">{p.ubicacion_empresa || '---'}</span>,
    },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'right',
      width: '120px',
      render: (p) => (
        <div className="proveedores-actions-wrapper" style={{ justifyContent: 'flex-end' }}>
          <button
            className="btn-card-action"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenEdit(p);
            }}
            title="Editar proveedor"
          >
            <Edit2 size={13} />
          </button>
          <button
            className="btn-card-action btn-card-action--delete"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteProveedor(p.id, p.nombre_empresa);
            }}
            title="Eliminar proveedor"
          >
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="proveedores-page">
      {/* 1. Header & KPIs */}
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

      {/* 2. Toolbar: Búsqueda */}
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
      </div>

      {/* 3. Vista Principal: Tabla Directa */}
      {isLoading ? (
        <div className="kardex-table-card animate-fade-in proveedores-loading-box">
          <span className="loader" />
        </div>
      ) : filteredProveedores.length === 0 ? (
        <EmptyState
          icon={<Truck size={40} />}
          title={searchTerm ? 'No se encontraron proveedores' : 'No hay proveedores registrados'}
          description={
            searchTerm
              ? `No hay coincidencias para "${searchTerm}".`
              : 'Lleva el control de tus distribuidores de material marcial, fabricantes de tatamis, uniformes y equipamiento deportivo.'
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
                  setEditingProveedor(null);
                  resetForm();
                  setShowModal(true);
                }}
              >
                Registrar Primer Proveedor
              </Button>
            )
          }
        />
      ) : (
        <Table<Proveedor>
          columns={columns}
          data={filteredProveedores}
          onRowClick={(p) => setSelectedProveedorForDetail(p)}
        />
      )}

      {/* 4. Modal: Detalle de Proveedor (Lectura) */}
      {selectedProveedorForDetail && (
        <DetailModal
          isOpen={Boolean(selectedProveedorForDetail)}
          onClose={() => setSelectedProveedorForDetail(null)}
          title="Detalle de Empresa Proveedora"
          icon={<Truck size={20} />}
          avatarIcon={<Building2 size={24} />}
          heroTitle={selectedProveedorForDetail.nombre_empresa.toUpperCase()}
          heroSubtitle={`Contacto Comercial: ${selectedProveedorForDetail.nombre_proveedor}`}
          statusBadge={
            <span className="detail-status-pill detail-status-pill--active">
              Activo
            </span>
          }
          fields={[
            {
              label: 'RUC / Cédula Fiscal',
              value: selectedProveedorForDetail.ruc_cedula || '---',
              icon: <FileText size={16} />,
              isMono: true,
            },
            {
              label: 'Teléfono / Celular',
              value: (
                <a
                  href={`tel:${selectedProveedorForDetail.telefono_empresa}`}
                  className="proveedores-phone-link"
                >
                  {selectedProveedorForDetail.telefono_empresa}
                </a>
              ),
              icon: <Phone size={16} />,
            },
            {
              label: 'Persona de Contacto',
              value: selectedProveedorForDetail.nombre_proveedor,
              icon: <User size={16} />,
            },
            {
              label: 'Artículos Suministrados',
              value: `${selectedProveedorForDetail._count?.productos ?? 0} producto(s) en catálogo`,
              icon: <Package size={16} />,
              highlight: 'success',
            },
            {
              label: 'Correo Electrónico',
              value: selectedProveedorForDetail.correo_empresa ? (
                <a
                  href={`mailto:${selectedProveedorForDetail.correo_empresa}`}
                  style={{ color: 'var(--color-primary)', textDecoration: 'none' }}
                >
                  {selectedProveedorForDetail.correo_empresa}
                </a>
              ) : (
                'No registrado'
              ),
              icon: <Mail size={16} />,
              fullWidth: true,
            },
            {
              label: 'Dirección / Ubicación',
              value: selectedProveedorForDetail.ubicacion_empresa || 'No especificada',
              icon: <MapPin size={16} />,
              fullWidth: true,
            },
          ]}
        />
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
