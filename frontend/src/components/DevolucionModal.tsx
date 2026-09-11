import React, { useState, useEffect } from 'react';
import {
  Search,
  RotateCcw,
  ReceiptText,
  AlertCircle,
  CheckCircle2,
  Package,
} from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { FieldHint } from './FieldHint';
import { fetchApi } from '../services/api';
import { useToast } from './ToastContext';
import './styles/DevolucionModal.css';

interface MetodoPagoDesembolso {
  id: number;
  nombre: string;
  permite_desembolso: boolean;
}

interface DetalleItem {
  id: number;
  venta_id: number;
  producto_id: number | null;
  cantidad: number;
  precio_unitario: number | string;
  subtotal: number | string;
  producto?: {
    id: number;
    nombre: string;
    stock: number;
  };
  devoluciones?: {
    id: number;
    cantidad_devuelta: number;
    monto_reembolsado: number;
    estado_producto: string;
    fecha_creacion: string;
  }[];
}

interface VentaData {
  id: number;
  total: number | string;
  tipo_venta: string;
  fecha_creacion: string;
  cliente?: {
    id: number;
    nombre: string;
    cedula: string;
    telefono: string;
  } | null;
  detalles: DetalleItem[];
  devoluciones?: any[];
  pagos?: {
    id: number;
    monto: number | string;
    metodo_pago?: {
      id: number;
      nombre: string;
    };
  }[];
}

interface DevolucionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDevolucionExitosa?: () => void;
}

export const DevolucionModal: React.FC<DevolucionModalProps> = ({
  isOpen,
  onClose,
  onDevolucionExitosa,
}) => {
  const { showToast } = useToast();

  // Búsqueda de ticket
  const [ticketSearch, setTicketSearch] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [venta, setVenta] = useState<VentaData | null>(null);

  // Ítem seleccionado para devolución
  const [selectedDetalleId, setSelectedDetalleId] = useState<number | null>(null);
  const [cantidadADevolver, setCantidadADevolver] = useState<number>(1);
  const [estadoProducto, setEstadoProducto] = useState<'BUENO' | 'DANADO'>('BUENO');
  const [motivo, setMotivo] = useState('');
  const [selectedMetodoId, setSelectedMetodoId] = useState<number | null>(null);
  const [metodosAutorizados, setMetodosAutorizados] = useState<MetodoPagoDesembolso[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Cargar métodos autorizados para desembolso
  useEffect(() => {
    if (!isOpen) return;
    const loadMetodosDesembolso = async () => {
      try {
        const res = await fetchApi('/metodos-pago?all=true&scope=pos');
        if (res.data && Array.isArray(res.data)) {
          const autorizados = res.data.filter((m: any) => Boolean(m.permite_desembolso));
          setMetodosAutorizados(autorizados);
          if (autorizados.length > 0) {
            setSelectedMetodoId(autorizados[0].id);
          }
        }
      } catch {
        // Silently fail, error will alert on submit if no method available
      }
    };
    loadMetodosDesembolso();
  }, [isOpen]);

  // Buscar venta por ID / Ticket
  const handleBuscarTicket = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanId = ticketSearch.trim().replace(/^#/, '');
    if (!cleanId || isNaN(Number(cleanId))) {
      showToast('Por favor ingresa un número de ticket o venta válido.', 'warning');
      return;
    }

    setIsSearching(true);
    setVenta(null);
    setSelectedDetalleId(null);
    try {
      const res = await fetchApi(`/ventas/${cleanId}`);
      if (res.data) {
        setVenta(res.data);
        const firstWithStock = res.data.detalles.find((d: DetalleItem) => {
          const yaDevuelto = (d.devoluciones || []).reduce((acc, dev) => acc + dev.cantidad_devuelta, 0);
          return d.cantidad - yaDevuelto > 0;
        });
        if (firstWithStock) {
          setSelectedDetalleId(firstWithStock.id);
          setCantidadADevolver(1);
        }
      }
    } catch (err: any) {
      showToast(err.message || 'No se encontró la venta con el número ingresado.', 'error');
    } finally {
      setIsSearching(false);
    }
  };

  const selectedDetalle = venta?.detalles.find((d) => d.id === selectedDetalleId);
  const yaDevueltoTotal = (selectedDetalle?.devoluciones || []).reduce((acc, dev) => acc + dev.cantidad_devuelta, 0);
  const maxDisponible = selectedDetalle ? Math.max(0, selectedDetalle.cantidad - yaDevueltoTotal) : 0;
  const precioUnitarioNum = selectedDetalle ? Number(selectedDetalle.precio_unitario) : 0;
  const montoReembolsoTotal = Math.round(precioUnitarioNum * cantidadADevolver * 100);

  const handleSubmitDevolucion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!venta || !selectedDetalleId || !selectedDetalle) {
      showToast('Selecciona un ítem de la venta para devolver.', 'warning');
      return;
    }

    if (cantidadADevolver <= 0 || cantidadADevolver > maxDisponible) {
      showToast(`La cantidad debe ser entre 1 y ${maxDisponible}.`, 'warning');
      return;
    }

    if (!selectedMetodoId) {
      showToast('Debes seleccionar un método de pago autorizado para desembolso.', 'warning');
      return;
    }

    if (motivo.trim().length < 3) {
      showToast('Ingresa un motivo descriptivo para la devolución (mínimo 3 letras).', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      await fetchApi(`/ventas/${venta.id}/devolucion`, {
        method: 'POST',
        body: JSON.stringify({
          detalle_venta_id: selectedDetalleId,
          cantidad_devuelta: cantidadADevolver,
          monto_reembolsado: montoReembolsoTotal,
          metodo_pago_id: selectedMetodoId,
          motivo: motivo.trim(),
          estado_producto: estadoProducto,
        }),
      });

      showToast('Devolución y reembolso procesados con éxito.', 'success');
      if (onDevolucionExitosa) onDevolucionExitosa();

      // Recargar la venta para reflejar los nuevos límites
      handleBuscarTicket();
      setMotivo('');
    } catch (err: any) {
      showToast(err.message || 'Error al procesar la devolución.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Gestión de Devoluciones y Reembolsos POS"
      icon={<RotateCcw size={20} />}
      maxWidth="720px"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cerrar
          </Button>
          {venta && selectedDetalle && maxDisponible > 0 && (
            <Button
              type="submit"
              form="devolucionForm"
              disabled={isSubmitting || metodosAutorizados.length === 0}
            >
              {isSubmitting ? 'Procesando Reembolso...' : `Confirmar Reembolso ($${(montoReembolsoTotal / 100).toFixed(2)})`}
            </Button>
          )}
        </>
      }
    >
      <div className="devolucion-modal-container">
        {/* Buscador de Ticket */}
        <form onSubmit={handleBuscarTicket} className="devolucion-search-bar">
          <div className="devolucion-input-wrapper">
            <Search size={18} className="devolucion-search-icon" />
            <input
              type="text"
              placeholder="Ingresa el número de ticket o venta (ej: 1, 45, #12)..."
              value={ticketSearch}
              onChange={(e) => setTicketSearch(e.target.value)}
              className="devolucion-search-input"
              autoFocus
            />
          </div>
          <Button type="submit" disabled={isSearching || !ticketSearch.trim()}>
            {isSearching ? 'Buscando...' : 'Buscar Ticket'}
          </Button>
        </form>

        {/* Resumen de la Venta Localizada */}
        {venta && (
          <div className="devolucion-ticket-card animate-fade-in">
            <div className="devolucion-ticket-header">
              <div className="devolucion-ticket-title-row">
                <ReceiptText size={18} className="text-primary" />
                <span className="fw-700 fs-md">Comprobante Oficial #{venta.id}</span>
                <span className="devolucion-badge-tipo">{venta.tipo_venta}</span>
              </div>
              <span className="text-dim fs-xs">
                {new Date(venta.fecha_creacion).toLocaleString('es-EC', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            <div className="devolucion-meta-grid">
              <div className="devolucion-meta-item">
                <span className="devolucion-meta-label">Cliente</span>
                <span className="devolucion-meta-val">
                  {venta.cliente ? `${venta.cliente.nombre} (${venta.cliente.cedula})` : 'Consumidor Final'}
                </span>
              </div>
              <div className="devolucion-meta-item">
                <span className="devolucion-meta-label">Total Venta</span>
                <span className="devolucion-meta-val text-success fw-700">
                  ${Number(venta.total).toFixed(2)}
                </span>
              </div>
              <div className="devolucion-meta-item">
                <span className="devolucion-meta-label">Método Cobrado</span>
                <span className="devolucion-meta-val">
                  {venta.pagos && venta.pagos[0]?.metodo_pago?.nombre || 'Efectivo / Caja'}
                </span>
              </div>
            </div>

            {/* Listado de Ítems Comprados */}
            <div className="devolucion-items-list-wrap">
              <h4 className="devolucion-section-title">
                <Package size={16} />
                <span>Artículos del Comprobante (Selecciona para Devolver)</span>
              </h4>

              <div className="devolucion-items-grid">
                {venta.detalles.map((d) => {
                  const yaDevuelto = (d.devoluciones || []).reduce((acc, dev) => acc + dev.cantidad_devuelta, 0);
                  const disponible = d.cantidad - yaDevuelto;
                  const isSelected = selectedDetalleId === d.id;
                  const isExhausted = disponible <= 0;

                  return (
                    <div
                      key={d.id}
                      className={`devolucion-item-row ${isSelected ? 'devolucion-item-row--selected' : ''} ${isExhausted ? 'devolucion-item-row--exhausted' : ''}`}
                      onClick={() => {
                        if (!isExhausted) {
                          setSelectedDetalleId(d.id);
                          setCantidadADevolver(1);
                        }
                      }}
                    >
                      <div className="devolucion-item-info">
                        <span className="devolucion-item-name">
                          {d.producto?.nombre || 'Membresía / Servicio de Entrenamiento'}
                        </span>
                        <div className="devolucion-item-calc">
                          <span>Comprado: {d.cantidad} unid.</span>
                          <span>•</span>
                          <span>Unitario: ${Number(d.precio_unitario).toFixed(2)}</span>
                          {yaDevuelto > 0 && (
                            <span className="text-warning">
                              • Ya devuelto: {yaDevuelto}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="devolucion-item-actions">
                        {isExhausted ? (
                          <span className="badge-exhausted">Totalmente Reembolsado</span>
                        ) : (
                          <div className="devolucion-disponible-tag">
                            Disponible: <strong>{disponible}</strong>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Formulario de Configuración del Reembolso */}
            {selectedDetalle && maxDisponible > 0 ? (
              <form id="devolucionForm" onSubmit={handleSubmitDevolucion} className="devolucion-form-box">
                <h4 className="devolucion-section-title">
                  <RotateCcw size={16} />
                  <span>Configuración del Desembolso y Kardex</span>
                </h4>

                <div className="devolucion-form-grid">
                  {/* Cantidad a devolver */}
                  <div className="form-group">
                    <label className="input-label">
                      Cantidad a Devolver * (Máx. {maxDisponible})
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={maxDisponible}
                      value={cantidadADevolver}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10) || 1;
                        setCantidadADevolver(Math.max(1, Math.min(val, maxDisponible)));
                      }}
                      className="enterprise-input"
                      required
                    />
                  </div>

                  {/* Método de desembolso */}
                  <div className="form-group">
                    <label className="input-label">
                      Método de Pago para Reembolso *
                    </label>
                    {metodosAutorizados.length > 0 ? (
                      <select
                        className="enterprise-input"
                        value={selectedMetodoId || ''}
                        onChange={(e) => setSelectedMetodoId(Number(e.target.value))}
                        required
                      >
                        {metodosAutorizados.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.nombre} (Autorizado para POS)
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="devolucion-no-metodos-alert">
                        <AlertCircle size={15} />
                        <span>No hay métodos de pago autorizados para devolución en POS.</span>
                      </div>
                    )}
                  </div>

                  {/* Destino físico / Estado del Producto */}
                  <div className="form-group form-group--full">
                    <label className="input-label">
                      Destino Físico del Producto Devuelto *
                    </label>
                    <div className="devolucion-radio-group">
                      <label className={`devolucion-radio-option ${estadoProducto === 'BUENO' ? 'devolucion-radio-option--active' : ''}`}>
                        <input
                          type="radio"
                          name="estadoProducto"
                          value="BUENO"
                          checked={estadoProducto === 'BUENO'}
                          onChange={() => setEstadoProducto('BUENO')}
                        />
                        <div className="devolucion-radio-text">
                          <span className="fw-700 text-success">Regresar a Inventario (Bueno)</span>
                          <span className="fs-xs text-dim">
                            Registra ENTRADA_DEVOLUCION (+). Suma unidades al stock físico para reventa.
                          </span>
                        </div>
                      </label>

                      <label className={`devolucion-radio-option ${estadoProducto === 'DANADO' ? 'devolucion-radio-option--active' : ''}`}>
                        <input
                          type="radio"
                          name="estadoProducto"
                          value="DANADO"
                          checked={estadoProducto === 'DANADO'}
                          onChange={() => setEstadoProducto('DANADO')}
                        />
                        <div className="devolucion-radio-text">
                          <span className="fw-700 text-error">Registrar como Pérdida (Dañado / Caducado)</span>
                          <span className="fs-xs text-dim">
                            Registra ENTRADA (+) e inmediatamente AJUSTE_MERMA (-). El stock físico no varía.
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Motivo de la Devolución */}
                  <div className="form-group form-group--full">
                    <label className="input-label">Motivo o Justificación *</label>
                    <input
                      type="text"
                      placeholder="Ej: Talla incorrecta, producto defectuoso de fábrica, solicitud de desistimiento..."
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      className="enterprise-input"
                      required
                    />
                    <FieldHint variant="inline">
                      Se generará una salida de caja registrada en el turno activo por $
                      {(montoReembolsoTotal / 100).toFixed(2)}.
                    </FieldHint>
                  </div>
                </div>
              </form>
            ) : selectedDetalle && maxDisponible === 0 ? (
              <div className="devolucion-all-returned-card">
                <CheckCircle2 size={24} className="text-success" />
                <span>Este ítem ya ha sido reembolsado en su totalidad.</span>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </Modal>
  );
};
