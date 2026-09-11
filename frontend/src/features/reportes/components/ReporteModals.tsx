import React from 'react';
import {
  ShoppingBag,
  RotateCcw,
  Calendar,
  CreditCard,
  DollarSign,
  Printer,
  FileText,
  MessageCircle,
} from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { DetailModal } from '../../../components/DetailModal';
import { Button } from '../../../components/Button';
import { ReceiptInvoice, type ReceiptData } from '../../../components/ReceiptInvoice';
import type { VentaRow, DevolucionRow } from '../../../pages/Reportes';

interface ReporteModalsProps {
  // Modal Venta
  showDetailModal: boolean;
  selectedVenta: VentaRow | null;
  onCloseVenta: () => void;
  onPrintTicket: (venta: VentaRow) => void;
  onPrintThermal?: (venta: VentaRow) => void;
  onShareWhatsApp?: (venta: VentaRow) => void;

  // Modal Devolución
  showDevolucionModal: boolean;
  selectedDevolucion: DevolucionRow | null;
  onCloseDevolucion: () => void;

  formatDateTime: (dateStr?: string | null) => string;
}

export const ReporteModals: React.FC<ReporteModalsProps> = ({
  showDetailModal,
  selectedVenta,
  onCloseVenta,
  onPrintTicket,
  onPrintThermal,
  onShareWhatsApp,
  showDevolucionModal,
  selectedDevolucion,
  onCloseDevolucion,
  formatDateTime,
}) => {
  // Conversión de datos dinámicos de VentaRow para ReceiptInvoice
  let receiptData: ReceiptData | null = null;
  if (selectedVenta) {
    const rawDate = new Date(selectedVenta.fecha_creacion);
    const isValidDate = !isNaN(rawDate.getTime());
    const fechaFormatted = isValidDate
      ? rawDate.toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' })
      : '-';
    const formatHora24WithPeriod = (d: Date): string => {
      const h = String(d.getHours()).padStart(2, '0');
      const m = String(d.getMinutes()).padStart(2, '0');
      const s = String(d.getSeconds()).padStart(2, '0');
      const period = d.getHours() >= 12 ? 'p. m.' : 'a. m.';
      return `${h}:${m}:${s} ${period}`;
    };

    const horaFormatted = isValidDate ? formatHora24WithPeriod(rawDate) : '-';

    const items = (selectedVenta.detalles || []).map((det) => {
      const isMembresia =
        det.producto?.tipo?.toLowerCase().includes('plan') ||
        det.producto?.tipo?.toLowerCase().includes('servicio') ||
        det.producto?.nombre?.toLowerCase().includes('plan') ||
        det.producto?.nombre?.toLowerCase().includes('membres');

      return {
        id: det.id,
        cantidad: det.cantidad,
        nombre: det.producto?.nombre || 'Servicio / Membresía',
        categoria: det.producto?.tipo || (isMembresia ? 'Entrenamiento' : 'Equipamiento'),
        esMembresia: Boolean(isMembresia),
        precioUnitario: Number(det.precio_unitario || 0),
        subtotal: Number(det.subtotal || 0),
      };
    });

    const subtotalCalc = items.reduce((acc, it) => acc + it.subtotal, 0);
    const totalCalc = Number(selectedVenta.total || subtotalCalc);

    receiptData = {
      id: selectedVenta.id,
      fecha: fechaFormatted,
      hora: horaFormatted,
      cajaTerminal: selectedVenta.caja?.id ? `POS-CAJA #0${selectedVenta.caja.id}` : 'POS-CAJA #01',
      cajero: selectedVenta.caja?.usuario?.username || 'Caja Principal',
      cliente: {
        nombre: selectedVenta.cliente?.nombre || 'Consumidor Final',
        cedula: selectedVenta.cliente?.cedula || null,
        telefono: selectedVenta.cliente?.telefono || null,
        esMiembro: Boolean(selectedVenta.cliente?.id),
      },
      metodoPago: selectedVenta.pagos?.[0]?.metodo_pago?.nombre || 'Efectivo / Caja',
      items,
      subtotal: subtotalCalc,
      iva: 0,
      total: totalCalc,
    };
  }

  return (
    <>
      {/* Modal Detalle Venta / Factura Reutilizable */}
      {showDetailModal && selectedVenta && receiptData && (
        <Modal
          isOpen={showDetailModal}
          onClose={onCloseVenta}
          title="Detalle de Historial de Facturación (Ventas POS)"
          icon={<ShoppingBag size={20} />}
          maxWidth="640px"
          footer={
            <div className="receipt-actions-bar">
              <Button variant="secondary" onClick={onCloseVenta}>
                Cerrar
              </Button>

              <button
                type="button"
                className="btn-receipt-action btn-receipt-print"
                onClick={() => onPrintTicket(selectedVenta)}
                title="Imprimir o descargar comprobante en PDF"
              >
                <Printer size={16} />
                <span>Imprimir Ticket</span>
              </button>

              <button
                type="button"
                className="btn-receipt-action btn-receipt-thermal"
                onClick={() => {
                  if (onPrintThermal) {
                    onPrintThermal(selectedVenta);
                  } else {
                    onPrintTicket(selectedVenta);
                  }
                }}
                title="Generar formato de ticket para impresora térmica de 80mm"
              >
                <FileText size={16} />
                <span>Térmica (80mm)</span>
              </button>

              <button
                type="button"
                className="btn-receipt-action btn-receipt-share"
                onClick={() => {
                  if (onShareWhatsApp) {
                    onShareWhatsApp(selectedVenta);
                  } else {
                    // Fallback directo compartir / descargar
                    onPrintTicket(selectedVenta);
                  }
                }}
                title="Compartir comprobante oficial con el cliente"
              >
                <MessageCircle size={16} />
                <span>Compartir</span>
              </button>
            </div>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
            <ReceiptInvoice data={receiptData} />
          </div>
        </Modal>
      )}

      {/* Modal Detalle Devolución */}
      {showDevolucionModal && selectedDevolucion && (
        <DetailModal
          isOpen={showDevolucionModal}
          onClose={onCloseDevolucion}
          title="Detalle de Auditoría de Reembolso y Devoluciones"
          icon={<RotateCcw size={20} />}
          avatarIcon={<RotateCcw size={24} />}
          heroTitle={`AUDITORÍA DE REEMBOLSO #${selectedDevolucion.id}`}
          heroSubtitle={`Ticket Origen: #${selectedDevolucion.venta_id} • Cliente: ${selectedDevolucion.venta?.cliente?.nombre || 'Consumidor Final'}`}
          statusBadge={
            <span
              className={`detail-status-pill ${
                selectedDevolucion.estado_producto?.toUpperCase() === 'BUENO'
                  ? 'detail-status-pill--active'
                  : 'detail-status-pill--inactive'
              }`}
            >
              {selectedDevolucion.estado_producto?.toUpperCase() === 'BUENO'
                ? 'Reingresado a Stock'
                : 'Mermado / Dañado'}
            </span>
          }
          fields={[
            {
              label: 'Fecha y Hora',
              value: formatDateTime(selectedDevolucion.fecha_creacion || selectedDevolucion.created_at),
              icon: <Calendar size={16} />,
            },
            {
              label: 'Método de Desembolso',
              value: selectedDevolucion.metodo_pago?.nombre || 'Efectivo / Caja',
              icon: <CreditCard size={16} />,
            },
            {
              label: 'Ítem Devuelto',
              value: `${selectedDevolucion.cantidad_devuelta}x ${
                selectedDevolucion.detalle_venta?.producto?.nombre || 'Producto / Servicio'
              }`,
              icon: <ShoppingBag size={16} />,
            },
            {
              label: 'Monto Reembolsado',
              value: `-$${(selectedDevolucion.monto_reembolsado / 100).toFixed(2)}`,
              icon: <DollarSign size={16} />,
              highlight: 'error',
            },
            {
              label: 'Motivo del Reembolso',
              value: selectedDevolucion.motivo || 'Sin motivo especificado',
              fullWidth: true,
            },
          ]}
          extraContent={
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 1rem',
                background: 'rgba(244, 63, 94, 0.08)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid rgba(244, 63, 94, 0.2)',
                marginTop: '0.5rem',
              }}
            >
              <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                TOTAL DESEMBOLSADO
              </span>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#F43F5E' }}>
                ${(selectedDevolucion.monto_reembolsado / 100).toFixed(2)}
              </span>
            </div>
          }
        />
      )}
    </>
  );
};
