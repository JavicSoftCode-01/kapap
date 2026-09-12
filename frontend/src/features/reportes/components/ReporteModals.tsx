import React from 'react';
import {
  ShoppingBag,
  RotateCcw,
  Printer,
  FileText,
  MessageCircle,
} from 'lucide-react';
import { Modal } from '../../../components/Modal';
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
  onPrintDevolucionTicket?: (dev: DevolucionRow) => void;
  onPrintDevolucionThermal?: (dev: DevolucionRow) => void;
  onShareDevolucionWhatsApp?: (dev: DevolucionRow) => void;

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
  onPrintDevolucionTicket,
  onPrintDevolucionThermal,
  onShareDevolucionWhatsApp,
}) => {
  // 1. Conversión de datos dinámicos de VentaRow para ReceiptInvoice
  let receiptVentaData: ReceiptData | null = null;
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

    receiptVentaData = {
      id: selectedVenta.id,
      tipo: 'VENTA',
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

  // 2. Conversión de datos dinámicos de DevolucionRow para ReceiptInvoice (Modo Reembolso)
  let receiptDevolucionData: ReceiptData | null = null;
  if (selectedDevolucion) {
    const rawDate = new Date(selectedDevolucion.fecha_creacion || selectedDevolucion.created_at || new Date());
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

    const montoTotal = Number(selectedDevolucion.monto_reembolsado || 0) / 100;
    const unitPrice = selectedDevolucion.detalle_venta?.precio_unitario
      ? Number(selectedDevolucion.detalle_venta.precio_unitario)
      : (montoTotal / (selectedDevolucion.cantidad_devuelta || 1));

    receiptDevolucionData = {
      id: selectedDevolucion.id,
      tipo: 'DEVOLUCION',
      ticketOrigenId: selectedDevolucion.venta_id,
      fecha: fechaFormatted,
      hora: horaFormatted,
      cajaTerminal: selectedDevolucion.venta?.caja?.id ? `POS-CAJA #0${selectedDevolucion.venta.caja.id}` : 'POS-CAJA #01',
      cajero: selectedDevolucion.venta?.caja?.usuario?.username || 'Caja Principal',
      cliente: {
        nombre: selectedDevolucion.venta?.cliente?.nombre || 'Consumidor Final',
        cedula: selectedDevolucion.venta?.cliente?.cedula || null,
        telefono: selectedDevolucion.venta?.cliente?.telefono || null,
        esMiembro: Boolean(selectedDevolucion.venta?.cliente?.id),
      },
      metodoPago: selectedDevolucion.metodo_pago?.nombre || 'Efectivo / Caja',
      items: [
        {
          id: selectedDevolucion.detalle_venta_id,
          cantidad: selectedDevolucion.cantidad_devuelta,
          nombre: selectedDevolucion.detalle_venta?.producto?.nombre || 'Producto / Servicio',
          categoria: 'Reembolso / Stock',
          esMembresia: false,
          precioUnitario: unitPrice,
          subtotal: montoTotal,
        },
      ],
      subtotal: montoTotal,
      iva: 0,
      total: montoTotal,
      estadoProducto: selectedDevolucion.estado_producto,
      motivoDevolucion: selectedDevolucion.motivo,
    };
  }

  return (
    <>
      {/* 1. Modal Detalle Venta / Factura Reutilizable */}
      {showDetailModal && selectedVenta && receiptVentaData && (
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
            <ReceiptInvoice data={receiptVentaData} />
          </div>
        </Modal>
      )}

      {/* 2. Modal Detalle Auditoría de Reembolso Reutilizable */}
      {showDevolucionModal && selectedDevolucion && receiptDevolucionData && (
        <Modal
          isOpen={showDevolucionModal}
          onClose={onCloseDevolucion}
          title="Detalle de Auditoría de Reembolso y Devoluciones"
          icon={<RotateCcw size={20} />}
          maxWidth="640px"
          footer={
            <div className="receipt-actions-bar">
              <Button variant="secondary" onClick={onCloseDevolucion}>
                Cerrar
              </Button>

              <button
                type="button"
                className="btn-receipt-action btn-receipt-print"
                onClick={() => {
                  if (onPrintDevolucionTicket) {
                    onPrintDevolucionTicket(selectedDevolucion);
                  }
                }}
                title="Descargar comprobante oficial de reembolso en PDF"
              >
                <Printer size={16} />
                <span>Imprimir Ticket</span>
              </button>

              <button
                type="button"
                className="btn-receipt-action btn-receipt-thermal"
                onClick={() => {
                  if (onPrintDevolucionThermal) {
                    onPrintDevolucionThermal(selectedDevolucion);
                  }
                }}
                title="Imprimir ticket térmico de reembolso (80mm)"
              >
                <FileText size={16} />
                <span>Térmica (80mm)</span>
              </button>

              <button
                type="button"
                className="btn-receipt-action btn-receipt-share"
                onClick={() => {
                  if (onShareDevolucionWhatsApp) {
                    onShareDevolucionWhatsApp(selectedDevolucion);
                  }
                }}
                title="Compartir constancia de devolución por WhatsApp"
              >
                <MessageCircle size={16} />
                <span>Compartir</span>
              </button>
            </div>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
            <ReceiptInvoice data={receiptDevolucionData} />
          </div>
        </Modal>
      )}
    </>
  );
};
