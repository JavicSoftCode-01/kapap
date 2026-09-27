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
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import { Pagination } from '../components/Pagination';
import { TableSegmentedFilters, type FilterStatus, type TabStats } from '../components/TableSegmentedFilters';
import { Textarea } from '../components/Textarea';
import { FieldHint } from '../components/FieldHint';
import { Toggle } from '../components/Toggle';
import {
  formatRucCedulaInput,
  formatNombreInput,
  formatPhoneInput,
  formatRazonSocialInput,
  formatEmailInput,
} from '../utils/formatters';
import {
  validateRucCedulaEcuador,
  validateNombreCompleto,
  validateEmailStrict,
  validateRazonSocial,
} from '../utils/validators';
import '../styles/features/Proveedores.css';

interface Proveedor {
  id: number;
  nombre_empresa: string;
  nombre_proveedor: string;
  ruc_cedula?: string | null;
  telefono_empresa: string;
  correo_empresa?: string | null;
  ubicacion_empresa?: string | null;
  estado?: boolean;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  _count?: {
    productos: number;
  };
}

const ITEMS_PER_PAGE = 10;

export const Proveedores: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [data, setData] = useState<Proveedor[]>([]);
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

  const tabStats: TabStats = useMemo(() => {
    const active = data.filter((p) => p.estado !== false).length;
    const inactive = data.filter((p) => p.estado === false).length;
    return {
      total: data.length,
      active,
      inactive,
      assigned: 0,
      unassigned: 0,
    };
  }, [data]);

  // 3. Filtrar datos
  const filteredProveedores = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase().trim();
    return data.filter((p) => {
      if (statusFilter === 'active' && p.estado === false) return false;
      if (statusFilter === 'inactive' && p.estado !== false) return false;
      if (!term) return true;
      return (
        p.nombre_empresa.toLowerCase().includes(term) ||
        p.nombre_proveedor.toLowerCase().includes(term) ||
        (p.ruc_cedula && p.ruc_cedula.toLowerCase().includes(term)) ||
        (p.telefono_empresa && p.telefono_empresa.toLowerCase().includes(term)) ||
        (p.correo_empresa && p.correo_empresa.toLowerCase().includes(term)) ||
        (p.ubicacion_empresa && p.ubicacion_empresa.toLowerCase().includes(term))
      );
    });
  }, [data, debouncedSearchTerm, statusFilter]);

  // Paginación
  const paginatedProveedores = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProveedores.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProveedores, currentPage]);

  // 4. Guardar / Editar Proveedor
  const handleSaveProveedor = async (e: React.FormEvent) => {
    e.preventDefault();

    // Razón Social validation
    if (!validateRazonSocial(nombreEmpresa)) {
      showToast('La Razón Social debe tener entre 3 y 80 caracteres permitidos.', 'warning');
      return;
    }

    // Contact person validation
    if (!validateNombreCompleto(nombreProveedor)) {
      showToast('El contacto debe tener entre 3 y 40 caracteres (solo letras).', 'warning');
      return;
    }

    // RUC / Cédula validation (Required, polymorphic base-10 Cédula or RUC ending in 001)
    if (!validateRucCedulaEcuador(rucCedula)) {
      showToast('Cédula o RUC inválido. Ingrese Cédula (10 dígitos) o RUC válido terminado en 001.', 'warning');
      return;
    }

    // Teléfono validation (+593 prefix, exactly 9 digits in local field)
    const phoneDigits = telefono.replace(/\D/g, '');
    if (phoneDigits.length !== 9) {
      showToast('El teléfono celular debe tener 9 dígitos numéricos.', 'warning');
      return;
    }

    // Correo Electrónico validation (Required, strict format, max 100)
    if (!validateEmailStrict(correo)) {
      showToast('El correo electrónico no tiene un formato válido (ej. usuario@dominio.com).', 'warning');
      return;
    }

    // Dirección / Ubicación validation (Required)
    if (!ubicacion.trim() || ubicacion.trim().length < 5) {
      showToast('La dirección o ubicación es requerida (mínimo 5 caracteres).', 'warning');
      return;
    }

    const fullPhone = `+593 ${telefono.trim()}`;

    try {
      const payload = {
        nombre_empresa: nombreEmpresa.trim(),
        nombre_proveedor: nombreProveedor.trim(),
        ruc_cedula: rucCedula.trim(),
        telefono_empresa: fullPhone,
        correo_empresa: correo.trim().toLowerCase(),
        ubicacion_empresa: ubicacion.trim(),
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
    setNombreEmpresa(p.nombre_empresa || '');
    setNombreProveedor(p.nombre_proveedor || '');
    setRucCedula(p.ruc_cedula ? formatRucCedulaInput(p.ruc_cedula) : '');
    
    // Normalize phone number for the input with prefix
    const rawTel = (p.telefono_empresa || '').replace(/^\+?593\s*/, '').trim();
    setTelefono(formatPhoneInput(rawTel));

    setCorreo(p.correo_empresa || '');
    setUbicacion(p.ubicacion_empresa || '');
    setShowModal(true);
  };

  const handleToggleEstado = async (p: Proveedor) => {
    const nuevoEstado = p.estado === false ? true : false;
    try {
      await fetchApi(`/proveedores/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      showToast(`Proveedor ${nuevoEstado ? 'activado' : 'inactivado'} con éxito`, 'success');
      // Actualización optimista inmediata en local
      setData((prev) => prev.map((item) => (item.id === p.id ? { ...item, estado: nuevoEstado } : item)));
    } catch (err: any) {
      showToast(err.message || 'Error al cambiar estado del proveedor', 'error');
    }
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
      key: 'estado',
      header: 'Estado',
      width: '90px',
      render: (p) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Toggle
            checked={p.estado !== false}
            onChange={() => handleToggleEstado(p)}
            title={p.estado !== false ? 'Proveedor Activo / Disponible' : 'Proveedor Inactivo'}
          />
        </div>
      ),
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
      <div className="kardex-table-card animate-fade-in">
        <div className="catalogos-card-header mb-sm">
          <div className="catalogos-card-title-group">
            <div className="cargo-title-icon-box">
              <Truck size={18} />
            </div>
            <h2 className="catalogos-card-title">Catálogo - Proveedores y Distribuidores</h2>
          </div>
          {(totalProveedores > 0 || statusFilter !== 'all') && (
            <TableSegmentedFilters
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              tabStats={tabStats}
              hideAssigned
            />
          )}
        </div>

        {isLoading ? (
          <TableSpinnerLoader message="Cargando proveedores y distribuidores..." />
        ) : filteredProveedores.length === 0 ? (
          <EmptyState
            icon={<Truck size={40} />}
            title={debouncedSearchTerm ? 'No se encontraron proveedores' : statusFilter !== 'all' ? 'No hay proveedores con este filtro' : 'No hay proveedores registrados'}
            description={
              debouncedSearchTerm
                ? `No hay coincidencias para "${debouncedSearchTerm}".`
                : statusFilter !== 'all'
                ? 'Intenta cambiar el filtro de estado para visualizar otros proveedores.'
                : 'Lleva el control de tus distribuidores de material marcial, fabricantes de tatamis, uniformes y equipamiento deportivo.'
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
                    setEditingProveedor(null);
                    resetForm();
                    setShowModal(true);
                  }}
                >
                  <Plus size={16} />
                  <span>Registrar Primer Proveedor</span>
                </Button>
              )
            }
          />
        ) : (
          <>
            <Table<Proveedor>
              columns={columns}
              data={paginatedProveedores}
              onRowClick={(p) => setSelectedProveedorForDetail(p)}
              className="empleados-table"
            />
            <Pagination
              currentPage={currentPage}
              totalItems={filteredProveedores.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setCurrentPage}
              itemLabel="proveedores"
            />
          </>
        )}
      </div>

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
              label: 'Teléfono',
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
        maxWidth="640px"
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
          {/* Razón Social */}
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Razón Social / Nombre de la Empresa: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><Building2 size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                placeholder="ej. Distribuidora Marcial S.A."
                value={nombreEmpresa}
                onChange={(e) => setNombreEmpresa(formatRazonSocialInput(e.target.value))}
                required
                minLength={3}
                maxLength={80}
                autoFocus
              />
            </div>
            <FieldHint variant="inline">
              Nombre o razón social de 3 a 80 caracteres. Permite letras, números y <br/>
              signos comunes (. , ; - _ + / " &).
            </FieldHint>
          </div>

          {/* Persona de Contacto & RUC/Cédula */}
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Persona de Contacto / Asesor: <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><User size={18} /></div>
                <input
                  type="text"
                  className="enterprise-input input-with-icon"
                  placeholder="ej. Carlos Mendoza"
                  value={nombreProveedor}
                  onChange={(e) => setNombreProveedor(formatNombreInput(e.target.value))}
                  required
                  minLength={3}
                  maxLength={40}
                />
              </div>
              <FieldHint variant="inline">
                Nombre y apellido del contacto o ejecutivo comercial (3 a 40 caracteres).
              </FieldHint>
            </div>

            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                RUC / Cédula Fiscal: <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><FileText size={18} /></div>
                <input
                  type="text"
                  className="enterprise-input input-with-icon input-mono"
                  placeholder="ej. 1792345678001"
                  value={rucCedula}
                  onChange={(e) => setRucCedula(formatRucCedulaInput(e.target.value))}
                  required
                  maxLength={13}
                />
              </div>
              <FieldHint variant="inline">
                Cédula (10 dígitos) o RUC ecuatoriano (13 dígitos finalizados en 001).
              </FieldHint>
            </div>
          </div>

          {/* Teléfono & Correo */}
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Teléfono: <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-prefix-block">
                  <Phone size={14} />
                  <span>+593</span>
                </div>
                <input
                  type="text"
                  className="enterprise-input input-with-prefix input-mono"
                  placeholder="## ### ####"
                  maxLength={11}
                  value={telefono}
                  onChange={(e) => setTelefono(formatPhoneInput(e.target.value))}
                  required
                />
              </div>
              <FieldHint variant="inline">
                Número de télefono (ej: 99 999 9999). Prefijo +593 automático.
              </FieldHint>
            </div>

            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Correo Electrónico: <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><Mail size={18} /></div>
                <input
                  type="email"
                  className="enterprise-input input-with-icon"
                  placeholder="ej. ventas@empresa.com"
                  value={correo}
                  onChange={(e) => setCorreo(formatEmailInput(e.target.value))}
                  required
                  maxLength={100}
                />
              </div>
              <FieldHint variant="inline">
                Correo válido (ej. usuario@dominio.com) Máx 100 caracteres.
              </FieldHint>
            </div>
          </div>

          {/* Dirección / Ubicación */}
          <div className="flex-col gap-sm">
            <Textarea
              label="Dirección / Ubicación"
              requiredAsterisk={true}
              icon={<MapPin size={18} />}
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
              placeholder="ej. Av. Principal #123 y Secundaria, Guayaquil"
              rows={2}
              maxLength={150}
              showCount={true}
              required
            />
            <FieldHint variant="inline">
              Dirección física, bodega de distribución o ciudad principal del proveedor.
            </FieldHint>
          </div>
        </form>
      </Modal>
    </div>
  );
};
