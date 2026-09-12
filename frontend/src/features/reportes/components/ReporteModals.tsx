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

    const esParcial = selectedVenta.estado_devolucion === 'PARCIAL';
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

      // Si la factura está actualizada (parcialmente devuelta), mostramos la cantidad y subtotal remanentes
      const cantEfectiva = esParcial ? cantRestante : det.cantidad;
      const unitPrice = Number(det.precio_unitario || 0);
      const subtotalEfectivo = Number((cantEfectiva * unitPrice).toFixed(2));

      return {
        id: det.id,
        cantidad: cantEfectiva,
        cantidadOriginal: det.cantidad,
        cantidadDevuelta: cantDevuelta,
        cantidadRestante: cantRestante,
        nombre: resolvedNombre,
        categoria: det.producto?.tipo || (isMembresia ? 'Entrenamiento' : 'Equipamiento'),
        esMembresia: Boolean(isMembresia),
        precioUnitario: unitPrice,
        subtotal: subtotalEfectivo,
      };
    });

    const subtotalCalc = items.reduce((acc, it) => acc + it.subtotal, 0);
    const totalCalc = esParcial
      ? (selectedVenta.total_neto !== undefined ? selectedVenta.total_neto : Math.max(0, Number(selectedVenta.total) - sumReembolsos))
      : Number(selectedVenta.total || subtotalCalc);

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
      esActualizada: esParcial,
      totalOriginal: selectedVenta.total_original !== undefined ? selectedVenta.total_original : Number(selectedVenta.total),
      totalReembolsado: sumReembolsos,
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

    // Obtener las devoluciones de este lote/transacción consolidado
    const allDevs = (selectedDevolucion.items_devueltos && selectedDevolucion.items_devueltos.length > 0)
      ? selectedDevolucion.items_devueltos
      : (selectedDevolucion.venta?.devoluciones && selectedDevolucion.venta.devoluciones.length > 0)
      ? selectedDevolucion.venta.devoluciones
      : [selectedDevolucion];

    const parentVenta = selectedDevolucion.venta;

    // Helper dinámico para resolver el nombre real del ítem devuelto
    const resolveItemName = (d: typeof selectedDevolucion | (typeof allDevs)[number]) => {
      if (d.detalle_venta?.producto?.nombre) {
        return d.detalle_venta.producto.nombre;
      }
      const ventaRef = d.venta || parentVenta;
      const plan = ventaRef?.membresia?.plan;
      if (plan?.servicio?.nombre) {
        return `${plan.servicio.nombre} - ${plan.tipo_plan}`;
      }
      if (plan?.tipo_plan) {
        return `Plan ${plan.tipo_plan}`;
      }
      if (ventaRef?.tipo_venta === 'MEMBRESIA') {
        return 'Plan mensual de boxeo - MENSUAL';
      }
      return 'Producto / Servicio';
    };

    const items = allDevs.map((d) => {
      const ventaRef = d.venta || parentVenta;
      const isMemb = !d.detalle_venta?.producto && (
        Boolean(ventaRef?.membresia) ||
        ventaRef?.tipo_venta === 'MEMBRESIA' ||
        resolveItemName(d).toLowerCase().includes('plan') ||
        resolveItemName(d).toLowerCase().includes('boxeo')
      );
      const mTotal = Number(d.monto_reembolsado || 0) / 100;
      const uPrice = d.detalle_venta?.precio_unitario
        ? Number(d.detalle_venta.precio_unitario)
        : (mTotal / (d.cantidad_devuelta || 1));

      // Buscar el detalle en la venta padre si está disponible para saber cantidades exactas
      const cantDev = d.cantidad_devuelta || 1;
      const cantOrig = (d.detalle_venta as any)?.cantidad || cantDev;
      const cantRest = Math.max(0, cantOrig - cantDev);

      return {
        id: d.detalle_venta_id || d.id,
        cantidad: cantDev,
        cantidadOriginal: cantOrig,
        cantidadDevuelta: cantDev,
        cantidadRestante: cantRest,
        nombre: resolveItemName(d),
        categoria: isMemb ? 'Entrenamiento' : 'Equipamiento',
        esMembresia: isMemb,
        precioUnitario: uPrice,
        subtotal: mTotal,
        motivo: d.motivo,
      };
    });

    const subtotalCalc = items.reduce((acc, it) => acc + it.subtotal, 0);
    const totalCalc = subtotalCalc;

    // Consolidar motivos si son múltiples
    const uniqueMotivos = Array.from(new Set(allDevs.map((d) => d.motivo).filter(Boolean)));
    const motivoConsolidado = uniqueMotivos.length > 0 ? uniqueMotivos.join(' | ') : selectedDevolucion.motivo;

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
        esMiembro: Boolean(selectedDevolucion.venta?.cliente?.id || selectedDevolucion.venta?.membresia),
      },
      metodoPago: selectedDevolucion.metodo_pago?.nombre || allDevs[0]?.metodo_pago?.nombre || 'Efectivo / Caja',
      items,
      subtotal: subtotalCalc,
      iva: 0,
      total: totalCalc,
      estadoProducto: selectedDevolucion.estado_producto,
      motivoDevolucion: motivoConsolidado,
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
