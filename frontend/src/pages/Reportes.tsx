import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  RotateCcw,
  Search,
  Printer,
  Eye,
  DollarSign,
  ShoppingBag,
  CreditCard,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { fetchApi } from '../services/api';
import { Table, type Column } from '../components/Table';
import { TableSpinnerLoader } from '../components/TableSpinnerLoader';
import { Pagination } from '../components/Pagination';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { Button } from '../components/Button';
import { generateTicketPdf } from '../utils/generatePdfTicket';
import { useToast } from '../components/ToastContext';
import './styles/Reportes.css';

interface Cliente {
  id: number;
  nombre: string;
  cedula?: string | null;
  telefono?: string | null;
  email?: string | null;
}

interface DetalleVenta {
  id: number;
  producto_id?: number | null;
  precio_unitario: string | number;
  cantidad: number;
  subtotal: string | number;
  producto?: {
    id: number;
    nombre: string;
    tipo?: string;
  } | null;
}

interface PagoVenta {
  id: number;
  monto: string | number;
  metodo_pago?: {
    id: number;
    nombre: string;
  } | null;
}

interface VentaRow {
  id: number;
  caja_id: number;
  cliente_id?: number | null;
  total: string | number;
  estado: string;
  fecha_creacion: string;
  cliente?: Cliente | null;
  caja?: {
    id: number;
    usuario?: {
      id: number;
      username: string;
      nombre?: string;
    } | null;
  } | null;
  detalles: DetalleVenta[];
  pagos: PagoVenta[];
}

interface DevolucionRow {
  id: number;
  venta_id: number;
  detalle_venta_id: number;
  cantidad_devuelta: number;
  monto_reembolsado: number;
  metodo_pago_id: number;
  motivo: string;
  estado_producto: string;
  fecha_creacion?: string;
  created_at?: string;
  venta?: {
    id: number;
    cliente?: Cliente | null;
    caja?: {
      id: number;
      usuario?: {
        username: string;
      } | null;
    } | null;
  } | null;
  detalle_venta?: {
    id: number;
    precio_unitario: string | number;
    producto?: {
      id: number;
      nombre: string;
    } | null;
  } | null;
  metodo_pago?: {
    id: number;
    nombre: string;
  } | null;
}

const ITEMS_PER_PAGE = 10;

export const Reportes: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'ventas' | 'devoluciones'>('ventas');

  // Ventas state
  const [ventas, setVentas] = useState<VentaRow[]>([]);
  const [ventasLoading, setVentasLoading] = useState(true);
  const [ventasPage, setVentasPage] = useState(1);
  const [ventasTotal, setVentasTotal] = useState(0);
  const [ventasSearch, setVentasSearch] = useState('');

  // Devoluciones state
  const [devoluciones, setDevoluciones] = useState<DevolucionRow[]>([]);
  const [devLoading, setDevLoading] = useState(true);
  const [devPage, setDevPage] = useState(1);
  const [devTotal, setDevTotal] = useState(0);
  const [devSearch, setDevSearch] = useState('');

  // Modal Detalle Venta
  const [selectedVenta, setSelectedVenta] = useState<VentaRow | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Modal Detalle Devolución
  const [selectedDevolucion, setSelectedDevolucion] = useState<DevolucionRow | null>(null);
  const [showDevolucionModal, setShowDevolucionModal] = useState(false);

  // Fetch Ventas
  const loadVentas = useCallback(async (page: number, search: string) => {
    try {
      setVentasLoading(true);
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', String(ITEMS_PER_PAGE));
      if (search.trim()) params.append('search', search.trim());

      const res = await fetchApi<{
        success?: boolean;
        data: VentaRow[];
        meta?: { total: number; page: number; limit: number; totalPages: number };
        pagination?: { total: number; page: number; limit: number; totalPages: number };
      }>(`/ventas?${params.toString()}`);

      if (res && (res.success || Array.isArray(res.data))) {
        setVentas(res.data || []);
        setVentasTotal(res.meta?.total ?? res.pagination?.total ?? (res.data ? res.data.length : 0));
      } else {
        setVentas([]);
        setVentasTotal(0);
      }
    } catch (err: any) {
      console.error('Error cargando ventas:', err);
      showToast('Error al cargar historial de facturación', 'error');
    } finally {
      setVentasLoading(false);
    }
  }, [showToast]);

  // Fetch Devoluciones
  const loadDevoluciones = useCallback(async (page: number, search: string) => {
    try {
      setDevLoading(true);
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', String(ITEMS_PER_PAGE));
      if (search.trim()) params.append('search', search.trim());

      const res = await fetchApi<{
        success?: boolean;
        data: DevolucionRow[];
        meta?: { total: number; page: number; limit: number; totalPages: number };
        pagination?: { total: number; page: number; limit: number; totalPages: number };
      }>(`/devoluciones?${params.toString()}`);

      if (res && (res.success || Array.isArray(res.data))) {
        setDevoluciones(res.data || []);
        setDevTotal(res.meta?.total ?? res.pagination?.total ?? (res.data ? res.data.length : 0));
      } else {
        setDevoluciones([]);
        setDevTotal(0);
      }
    } catch (err: any) {
      console.error('Error cargando devoluciones:', err);
      showToast('Error al cargar auditoría de devoluciones', 'error');
    } finally {
      setDevLoading(false);
    }
  }, [showToast]);

  // Debounced trigger for search in Ventas
  useEffect(() => {
    const handler = setTimeout(() => {
      loadVentas(ventasPage, ventasSearch);
    }, 300);
    return () => clearTimeout(handler);
  }, [ventasPage, ventasSearch, loadVentas]);

  // Debounced trigger for search in Devoluciones
  useEffect(() => {
    const handler = setTimeout(() => {
      loadDevoluciones(devPage, devSearch);
    }, 300);
    return () => clearTimeout(handler);
  }, [devPage, devSearch, loadDevoluciones]);

  // Handler reimprimir ticket PDF
  const handlePrintTicket = (venta: VentaRow) => {
    try {
      const doc = generateTicketPdf({
        venta: { id: venta.id },
        cliente: venta.cliente?.nombre || 'Consumidor Final',
        clienteObj: venta.cliente
          ? {
              id: venta.cliente.id,
              nombre: venta.cliente.nombre,
              cedula: venta.cliente.cedula || undefined,
              telefono: venta.cliente.telefono || undefined,
            }
          : undefined,
        items: (venta.detalles || []).map((d) => ({
          id: d.id,
          nombre: d.producto?.nombre || 'Membresía / Servicio',
          precio: Number(d.precio_unitario),
          cantidad: d.cantidad,
        })),
        total: Number(venta.total),
        pagado: Number(venta.total),
        vuelto: 0,
        metodo: venta.pagos?.[0]?.metodo_pago?.nombre || 'Efectivo / POS',
        fecha: new Date(venta.fecha_creacion).toLocaleString('es-EC', {
          dateStyle: 'short',
          timeStyle: 'short',
        }),
      });

      doc.save(`Ticket_KAPAP_#${venta.id}.pdf`);
      showToast(`Ticket #${venta.id} descargado en PDF`, 'success');
    } catch (error) {
      console.error('Error generando PDF de ticket:', error);
      showToast('Error al generar el PDF del ticket', 'error');
    }
  };

  // Formato Fecha Hora
  const formatDateTime = (dateStr?: string | null) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '-';
      return d.toLocaleString('es-EC', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return String(dateStr);
    }
  };

  // Columnas Facturación (Ventas)
  const ventasColumns: Column<VentaRow>[] = [
    {
      key: 'id',
      header: 'Ticket #',
      width: '110px',
      render: (row) => <span className="ticket-badge">#{row.id}</span>,
    },
    {
      key: 'fecha_creacion',
      header: 'Fecha y Hora',
      width: '180px',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {formatDateTime(row.fecha_creacion)}
        </span>
      ),
    },
    {
      key: 'cliente',
      header: 'Cliente',
      render: (row) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
            {row.cliente?.nombre || 'Consumidor Final'}
          </span>
          {row.cliente?.cedula && (
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              CI: {row.cliente.cedula}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Total Cobrado',
      align: 'right',
      width: '140px',
      render: (row) => (
        <span className="amount-badge">${Number(row.total).toFixed(2)}</span>
      ),
    },
    {
      key: 'cajero',
      header: 'Cajero',
      width: '150px',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {row.caja?.usuario?.username || 'Caja Principal'}
        </span>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'center',
      width: '190px',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
          <button
            type="button"
            className="reportes-action-btn"
            title="Ver Detalle"
            onClick={() => {
              setSelectedVenta(row);
              setShowDetailModal(true);
            }}
          >
            <Eye size={15} />
            <span>Detalle</span>
          </button>
          <button
            type="button"
            className="reportes-action-btn"
            title="Reimprimir Ticket PDF"
            onClick={() => handlePrintTicket(row)}
          >
            <Printer size={15} />
            <span>Reimprimir</span>
          </button>
        </div>
      ),
    },
  ];

  // Columnas Devoluciones
  const devolucionesColumns: Column<DevolucionRow>[] = [
    {
      key: 'fecha_creacion',
      header: 'Fecha y Hora',
      width: '170px',
      render: (row) => (
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          {formatDateTime(row.fecha_creacion || row.created_at)}
        </span>
      ),
    },
    {
      key: 'venta_id',
      header: 'Ticket Origen',
      width: '130px',
      render: (row) => <span className="ticket-badge">#{row.venta_id}</span>,
    },
    {
      key: 'cliente',
      header: 'Cliente',
      render: (row) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
            {row.venta?.cliente?.nombre || 'Consumidor Final'}
          </span>
          {row.venta?.cliente?.cedula && (
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              CI: {row.venta.cliente.cedula}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'producto',
      header: 'Ítem Devuelto',
      render: (row) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontWeight: 500, color: 'var(--color-text-primary)' }}>
            {row.cantidad_devuelta}x {row.detalle_venta?.producto?.nombre || 'Producto / Servicio'}
          </span>
          {row.motivo && (
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              Motivo: {row.motivo}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'estado_producto',
      header: 'Estado',
      width: '150px',
      render: (row) => {
        const isBueno = row.estado_producto?.toUpperCase() === 'BUENO';
        return (
          <span className={`status-badge ${isBueno ? 'status-badge--bueno' : 'status-badge--danado'}`}>
            {isBueno ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
            {isBueno ? 'Bueno / Reingreso' : 'Mermado / Dañado'}
          </span>
        );
      },
    },
    {
      key: 'monto_reembolsado',
      header: 'Monto Reembolsado',
      align: 'right',
      width: '160px',
      render: (row) => (
        <span className="amount-badge amount-badge--refund">
          -${(row.monto_reembolsado / 100).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'metodo_pago',
      header: 'Método de Desembolso',
      width: '180px',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
          <CreditCard size={14} style={{ color: 'var(--color-primary)' }} />
          <span>{row.metodo_pago?.nombre || 'Efectivo'}</span>
        </div>
      ),
    },
  ];

  return (
    <div className="reportes-page">
      {/* Header & Tabs */}
      <div className="reportes-header">
        <div className="reportes-tabs-bar">
          <div className="reportes-nav-tabs">
            <button
              type="button"
              className={`reportes-tab-btn ${activeTab === 'ventas' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('ventas')}
            >
              <FileText size={18} />
              <span>Facturación (Historial de Ventas)</span>
              <span className="reportes-tab-badge">{ventasTotal}</span>
            </button>
            <button
              type="button"
              className={`reportes-tab-btn ${activeTab === 'devoluciones' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('devoluciones')}
            >
              <RotateCcw size={18} />
              <span>Devoluciones (Auditoría de Reembolsos)</span>
              <span className="reportes-tab-badge">{devTotal}</span>
            </button>
          </div>

          {/* Quick KPIs */}
          <div className="reportes-kpi-row">
            {activeTab === 'ventas' ? (
              <div className="reportes-kpi-pill">
                <div className="reportes-kpi-icon reportes-kpi-icon--green">
                  <DollarSign size={18} />
                </div>
                <div className="reportes-kpi-info">
                  <span className="reportes-kpi-label">Ventas Registradas</span>
                  <span className="reportes-kpi-val">{ventasTotal}</span>
                </div>
              </div>
            ) : (
              <div className="reportes-kpi-pill">
                <div className="reportes-kpi-icon reportes-kpi-icon--rose">
                  <RotateCcw size={18} />
                </div>
                <div className="reportes-kpi-info">
                  <span className="reportes-kpi-label">Reembolsos Totales</span>
                  <span className="reportes-kpi-val">{devTotal}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Predictive Search Toolbar */}
        <div className="reportes-toolbar">
          <div className="reportes-search-box">
            <Search size={18} />
            <input
              type="text"
              className="reportes-search-input"
              placeholder={
                activeTab === 'ventas'
                  ? 'Buscar por ticket # o nombre del cliente...'
                  : 'Buscar devoluciones por cliente o ticket...'
              }
              value={activeTab === 'ventas' ? ventasSearch : devSearch}
              onChange={(e) => {
                if (activeTab === 'ventas') {
                  setVentasSearch(e.target.value);
                  setVentasPage(1);
                } else {
                  setDevSearch(e.target.value);
                  setDevPage(1);
                }
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'ventas' ? (
        <div>
          {ventasLoading ? (
            <TableSpinnerLoader message="Consultando facturas y ventas..." />
          ) : ventas.length === 0 ? (
            <EmptyState
              icon={<FileText size={40} />}
              title="No se encontraron ventas"
              description={
                ventasSearch
                  ? `No hay coincidencias para "${ventasSearch}".`
                  : 'Aún no se han emitido facturas ni tickets en el punto de venta.'
              }
            />
          ) : (
            <>
              <Table<VentaRow>
                columns={ventasColumns}
                data={ventas}
                onRowClick={(row) => {
                  setSelectedVenta(row);
                  setShowDetailModal(true);
                }}
              />
              <Pagination
                currentPage={ventasPage}
                totalItems={ventasTotal}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={(p) => setVentasPage(p)}
                itemLabel="ventas"
              />
            </>
          )}
        </div>
      ) : (
        <div>
          {devLoading ? (
            <TableSpinnerLoader message="Consultando auditoría de devoluciones..." />
          ) : devoluciones.length === 0 ? (
            <EmptyState
              icon={<RotateCcw size={40} />}
              title="No se encontraron devoluciones"
              description={
                devSearch
                  ? `No hay registros que coincidan con "${devSearch}".`
                  : 'No existen registros de reembolsos ni devoluciones en el sistema.'
              }
            />
          ) : (
            <>
              <Table<DevolucionRow>
                columns={devolucionesColumns}
                data={devoluciones}
                onRowClick={(row) => {
                  setSelectedDevolucion(row);
                  setShowDevolucionModal(true);
                }}
              />
              <Pagination
                currentPage={devPage}
                totalItems={devTotal}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={(p) => setDevPage(p)}
                itemLabel="devoluciones"
              />
            </>
          )}
        </div>
      )}

      {/* Modal Detalle Venta / Factura */}
      {showDetailModal && selectedVenta && (
        <Modal
          isOpen={showDetailModal}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedVenta(null);
          }}
          title={`Detalle de Venta #${selectedVenta.id}`}
          icon={<ShoppingBag size={20} />}
          maxWidth="640px"
          footer={
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', width: '100%' }}>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedVenta(null);
                }}
              >
                Cerrar
              </Button>
              <Button
                variant="primary"
                icon={<Printer size={16} />}
                onClick={() => handlePrintTicket(selectedVenta)}
              >
                Reimprimir Ticket PDF
              </Button>
            </div>
          }
        >
          <div className="modal-detalle-content">
            <div className="modal-detalle-grid">
              <div className="modal-detalle-item">
                <span className="modal-detalle-label">Fecha y Hora</span>
                <span className="modal-detalle-val">{formatDateTime(selectedVenta.fecha_creacion)}</span>
              </div>
              <div className="modal-detalle-item">
                <span className="modal-detalle-label">Cliente</span>
                <span className="modal-detalle-val">
                  {selectedVenta.cliente?.nombre || 'Consumidor Final'}
                </span>
              </div>
              <div className="modal-detalle-item">
                <span className="modal-detalle-label">Cajero Responsable</span>
                <span className="modal-detalle-val">
                  {selectedVenta.caja?.usuario?.username || 'Caja'}
                </span>
              </div>
              <div className="modal-detalle-item">
                <span className="modal-detalle-label">Método Pago</span>
                <span className="modal-detalle-val">
                  {selectedVenta.pagos?.[0]?.metodo_pago?.nombre || 'Efectivo / Caja'}
                </span>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                Ítems Facturados
              </h4>
              <div className="modal-items-list">
                {selectedVenta.detalles?.map((det) => (
                  <div key={det.id} className="modal-item-row">
                    <div>
                      <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                        {det.cantidad}x {det.producto?.nombre || 'Servicio / Membresía'}
                      </span>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        Precio unitario: ${Number(det.precio_unitario).toFixed(2)}
                      </div>
                    </div>
                    <span style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
                      ${Number(det.subtotal).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: 'rgba(255, 107, 0, 0.08)', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255, 107, 0, 0.2)' }}>
              <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>TOTAL COBRADO</span>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-primary)' }}>
                ${Number(selectedVenta.total).toFixed(2)}
              </span>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Detalle Devolución */}
      {showDevolucionModal && selectedDevolucion && (
        <Modal
          isOpen={showDevolucionModal}
          onClose={() => {
            setShowDevolucionModal(false);
            setSelectedDevolucion(null);
          }}
          title={`Auditoría de Reembolso #${selectedDevolucion.id}`}
          icon={<RotateCcw size={20} />}
          maxWidth="600px"
          footer={
            <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowDevolucionModal(false);
                  setSelectedDevolucion(null);
                }}
              >
                Cerrar
              </Button>
            </div>
          }
        >
          <div className="modal-detalle-content">
            <div className="modal-detalle-grid">
              <div className="modal-detalle-item">
                <span className="modal-detalle-label">Fecha y Hora</span>
                <span className="modal-detalle-val">
                  {formatDateTime(selectedDevolucion.fecha_creacion || selectedDevolucion.created_at)}
                </span>
              </div>
              <div className="modal-detalle-item">
                <span className="modal-detalle-label">Ticket Origen</span>
                <span className="modal-detalle-val">#{selectedDevolucion.venta_id}</span>
              </div>
              <div className="modal-detalle-item">
                <span className="modal-detalle-label">Cliente</span>
                <span className="modal-detalle-val">
                  {selectedDevolucion.venta?.cliente?.nombre || 'Consumidor Final'}
                </span>
              </div>
              <div className="modal-detalle-item">
                <span className="modal-detalle-label">Método de Desembolso</span>
                <span className="modal-detalle-val">
                  {selectedDevolucion.metodo_pago?.nombre || 'Efectivo / Caja'}
                </span>
              </div>
            </div>

            <div className="modal-detalle-grid">
              <div className="modal-detalle-item">
                <span className="modal-detalle-label">Producto / Ítem Devuelto</span>
                <span className="modal-detalle-val">
                  {selectedDevolucion.cantidad_devuelta}x{' '}
                  {selectedDevolucion.detalle_venta?.producto?.nombre || 'Producto / Servicio'}
                </span>
              </div>
              <div className="modal-detalle-item">
                <span className="modal-detalle-label">Estado Físico</span>
                <div>
                  <span
                    className={`status-badge ${
                      selectedDevolucion.estado_producto?.toUpperCase() === 'BUENO'
                        ? 'status-badge--bueno'
                        : 'status-badge--danado'
                    }`}
                  >
                    {selectedDevolucion.estado_producto?.toUpperCase() === 'BUENO'
                      ? 'Bueno / Reingreso a Inventario'
                      : 'Mermado / Dañado'}
                  </span>
                </div>
              </div>
              <div className="modal-detalle-item" style={{ gridColumn: '1 / -1' }}>
                <span className="modal-detalle-label">Motivo de Devolución</span>
                <span className="modal-detalle-val" style={{ fontWeight: 400 }}>
                  {selectedDevolucion.motivo || 'Sin motivo especificado'}
                </span>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 1rem',
                background: 'rgba(244, 63, 94, 0.08)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid rgba(244, 63, 94, 0.2)',
              }}
            >
              <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                TOTAL REEMBOLSADO
              </span>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#F43F5E' }}>
                ${(selectedDevolucion.monto_reembolsado / 100).toFixed(2)}
              </span>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
