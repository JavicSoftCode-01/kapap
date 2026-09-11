import React from 'react';
import {
  ShoppingBag,
  RotateCcw,
  Calendar,
  User,
  CreditCard,
  DollarSign,
  Printer,
} from 'lucide-react';
import { DetailModal } from '../../../components/DetailModal';
import { Button } from '../../../components/Button';
import type { VentaRow, DevolucionRow } from '../../../pages/Reportes';

interface ReporteModalsProps {
  // Modal Venta
  showDetailModal: boolean;
  selectedVenta: VentaRow | null;
  onCloseVenta: () => void;
  onPrintTicket: (venta: VentaRow) => void;

  // Modal Devolución
  showDevolucionModal: boolean;
  selectedDevolucion: DevolucionRow | null;
  onCloseDevolucion: () => void;

  formatDateTime: (dateStr?: string | null) => string;
}

export const ReporteModals: React.FC<ReporteModalsProps> = ({
  showDetailModal,
  selectedVenta,
  onCloseVenta,
  onPrintTicket,
  showDevolucionModal,
  selectedDevolucion,
  onCloseDevolucion,
  formatDateTime,
}) => {
  return (
    <>
      {/* Modal Detalle Venta / Factura */}
      {showDetailModal && selectedVenta && (
        <DetailModal
          isOpen={showDetailModal}
          onClose={onCloseVenta}
          title={`Detalle de Historial de Facturación (Ventas POS)`}
          icon={<ShoppingBag size={20} />}
          avatarIcon={<ShoppingBag size={24} />}
          heroTitle={`TICKET DE VENTA #${selectedVenta.id}`}
          heroSubtitle={`Cajero responsable: ${selectedVenta.caja?.usuario?.username || 'Caja Principal'}`}
          statusBadge={
            <span className="detail-status-pill detail-status-pill--active">
              Cobrado
            </span>
          }
          fields={[
            {
              label: 'Fecha y Hora',
              value: formatDateTime(selectedVenta.fecha_creacion),
              icon: <Calendar size={16} />,
            },
            {
              label: 'Cliente',
              value: selectedVenta.cliente?.nombre || 'Consumidor Final',
              icon: <User size={16} />,
            },
            {
              label: 'Método de Pago',
              value: selectedVenta.pagos?.[0]?.metodo_pago?.nombre || 'Efectivo / Caja',
              icon: <CreditCard size={16} />,
            },
            {
              label: 'Total Facturado',
              value: `$${Number(selectedVenta.total).toFixed(2)}`,
              icon: <DollarSign size={16} />,
              highlight: 'price',
            },
          ]}
          extraContent={
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginTop: '0.5rem' }}>
              <span className="detail-card-label">
                <ShoppingBag size={16} />
                <span>Ítems y Productos Facturados</span>
              </span>
              <div className="modal-items-list">
                {selectedVenta.detalles?.map((det) => (
                  <div key={det.id} className="modal-item-row">
                    <div>
                      <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                        {det.cantidad}x {det.producto?.nombre || 'Servicio / Membresía'}
                      </span>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        Precio unitario: ${Number(det.precio_unitario).toFixed(2)}
                      </div>
                    </div>
                    <span style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
                      ${Number(det.subtotal).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 1rem',
                background: 'rgba(255, 107, 0, 0.08)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid rgba(255, 107, 0, 0.2)',
              }}>
                <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>TOTAL COBRADO</span>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-primary)' }}>
                  ${Number(selectedVenta.total).toFixed(2)}
                </span>
              </div>
            </div>
          }
          footerActions={
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', width: '100%' }}>
              <Button variant="secondary" onClick={onCloseVenta}>
                Cerrar
              </Button>
              <Button
                variant="primary"
                icon={<Printer size={16} />}
                onClick={() => onPrintTicket(selectedVenta)}
              >
                Reimprimir Ticket PDF
              </Button>
            </div>
          }
        />
      )}

      {/* Modal Detalle Devolución */}
      {showDevolucionModal && selectedDevolucion && (
        <DetailModal
          isOpen={showDevolucionModal}
          onClose={onCloseDevolucion}
          title={`Detalle de Auditoría de Reembolso y Devoluciones`}
          icon={<RotateCcw size={20} />}
          avatarIcon={<RotateCcw size={24} />}
          heroTitle={`AUDITORÍA DE REEMBOLSO #${selectedDevolucion.id}`}
          heroSubtitle={`Ticket Origen: #${selectedDevolucion.venta_id} • Cliente: ${selectedDevolucion.venta?.cliente?.nombre || 'Consumidor Final'}`}
          statusBadge={
            <span className={`detail-status-pill ${selectedDevolucion.estado_producto?.toUpperCase() === 'BUENO' ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
              {selectedDevolucion.estado_producto?.toUpperCase() === 'BUENO' ? 'Reingresado a Stock' : 'Mermado / Dañado'}
            </span>
          }
          fields={[
            {
              label: 'Fecha y Hora',
              value: formatDateTime(selectedDevolucion.fecha_creacion || selectedDevolucion.created_at),
              icon: <Calendar size={16} />,
            },
            {
              label: 'Método de Desembolso',
              value: selectedDevolucion.metodo_pago?.nombre || 'Efectivo / Caja',
              icon: <CreditCard size={16} />,
            },
            {
              label: 'Ítem Devuelto',
              value: `${selectedDevolucion.cantidad_devuelta}x ${selectedDevolucion.detalle_venta?.producto?.nombre || 'Producto / Servicio'}`,
              icon: <ShoppingBag size={16} />,
            },
            {
              label: 'Monto Reembolsado',
              value: `-$${(selectedDevolucion.monto_reembolsado / 100).toFixed(2)}`,
              icon: <DollarSign size={16} />,
              highlight: 'error',
            },
            {
              label: 'Motivo del Reembolso',
              value: selectedDevolucion.motivo || 'Sin motivo especificado',
              fullWidth: true,
            },
          ]}
          extraContent={
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.75rem 1rem',
              background: 'rgba(244, 63, 94, 0.08)',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid rgba(244, 63, 94, 0.2)',
              marginTop: '0.5rem',
            }}>
              <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                TOTAL DESEMBOLSADO
              </span>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#F43F5E' }}>
                ${(selectedDevolucion.monto_reembolsado / 100).toFixed(2)}
              </span>
            </div>
          }
        />
      )}
    </>
  );
};
