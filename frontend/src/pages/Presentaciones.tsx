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
import { DetailModal } from '../components/DetailModal';
import { EmptyState } from '../components/EmptyState';
import { StatsScrollContainer } from '../components/StatsScrollContainer';
import { Table, type Column } from '../components/Table';
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import { Pagination } from '../components/Pagination';
import { TableSegmentedFilters, type FilterStatus, type TabStats } from '../components/TableSegmentedFilters';
import { Toggle } from '../components/Toggle';
import { EnterpriseSelect, type SelectOption } from '../components/EnterpriseSelect';
import { Textarea } from '../components/Textarea';
import { FieldHint } from '../components/FieldHint';
import { formatDescripcionInput } from '../utils/formatters';
import { validateDescripcionTextarea } from '../utils/validators';
import { AlignLeft, Hash } from 'lucide-react';
import '../styles/features/Presentaciones.css';

// Unidades medibles que exigen obligatoriamente un valor numérico
const MEDIBLES = ['ml', 'L', 'g', 'kg', 'oz', 'lb'] as const;

// Unidades fijas / empaques que deshabilitan y vacían el campo valor
const FIJOS = ['Unidad', 'Par', 'Caja', 'Pack'] as const;

const UNIDADES_OPTIONS: SelectOption[] = [
  { label: '-- Seleccionar --', value: '' },
  // Medibles
  { label: 'Mililitro (ml)', value: 'ml', subtitle: 'Medida de volumen líquido' },
  { label: 'Litro (L)', value: 'L', subtitle: 'Medida de volumen líquido' },
  { label: 'Gramo (g)', value: 'g', subtitle: 'Medida de masa/peso' },
  { label: 'Kilogramo (kg)', value: 'kg', subtitle: 'Medida de masa/peso' },
  { label: 'Onza (oz)', value: 'oz', subtitle: 'Medida de peso/volumen' },
  { label: 'Libra (lb)', value: 'lb', subtitle: 'Medida de masa/peso' },
  // Fijos/Empaques
  { label: 'Unidad (Ud)', value: 'Unidad', subtitle: 'Presentación individual' },
  { label: 'Par', value: 'Par', subtitle: 'Conjunto de dos unidades' },
  { label: 'Caja', value: 'Caja', subtitle: 'Empaque contenedor' },
  { label: 'Pack', value: 'Pack', subtitle: 'Paquete agrupado' },
];

interface ProductoMini {
  id: number;
  nombre: string;
  stock: number;
  precio_1?: number;
}

interface Presentacion {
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

export const Presentaciones: React.FC = () => {
  const { showToast } = useToast();

  // Data states
  const [data, setData] = useState<Presentacion[]>([]);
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

  // Modal states: Valor (numérico reactivo), Unidad (select con filtro), Descripción (opcional)
  const [showModal, setShowModal] = useState(false);
  const [editingPresentacion, setEditingPresentacion] = useState<Presentacion | null>(null);
  const [valorNum, setValorNum] = useState('');
  const [unidad, setUnidad] = useState<string>('');
  const [descripcion, setDescripcion] = useState('');
  const [selectedPresentacionForDetail, setSelectedPresentacionForDetail] = useState<Presentacion | null>(null);

  // Determinar reactivamente si la unidad seleccionada es medible o fija
  const isMedible = useMemo(() => MEDIBLES.includes(unidad as any), [unidad]);
  const isFijo = useMemo(() => FIJOS.includes(unidad as any), [unidad]);

  // Manejador reactivo para el cambio de unidad
  const handleUnidadChange = (selectedVal: string | number) => {
    const valStr = String(selectedVal);
    setUnidad(valStr);

    // Si es un fijo (Unidad, Par, Caja, Pack), se vacía automáticamente
    if (FIJOS.includes(valStr as any)) {
      setValorNum('');
    }
  };

  // Helper para pre-rellenar formulario al editar
  const populateFormForEdit = (pr: Presentacion) => {
    setEditingPresentacion(pr);
    setDescripcion(pr.descripcion || '');

    const trimmedName = pr.nombre.trim();
    let matched = false;

    // 1. Probar primero si es un fijo exacto (Unidad, Par, Caja, Pack)
    for (const f of FIJOS) {
      if (trimmedName.toLowerCase() === f.toLowerCase()) {
        setValorNum('');
        setUnidad(f);
        matched = true;
        break;
      }
    }

    // 2. Si no, probar si es un medible con valor: "{valor} {medible}"
    if (!matched) {
      for (const m of MEDIBLES) {
        const suffix = ` ${m}`;
        if (trimmedName.toLowerCase().endsWith(suffix.toLowerCase())) {
          const valPart = trimmedName.slice(0, trimmedName.length - suffix.length).trim();
          if (!isNaN(Number(valPart))) {
            setValorNum(valPart);
            setUnidad(m);
            matched = true;
            break;
          }
        }
      }
    }

    if (!matched) {
      setValorNum('');
      setUnidad('');
    }
  };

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

  // Filtrar
  const filteredPresentaciones = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase().trim();
    return data.filter((p) => {
      if (statusFilter === 'active' && p.estado === false) return false;
      if (statusFilter === 'inactive' && p.estado !== false) return false;
      if (!term) return true;
      const matchName = p.nombre.toLowerCase().includes(term);
      const matchDesc = p.descripcion && p.descripcion.toLowerCase().includes(term);
      const matchProd = p.productos?.some((pr) => pr.nombre.toLowerCase().includes(term));
      return matchName || matchDesc || matchProd;
    });
  }, [data, debouncedSearchTerm, statusFilter]);

  // Paginación
  const paginatedPresentaciones = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredPresentaciones.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredPresentaciones, currentPage]);

  // 3. Handlers CRUD
  const handleSavePresentacion = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!unidad) {
      showToast('Selecciona una unidad de medida para la presentación.', 'warning');
      return;
    }

    const cleanValor = valorNum.trim();

    // Si es medible (ml, L, g, kg, oz, lb), el campo valor es OBLIGATORIO
    if (isMedible) {
      if (!cleanValor) {
        showToast(`Para la unidad "${unidad}", el campo "Valor" es obligatorio (ej. 500 ${unidad}).`, 'warning');
        return;
      }
      if (isNaN(Number(cleanValor)) || Number(cleanValor) <= 0) {
        showToast('Ingresa un valor numérico válido mayor a 0.', 'warning');
        return;
      }
    }

    // Concatenación según especificación:
    // Si es medible: `${valor} ${selectValue}` (ej: "500 ml")
    // Si es fijo: `${selectValue}` (ej: "Caja" o "Unidad")
    const nombreFinal = isMedible ? `${cleanValor} ${unidad}` : unidad;

    if (!validateDescripcionTextarea(descripcion, 150)) {
      showToast('La descripción no puede superar los 150 caracteres.', 'warning');
      return;
    }

    try {
      const payload = {
        nombre: nombreFinal,
        descripcion: descripcion.trim() || undefined,
      };

      if (editingPresentacion) {
        await fetchApi(`/presentaciones/${editingPresentacion.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Presentación actualizada con éxito', 'success');
      } else {
        await fetchApi('/presentaciones', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Presentación creada exitosamente', 'success');
      }

      setShowModal(false);
      setEditingPresentacion(null);
      setValorNum('');
      setUnidad('');
      setDescripcion('');
      loadData();
    } catch (err: any) {
      // Capturar HTTP 409 y mostrar alerta sin cerrar el modal
      showToast(err.message || 'Esta presentación ya se encuentra registrada.', 'error');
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
              populateFormForEdit(pr);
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
            setValorNum('');
            setUnidad('');
            setDescripcion('');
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
          {(totalPresentaciones > 0 || statusFilter !== 'all') && (
            <TableSegmentedFilters
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              tabStats={tabStats}
              hideAssigned
            />
          )}
        </div>

        {isLoading ? (
          <TableSpinnerLoader message="Cargando presentaciones y medidas..." />
        ) : filteredPresentaciones.length === 0 ? (
          <EmptyState
            icon={<Boxes size={40} />}
            title={debouncedSearchTerm ? 'No se encontraron presentaciones' : statusFilter !== 'all' ? 'No hay presentaciones con este filtro' : 'No hay presentaciones registradas'}
            description={
              debouncedSearchTerm
                ? `No hay coincidencias para "${debouncedSearchTerm}".`
                : statusFilter !== 'all'
                ? 'Intenta cambiar el filtro de estado para visualizar otras presentaciones.'
                : 'Configura formatos de empaque o volumen: Unidad, Frasco 500g, Botella 750ml, Pack x3, etc.'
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
                    setEditingPresentacion(null);
                    setValorNum('');
                    setUnidad('');
                    setDescripcion('');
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
          <>
            <Table<Presentacion>
              columns={columns}
              data={paginatedPresentaciones}
              onRowClick={(pr) => setSelectedPresentacionForDetail(pr)}
              className="empleados-table"
            />
            <Pagination
              currentPage={currentPage}
              totalItems={filteredPresentaciones.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setCurrentPage}
              itemLabel="presentaciones"
            />
          </>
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
        maxWidth="560px"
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
          {/* Fila: Unidad de Medida (EnterpriseSelect con filtro) y Valor Numérico Reactivo */}
          <div className="grid-2-cols gap-xl">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Unidad de Medida: <span className="text-error">*</span>
              </label>
              <EnterpriseSelect
                options={UNIDADES_OPTIONS}
                value={unidad}
                onChange={handleUnidadChange}
                placeholder="-- Seleccionar unidad --"
                searchPlaceholder="Buscar unidad o empaque..."
                defaultIcon={<Boxes size={18} />}
                minDropdownWidth={340}
              />
              <FieldHint variant="inline">
                {isMedible
                  ? `Medida cuantificable: Requiere ingresar un valor numérico.`
                  : isFijo
                  ? `Empaque fijo: No requiere valor numérico.`
                  : `Selecciona una unidad medible o un empaque estándar.`}
              </FieldHint>
            </div>

            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Contenido Neto {isMedible ? <span className="text-error">*</span> : <span className="text-dim" style={{ fontSize: '0.85rem', fontWeight: 500 }}>(Bloqueado)</span>}
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><Hash size={18} /></div>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  className="enterprise-input input-with-icon"
                  placeholder={
                    isFijo
                      ? 'No aplica'
                      : isMedible
                      ? `ej. 500, 1.5, 250 (${unidad})`
                      : 'Selecciona'
                  }
                  value={valorNum}
                  onChange={(e) => setValorNum(e.target.value)}
                  disabled={isFijo || !unidad}
                  required={isMedible}
                  style={isFijo ? { opacity: 0.55, cursor: 'not-allowed', background: 'rgba(255,255,255,0.02)' } : {}}
                />
              </div>
              <FieldHint variant="inline">
                {isMedible
                  ? `Obligatorio: Cantidad numérica asociada a ${unidad} (ej. 500, 1.5, 250).`
                  : isFijo
                  ? `Deshabilitado automáticamente para la unidad fija "${unidad}".`
                  : `Habilitado automáticamente para unidades medibles.`}
              </FieldHint>
            </div>
          </div>

          {/* Vista previa en tiempo real de resultado concatenado */}
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px dashed var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.85rem',
            }}
          >
            <span style={{ color: 'var(--color-text-muted)' }}>Formato concatenado a registrar:</span>
            <strong style={{ color: 'var(--color-primary)', fontSize: '0.95rem' }}>
              {unidad ? (isMedible ? (valorNum.trim() ? `${valorNum.trim()} ${unidad}` : `[Pendiente valor] ${unidad}`) : unidad) : '-- Sin seleccionar --'}
            </strong>
          </div>

          {/* Descripción (Opcional) */}
          <div className="flex-col gap-sm">
            <Textarea
              label="Descripción"
              optional={true}
              icon={<AlignLeft size={18} />}
              value={descripcion}
              onChange={(e) => setDescripcion(formatDescripcionInput(e.target.value, 150))}
              placeholder="Información adicional sobre el envase, especificación o embalaje..."
              rows={3}
              maxLength={150}
              showCount={true}
            />
            <FieldHint variant="inline">
              Detalles sobre la presentación o empaque (opcional, máx 150 caracteres).
            </FieldHint>
          </div>
        </form>
      </Modal>
    </div>
  );
};
