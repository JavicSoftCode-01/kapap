import React, { useState, useEffect, useCallback } from 'react';
import { FileText, RotateCcw, Search } from 'lucide-react';
import { fetchApi } from '../services/api';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../components/ToastContext';
import { generateTicketPdf, type TicketItem } from '../utils/generatePdfTicket';
import { ReportesHeaderBar } from '../features/reportes/components/ReportesHeaderBar';
import { VentasTab } from '../features/reportes/components/VentasTab';
import { DevolucionesTab } from '../features/reportes/components/DevolucionesTab';
import { ReporteModals } from '../features/reportes/components/ReporteModals';
import './styles/Reportes.css';

/* ─── Interfaces exportadas para reutilizar en feature components ─── */

export interface Cliente {
  id: number;
  nombre: string;
  cedula?: string | null;
  telefono?: string | null;
  email?: string | null;
}

export interface DetalleVenta {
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
  devoluciones?: {
    id: number;
    cantidad_devuelta: number;
    monto_reembolsado: number;
    motivo?: string;
    estado_producto?: string;
    fecha_creacion?: string;
  }[];
}

export interface PagoVenta {
  id: number;
  monto: string | number;
  metodo_pago?: {
    id: number;
    nombre: string;
  } | null;
}

export interface VentaRow {
  id: number;
  caja_id: number;
  cliente_id?: number | null;
  total: string | number;
  total_original?: number;
  total_reembolsado?: number;
  total_neto?: number;
  items_vendidos_count?: number;
  items_devueltos_count?: number;
  items_restantes_count?: number;
  estado_devolucion?: 'NINGUNA' | 'PARCIAL' | 'TOTAL';
  estado: string;
  tipo_venta?: string;
  fecha_creacion: string;
  cliente?: Cliente | null;
  membresia?: {
    id: number;
    plan?: {
      id: number;
      tipo_plan: string;
      servicio?: {
        id: number;
        nombre: string;
      } | null;
    } | null;
  } | null;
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
  devoluciones?: DevolucionItemRel[];
}

export interface DevolucionItemRel {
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
  venta?: DevolucionRow['venta'];
  detalle_venta?: {
    id: number;
    precio_unitario: string | number;
    producto?: { id: number; nombre: string } | null;
  } | null;
  metodo_pago?: { id: number; nombre: string } | null;
}

export interface DevolucionRow {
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
    total?: string | number;
    total_original?: number;
    total_reembolsado?: number;
    total_neto?: number;
    tipo_venta?: string;
    cliente?: Cliente | null;
    caja?: {
      id: number;
      usuario?: { username: string } | null;
    } | null;
    membresia?: {
      id: number;
      plan?: {
        id: number;
        tipo_plan: string;
        servicio?: {
          id: number;
          nombre: string;
        } | null;
      } | null;
    } | null;
    detalles?: DetalleVenta[];
    pagos?: PagoVenta[];
    devoluciones?: DevolucionItemRel[];
  } | null;
  items_devueltos?: any[];
  detalle_venta?: {
    id: number;
    precio_unitario: string | number;
    producto?: { id: number; nombre: string } | null;
  } | null;
  metodo_pago?: { id: number; nombre: string } | null;
}

const ITEMS_PER_PAGE = 10;

export const Reportes: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'ventas' | 'devoluciones'>(() => {
    const saved = localStorage.getItem('reportes_active_tab');
    return saved === 'ventas' || saved === 'devoluciones' ? saved : 'ventas';
  });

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

  // Metricas consolidada del backend
  const [metricas, setMetricas] = useState<{
    ganancia_neta: number;
    total_devuelto: number;
    ventas_sin_devolucion_count: number;
    ventas_con_devolucion_count: number;
    devoluciones_count: number;
  } | null>(null);

  // Modal Detalle Venta
  const [selectedVenta, setSelectedVenta] = useState<VentaRow | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Modal Detalle Devolución
  const [selectedDevolucion, setSelectedDevolucion] = useState<DevolucionRow | null>(null);
  const [showDevolucionModal, setShowDevolucionModal] = useState(false);

  /* ─── Data fetching ─── */

  const loadMetricas = useCallback(async () => {
    try {
      const res = await fetchApi<{
        data: {
          ganancia_neta: number;
          total_devuelto: number;
          ventas_sin_devolucion_count: number;
          ventas_con_devolucion_count: number;
          devoluciones_count: number;
        };
      }>('/reportes/metricas');
      if (res && res.data) {
        setMetricas(res.data);
      }
    } catch {
      // Silencioso para no bloquear la UI si las métricas tardan
    }
  }, []);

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
      showToast('Error al cargar historial de facturación', 'error');
    } finally {
      setVentasLoading(false);
    }
  }, [showToast]);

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
      showToast('Error al cargar auditoría de devoluciones', 'error');
    } finally {
      setDevLoading(false);
    }
  }, [showToast]);

  // Cargar métricas globales al montar y al cambiar pestañas
  useEffect(() => {
    loadMetricas();
  }, [loadMetricas]);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => loadVentas(ventasPage, ventasSearch), 300);
    return () => clearTimeout(handler);
  }, [ventasPage, ventasSearch, loadVentas]);

  useEffect(() => {
    const handler = setTimeout(() => loadDevoluciones(devPage, devSearch), 300);
    return () => clearTimeout(handler);
  }, [devPage, devSearch, loadDevoluciones]);

  /* ─── Handlers ─── */

  const handleTabChange = (tab: 'ventas' | 'devoluciones') => {
    setActiveTab(tab);
    localStorage.setItem('reportes_active_tab', tab);
    setVentasSearch('');
    setDevSearch('');
  };

  const handlePrintTicket = (venta: VentaRow) => {
    try {
      const sumDevs = venta.total_reembolsado ?? ((venta.devoluciones || []).reduce((acc, d) => acc + Number(d.monto_reembolsado || 0), 0) / 100);
      const totalOrig = venta.total_original !== undefined ? Number(venta.total_original) : Number(venta.total);
      const totalNetoFinal = venta.total_neto !== undefined ? Number(venta.total_neto) : Math.max(0, totalOrig - sumDevs);
      const esDevolucion = sumDevs > 0;

      const items: TicketItem[] = (venta.detalles || []).map((d) => {
        const cantDev = (d.devoluciones || []).reduce((acc, dev) => acc + dev.cantidad_devuelta, 0);
        const uPrice = Number(d.precio_unitario);
        const mDev = (d.devoluciones || []).reduce((acc, dev) => acc + (Number(dev.monto_reembolsado || 0) / 100), 0);

        return {
          id: d.id,
          nombre: d.producto?.nombre || 'Membresía / Servicio',
          precio: uPrice,
          cantidad: d.cantidad,
          cantidadOriginal: d.cantidad,
          cantidadDevuelta: cantDev,
          montoDevuelto: mDev > 0 ? mDev : cantDev * uPrice,
          categoria: d.producto?.tipo || '',
        };
      });

      const metodoDesembolso = (venta.devoluciones || [])[0]?.metodo_pago?.nombre;

      const doc = generateTicketPdf({
        venta: { id: venta.id },
        tipo: esDevolucion ? 'DEVOLUCION' : 'VENTA',
        ticketOrigenId: venta.id,
        cliente: venta.cliente?.nombre || 'Consumidor Final',
        clienteObj: venta.cliente
          ? {
              id: venta.cliente.id,
              nombre: venta.cliente.nombre,
              cedula: venta.cliente.cedula || undefined,
              telefono: venta.cliente.telefono || undefined,
            }
          : undefined,
        items,
        total: totalNetoFinal,
        totalOriginal: totalOrig,
        totalReembolsado: sumDevs,
        totalNeto: totalNetoFinal,
        desembolsoMetodo: metodoDesembolso,
        pagado: totalNetoFinal,
        vuelto: 0,
        metodo: venta.pagos?.[0]?.metodo_pago?.nombre || 'Efectivo / POS',
        fecha: new Date(venta.fecha_creacion).toLocaleDateString('es-EC', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }),
      });

      const filenameSuffix = esDevolucion ? '_DEVOLUCION' : '';
      doc.save(`Ticket_KAPAP_#${venta.id}${filenameSuffix}.pdf`);
      showToast(`Ticket #${venta.id} descargado en PDF`, 'success');
    } catch {
      showToast('Error al generar el PDF del ticket', 'error');
    }
  };

  const handlePrintThermal = (venta: VentaRow) => {
    try {
      const rawDate = new Date(venta.fecha_creacion);
      const isValidDate = !isNaN(rawDate.getTime());
      const fechaStr = isValidDate
        ? rawDate.toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' })
        : '11/09/2026';
      const horaStr = isValidDate
        ? rawDate.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
        : '13:33:22';

      const sumDevs = venta.total_reembolsado ?? ((venta.devoluciones || []).reduce((acc, d) => acc + Number(d.monto_reembolsado || 0), 0) / 100);
      const totalOrig = venta.total_original !== undefined ? Number(venta.total_original) : Number(venta.total);
      const totalNetoFinal = venta.total_neto !== undefined ? Number(venta.total_neto) : Math.max(0, totalOrig - sumDevs);
      const esDevolucion = sumDevs > 0;

      const items: TicketItem[] = (venta.detalles || []).map((d) => {
        const cantDev = (d.devoluciones || []).reduce((acc, dev) => acc + dev.cantidad_devuelta, 0);
        const uPrice = Number(d.precio_unitario);
        const mDev = (d.devoluciones || []).reduce((acc, dev) => acc + (Number(dev.monto_reembolsado || 0) / 100), 0);

        return {
          id: d.id,
          nombre: d.producto?.nombre || 'Membresía / Servicio',
          precio: uPrice,
          cantidad: d.cantidad,
          cantidadOriginal: d.cantidad,
          cantidadDevuelta: cantDev,
          montoDevuelto: mDev > 0 ? mDev : cantDev * uPrice,
          categoria: d.producto?.tipo || '',
        };
      });

      const metodoDesembolso = (venta.devoluciones || [])[0]?.metodo_pago?.nombre;

      const doc = generateTicketPdf({
        venta: { id: venta.id },
        tipo: esDevolucion ? 'DEVOLUCION' : 'VENTA',
        ticketOrigenId: venta.id,
        cliente: venta.cliente?.nombre || 'Consumidor Final',
        clienteObj: venta.cliente
          ? {
              id: venta.cliente.id,
              nombre: venta.cliente.nombre,
              cedula: venta.cliente.cedula || undefined,
              telefono: venta.cliente.telefono || undefined,
            }
          : undefined,
        items,
        total: totalNetoFinal,
        totalOriginal: totalOrig,
        totalReembolsado: sumDevs,
        totalNeto: totalNetoFinal,
        desembolsoMetodo: metodoDesembolso,
        pagado: totalNetoFinal,
        vuelto: 0,
        metodo: venta.pagos?.[0]?.metodo_pago?.nombre || 'TRANSFERENCIA BANCARIA',
        fecha: fechaStr,
        hora: horaStr,
        terminal: venta.caja?.id ? `POS-CAJA #0${venta.caja.id}` : 'POS-CAJA #01',
        cajero: venta.caja?.usuario?.username || 'ADMIN',
      });

      // Abrir vista previa para impresión térmica directa
      const blobUrl = doc.output('bloburl');
      const printWindow = window.open(blobUrl, '_blank');
      if (printWindow) {
        printWindow.focus();
      }
      showToast(`Generado formato de ticket térmico 80mm`, 'success');
    } catch {
      showToast('Error al procesar ticket térmico', 'error');
    }
  };

  const handleShareWhatsApp = (venta: VentaRow) => {
    try {
      // Descargar PDF para adjuntar
      handlePrintTicket(venta);

      // Si tiene teléfono, abrir WhatsApp con mensaje profesional
      if (venta.cliente?.telefono) {
        const rawPhone = String(venta.cliente.telefono).trim();
        let cleanPhone = rawPhone.replace(/\D/g, '');
        if (cleanPhone.startsWith('0')) {
          cleanPhone = '593' + cleanPhone.slice(1);
        } else if (!cleanPhone.startsWith('593')) {
          cleanPhone = '593' + cleanPhone;
        }

        const fechaStr = new Date(venta.fecha_creacion).toLocaleString('es-EC');
        const metodoStr = venta.pagos?.[0]?.metodo_pago?.nombre || 'Efectivo';
        const esParcial = venta.estado_devolucion === 'PARCIAL';
        const sumDevs = venta.total_reembolsado ?? ((venta.devoluciones || []).reduce((acc, d) => acc + Number(d.monto_reembolsado || 0), 0) / 100);
        const totalNetoFinal = esParcial ? (venta.total_neto ?? Math.max(0, Number(venta.total) - sumDevs)) : Number(venta.total);

        const msg =
          `*KAPAP POS & ACADEMY*\n` +
          `*Comprobante Oficial de Venta #${venta.id}${esParcial ? ' (ACTUALIZADA)' : ''}*\n` +
          `Fecha: ${fechaStr}\n\n` +
          `Cliente: ${venta.cliente.nombre}\n` +
          `Total Vigente: $${totalNetoFinal.toFixed(2)} (${metodoStr})\n` +
          (esParcial ? `_(Factura actualizada por devolución parcial de -$${sumDevs.toFixed(2)})_\n\n` : `\n`) +
          `*Te compartimos tu comprobante de pago oficial adjunto en formato PDF.*\n` +
          `_¡Gracias por tu confianza y por entrenar en KAPAP!_`;

        window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
      }
    } catch {
      showToast('Error al compartir comprobante', 'error');
    }
  };

  const handlePrintDevolucionTicket = (dev: DevolucionRow) => {
    try {
      const rawDate = new Date(dev.fecha_creacion || dev.created_at || new Date());
      const isValidDate = !isNaN(rawDate.getTime());
      const fechaStr = isValidDate
        ? rawDate.toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' })
        : '11/09/2026';
      const horaStr = isValidDate
        ? rawDate.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
        : '13:33:22';

      const parentVenta = dev.venta;
      let items: TicketItem[] = [];

      if (parentVenta?.detalles && parentVenta.detalles.length > 0) {
        items = parentVenta.detalles.map((d) => {
          const cantDev = (d.devoluciones || []).reduce((acc, x) => acc + x.cantidad_devuelta, 0);
          const uPrice = Number(d.precio_unitario || 0);
          const mDev = (d.devoluciones || []).reduce((acc, x) => acc + (Number(x.monto_reembolsado || 0) / 100), 0);
          return {
            id: d.id,
            nombre: d.producto?.nombre || 'Producto / Servicio',
            precio: uPrice,
            cantidad: d.cantidad,
            cantidadOriginal: d.cantidad,
            cantidadDevuelta: cantDev,
            montoDevuelto: mDev > 0 ? mDev : cantDev * uPrice,
            categoria: d.producto?.tipo || '',
          };
        });
      } else {
        const allDevs = (dev.items_devueltos && dev.items_devueltos.length > 0)
          ? dev.items_devueltos
          : (dev.venta?.devoluciones && dev.venta.devoluciones.length > 0)
          ? dev.venta.devoluciones
          : [dev];

        items = allDevs.map((d) => {
          const mTotal = Number(d.monto_reembolsado || 0) / 100;
          const cantDev = d.cantidad_devuelta || 1;
          const cantOrig = (d.detalle_venta as any)?.cantidad || cantDev;
          const uPrice = d.detalle_venta?.precio_unitario
            ? Number(d.detalle_venta.precio_unitario)
            : (mTotal / cantDev);

          return {
            id: d.detalle_venta_id || d.id,
            nombre: d.detalle_venta?.producto?.nombre || 'Producto / Servicio',
            precio: uPrice,
            cantidad: cantOrig,
            cantidadOriginal: cantOrig,
            cantidadDevuelta: cantDev,
            montoDevuelto: mTotal,
          };
        });
      }

      const parentTotalOrig = parentVenta?.total_original !== undefined
        ? Number(parentVenta.total_original)
        : parentVenta?.total !== undefined
        ? Number(parentVenta.total)
        : items.reduce((acc, it) => acc + (it.cantidadOriginal || it.cantidad) * it.precio, 0);

      const sumTotalReembolsos = parentVenta?.total_reembolsado !== undefined
        ? Number(parentVenta.total_reembolsado)
        : (parentVenta?.devoluciones || [dev]).reduce((acc, d) => acc + (Number(d.monto_reembolsado || 0) / 100), 0);

      const parentTotalNeto = parentVenta?.total_neto !== undefined
        ? Number(parentVenta.total_neto)
        : Math.max(0, parentTotalOrig - sumTotalReembolsos);

      const metodoPagoOriginal = parentVenta?.pagos?.[0]?.metodo_pago?.nombre || 'EFECTIVO / CAJA';
      const metodoDesembolso = dev.metodo_pago?.nombre || 'EFECTIVO';

      const doc = generateTicketPdf({
        venta: { id: dev.id },
        tipo: 'DEVOLUCION',
        ticketOrigenId: dev.venta_id,
        cliente: dev.venta?.cliente?.nombre || 'Consumidor Final',
        clienteObj: dev.venta?.cliente
          ? {
              id: dev.venta.cliente.id,
              nombre: dev.venta.cliente.nombre,
              cedula: dev.venta.cliente.cedula || undefined,
              telefono: dev.venta.cliente.telefono || undefined,
            }
          : undefined,
        items,
        total: parentTotalNeto,
        totalOriginal: parentTotalOrig,
        totalReembolsado: sumTotalReembolsos,
        totalNeto: parentTotalNeto,
        desembolsoMetodo: metodoDesembolso,
        metodo: metodoPagoOriginal,
        fecha: fechaStr,
        hora: horaStr,
        terminal: dev.venta?.caja?.id ? `POS-CAJA #0${dev.venta.caja.id}` : 'POS-CAJA #01',
        cajero: dev.venta?.caja?.usuario?.username || 'ADMIN',
        estadoProducto: dev.estado_producto,
        motivo: dev.motivo,
      });

      doc.save(`Comprobante_Devolucion_Ticket_#${dev.venta_id}.pdf`);
      showToast(`Comprobante de Devolución descargado en PDF`, 'success');
    } catch {
      showToast('Error al generar el PDF de devolución', 'error');
    }
  };

  const handlePrintDevolucionThermal = (dev: DevolucionRow) => {
    try {
      const rawDate = new Date(dev.fecha_creacion || dev.created_at || new Date());
      const isValidDate = !isNaN(rawDate.getTime());
      const fechaStr = isValidDate
        ? rawDate.toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' })
        : '11/09/2026';
      const horaStr = isValidDate
        ? rawDate.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
        : '13:33:22';

      const parentVenta = dev.venta;
      let items: TicketItem[] = [];

      if (parentVenta?.detalles && parentVenta.detalles.length > 0) {
        items = parentVenta.detalles.map((d) => {
          const cantDev = (d.devoluciones || []).reduce((acc, x) => acc + x.cantidad_devuelta, 0);
          const uPrice = Number(d.precio_unitario || 0);
          const mDev = (d.devoluciones || []).reduce((acc, x) => acc + (Number(x.monto_reembolsado || 0) / 100), 0);
          return {
            id: d.id,
            nombre: d.producto?.nombre || 'Producto / Servicio',
            precio: uPrice,
            cantidad: d.cantidad,
            cantidadOriginal: d.cantidad,
            cantidadDevuelta: cantDev,
            montoDevuelto: mDev > 0 ? mDev : cantDev * uPrice,
            categoria: d.producto?.tipo || '',
          };
        });
      } else {
        const allDevs = (dev.items_devueltos && dev.items_devueltos.length > 0)
          ? dev.items_devueltos
          : (dev.venta?.devoluciones && dev.venta.devoluciones.length > 0)
          ? dev.venta.devoluciones
          : [dev];

        items = allDevs.map((d) => {
          const mTotal = Number(d.monto_reembolsado || 0) / 100;
          const cantDev = d.cantidad_devuelta || 1;
          const cantOrig = (d.detalle_venta as any)?.cantidad || cantDev;
          const uPrice = d.detalle_venta?.precio_unitario
            ? Number(d.detalle_venta.precio_unitario)
            : (mTotal / cantDev);

          return {
            id: d.detalle_venta_id || d.id,
            nombre: d.detalle_venta?.producto?.nombre || 'Producto / Servicio',
            precio: uPrice,
            cantidad: cantOrig,
            cantidadOriginal: cantOrig,
            cantidadDevuelta: cantDev,
            montoDevuelto: mTotal,
          };
        });
      }

      const parentTotalOrig = parentVenta?.total_original !== undefined
        ? Number(parentVenta.total_original)
        : parentVenta?.total !== undefined
        ? Number(parentVenta.total)
        : items.reduce((acc, it) => acc + (it.cantidadOriginal || it.cantidad) * it.precio, 0);

      const sumTotalReembolsos = parentVenta?.total_reembolsado !== undefined
        ? Number(parentVenta.total_reembolsado)
        : (parentVenta?.devoluciones || [dev]).reduce((acc, d) => acc + (Number(d.monto_reembolsado || 0) / 100), 0);

      const parentTotalNeto = parentVenta?.total_neto !== undefined
        ? Number(parentVenta.total_neto)
        : Math.max(0, parentTotalOrig - sumTotalReembolsos);

      const metodoPagoOriginal = parentVenta?.pagos?.[0]?.metodo_pago?.nombre || 'EFECTIVO / CAJA';
      const metodoDesembolso = dev.metodo_pago?.nombre || 'EFECTIVO';

      const doc = generateTicketPdf({
        venta: { id: dev.id },
        tipo: 'DEVOLUCION',
        ticketOrigenId: dev.venta_id,
        cliente: dev.venta?.cliente?.nombre || 'Consumidor Final',
        clienteObj: dev.venta?.cliente
          ? {
              id: dev.venta.cliente.id,
              nombre: dev.venta.cliente.nombre,
              cedula: dev.venta.cliente.cedula || undefined,
              telefono: dev.venta.cliente.telefono || undefined,
            }
          : undefined,
        items,
        total: parentTotalNeto,
        totalOriginal: parentTotalOrig,
        totalReembolsado: sumTotalReembolsos,
        totalNeto: parentTotalNeto,
        desembolsoMetodo: metodoDesembolso,
        metodo: metodoPagoOriginal,
        fecha: fechaStr,
        hora: horaStr,
        terminal: dev.venta?.caja?.id ? `POS-CAJA #0${dev.venta.caja.id}` : 'POS-CAJA #01',
        cajero: dev.venta?.caja?.usuario?.username || 'ADMIN',
        estadoProducto: dev.estado_producto,
        motivo: dev.motivo,
      });

      const blobUrl = doc.output('bloburl');
      const printWindow = window.open(blobUrl, '_blank');
      if (printWindow) {
        printWindow.focus();
      }
      showToast('Comprobante térmico de devolución generado', 'success');
    } catch {
      showToast('Error al imprimir ticket térmico de devolución', 'error');
    }
  };

  const handleShareDevolucionWhatsApp = (dev: DevolucionRow) => {
    try {
      handlePrintDevolucionTicket(dev);

      if (dev.venta?.cliente?.telefono) {
        const rawPhone = String(dev.venta.cliente.telefono).trim();
        let cleanPhone = rawPhone.replace(/\D/g, '');
        if (cleanPhone.startsWith('0')) {
          cleanPhone = '593' + cleanPhone.slice(1);
        } else if (!cleanPhone.startsWith('593')) {
          cleanPhone = '593' + cleanPhone;
        }

        const allDevs = (dev.venta?.devoluciones && dev.venta.devoluciones.length > 0)
          ? dev.venta.devoluciones
          : [dev];
        const totalMonto = allDevs.reduce((acc, d) => acc + (Number(d.monto_reembolsado || 0) / 100), 0).toFixed(2);

        const msg =
          `*KAPAP POS & ACADEMY*\n` +
          `*Auditoría y Comprobante de Reembolso*\n` +
          `Ticket Origen: #${dev.venta_id}\n` +
          `Cliente: ${dev.venta.cliente.nombre}\n` +
          `Monto Consolidado Reembolsado: -$${totalMonto} (${dev.metodo_pago?.nombre || 'Efectivo'})\n\n` +
          `*Se adjunta constancia de auditoría y descargo de devolución consolidada en PDF.*\n` +
          `_KAPAP - Disciplina • Honor • Resistencia_`;

        window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
      }
    } catch {
      showToast('Error al compartir comprobante de reembolso', 'error');
    }
  };

  const handleRefresh = () => {
    loadMetricas();
    if (activeTab === 'ventas') {
      setVentasPage(1);
      loadVentas(1, ventasSearch);
    } else {
      setDevPage(1);
      loadDevoluciones(1, devSearch);
    }
  };

  const formatDateTime = (dateStr?: string | null): string => {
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

  const isLoading = activeTab === 'ventas' ? ventasLoading : devLoading;

  /* ─── Render ─── */

  return (
    <div className="empleados-page">
      {/* Header con tarjetas de métricas estándar stat-pill */}
      <ReportesHeaderBar
        activeTab={activeTab}
        metricas={metricas}
        onRefresh={handleRefresh}
        isLoading={isLoading}
      />

      {/* Toolbar: buscador + pestañas tipo pastilla */}
      <div className="page-toolbar-glass">
        <div className="page-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="page-search-input"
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
        <div className="page-filter-pills">
          <button
            className={`filter-pill-btn ${activeTab === 'ventas' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleTabChange('ventas')}
          >
            <FileText size={16} />
            <span>Facturación</span>
          </button>
          <button
            className={`filter-pill-btn ${activeTab === 'devoluciones' ? 'filter-pill-btn--active' : ''}`}
            onClick={() => handleTabChange('devoluciones')}
          >
            <RotateCcw size={16} />
            <span>Devoluciones</span>
          </button>
        </div>
      </div>

      {/* Tab activo */}
      {activeTab === 'ventas' ? (
        <VentasTab
          ventas={ventas}
          paginationTotal={ventasTotal}
          ventasTotal={ventasTotal}
          ventasPage={ventasPage}
          setVentasPage={setVentasPage}
          isLoading={ventasLoading}
          itemsPerPage={ITEMS_PER_PAGE}
          onRowClick={async (row) => {
            if (!row.detalles || row.detalles.length === 0) {
              try {
                const res = await fetchApi<any>(`/ventas/${row.id}`);
                if (res && res.data) {
                  setSelectedVenta(res.data);
                  setShowDetailModal(true);
                  return;
                }
              } catch (e) {
                console.error('Error al cargar detalle completo de venta:', e);
              }
            }
            setSelectedVenta(row);
            setShowDetailModal(true);
          }}
          onPrintTicket={handlePrintTicket}
          formatDateTime={formatDateTime}
          renderEmptyState={() => (
            <EmptyState
              icon={<FileText size={40} />}
              title="No se encontraron ventas"
              description={
                ventasSearch
                  ? `No hay coincidencias para "${ventasSearch}".`
                  : 'Aún no se han emitido facturas ni tickets en el punto de venta.'
              }
            />
          )}
        />
      ) : (
        <DevolucionesTab
          devoluciones={devoluciones}
          devTotal={devTotal}
          devPage={devPage}
          setDevPage={setDevPage}
          isLoading={devLoading}
          itemsPerPage={ITEMS_PER_PAGE}
          onRowClick={(row) => { setSelectedDevolucion(row); setShowDevolucionModal(true); }}
          formatDateTime={formatDateTime}
          renderEmptyState={() => (
            <EmptyState
              icon={<RotateCcw size={40} />}
              title="No se encontraron devoluciones"
              description={
                devSearch
                  ? `No hay registros que coincidan con "${devSearch}".`
                  : 'No existen registros de reembolsos ni devoluciones en el sistema.'
              }
            />
          )}
        />
      )}

      {/* Modales de detalle */}
      <ReporteModals
        showDetailModal={showDetailModal}
        selectedVenta={selectedVenta}
        onCloseVenta={() => { setShowDetailModal(false); setSelectedVenta(null); }}
        onPrintTicket={handlePrintTicket}
        onPrintThermal={handlePrintThermal}
        onShareWhatsApp={handleShareWhatsApp}
        showDevolucionModal={showDevolucionModal}
        selectedDevolucion={selectedDevolucion}
        onCloseDevolucion={() => { setShowDevolucionModal(false); setSelectedDevolucion(null); }}
        onOpenReceiptVenta={async (venta) => {
          setSelectedDevolucion(null);
          setShowDevolucionModal(false);
          try {
            const res = await fetchApi<any>(`/ventas/${venta.id}`);
            if (res && res.data) {
              setSelectedVenta(res.data);
              setShowDetailModal(true);
              return;
            }
          } catch (e) {
            console.error('Error al obtener venta origen para comprobante:', e);
          }
          setSelectedVenta(venta);
          setShowDetailModal(true);
        }}
        formatDateTime={formatDateTime}
      />
    </div>
  );
};

export default Reportes;

