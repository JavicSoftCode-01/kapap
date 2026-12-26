import React from 'react';
import {
  FileText,
  Clock,
  UserCheck,
  Package,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  Banknote,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { Button } from '../../../components/Button';
import { formatCurrency } from '../../../utils/formatters';
import type { DevolucionRow, VentaRow } from '../../../pages/Reportes';
import '../../../styles/features/AuditoriaDevolucionModal.css';

interface AuditoriaDevolucionModalProps {
  isOpen: boolean;
  onClose: () => void;
  devolucion: DevolucionRow | null;
  onOpenReceiptVenta?: (venta: VentaRow) => void;
  formatDateTime: (dateStr?: string | null) => string;
}

export const AuditoriaDevolucionModal: React.FC<AuditoriaDevolucionModalProps> = ({
  isOpen,
  onClose,
  devolucion,
  onOpenReceiptVenta,
  formatDateTime,
}) => {
  if (!devolucion) return null;

  const parentVenta = devolucion.venta;
  const fechaHora = formatDateTime(devolucion.fecha_creacion || devolucion.created_at);
  const cajeroResponsable = parentVenta?.caja?.usuario?.username || 'Caja Principal';
  const ticketOrigenId = devolucion.venta_id;

  // Resolver nombre y detalles del ítem devuelto
  const itemName =
    devolucion.detalle_venta?.producto?.nombre ||
    devolucion.items_devueltos?.[0]?.detalle_venta?.producto?.nombre ||
    (parentVenta?.membresia?.plan?.servicio?.nombre
      ? `${parentVenta.membresia.plan.servicio.nombre} - ${parentVenta.membresia.plan.tipo_plan}`
      : 'Producto / Ítem de Venta');

  const cantidadDevuelta = devolucion.cantidad_devuelta || 1;
  const estadoFisico = (devolucion.estado_producto || 'BUENO').toUpperCase();
  const esBueno = estadoFisico === 'BUENO';

  // Consolidar motivos
  const motivoTexto =
    devolucion.motivo ||
    (devolucion.items_devueltos && devolucion.items_devueltos.length > 0
      ? Array.from(new Set(devolucion.items_devueltos.map((d: any) => d.motivo).filter(Boolean))).join(' | ')
      : 'Devolución estándar procesada');

  // Finanzas
  const montoReembolsado = Number(devolucion.monto_reembolsado || 0) / 100;
  const metodoDesembolso = devolucion.metodo_pago?.nombre || 'Efectivo / Caja';

  const handleOpenOriginVenta = () => {
    if (onOpenReceiptVenta && parentVenta) {
      onOpenReceiptVenta(parentVenta as unknown as VentaRow);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Auditoría Gerencial de Devolución"
      icon={<RotateCcw size={20} className="text-danger" />}
      maxWidth="620px"
      footer={
        <div className="auditoria-modal-footer">
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      }
    >
      <div className="auditoria-modal-container">
        {/* BLOQUE 1: Origen de la Transacción */}
        <div className="auditoria-block">
          <div className="auditoria-block-header">
            <div className="auditoria-block-title-wrap">
              <div className="auditoria-block-icon auditoria-block-icon--blue">
                <Clock size={16} />
              </div>
              <h4 className="auditoria-block-title">Bloque 1: Origen de la Transacción</h4>
            </div>
            {onOpenReceiptVenta && parentVenta && (
              <button
                type="button"
                className="btn-view-ticket-origin"
                onClick={handleOpenOriginVenta}
                title="Abrir comprobante público de la venta original"
              >
                <FileText size={13} />
                <span>Ver Ticket #{ticketOrigenId}</span>
                <ExternalLink size={12} />
              </button>
            )}
          </div>

          <div className="auditoria-grid-3">
            <div className="auditoria-field">
              <span className="auditoria-field-label">Fecha / Hora Reembolso</span>
              <span className="auditoria-field-val">{fechaHora}</span>
            </div>

            <div className="auditoria-field">
              <span className="auditoria-field-label">Cajero Responsable</span>
              <span className="auditoria-field-val">
                <UserCheck size={14} className="text-info" />
                <span>{cajeroResponsable}</span>
              </span>
            </div>

            <div className="auditoria-field">
              <span className="auditoria-field-label">Ticket Origen</span>
              <span className="auditoria-field-val auditoria-field-val--mono">
                #{ticketOrigenId}
              </span>
            </div>
          </div>
        </div>

        {/* BLOQUE 2: Impacto Logístico (Kardex) */}
        <div className="auditoria-block">
          <div className="auditoria-block-header">
            <div className="auditoria-block-title-wrap">
              <div className="auditoria-block-icon auditoria-block-icon--orange">
                <Package size={16} />
              </div>
              <h4 className="auditoria-block-title">Bloque 2: Impacto Logístico (Kardex)</h4>
            </div>
            <div
              className={`kardex-status-badge ${
                esBueno ? 'kardex-status-badge--bueno' : 'kardex-status-badge--danado'
              }`}
            >
              {esBueno ? (
                <>
                  <CheckCircle2 size={13} />
                  <span>Retorno a Inventario</span>
                </>
              ) : (
                <>
                  <AlertTriangle size={13} />
                  <span>Pérdida por Daño (MERMA)</span>
                </>
              )}
            </div>
          </div>

          <div className="auditoria-grid-2">
            <div className="auditoria-field">
              <span className="auditoria-field-label">Ítem / Producto</span>
              <span className="auditoria-field-val">{itemName}</span>
            </div>

            <div className="auditoria-field">
              <span className="auditoria-field-label">Cantidad Afectada</span>
              <span className="auditoria-field-val auditoria-field-val--mono">
                {cantidadDevuelta} unidad(es)
              </span>
            </div>
          </div>

          <div className="auditoria-reason-box">
            <span className="auditoria-reason-label">Motivo Registrado por Cajero</span>
            <span className="auditoria-reason-text">"{motivoTexto}"</span>
          </div>
        </div>

        {/* BLOQUE 3: Impacto Financiero */}
        <div className="auditoria-block">
          <div className="auditoria-block-header">
            <div className="auditoria-block-title-wrap">
              <div className="auditoria-block-icon auditoria-block-icon--emerald">
                <Banknote size={16} />
              </div>
              <h4 className="auditoria-block-title">Bloque 3: Impacto Financiero</h4>
            </div>
          </div>

          <div className="auditoria-financial-card">
            <div className="auditoria-financial-info">
              <span className="auditoria-financial-label">Método de Desembolso</span>
              <div className="auditoria-financial-method">
                <CreditCard size={15} className="text-success" />
                <span>{metodoDesembolso}</span>
              </div>
            </div>

            <div className="auditoria-financial-amount">
              {formatCurrency(montoReembolsado)}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
