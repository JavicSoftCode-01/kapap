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

    const totalOriginalCalc = selectedVenta.total_original !== undefined
      ? Number(selectedVenta.total_original)
      : items.reduce((acc, it) => acc + (it.cantidadOriginal || it.cantidad) * it.precioUnitario, 0);

    const totalNetoCalc = selectedVenta.total_neto !== undefined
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

  // 2. Conversión de datos dinámicos de DevolucionRow para ReceiptInvoice (Modo Reembolso / Devolución)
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

    const parentVenta = selectedDevolucion.venta as any;

    // Helper dinámico para resolver el nombre real del ítem devuelto
    const resolveItemName = (d: any) => {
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

    // Si la venta padre tiene sus detalles completos, usamos esa vista consolidada completa
    let items: any[] = [];
    if (parentVenta?.detalles && parentVenta.detalles.length > 0) {
      items = parentVenta.detalles.map((det) => {
        const cantDev = (det.devoluciones || []).reduce((acc: number, d: any) => acc + d.cantidad_devuelta, 0);
        const cantRest = Math.max(0, det.cantidad - cantDev);
        const uPrice = Number(det.precio_unitario || 0);
        const mDev = (det.devoluciones || []).reduce((acc: number, d: any) => acc + (Number(d.monto_reembolsado || 0) / 100), 0);

        const isMemb = !det.producto_id || !det.producto ||
          Boolean(det.producto?.nombre?.toLowerCase().includes('membres')) ||
          Boolean(det.producto?.nombre?.toLowerCase().includes('plan '));

        return {
          id: det.id,
          cantidad: det.cantidad,
          cantidadOriginal: det.cantidad,
          cantidadDevuelta: cantDev,
          cantidadRestante: cantRest,
          montoDevuelto: mDev > 0 ? mDev : cantDev * uPrice,
          nombre: det.producto?.nombre || (parentVenta.membresia?.plan?.servicio?.nombre ? `${parentVenta.membresia.plan.servicio.nombre} - ${parentVenta.membresia.plan.tipo_plan}` : 'Producto / Servicio'),
          categoria: det.producto?.tipo || (isMemb ? 'Entrenamiento' : 'Equipamiento'),
          esMembresia: isMemb,
          precioUnitario: uPrice,
          subtotal: det.cantidad * uPrice,
        };
      });
    } else {
      // Si solo tenemos los ítems devueltos
      const allDevs = (selectedDevolucion.items_devueltos && selectedDevolucion.items_devueltos.length > 0)
        ? selectedDevolucion.items_devueltos
        : (parentVenta?.devoluciones && parentVenta.devoluciones.length > 0)
        ? parentVenta.devoluciones
        : [selectedDevolucion];

      items = allDevs.map((d) => {
        const mTotal = Number(d.monto_reembolsado || 0) / 100;
        const cantDev = d.cantidad_devuelta || 1;
        const cantOrig = (d.detalle_venta as any)?.cantidad || cantDev;
        const uPrice = d.detalle_venta?.precio_unitario
          ? Number(d.detalle_venta.precio_unitario)
          : (mTotal / cantDev);

        return {
          id: d.detalle_venta_id || d.id,
          cantidad: cantOrig,
          cantidadOriginal: cantOrig,
          cantidadDevuelta: cantDev,
          cantidadRestante: Math.max(0, cantOrig - cantDev),
          montoDevuelto: mTotal,
          nombre: resolveItemName(d),
          categoria: 'Equipamiento',
          esMembresia: false,
          precioUnitario: uPrice,
          subtotal: cantOrig * uPrice,
          motivo: d.motivo,
        };
      });
    }

    const parentTotalOrig = parentVenta?.total_original !== undefined
      ? Number(parentVenta.total_original)
      : parentVenta?.total !== undefined
      ? Number(parentVenta.total)
      : items.reduce((acc, it) => acc + (it.cantidadOriginal || it.cantidad) * it.precioUnitario, 0);

    const sumTotalReembolsos = parentVenta?.total_reembolsado !== undefined
      ? Number(parentVenta.total_reembolsado)
      : (parentVenta?.devoluciones || [selectedDevolucion]).reduce((acc: number, d: any) => acc + (Number(d.monto_reembolsado || 0) / 100), 0);

    const parentTotalNeto = parentVenta?.total_neto !== undefined
      ? Number(parentVenta.total_neto)
      : Math.max(0, parentTotalOrig - sumTotalReembolsos);

    const metodoDesembolso = selectedDevolucion.metodo_pago?.nombre || 'Efectivo / Caja';
    const metodoPagoOriginal = parentVenta?.pagos?.[0]?.metodo_pago?.nombre || 'Efectivo / Caja';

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
      metodoPago: metodoPagoOriginal,
      desembolsoMetodo: metodoDesembolso,
      items,
      subtotal: parentTotalOrig,
      iva: 0,
      total: parentTotalNeto,
      totalOriginal: parentTotalOrig,
      totalReembolsado: sumTotalReembolsos,
      totalNeto: parentTotalNeto,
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
