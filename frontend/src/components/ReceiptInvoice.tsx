import React from 'react';
import { User, CreditCard, RotateCcw } from 'lucide-react';
import '../styles/components/ReceiptInvoice.css';

export interface ReceiptItem {
  id?: number | string;
  cantidad: number;
  cantidadOriginal?: number;
  cantidadDevuelta?: number;
  cantidadRestante?: number;
  montoDevuelto?: number;
  nombre: string;
  categoria?: string;
  esMembresia?: boolean;
  precioUnitario: number;
  subtotal: number;
  motivo?: string;
}

export interface ReceiptData {
  id: number | string;
  tipo?: 'VENTA' | 'DEVOLUCION';
  ticketOrigenId?: number | string;
  fecha: string;
  hora: string;
  cajaTerminal?: string;
  cajero?: string;
  cliente: {
    nombre: string;
    cedula?: string | null;
    telefono?: string | null;
    esMiembro?: boolean;
  };
  metodoPago: string;
  items: ReceiptItem[];
  subtotal?: number;
  iva?: number;
  total?: number;
  // Campos para Visor Consolidado / Devolución
  totalOriginal?: number;
  totalReembolsado?: number;
  totalNeto?: number;
  desembolsoMetodo?: string;
  esActualizada?: boolean;
  // Específicos para auditoría
  estadoProducto?: 'BUENO' | 'DANADO' | string;
  motivoDevolucion?: string;
}

interface ReceiptInvoiceProps {
  data: ReceiptData;
}

export const ReceiptInvoice: React.FC<ReceiptInvoiceProps> = ({ data }) => {
  const {
    id,
    tipo = 'VENTA',
    ticketOrigenId,
    fecha,
    hora,
    cajaTerminal = 'POS-CAJA #01',
    cajero = 'Caja Principal',
    cliente,
    metodoPago,
    items,
    iva = 0,
    desembolsoMetodo,
    motivoDevolucion,
  } = data;

  // Fase 1: Cálculo Interno
  // total_original: Venta total inicial
  const calcTotalOriginal = (data.totalOriginal !== undefined && !isNaN(Number(data.totalOriginal)) && Number(data.totalOriginal) > 0)
    ? Number(data.totalOriginal)
    : items.length > 0
    ? items.reduce((acc, it) => {
        const cant = it.cantidadOriginal !== undefined ? it.cantidadOriginal : it.cantidad;
        return acc + cant * Number(it.precioUnitario || 0);
      }, 0)
    : Number(data.subtotal || data.total || 0);

  // total_reembolsado: Suma de las devoluciones asociadas
  const calcTotalReembolsado = (data.totalReembolsado !== undefined && !isNaN(Number(data.totalReembolsado)))
    ? Number(data.totalReembolsado)
    : items.reduce((acc, it) => {
        if (it.montoDevuelto !== undefined) return acc + Number(it.montoDevuelto);
        if (it.cantidadDevuelta && it.cantidadDevuelta > 0) {
          return acc + it.cantidadDevuelta * Number(it.precioUnitario || 0);
        }
        return acc;
      }, 0);

  // total_neto: total_original - total_reembolsado
  const total_original = Number(calcTotalOriginal.toFixed(2));
  const total_reembolsado = Number(calcTotalReembolsado.toFixed(2));
  const total_neto = Number(
    (data.totalNeto !== undefined && !isNaN(Number(data.totalNeto))
      ? Number(data.totalNeto)
      : Math.max(0, total_original - total_reembolsado)
    ).toFixed(2)
  );

  // Determinar si aplica el modo comprobante de devolución
  const isDevolucionMode = total_reembolsado > 0 || tipo === 'DEVOLUCION';
  const originTicketId = ticketOrigenId || id;

  const rawName = cliente.nombre ? cliente.nombre.trim() : '';
  const isConsumidorFinal =
    !rawName ||
    rawName.toLowerCase() === 'consumidor final' ||
    rawName.toLowerCase().includes('final') ||
    cliente.esMiembro === false;

  const displayName = isConsumidorFinal ? 'Consumidor Final' : rawName;
  const displayCedula = isConsumidorFinal || !cliente.cedula ? '##########' : cliente.cedula;
  const displayTelefono = isConsumidorFinal || !cliente.telefono ? '##########' : cliente.telefono;
  const displayMetodoPago = metodoPago || 'Efectivo / Caja';
  const displayDesembolso = desembolsoMetodo || 'Efectivo / Caja';

  const clientInitial = isConsumidorFinal ? 'CF' : displayName.slice(0, 2).toUpperCase();

  return (
    <div className={`receipt-invoice-card ${isDevolucionMode ? 'receipt-invoice-card--refund' : ''}`}>
      {/* Fase 2: Renderizado Condicional de la Cabecera */}
      <div className="receipt-header">
        <div className="receipt-logo-badge">
          {isDevolucionMode ? <RotateCcw size={24} /> : 'KP'}
        </div>
        <div className="receipt-brand-text">
          <h3 className="receipt-brand-title">
            {isDevolucionMode ? 'COMPROBANTE DE DEVOLUCIÓN' : 'KAPAP POS & ACADEMY'}
          </h3>
          <div className="receipt-brand-subtitle">
            <span>
              {isDevolucionMode
                ? 'ESTADO NETO POST-REEMBOLSO'
                : 'COMBATIVES & ARTES MARCIALES'}
            </span>
            <span className="receipt-dot">•</span>
            <span className="receipt-muted">
              {isDevolucionMode ? 'DOCUMENTO DE AUDITORÍA' : 'GESTIÓN OFICIAL'}
            </span>
          </div>
        </div>
      </div>

      {/* Grid de Metadatos con Subtítulo Doc. Origen */}
      <div className="receipt-meta-grid">
        <div className="receipt-meta-col">
          <span className="receipt-meta-label">
            {isDevolucionMode ? 'Doc. Referencia' : 'Comprobante'}
          </span>
          <span className="receipt-meta-val receipt-meta-bold">
            {isDevolucionMode ? `Ticket #${originTicketId}` : `Venta #${id}`}
          </span>
          {isDevolucionMode && (
            <span className="receipt-doc-origen-sub">Doc. Origen: Ticket #{originTicketId}</span>
          )}
        </div>
        <div className="receipt-meta-col">
          <span className="receipt-meta-label">Fecha</span>
          <span className="receipt-meta-val">{fecha}</span>
          {isDevolucionMode && (
            <span className="receipt-doc-origen-sub">Origen: Ticket #{originTicketId}</span>
          )}
        </div>
        <div className="receipt-meta-col">
          <span className="receipt-meta-label">Hora</span>
          <span className="receipt-meta-val">{hora}</span>
        </div>
        <div className="receipt-meta-col">
          <span className="receipt-meta-label">Terminal</span>
          <span className="receipt-meta-val">{cajaTerminal}</span>
        </div>
        <div className="receipt-meta-col">
          <span className="receipt-meta-label">Cajero</span>
          <span className="receipt-meta-val">{cajero || 'Caja Principal'}</span>
        </div>
      </div>

      {/* Tarjeta de Datos del Alumno / Cliente */}
      <div className="receipt-client-card">
        <div className="receipt-client-card-header">
          <div className="receipt-client-header-title">
            <User size={14} />
            <span>Datos del Alumno / Cliente</span>
          </div>
          <span className="receipt-member-pill">
            {isConsumidorFinal ? 'Consumidor Final' : 'Miembro Activo'}
          </span>
        </div>

        <div className="receipt-client-grid">
          <div className="receipt-client-avatar">{clientInitial}</div>

          <div className="receipt-client-info-block">
            <span className="receipt-client-label">Cliente</span>
            <span className="receipt-client-value" title={displayName}>
              {displayName}
            </span>
          </div>

          <div className="receipt-client-info-block">
            <span className="receipt-client-label">Cédula / RUC</span>
            <span className="receipt-client-value">
              {displayCedula}
            </span>
          </div>

          <div className="receipt-client-info-block">
            <span className="receipt-client-label">Teléfono</span>
            <span className="receipt-client-value">
              {displayTelefono}
            </span>
          </div>

          <div className="receipt-client-info-block">
            <span className="receipt-client-label">Forma Pago Original</span>
            <span className="receipt-client-value payment-highlight">
              <CreditCard size={13} />
              <span>{displayMetodoPago}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Fase 3: Desglose de Ítems (Visual) */}
      <div className="receipt-concept-section">
        <div className="receipt-concept-header">
          <span>Concepto / Detalle</span>
          <span>Total</span>
        </div>

        <div className="receipt-items-list">
          {items.map((item, idx) => {
            const cantOriginal = item.cantidadOriginal !== undefined ? item.cantidadOriginal : item.cantidad;
            const cantDevuelta = item.cantidadDevuelta || 0;
            const esTotalmenteDevuelto = cantDevuelta > 0 && cantDevuelta >= cantOriginal;
            const montoDevuelto = item.montoDevuelto !== undefined
              ? item.montoDevuelto
              : cantDevuelta * item.precioUnitario;

            const originalSubtotal = cantOriginal * item.precioUnitario;

            return (
              <div key={item.id ?? idx} className="receipt-item-group">
                {/* Fila del Ítem Original */}
                <div
                  className={`receipt-item-row ${item.esMembresia ? 'receipt-item-row--accent' : ''} ${
                    esTotalmenteDevuelto ? 'receipt-item-row--strikethrough' : ''
                  }`}
                >
                  <div className="receipt-item-left">
                    <span className="receipt-qty-badge">{cantOriginal}x</span>
                    <div className="receipt-item-details">
                      <div className="receipt-item-title-row">
                        <span
                          className={`receipt-item-title ${
                            esTotalmenteDevuelto ? 'receipt-item-title--strikethrough' : ''
                          }`}
                        >
                          {item.nombre}
                        </span>
                        {item.esMembresia && (
                          <span className="receipt-service-tag">Membresía</span>
                        )}
                      </div>
                      <span className="receipt-item-subtitle">
                        {item.categoria ? `${item.categoria} • ` : ''}Precio unitario: ${item.precioUnitario.toFixed(2)} c/u
                      </span>
                    </div>
                  </div>
                  <span
                    className={`receipt-item-price ${
                      esTotalmenteDevuelto ? 'receipt-item-price--strikethrough' : ''
                    }`}
                  >
                    ${originalSubtotal.toFixed(2)}
                  </span>
                </div>

                {/* Inyección de Fila Adicional si hubo devolución */}
                {cantDevuelta > 0 && (
                  <div className="receipt-item-returned-line">
                    <div className="receipt-returned-label-wrap">
                      <span className="receipt-returned-tag">[DEVUELTO]</span>
                      <span className="receipt-returned-name">
                        {cantDevuelta}x {item.nombre}
                      </span>
                      {item.motivo && (
                        <span className="receipt-returned-motivo">({item.motivo})</span>
                      )}
                    </div>
                    <span className="receipt-returned-amount">
                      -${montoDevuelto.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Resumen de justificación de auditoría si aplica */}
      {motivoDevolucion && (
        <div className="receipt-refund-reason-card">
          <span className="receipt-refund-reason-label">Motivo de Devolución / Reembolso</span>
          <span className="receipt-refund-reason-val">
            {motivoDevolucion}
          </span>
        </div>
      )}

      {/* Fase 4: Pie de Página y Totales */}
      <div className="receipt-totals-section">
        <div className="receipt-subtotal-line">
          <span>Total Original</span>
          <span className="receipt-subtotal-val">${total_original.toFixed(2)}</span>
        </div>

        {total_reembolsado > 0 && (
          <div className="receipt-subtotal-line receipt-subtotal-line--refund">
            <span>Reembolsado</span>
            <span className="receipt-subtotal-val receipt-subtotal-val--refund">
              -${total_reembolsado.toFixed(2)}
            </span>
          </div>
        )}

        {iva > 0 && (
          <div className="receipt-subtotal-line">
            <span>IVA</span>
            <span className="receipt-subtotal-val">${iva.toFixed(2)}</span>
          </div>
        )}

        <div className="receipt-grand-total-card">
          <div className="receipt-grand-total-info">
            <span className="receipt-grand-total-label">
              {isDevolucionMode ? 'TOTAL NETO' : 'TOTAL COBRADO'}
            </span>
            <span className="receipt-grand-total-sub">
              {isDevolucionMode
                ? 'Saldo final real tras desembolso'
                : 'Pago recibido conforme'}
            </span>
          </div>
          <span className="receipt-grand-total-amount">
            ${total_neto.toFixed(2)}
          </span>
        </div>

        {/* Desglose de Pago y Desembolso */}
        <div className="receipt-payment-summary-block">
          <div className="receipt-payment-row">
            <span className="receipt-payment-label">Método de Pago Original:</span>
            <span className="receipt-payment-value">{displayMetodoPago}</span>
          </div>
          {isDevolucionMode && (
            <div className="receipt-payment-row receipt-payment-row--refund">
              <span className="receipt-payment-label">Desembolso vía:</span>
              <span className="receipt-payment-value receipt-payment-value--refund">
                {displayDesembolso}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Pie de Página y Sello de Seguridad */}
      <div className="receipt-footer-legend">
        <span className="receipt-thanks-quote">
          {isDevolucionMode
            ? '“Comprobante Oficial de Auditoría y Devolución KAPAP”'
            : '“¡Gracias por tu confianza y por entrenar en KAPAP!”'}
        </span>
        <span className="receipt-values-motto">
          Disciplina • Honor • Resistencia
        </span>
        <div className="receipt-support-contact">
          <span>Soporte: info@kapap-academy.com</span>
          <span>•</span>
          <span>Tel: +593 93 979 7544</span>
        </div>
      </div>

      <div className="receipt-coupon-border">
        {isDevolucionMode
          ? '• • • DOCUMENTO DE AUDITORÍA • ESTADO NETO CONSOLIDADO • • •'
          : '• • • DOCUMENTO NO NEGOCIABLE • COMPROBANTE DE PAGO • • •'}
      </div>
    </div>
  );
};

