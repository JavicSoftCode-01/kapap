import React, { useState, useEffect } from 'react';
import {
  Search,
  RotateCcw,
  ReceiptText,
  AlertCircle,
  Package,
  CheckSquare,
  Square,
  Sparkles,
  Info,
} from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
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

interface ItemDevolucionConfig {
  detalle_id: number;
  selected: boolean;
  cantidad: number;
  maxDisponible: number;
  precioUnitario: number;
  estado_producto: 'BUENO' | 'DANADO';
  motivo: string;
  esMembresia: boolean;
}

interface DevolucionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDevolucionExitosa?: () => void;
}

const MEMBRESIA_QUICK_REASONS = [
  'No entrenará / Cancelación voluntaria',
  'Cambio de horario no compatible',
  'Problema de salud / Lesión médica',
  'Cambio de domicilio / Ciudad',
];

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

  // Estados por ítem (mapa con clave detalle_id)
  const [itemsConfig, setItemsConfig] = useState<Record<number, ItemDevolucionConfig>>({});

  // Desembolso global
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
        // Silencioso
      }
    };
    loadMetodosDesembolso();
  }, [isOpen]);

  // Inicializar itemsConfig cada vez que se carga una venta
  const initializeItemsConfig = (ventaData: VentaData) => {
    const configMap: Record<number, ItemDevolucionConfig> = {};
    (ventaData.detalles || []).forEach((d) => {
      const yaDevuelto = (d.devoluciones || []).reduce((acc, dev) => acc + dev.cantidad_devuelta, 0);
      const maxDisponible = Math.max(0, d.cantidad - yaDevuelto);
      const esMembresia = !d.producto_id;

      configMap[d.id] = {
        detalle_id: d.id,
        selected: false,
        cantidad: maxDisponible > 0 ? 1 : 0,
        maxDisponible,
        precioUnitario: Number(d.precio_unitario),
        estado_producto: 'BUENO',
        motivo: esMembresia ? 'No entrenará / Cancelación voluntaria' : 'Devolución de ítem por desistimiento de cliente',
        esMembresia,
      };
    });
    setItemsConfig(configMap);
  };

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
    setItemsConfig({});
    try {
      const res = await fetchApi(`/ventas/${cleanId}`);
      if (res.data) {
        setVenta(res.data);
        initializeItemsConfig(res.data);
      }
    } catch (err: any) {
      showToast(err.message || 'No se encontró la venta con el número ingresado.', 'error');
    } finally {
      setIsSearching(false);
    }
  };

  // Checkbox Maestro ("Seleccionar Todos")
  const itemsDisponibles = Object.values(itemsConfig).filter((it) => it.maxDisponible > 0);
  const allSelected = itemsDisponibles.length > 0 && itemsDisponibles.every((it) => it.selected);

  const handleToggleSelectAll = () => {
    const nextState = !allSelected;
    setItemsConfig((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((idKey) => {
        const id = Number(idKey);
        if (updated[id].maxDisponible > 0) {
          updated[id] = {
            ...updated[id],
            selected: nextState,
            cantidad: nextState ? updated[id].maxDisponible : updated[id].cantidad,
          };
        }
      });
      return updated;
    });
  };

  // Toggle individual por ítem
  const handleToggleItem = (detalleId: number) => {
    setItemsConfig((prev) => {
      const current = prev[detalleId];
      if (!current || current.maxDisponible <= 0) return prev;
      const nextSelected = !current.selected;
      return {
        ...prev,
        [detalleId]: {
          ...current,
          selected: nextSelected,
          cantidad: nextSelected && current.cantidad === 0 ? 1 : current.cantidad,
        },
      };
    });
  };

  // Cambio de cantidad dinámica por ítem
  const handleCantidadChange = (detalleId: number, valStr: string) => {
    const parsed = parseInt(valStr, 10);
    setItemsConfig((prev) => {
      const current = prev[detalleId];
      if (!current) return prev;
      const safeVal = isNaN(parsed) ? 1 : Math.max(1, Math.min(parsed, current.maxDisponible));
      return {
        ...prev,
        [detalleId]: {
          ...current,
          cantidad: safeVal,
        },
      };
    });
  };

  // Cambio de estado de producto (BUENO / DANADO)
  const handleEstadoChange = (detalleId: number, estado: 'BUENO' | 'DANADO') => {
    setItemsConfig((prev) => {
      const current = prev[detalleId];
      if (!current) return prev;
      return {
        ...prev,
        [detalleId]: {
          ...current,
          estado_producto: estado,
        },
      };
    });
  };

  // Cambio de motivo por ítem
  const handleMotivoChange = (detalleId: number, motivoTxt: string) => {
    setItemsConfig((prev) => {
      const current = prev[detalleId];
      if (!current) return prev;
      return {
        ...prev,
        [detalleId]: {
          ...current,
          motivo: motivoTxt,
        },
      };
    });
  };

  // Ítems seleccionados y cálculo del gran total reembolsado en tiempo real
  const selectedItems = Object.values(itemsConfig).filter((it) => it.selected && it.cantidad > 0);
  const granTotalReembolso = selectedItems.reduce(
    (acc, it) => acc + it.precioUnitario * it.cantidad,
    0
  );

  // Submit de reembolso con Idempotencia
  const handleSubmitDevolucion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!venta) return;

    if (selectedItems.length === 0) {
      showToast('Selecciona al menos un artículo para reembolsar marcando su casilla.', 'warning');
      return;
    }

    if (!selectedMetodoId) {
      showToast('Debes seleccionar un método de pago autorizado para el desembolso.', 'warning');
      return;
    }

    // Validar motivos de cada ítem
    for (const item of selectedItems) {
      if (item.motivo.trim().length < 3) {
        showToast('Cada ítem seleccionado debe incluir un motivo descriptivo (mínimo 3 letras).', 'warning');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      // Clave única de idempotencia por operación de reembolso
      const idempotencyKey = `refund_batch_${venta.id}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      const payload = {
        metodo_pago_id: selectedMetodoId,
        items: selectedItems.map((it) => ({
          detalle_venta_id: it.detalle_id,
          cantidad_devuelta: it.cantidad,
          monto_reembolsado: Math.round(it.precioUnitario * it.cantidad * 100),
          motivo: it.motivo.trim(),
          estado_producto: it.estado_producto,
        })),
      };

      await fetchApi(`/ventas/${venta.id}/devolucion`, {
        method: 'POST',
        headers: {
          'x-idempotency-key': idempotencyKey,
        },
        body: JSON.stringify(payload),
      });

      showToast(`Reembolso de $${granTotalReembolso.toFixed(2)} procesado con éxito.`, 'success');
      if (onDevolucionExitosa) onDevolucionExitosa();

      // Recargar venta para reflejar nuevos saldos
      handleBuscarTicket();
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
      maxWidth="780px"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cerrar
          </Button>
          {venta && selectedItems.length > 0 && (
            <Button
              type="submit"
              form="devolucionForm"
              disabled={isSubmitting || metodosAutorizados.length === 0}
            >
              {isSubmitting
                ? 'Procesando Reembolso...'
                : `Confirmar Reembolso (-$${granTotalReembolso.toFixed(2)})`}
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
                  {venta.cliente ? `${venta.cliente.nombre}` : 'Consumidor Final'}
                </span>
              </div>
              <div className="devolucion-meta-item">
                <span className="devolucion-meta-label">Total Cobrado</span>
                <span className="devolucion-meta-val text-success fw-700">
                  ${Number(venta.total).toFixed(2)}
                </span>
              </div>
              <div className="devolucion-meta-item">
                <span className="devolucion-meta-label">Método Origen</span>
                <span className="devolucion-meta-val">
                  {(venta.pagos && venta.pagos[0]?.metodo_pago?.nombre) || 'Efectivo / Caja'}
                </span>
              </div>
            </div>

            {/* Formulario Principal de Devolución Multilote */}
            <form id="devolucionForm" onSubmit={handleSubmitDevolucion} className="devolucion-form-wrap">
              <div className="devolucion-items-list-wrap">
                <div className="devolucion-items-header-bar">
                  <h4 className="devolucion-section-title">
                    <Package size={16} />
                    <span>Artículos del Comprobante (Selecciona para Devolver)</span>
                  </h4>

                  {itemsDisponibles.length > 0 && (
                    <button
                      type="button"
                      className={`btn-select-all ${allSelected ? 'btn-select-all--active' : ''}`}
                      onClick={handleToggleSelectAll}
                      title={allSelected ? 'Desmarcar todos' : 'Seleccionar todos los artículos disponibles'}
                    >
                      {allSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                      <span>{allSelected ? 'Desmarcar Todos' : 'Seleccionar Todos'}</span>
                    </button>
                  )}
                </div>

                <div className="devolucion-items-grid">
                  {venta.detalles.map((d) => {
                    const cfg = itemsConfig[d.id];
                    if (!cfg) return null;
                    const isExhausted = cfg.maxDisponible <= 0;
                    const subtotalItem = cfg.precioUnitario * cfg.cantidad;

                    return (
                      <div
                        key={d.id}
                        className={`devolucion-item-card ${
                          cfg.selected ? 'devolucion-item-card--selected' : ''
                        } ${isExhausted ? 'devolucion-item-card--exhausted' : ''}`}
                      >
                        {/* Fila Principal de Selección y Cantidad */}
                        <div className="devolucion-item-main-row">
                          <div className="devolucion-item-left">
                            <button
                              type="button"
                              className={`checkbox-custom ${cfg.selected ? 'checkbox-custom--checked' : ''}`}
                              onClick={() => handleToggleItem(d.id)}
                              disabled={isExhausted}
                              title={isExhausted ? 'Ítem totalmente devuelto' : 'Marcar para devolución'}
                            >
                              {cfg.selected ? <CheckSquare size={18} /> : <Square size={18} />}
                            </button>

                            <div className="devolucion-item-info">
                              <span className="devolucion-item-name">
                                {d.producto?.nombre || 'Membresía / Servicio de Entrenamiento'}
                              </span>
                              <div className="devolucion-item-calc">
                                <span>Comprado: {d.cantidad} unid.</span>
                                <span>•</span>
                                <span>Unitario: ${cfg.precioUnitario.toFixed(2)}</span>
                                <span>•</span>
                                <span className="devolucion-disponible-badge">
                                  Disponible: <strong>{cfg.maxDisponible}</strong>
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="devolucion-item-right">
                            {isExhausted ? (
                              <span className="badge-exhausted">Reembolsado</span>
                            ) : cfg.selected ? (
                              <div className="devolucion-qty-controller animate-fade-in">
                                <label className="devolucion-qty-label">Cant. a Devolver:</label>
                                <input
                                  type="number"
                                  min={1}
                                  max={cfg.maxDisponible}
                                  value={cfg.cantidad}
                                  onChange={(e) => handleCantidadChange(d.id, e.target.value)}
                                  className="devolucion-qty-input"
                                  required
                                />
                                <span className="devolucion-subtotal-preview">
                                  -${subtotalItem.toFixed(2)}
                                </span>
                              </div>
                            ) : (
                              <span className="text-dim fs-xs">No seleccionado</span>
                            )}
                          </div>
                        </div>

                        {/* Configuración expandida cuando el ítem está seleccionado */}
                        {cfg.selected && (
                          <div className="devolucion-item-details-panel animate-fade-in">
                            {/* A. Si es Membresía / Servicio */}
                            {cfg.esMembresia ? (
                              <div className="devolucion-membresia-panel">
                                <div className="devolucion-chips-label">
                                  <Sparkles size={13} className="text-primary" />
                                  <span>Motivo rápido para Membresía (clic para autocompletar):</span>
                                </div>
                                <div className="devolucion-chips-wrap">
                                  {MEMBRESIA_QUICK_REASONS.map((reason, idx) => (
                                    <button
                                      key={idx}
                                      type="button"
                                      className={`chip-reason ${cfg.motivo === reason ? 'chip-reason--active' : ''}`}
                                      onClick={() => handleMotivoChange(d.id, reason)}
                                    >
                                      {reason}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              /* B. Si es Producto Físico: Kardex y Destino Físico */
                              <div className="devolucion-kardex-panel">
                                <label className="fs-xs fw-600 text-dim">
                                  Destino Físico del Producto (Kardex):
                                </label>
                                <div className="devolucion-kardex-radios">
                                  <label
                                    className={`kardex-radio-pill ${
                                      cfg.estado_producto === 'BUENO' ? 'kardex-radio-pill--active' : ''
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`estado_${d.id}`}
                                      value="BUENO"
                                      checked={cfg.estado_producto === 'BUENO'}
                                      onChange={() => handleEstadoChange(d.id, 'BUENO')}
                                    />
                                    <span>Buen Estado (Reingreso al Stock +)</span>
                                  </label>
                                  <label
                                    className={`kardex-radio-pill ${
                                      cfg.estado_producto === 'DANADO' ? 'kardex-radio-pill--danado' : ''
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`estado_${d.id}`}
                                      value="DANADO"
                                      checked={cfg.estado_producto === 'DANADO'}
                                      onChange={() => handleEstadoChange(d.id, 'DANADO')}
                                    />
                                    <span>Mermado / Dañado (Sin variación stock)</span>
                                  </label>
                                </div>
                              </div>
                            )}

                            {/* Campo de Justificación / Motivo Editable */}
                            <div className="devolucion-motivo-field">
                              <label className="fs-xs fw-600 text-dim">
                                Motivo o Justificación del Reembolso *:
                              </label>
                              <input
                                type="text"
                                className="enterprise-input enterprise-input--sm"
                                placeholder="Escribe el motivo detallado de la devolución..."
                                value={cfg.motivo}
                                onChange={(e) => handleMotivoChange(d.id, e.target.value)}
                                required
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Pie de Configuración de Desembolso Consolidado */}
              {selectedItems.length > 0 && (
                <div className="devolucion-checkout-card animate-fade-in">
                  <div className="devolucion-checkout-left">
                    <label className="input-label">
                      Método de Pago para Desembolso / Salida de Caja *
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
                        <span>No hay métodos autorizados para desembolso en caja.</span>
                      </div>
                    )}
                    <div className="devolucion-idempotency-badge">
                      <Info size={13} />
                      <span>Transacción protegida contra duplicados accidentales (Idempotencia).</span>
                    </div>
                  </div>

                  <div className="devolucion-checkout-right">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', alignItems: 'flex-end' }}>
                      <span className="devolucion-total-label">
                        TOTAL A REEMBOLSAR ({selectedItems.length} ítems):
                      </span>
                      <span className="devolucion-total-amount">
                        -${granTotalReembolso.toFixed(2)}
                      </span>
                      {venta && (
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.3rem', textAlign: 'right' }}>
                          <span>Factura Original: <strong>${Number(venta.total).toFixed(2)}</strong></span>
                          <span style={{ margin: '0 0.3rem' }}>•</span>
                          <span>Saldo Actualizado: <strong style={{ color: Math.max(0, Number(venta.total) - granTotalReembolso) > 0 ? '#10b981' : '#f43f5e' }}>
                            ${Math.max(0, Number(venta.total) - granTotalReembolso).toFixed(2)}
                          </strong></span>
                          <div style={{ marginTop: '0.15rem' }}>
                            {Math.max(0, Number(venta.total) - granTotalReembolso) > 0 ? (
                              <span style={{ color: '#f59e0b', fontWeight: 600 }}>
                                ℹ️ Se actualizará como Factura Parcial Vigente
                              </span>
                            ) : (
                              <span style={{ color: '#f43f5e', fontWeight: 600 }}>
                                ⚠️ Quedará registrada como Devolución Total (100%)
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        )}
      </div>
    </Modal>
  );
};
