import { jsPDF } from 'jspdf';

interface TicketItem {
  id: number | string;
  nombre: string;
  precio: number;
  cantidad: number;
}

interface ClienteObj {
  id?: number;
  nombre?: string;
  cedula?: string;
  telefono?: string;
}

interface TicketData {
  venta: { id: number | string };
  cliente: string;
  clienteObj?: ClienteObj | null;
  items: TicketItem[];
  total: number;
  pagado: number;
  vuelto: number;
  metodo: string;
  fecha: string;
}

/**
 * Genera un PDF vectorial de alta resolución con el diseño exacto y cabecera completa del POS
 */
export function generateTicketPdf(data: TicketData): jsPDF {
  const ticketWidth = 80; // 80mm ancho estándar POS
  const contentWidth = ticketWidth - 14; // Margen izquierdo y derecho de 7mm (66mm útiles)

  // 1. Instancia temporal para medir alturas exactas de textos multilínea
  const measureDoc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [ticketWidth, 300] });
  measureDoc.setFont('helvetica', 'bold');
  measureDoc.setFontSize(7.5);

  const clientLines = measureDoc.splitTextToSize(data.cliente || 'Consumidor Final', 46);
  const clientHeight = clientLines.length * 3.8;

  const hasCedula = Boolean(data.clienteObj?.cedula);
  const hasTelefono = Boolean(data.clienteObj?.telefono);

  let itemsCalculatedHeight = 0;
  measureDoc.setFont('helvetica', 'normal');
  measureDoc.setFontSize(7);

  const formattedItems = data.items.map((item) => {
    const itemLabel = `${item.cantidad}x ${item.nombre}`;
    const lines = measureDoc.splitTextToSize(itemLabel, 48);
    const itemHeight = Math.max(lines.length * 3.6, 4.5);
    itemsCalculatedHeight += itemHeight + 1.5;
    return { item, lines, itemHeight };
  });

  // 2. Altura Total Dinámica Calculada
  let estimatedHeight = 10; // Margen superior
  estimatedHeight += 16; // Branding KAPAP
  estimatedHeight += 4; // Separador
  estimatedHeight += clientHeight + 1; // Cliente
  if (hasCedula) estimatedHeight += 4.5;
  if (hasTelefono) estimatedHeight += 4.5;
  estimatedHeight += 4.5; // Método pago
  estimatedHeight += 4; // Separador
  estimatedHeight += itemsCalculatedHeight; // Items
  estimatedHeight += 4; // Separador
  estimatedHeight += 6; // TOTAL
  if (data.vuelto > 0) estimatedHeight += 5; // Vuelto
  estimatedHeight += 12; // Footer cortesía
  estimatedHeight += 4; // Margen inferior

  const totalHeight = Math.max(70, Math.ceil(estimatedHeight));

  // 3. Crear el documento jsPDF con la altura exacta
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [ticketWidth, totalHeight],
  });

  // Fondo oscuro del ticket (#0B1120)
  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, ticketWidth, totalHeight, 'F');

  // Borde punteado interior
  doc.setDrawColor(51, 65, 85);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.roundedRect(3, 3, ticketWidth - 6, totalHeight - 6, 2, 2, 'D');

  let y = 9;

  // --- 1. Encabezado de Marca KAPAP ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 107, 0); // #FF6B00
  doc.text('KAPAP POS & ACADEMY', ticketWidth / 2, y, { align: 'center' });

  y += 4.2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184); // #94A3B8
  doc.text('Sistema de Gestión de Artes Marciales', ticketWidth / 2, y, { align: 'center' });

  y += 3.8;
  doc.setFontSize(6);
  doc.setTextColor(100, 116, 139); // #64748B
  const numVenta = data.venta?.id ? `Venta #${data.venta.id}` : 'Venta #---';
  doc.text(`${numVenta}  ·  ${data.fecha}`, ticketWidth / 2, y, { align: 'center' });

  // Separador
  y += 3;
  doc.setDrawColor(51, 65, 85);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(6, y, ticketWidth - 6, y);

  // --- 2. CABECERA DE FACTURACIÓN (Datos Completos del Cliente) ---
  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('Cliente:', 7, y);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(248, 250, 252);
  doc.text(clientLines, ticketWidth - 7, y, { align: 'right' });
  y += clientHeight;

  if (hasCedula && data.clienteObj?.cedula) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text('Cédula / RUC:', 7, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(248, 250, 252);
    doc.text(data.clienteObj.cedula, ticketWidth - 7, y, { align: 'right' });
    y += 4.2;
  }

  if (hasTelefono && data.clienteObj?.telefono) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text('Teléfono:', 7, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(248, 250, 252);
    doc.text(data.clienteObj.telefono, ticketWidth - 7, y, { align: 'right' });
    y += 4.2;
  }

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('Método Pago:', 7, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(248, 250, 252);
  doc.text(data.metodo || 'Efectivo', ticketWidth - 7, y, { align: 'right' });

  // Separador
  y += 3.5;
  doc.line(6, y, ticketWidth - 6, y);

  // --- 3. DETALLE DE FACTURACIÓN (Ítems y Productos) ---
  y += 4;
  for (const { item, lines, itemHeight } of formattedItems) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(226, 232, 240);
    doc.text(lines, 7, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(248, 250, 252);
    const itemTotal = `$${(item.precio * item.cantidad).toFixed(2)}`;
    doc.text(itemTotal, ticketWidth - 7, y, { align: 'right' });

    y += itemHeight + 1.2;
  }

  // Separador
  y += 0.5;
  doc.line(6, y, ticketWidth - 6, y);

  // --- 4. TOTALES ---
  y += 4.8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 107, 0); // #FF6B00
  doc.text('TOTAL:', 7, y);
  doc.text(`$${data.total.toFixed(2)}`, ticketWidth - 7, y, { align: 'right' });

  if (data.vuelto > 0) {
    y += 4.5;
    doc.setFontSize(7.5);
    doc.setTextColor(16, 185, 129); // #10B981
    doc.text('VUELTO:', 7, y);
    doc.text(`$${data.vuelto.toFixed(2)}`, ticketWidth - 7, y, { align: 'right' });
  }

  // --- 5. Pie de Página ---
  y += 6.5;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(5.8);
  doc.setTextColor(100, 116, 139);
  doc.text('¡Gracias por tu confianza y por entrenar en KAPAP!', ticketWidth / 2, y, { align: 'center' });

  return doc;
}
