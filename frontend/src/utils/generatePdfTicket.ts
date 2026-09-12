import { jsPDF } from 'jspdf';

export interface TicketItem {
  id: number | string;
  nombre: string;
  precio: number;
  cantidad: number;
  categoria?: string;
  esMembresia?: boolean;
}

export interface ClienteObj {
  id?: number;
  nombre?: string;
  cedula?: string;
  telefono?: string;
  esMiembro?: boolean;
}

export interface TicketData {
  venta: { id: number | string };
  tipo?: 'VENTA' | 'DEVOLUCION';
  ticketOrigenId?: number | string;
  cliente: string;
  clienteObj?: ClienteObj | null;
  items: TicketItem[];
  subtotal?: number;
  iva?: number;
  total: number;
  pagado?: number;
  vuelto?: number;
  metodo: string;
  fecha: string;
  hora?: string;
  terminal?: string;
  cajero?: string;
  estadoProducto?: string;
  motivo?: string;
}

/**
 * 1. Generador de Ticket Térmico Oficial (80mm)
 * Fondo blanco, tipografía courier monocromática de alta nitidez.
 */
export function generateThermal80mmPdf(data: TicketData): jsPDF {
  const ticketWidth = 80; // 80 mm estándar

  // Medición preliminar con fuente courier
  const measureDoc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [ticketWidth, 450] });
  measureDoc.setFont('courier', 'bold');
  measureDoc.setFontSize(8);

  // Lógica dinámica de Consumidor Final vs Cliente Registrado
  const rawClientName = (data.cliente || data.clienteObj?.nombre || '').trim();
  const isConsumidorFinal =
    !rawClientName ||
    rawClientName.toLowerCase() === 'consumidor final' ||
    rawClientName.toLowerCase().includes('final') ||
    data.clienteObj?.esMiembro === false;

  const clientName = isConsumidorFinal ? 'CONSUMIDOR FINAL' : rawClientName.toUpperCase();
  const clientCedula = isConsumidorFinal || !data.clienteObj?.cedula ? '##########' : data.clienteObj.cedula;
  const clientTelefono = isConsumidorFinal || !data.clienteObj?.telefono ? '##########' : data.clienteObj.telefono;

  const clientLines = measureDoc.splitTextToSize(clientName, 36);
  const clientHeight = clientLines.length * 3.4;

  const paymentMethod = (data.metodo || 'EFECTIVO / CAJA').toUpperCase();
  const payLines = measureDoc.splitTextToSize(paymentMethod, 36);
  const payHeight = payLines.length * 3.4;

  let itemsCalculatedHeight = 0;
  measureDoc.setFont('courier', 'normal');
  measureDoc.setFontSize(7.5);

  const formattedItems = data.items.map((item) => {
    const isService = item.esMembresia || item.nombre.toLowerCase().includes('plan') || item.nombre.toLowerCase().includes('boxeo');
    const itemTitle = item.nombre.toUpperCase();
    const titleLines = measureDoc.splitTextToSize(itemTitle, 46);
    const titleH = titleLines.length * 3.2;

    const subText = isService
      ? `Entrenamiento • P.Unit: $${item.precio.toFixed(2)} c/u`
      : `Equipamiento • P.Unit: $${item.precio.toFixed(2)} c/u`;
    const subLines = measureDoc.splitTextToSize(subText, 46);
    const subH = subLines.length * 2.8;

    const blockH = titleH + subH + 2;
    itemsCalculatedHeight += blockH;

    return { item, isService, titleLines, subLines, blockH };
  });

  // Cálculo de altura total dinámica
  let estimatedHeight = 8;
  estimatedHeight += 6;  // Header corte
  estimatedHeight += 12; // Box KAPAP ECUADOR
  estimatedHeight += 24; // International Kapap Association + Subtítulo combate + RUC/Tel + Ubicación
  estimatedHeight += 12; // Comprobante de pago interno
  estimatedHeight += 14; // Transacción / fecha / hora / caja / cajero
  estimatedHeight += 4;  // Separador
  estimatedHeight += 12 + clientHeight + payHeight; // Datos cliente
  estimatedHeight += 6;  // Header cant / descrip / total
  estimatedHeight += itemsCalculatedHeight; // Ítems
  estimatedHeight += 4;  // Separador
  estimatedHeight += 12; // Subtotal artículos / IVA
  estimatedHeight += 14; // Box TOTAL A PAGAR
  estimatedHeight += 16; // Gracias por tu confianza
  estimatedHeight += 12; // Conserve este ticket / Impreso
  estimatedHeight += 10; // Corte inferior decorativo

  const totalHeight = Math.max(160, Math.ceil(estimatedHeight));

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [ticketWidth, totalHeight],
  });

  // Fondo blanco puro para cabezal térmico
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, ticketWidth, totalHeight, 'F');

  // Marcador tenue superior "CORTE DE TICKET    80 MM"
  doc.setFont('courier', 'normal');
  doc.setFontSize(5.5);
  doc.setTextColor(160, 160, 160);
  doc.text('CORTE DE TICKET', 5, 4.5);
  doc.text('80 MM', ticketWidth - 5, 4.5, { align: 'right' });

  let y = 8;

  // --- Recuadro KAPAP ECUADOR ---
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.4);
  doc.rect(ticketWidth / 2 - 18, y, 36, 7.5, 'S');

  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text('KAPAP ECUADOR', ticketWidth / 2, y + 5.2, { align: 'center' });

  y += 12;
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.text('International Kapap Association', ticketWidth / 2, y, { align: 'center' });

  y += 3.8;
  doc.setFont('courier', 'normal');
  doc.setFontSize(5.8);
  doc.text('Sistema de Combate de Defensa Personal Militar Israelí', ticketWidth / 2, y, { align: 'center' });

  y += 3.4;
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.2);
  doc.text('RUC: 0923074199001 • Tel: +593 93 979 7544', ticketWidth / 2, y, { align: 'center' });

  y += 3.2;
  doc.setFontSize(5.8);
  doc.text('Ubicación: Ecuador - Guayas - Milagro - Barrio San Miguel', ticketWidth / 2, y, { align: 'center' });

  // Línea gruesa divisoria
  y += 3.5;
  doc.setLineWidth(0.35);
  doc.line(5, y, ticketWidth - 5, y);

  const isRefund = data.tipo === 'DEVOLUCION';

  // *** COMPROBANTE DE PAGO O DEVOLUCIÓN ***
  y += 4;
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.text(
    isRefund ? '*** COMPROBANTE DE REEMBOLSO ***' : '*** COMPROBANTE DE PAGO ***',
    ticketWidth / 2,
    y,
    { align: 'center' }
  );

  y += 3.2;
  doc.setFont('courier', 'bold');
  doc.setFontSize(6.5);
  doc.text(
    isRefund ? 'AUDITORÍA Y DEVOLUCIÓN DE PRODUCTO' : 'DOCUMENTO INTERNO NO FISCAL',
    ticketWidth / 2,
    y,
    { align: 'center' }
  );

  y += 2.5;
  doc.line(5, y, ticketWidth - 5, y);

  // --- TRANSACCIÓN / METADATOS ---
  y += 4;
  const numId = data.venta?.id ? `#${data.venta.id}` : '#---';
  const refundOriginVenta = data.ticketOrigenId ? `#${data.ticketOrigenId}` : numId;
  doc.setFont('courier', 'bold');
  doc.setFontSize(7);
  doc.text('TRANSACCIÓN:', 5, y);
  doc.text(isRefund ? `(REEMBOLSO) VENTA ${refundOriginVenta}` : `VENTA ${numId}`, ticketWidth - 5, y, { align: 'right' });

  y += 3.6;
  doc.setFont('courier', 'bold');
  doc.text('FECHA:', 5, y);
  doc.setFont('courier', 'normal');
  doc.text(data.fecha, 18, y);

  doc.setFont('courier', 'bold');
  doc.text('HORA:', 48, y);
  doc.setFont('courier', 'normal');
  doc.text(data.hora || '13:33:22', ticketWidth - 5, y, { align: 'right' });

  y += 3.6;
  doc.setFont('courier', 'bold');
  doc.text('TERMINAL:', 5, y);
  doc.setFont('courier', 'normal');
  doc.text(data.terminal || 'POS-CAJA #01', 23, y);

  doc.setFont('courier', 'bold');
  doc.text('CAJERO:', 48, y);
  doc.setFont('courier', 'normal');
  doc.text((data.cajero || 'ADMIN').toUpperCase(), ticketWidth - 5, y, { align: 'right' });

  if (isRefund && data.estadoProducto) {
    y += 3.6;
    doc.setFont('courier', 'bold');
    doc.text('ESTADO STOCK:', 5, y);
    doc.setFont('courier', 'normal');
    const estadoTxt = data.estadoProducto.toUpperCase() === 'BUENO' ? 'REINGRESADO A STOCK' : 'MERMADO / DAÑADO';
    doc.text(estadoTxt, ticketWidth - 5, y, { align: 'right' });
  }

  // Separador punteado
  y += 3.5;
  doc.setLineWidth(0.25);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(5, y, ticketWidth - 5, y);
  doc.setLineDashPattern([], 0);

  // --- DATOS DEL CLIENTE ---
  y += 4;
  doc.setFont('courier', 'bold');
  doc.setFontSize(7);
  doc.text('CLIENTE:', 5, y);
  doc.text(clientLines, ticketWidth - 5, y, { align: 'right' });
  y += clientHeight;

  doc.text('CÉDULA/RUC:', 5, y);
  doc.text(clientCedula, ticketWidth - 5, y, { align: 'right' });

  y += 3.6;
  doc.text('TELÉFONO:', 5, y);
  doc.text(clientTelefono, ticketWidth - 5, y, { align: 'right' });

  y += 3.6;
  doc.text('FORMA PAGO:', 5, y);
  doc.text(payLines, ticketWidth - 5, y, { align: 'right' });
  y += payHeight;

  // Línea continua
  doc.setLineWidth(0.35);
  doc.line(5, y, ticketWidth - 5, y);

  // --- CABECERA ARTÍCULOS ---
  y += 3.8;
  doc.setFont('courier', 'bold');
  doc.setFontSize(7);
  doc.text('CANT', 5, y);
  doc.text('DESCRIPCIÓN', 16, y);
  doc.text('TOTAL', ticketWidth - 5, y, { align: 'right' });

  y += 2;
  doc.line(5, y, ticketWidth - 5, y);

  // --- FILAS DE ARTÍCULOS ---
  y += 4.5;
  for (const { item, isService, titleLines, subLines, blockH } of formattedItems) {
    // Cantidad
    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.text(`${item.cantidad}x`, 5, y);

    // Título artículo
    doc.text(titleLines, 16, y);

    // Total línea
    const itemTotal = `$${(item.precio * item.cantidad).toFixed(2)}`;
    doc.text(itemTotal, ticketWidth - 5, y, { align: 'right' });

    // Subtítulo e IVA / Exento
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.5);
    const subY = y + titleLines.length * 3.2;
    doc.text(subLines, 16, subY);

    const taxLabel = isService ? 'EXENTO' : 'IVA 0%';
    doc.text(taxLabel, ticketWidth - 5, subY, { align: 'right' });

    // Línea tenue divisoria
    const lineY = y + blockH - 1;
    doc.setLineWidth(0.15);
    doc.setLineDashPattern([0.5, 0.5], 0);
    doc.line(5, lineY, ticketWidth - 5, lineY);
    doc.setLineDashPattern([], 0);

    y += blockH + 2;
  }

  // --- TOTALES Y RESUMEN ---
  doc.setLineWidth(0.35);
  doc.line(5, y, ticketWidth - 5, y);

  y += 4;
  const totalArticulos = data.items.reduce((acc, it) => acc + it.cantidad, 0);
  const totalVenta = Number(data.total || 0);

  doc.setFont('courier', 'bold');
  doc.setFontSize(7);
  doc.text(`SUBTOTAL ARTÍCULOS (${totalArticulos}):`, 5, y);
  doc.text(`$${totalVenta.toFixed(2)}`, ticketWidth - 5, y, { align: 'right' });

  y += 3.6;
  doc.text('IVA TOTAL (0%):', 5, y);
  doc.text('$0.00', ticketWidth - 5, y, { align: 'right' });

  // Separador punteado antes de TOTAL
  y += 3.2;
  doc.setLineWidth(0.3);
  doc.setLineDashPattern([1.2, 1.2], 0);
  doc.line(5, y, ticketWidth - 5, y);
  doc.setLineDashPattern([], 0);

  // Recuadro TOTAL A PAGAR O TOTAL REEMBOLSADO
  y += 2.5;
  doc.setLineWidth(0.4);
  doc.rect(5, y, ticketWidth - 10, 8.5, 'S');

  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.text(isRefund ? 'TOTAL REEMBOLSADO:' : 'TOTAL A PAGAR:', 7, y + 5.8);
  doc.setFontSize(10.5);
  const totalDisplay = isRefund ? `-$${totalVenta.toFixed(2)}` : `$${totalVenta.toFixed(2)}`;
  doc.text(totalDisplay, ticketWidth - 7, y + 5.8, { align: 'right' });

  // Separador fino punteado
  y += 12;
  doc.setLineWidth(0.25);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(5, y, ticketWidth - 5, y);
  doc.setLineDashPattern([], 0);

  // Pie de página de cortesía
  y += 4.5;
  doc.setFont('courier', 'bold');
  doc.setFontSize(6.8);
  doc.text('"¡Gracias por tu confianza y por entrenar en', ticketWidth / 2, y, { align: 'center' });
  y += 3.5;
  doc.text('KAPAP!"', ticketWidth / 2, y, { align: 'center' });

  y += 4;
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.2);
  doc.text('DISCIPLINA  •  HONOR  •  RESISTENCIA', ticketWidth / 2, y, { align: 'center' });

  y += 4;
  doc.setFontSize(5.5);
  doc.setTextColor(80, 80, 80);
  doc.text('Conserve este ticket como constancia de pago.', ticketWidth / 2, y, { align: 'center' });

  y += 3.2;
  const currentStamp = `${data.fecha} ${data.hora || '13:33:22'}`;
  doc.text(`Impreso: ${currentStamp} • Sistema KAPAP POS -JSC-`, ticketWidth / 2, y, { align: 'center' });

  // Dientes de sierra decorativos de corte térmico
  y += 5;
  doc.setDrawColor(120, 120, 120);
  doc.setLineWidth(0.25);
  const step = 3;
  for (let x = 6; x < ticketWidth - 6; x += step * 2) {
    doc.line(x, y, x + step, y + 2);
    doc.line(x + step, y + 2, x + step * 2, y);
  }

  return doc;
}

/**
 * 2. Generador de Ticket Estilizado Digital / PDF de Alta Definición
 */
export function generateTicketPdf(data: TicketData): jsPDF {
  return generateThermal80mmPdf(data);
}
