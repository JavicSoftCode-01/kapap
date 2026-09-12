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
import { AuditoriaDevolucionModal } from './AuditoriaDevolucionModal';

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
  onOpenReceiptVenta?: (venta: VentaRow) => void;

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
  onOpenReceiptVenta,
  formatDateTime,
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

    const sumReembolsos = selectedVenta.total_reembolsado !== undefined
      ? selectedVenta.total_reembolsado
      : ((selectedVenta.devoluciones || []).reduce((acc, d) => acc + Number(d.monto_reembolsado || 0), 0) / 100);

    const items = (selectedVenta.detalles || []).map((det) => {
      let resolvedNombre = det.producto?.nombre;
      if (!resolvedNombre) {
        const plan = selectedVenta.membresia?.plan;
        if (plan?.servicio?.nombre) {
          resolvedNombre = `${plan.servicio.nombre} - ${plan.tipo_plan}`;
        } else if (plan?.tipo_plan) {
          resolvedNombre = `Plan ${plan.tipo_plan}`;
        } else if (selectedVenta.tipo_venta === 'MEMBRESIA') {
          resolvedNombre = 'Plan mensual de boxeo - MENSUAL';
        } else {
          resolvedNombre = 'Servicio / Membresía';
        }
      }

      const isMembresia =
        det.producto_id === null ||
        !det.producto ||
        Boolean(det.producto?.nombre?.toLowerCase().includes('membres')) ||
        Boolean(det.producto?.nombre?.toLowerCase().includes('plan '));

      const cantDevuelta = (det.devoluciones || []).reduce((acc, d) => acc + d.cantidad_devuelta, 0);
      const cantRestante = Math.max(0, det.cantidad - cantDevuelta);
      const unitPrice = Number(det.precio_unitario || 0);
      const subtotalOrig = Number((det.cantidad * unitPrice).toFixed(2));
      const montoDev = (det.devoluciones || []).reduce((acc, d) => acc + (Number(d.monto_reembolsado || 0) / 100), 0);

      return {
        id: det.id,
        cantidad: det.cantidad,
        cantidadOriginal: det.cantidad,
        cantidadDevuelta: cantDevuelta,
        cantidadRestante: cantRestante,
        montoDevuelto: montoDev > 0 ? montoDev : cantDevuelta * unitPrice,
        nombre: resolvedNombre,
        categoria: det.producto?.tipo || (isMembresia ? 'Entrenamiento' : 'Equipamiento'),
        esMembresia: Boolean(isMembresia),
        precioUnitario: unitPrice,
        subtotal: subtotalOrig,
      };
    });

    const totalOriginalCalc = (selectedVenta.total_original !== undefined && !isNaN(Number(selectedVenta.total_original)) && Number(selectedVenta.total_original) > 0)
      ? Number(selectedVenta.total_original)
      : items.length > 0
      ? items.reduce((acc, it) => acc + (it.cantidadOriginal || it.cantidad) * it.precioUnitario, 0)
      : Number(selectedVenta.total || 0);

    const totalNetoCalc = (selectedVenta.total_neto !== undefined && !isNaN(Number(selectedVenta.total_neto)))
      ? Number(selectedVenta.total_neto)
      : Math.max(0, totalOriginalCalc - sumReembolsos);

    // Identificar método de desembolso si hubo devoluciones
    const metodoDesembolsoDev = (selectedVenta.devoluciones || [])[0]?.metodo_pago?.nombre;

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
      desembolsoMetodo: metodoDesembolsoDev,
      items,
      subtotal: totalOriginalCalc,
      iva: 0,
      total: totalNetoCalc,
      totalOriginal: totalOriginalCalc,
      totalReembolsado: sumReembolsos,
      totalNeto: totalNetoCalc,
      esActualizada: sumReembolsos > 0,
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

      {/* 2. Modal Auditoría Gerencial de Devolución (UI de Inteligencia de Negocio, Solo Cerrar) */}
      {showDevolucionModal && selectedDevolucion && (
        <AuditoriaDevolucionModal
          isOpen={showDevolucionModal}
          onClose={onCloseDevolucion}
          devolucion={selectedDevolucion}
          onOpenReceiptVenta={onOpenReceiptVenta}
          formatDateTime={formatDateTime}
        />
      )}
    </>
  );
};
