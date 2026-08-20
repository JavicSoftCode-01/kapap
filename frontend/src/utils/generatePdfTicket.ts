import { jsPDF } from 'jspdf';

interface TicketItem {
  id: number | string;
  nombre: string;
  precio: number;
  cantidad: number;
}

interface TicketData {
  venta: { id: number | string };
  cliente: string;
  items: TicketItem[];
  total: number;
  pagado: number;
  vuelto: number;
  metodo: string;
  fecha: string;
}

/**
 * Genera un PDF vectorial de alta resolución con el diseño exacto del comprobante POS
 */
export function generateTicketPdf(data: TicketData): jsPDF {
  // Calculamos la altura dinámica del ticket según la cantidad de items
  const baseHeight = 120;
  const itemsHeight = data.items.length * 7;
  const vueltoHeight = data.vuelto > 0 ? 8 : 0;
  const totalHeight = Math.max(130, baseHeight + itemsHeight + vueltoHeight);
  const ticketWidth = 80; // 80mm formato estándar de ticket POS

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

  let y = 10;

  // 1. Encabezado de Marca KAPAP
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 107, 0); // Naranja primario #FF6B00
  doc.text('KAPAP POS & ACADEMY', ticketWidth / 2, y, { align: 'center' });

  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184); // Gris claro #94A3B8
  doc.text('Sistema de Gestión de Artes Marciales', ticketWidth / 2, y, { align: 'center' });

  y += 4;
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139); // Gris tenue #64748B
  const numVenta = data.venta?.id ? `Venta #${data.venta.id}` : 'Venta #---';
  doc.text(`${numVenta}  ·  ${data.fecha}`, ticketWidth / 2, y, { align: 'center' });

  // Separador punteado
  y += 3.5;
  doc.setDrawColor(51, 65, 85);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(6, y, ticketWidth - 6, y);

  // 2. Información de Cliente y Pago
  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Cliente:', 7, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(248, 250, 252); // Blanco
  const clientName = data.cliente.length > 22 ? data.cliente.substring(0, 20) + '...' : data.cliente;
  doc.text(clientName, ticketWidth - 7, y, { align: 'right' });

  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('Método Pago:', 7, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(248, 250, 252);
  doc.text(data.metodo, ticketWidth - 7, y, { align: 'right' });

  // Separador punteado
  y += 3.5;
  doc.line(6, y, ticketWidth - 6, y);

  // 3. Detalle de Ítems / Productos
  y += 4.5;
  doc.setFontSize(7.5);
  for (const item of data.items) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(226, 232, 240);
    const itemLabel = `${item.cantidad}x ${item.nombre}`;
    const truncatedLabel = itemLabel.length > 26 ? itemLabel.substring(0, 24) + '...' : itemLabel;
    doc.text(truncatedLabel, 7, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(248, 250, 252);
    const itemTotal = `$${(item.precio * item.cantidad).toFixed(2)}`;
    doc.text(itemTotal, ticketWidth - 7, y, { align: 'right' });
    y += 5;
  }

  // Separador punteado
  y += 1;
  doc.line(6, y, ticketWidth - 6, y);

  // 4. Totales
  y += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 107, 0); // Naranja
  doc.text('TOTAL:', 7, y);
  doc.text(`$${data.total.toFixed(2)}`, ticketWidth - 7, y, { align: 'right' });

  if (data.vuelto > 0) {
    y += 5;
    doc.setFontSize(8);
    doc.setTextColor(16, 185, 129); // Verde esmeralda
    doc.text('VUELTO:', 7, y);
    doc.text(`$${data.vuelto.toFixed(2)}`, ticketWidth - 7, y, { align: 'right' });
  }

  // 5. Pie de página de cortesía
  y += 7;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6);
  doc.setTextColor(100, 116, 139);
  doc.text('¡Gracias por tu confianza y por entrenar en KAPAP!', ticketWidth / 2, y, { align: 'center' });

  return doc;
}
