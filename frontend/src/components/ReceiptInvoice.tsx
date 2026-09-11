import React from 'react';
import { User, CreditCard } from 'lucide-react';
import './styles/ReceiptInvoice.css';

export interface ReceiptItem {
  id?: number | string;
  cantidad: number;
  nombre: string;
  categoria?: string;
  esMembresia?: boolean;
  precioUnitario: number;
  subtotal: number;
}

export interface ReceiptData {
  id: number | string;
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
}

interface ReceiptInvoiceProps {
  data: ReceiptData;
}

export const ReceiptInvoice: React.FC<ReceiptInvoiceProps> = ({ data }) => {
  const {
    id,
    fecha,
    hora,
    cajaTerminal = 'POS-CAJA #01',
    cliente,
    metodoPago,
    items,
    subtotal,
    iva = 0,
    total,
  } = data;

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

  const clientInitial = isConsumidorFinal ? 'CF' : displayName.slice(0, 2).toUpperCase();

  return (
    <div className="receipt-invoice-card">
      {/* 1. Header de Marca Oficial */}
      <div className="receipt-header">
        <div className="receipt-logo-badge">KP</div>
        <div className="receipt-brand-text">
          <h3 className="receipt-brand-title">KAPAP POS & ACADEMY</h3>
          <div className="receipt-brand-subtitle">
            <span>COMBATIVES & ARTES MARCIALES</span>
            <span className="receipt-dot">•</span>
            <span className="receipt-muted">GESTIÓN OFICIAL</span>
          </div>
        </div>
      </div>

      {/* 2. Metadatos Superiores (Comprobante, Fecha, Hora, Caja/Terminal) */}
      <div className="receipt-meta-grid">
        <div className="receipt-meta-col">
          <span className="receipt-meta-label">Comprobante</span>
          <span className="receipt-meta-val receipt-meta-bold">Venta #{id}</span>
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
            <span className="receipt-client-label">Forma Pago</span>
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
          <span>Concepto / Detalle</span>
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
                  </div>
                  <span className="receipt-item-subtitle">
                    {item.categoria ? `${item.categoria} • ` : ''}Precio unitario: ${item.precioUnitario.toFixed(2)} c/u
                  </span>
                </div>
              </div>
              <span className="receipt-item-price">${item.subtotal.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Desglose de Subtotales y Total Cobrado */}
      <div className="receipt-totals-section">
        <div className="receipt-subtotal-line">
          <span>Subtotal de productos / servicios</span>
          <span className="receipt-subtotal-val">${subtotal.toFixed(2)}</span>
        </div>
        <div className="receipt-subtotal-line">
          <span>IVA (0% / Tarifa preferencial deporte)</span>
          <span className="receipt-subtotal-val">${iva.toFixed(2)}</span>
        </div>

        <div className="receipt-grand-total-card">
          <div className="receipt-grand-total-info">
            <span className="receipt-grand-total-label">Total Cobrado</span>
            <span className="receipt-grand-total-sub">Pago recibido conforme</span>
          </div>
          <span className="receipt-grand-total-amount">${total.toFixed(2)}</span>
        </div>
      </div>

      {/* 6. Pie de Página y Sello de Seguridad */}
      <div className="receipt-footer-legend">
        <span className="receipt-thanks-quote">
          “¡Gracias por tu confianza y por entrenar en KAPAP!”
        </span>
        <span className="receipt-values-motto">
          Disciplina • Honor • Resistencia • Kapap Survival Combat
        </span>
        <div className="receipt-support-contact">
          <span>Soporte: info@kapap-academy.com</span>
          <span>•</span>
          <span>PBX: 0999999999</span>
        </div>
      </div>

      <div className="receipt-coupon-border">
        • • • DOCUMENTO NO NEGOCIABLE • COMPROBANTE DE PAGO • • •
      </div>
    </div>
  );
};
