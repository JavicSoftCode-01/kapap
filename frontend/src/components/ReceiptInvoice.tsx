import React from 'react';
import { User, CreditCard, RotateCcw } from 'lucide-react';
import './styles/ReceiptInvoice.css';

export interface ReceiptItem {
  id?: number | string;
  cantidad: number;
  cantidadOriginal?: number;
  cantidadDevuelta?: number;
  cantidadRestante?: number;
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
  subtotal: number;
  iva?: number;
  total: number;
  // Campos para Factura Actualizada / Devolución Parcial
  esActualizada?: boolean;
  totalOriginal?: number;
  totalReembolsado?: number;
  // Específicos para devolución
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
    cliente,
    metodoPago,
    items,
    subtotal,
    iva = 0,
    total,
    esActualizada,
    totalOriginal,
    totalReembolsado,
    estadoProducto,
    motivoDevolucion,
  } = data;

  const isRefund = tipo === 'DEVOLUCION';

  const rawName = cliente.nombre ? cliente.nombre.trim() : '';
  const isConsumidorFinal =
    !rawName ||
    rawName.toLowerCase() === 'consumidor final' ||
    rawName.toLowerCase().includes('final') ||
    cliente.esMiembro === false;

  const displayName = isConsumidorFinal ? 'Consumidor Final' : rawName;
  const displayCedula = isConsumidorFinal || !cliente.cedula ? '##########' : cliente.cedula;
  const displayTelefono = isConsumidorFinal || !cliente.telefono ? '##########' : cliente.telefono;
  const displayMetodoPago = metodoPago || (isRefund ? 'Efectivo / Reembolso' : 'Efectivo / Caja');

  const clientInitial = isConsumidorFinal ? 'CF' : displayName.slice(0, 2).toUpperCase();

  return (
    <div className={`receipt-invoice-card ${isRefund ? 'receipt-invoice-card--refund' : ''}`}>
      {/* Banner de Factura Actualizada si aplica */}
      {!isRefund && esActualizada && (
        <div className="receipt-updated-banner">
          <div className="receipt-updated-badge">FACTURA ACTUALIZADA</div>
          <span className="receipt-updated-text">
            Devolución parcial procesada • Mostrando saldo e ítems remanentes vigentes
          </span>
        </div>
      )}

      {/* 1. Header de Marca Oficial */}
      <div className="receipt-header">
        <div className="receipt-logo-badge">
          {isRefund ? <RotateCcw size={24} /> : 'KP'}
        </div>
        <div className="receipt-brand-text">
          <h3 className="receipt-brand-title">KAPAP POS & ACADEMY</h3>
          <div className="receipt-brand-subtitle">
            <span>
              {isRefund
                ? 'AUDITORÍA DE REEMBOLSO'
                : esActualizada
                ? 'FACTURA ACTUALIZADA • VIGENTE'
                : 'COMBATIVES & ARTES MARCIALES'}
            </span>
            <span className="receipt-dot">•</span>
            <span className="receipt-muted">
              {isRefund ? 'GESTIÓN DE DEVOLUCIÓN' : 'GESTIÓN OFICIAL'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Grid de Metadatos */}
      <div className="receipt-meta-grid">
        <div className="receipt-meta-col">
          <span className="receipt-meta-label">Comprobante</span>
          <span className="receipt-meta-val receipt-meta-bold">
            {isRefund
              ? `Venta #${ticketOrigenId || id}`
              : `Venta #${id}`}
          </span>
        </div>
        <div className="receipt-meta-col">
          <span className="receipt-meta-label">Fecha</span>
          <span className="receipt-meta-val">{fecha}</span>
        </div>
        <div className="receipt-meta-col">
          <span className="receipt-meta-label">Hora</span>
          <span className="receipt-meta-val">{hora}</span>
        </div>
        <div className="receipt-meta-col">
          <span className="receipt-meta-label">Caja / Terminal</span>
          <span className="receipt-meta-val">{cajaTerminal}</span>
        </div>
      </div>

      {/* 3. Tarjeta de Datos del Alumno / Cliente */}
      <div className="receipt-client-card">
        <div className="receipt-client-card-header">
          <div className="receipt-client-header-title">
            <User size={14} />
            <span>Datos del Alumno / Cliente</span>
          </div>
          {!isRefund && (
            <span className="receipt-member-pill">
              {isConsumidorFinal ? 'Consumidor Final' : 'Miembro Activo'}
            </span>
          )}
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
            <span className="receipt-client-label">
              {isRefund ? 'Método Desembolso' : 'Forma Pago'}
            </span>
            <span className="receipt-client-value payment-highlight">
              <CreditCard size={13} />
              <span>{displayMetodoPago}</span>
            </span>
          </div>
        </div>
      </div>

      {/* 4. Tabla de Concepto / Detalle */}
      <div className="receipt-concept-section">
        <div className="receipt-concept-header">
          <span>{isRefund ? 'Ítem Devuelto / Reembolsado' : 'Concepto / Detalle'}</span>
          <span>Total</span>
        </div>

        <div className="receipt-items-list">
          {items.map((item, idx) => (
            <div
              key={item.id ?? idx}
              className={`receipt-item-row ${item.esMembresia ? 'receipt-item-row--accent' : ''}`}
            >
              <div className="receipt-item-left">
                <span className="receipt-qty-badge">{item.cantidad}x</span>
                <div className="receipt-item-details">
                  <div className="receipt-item-title-row">
                    <span className="receipt-item-title">{item.nombre}</span>
                    {item.esMembresia && (
                      <span className="receipt-service-tag">Membresía</span>
                    )}
                    {item.cantidadDevuelta !== undefined && item.cantidadDevuelta > 0 && (
                      <span className="receipt-refund-tag">
                        {isRefund
                          ? `${item.cantidadDevuelta} devueltos`
                          : `-${item.cantidadDevuelta} devuelto(s)`}
                      </span>
                    )}
                  </div>
                  <span className="receipt-item-subtitle">
                    {item.categoria ? `${item.categoria} • ` : ''}Precio unitario: ${item.precioUnitario.toFixed(2)} c/u
                  </span>
                  {/* Desglose explicativo de auditoría */}
                  {isRefund && item.cantidadOriginal !== undefined && (
                    <div className="receipt-audit-breakdown">
                      <span>Original: <strong>{item.cantidadOriginal} comprados</strong></span>
                      <span>•</span>
                      <span>Devueltos: <strong className="text-warning">{item.cantidadDevuelta || item.cantidad}</strong></span>
                      <span>•</span>
                      <span>Restantes: <strong className="text-success">{item.cantidadRestante ?? (item.cantidadOriginal - (item.cantidadDevuelta || item.cantidad))} activos</strong></span>
                    </div>
                  )}
                  {isRefund && item.motivo && (
                    <div className="receipt-item-motivo-tag">
                      <span className="receipt-item-motivo-label">Motivo:</span>
                      <span className="receipt-item-motivo-text">{item.motivo}</span>
                    </div>
                  )}
                  {!isRefund && item.cantidadOriginal !== undefined && item.cantidadDevuelta !== undefined && item.cantidadDevuelta > 0 && (
                    <div className="receipt-audit-breakdown">
                      <span>Comprados: <strong>{item.cantidadOriginal}</strong></span>
                      <span>•</span>
                      <span>Devueltos: <strong className="text-danger">-{item.cantidadDevuelta}</strong></span>
                      <span>•</span>
                      <span>Vigentes: <strong className="text-success">{item.cantidadRestante ?? item.cantidad}</strong></span>
                    </div>
                  )}
                </div>
              </div>
              <span className="receipt-item-price">
                {isRefund ? `-$${item.subtotal.toFixed(2)}` : `$${item.subtotal.toFixed(2)}`}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Resumen de justificación de devolución si aplica */}
      {isRefund && motivoDevolucion && (
        <div className="receipt-refund-reason-card">
          <span className="receipt-refund-reason-label">Justificación General de la Auditoría</span>
          <span className="receipt-refund-reason-val">
            {motivoDevolucion}
          </span>
        </div>
      )}

      {/* 5. Desglose de Subtotales y Total Cobrado / Reembolsado */}
      <div className="receipt-totals-section">
        {!isRefund && esActualizada && totalOriginal !== undefined && (
          <div className="receipt-subtotal-line">
            <span>Total original facturado</span>
            <span className="receipt-subtotal-val" style={{ textDecoration: 'line-through', opacity: 0.7 }}>
              ${Number(totalOriginal).toFixed(2)}
            </span>
          </div>
        )}

        {!isRefund && esActualizada && totalReembolsado !== undefined && totalReembolsado > 0 && (
          <div className="receipt-subtotal-line" style={{ color: '#f59e0b' }}>
            <span>Reembolso por devolución parcial</span>
            <span className="receipt-subtotal-val">-${Number(totalReembolsado).toFixed(2)}</span>
          </div>
        )}

        <div className="receipt-subtotal-line">
          <span>{isRefund ? 'Subtotal a reembolsar' : 'Subtotal actualizado'}</span>
          <span className="receipt-subtotal-val">${subtotal.toFixed(2)}</span>
        </div>
        <div className="receipt-subtotal-line">
          <span>IVA (0% / Tarifa preferencial deporte)</span>
          <span className="receipt-subtotal-val">${iva.toFixed(2)}</span>
        </div>

        <div className="receipt-grand-total-card">
          <div className="receipt-grand-total-info">
            <span className="receipt-grand-total-label">
              {isRefund
                ? 'TOTAL REEMBOLSADO'
                : esActualizada
                ? 'TOTAL NETO ACTUALIZADO'
                : 'TOTAL COBRADO'}
            </span>
            <span className="receipt-grand-total-sub">
              {isRefund
                ? 'Desembolso procesado con éxito'
                : esActualizada
                ? 'Saldo final vigente de la factura'
                : 'Pago recibido conforme'}
            </span>
          </div>
          <span className="receipt-grand-total-amount">
            {isRefund ? `-$${total.toFixed(2)}` : `$${total.toFixed(2)}`}
          </span>
        </div>
      </div>

      {/* 6. Pie de Página y Sello de Seguridad */}
      <div className="receipt-footer-legend">
        <span className="receipt-thanks-quote">
          {isRefund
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
        {isRefund
          ? '• • • DOCUMENTO DE AUDITORÍA • COMPROBANTE DE REEMBOLSO • • •'
          : '• • • DOCUMENTO NO NEGOCIABLE • COMPROBANTE DE PAGO • • •'}
      </div>
    </div>
  );
};
