import React from 'react';
import {
  Printer,
  X,
  FileText,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { WhatsAppIcon } from '../../../components/WhatsAppIcon';
import type { PagoEmpleado } from './NominaTab';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import '../../../styles/components/RolDePagosModal.css';

interface RolDePagosModalProps {
  isOpen: boolean;
  onClose: () => void;
  pago: PagoEmpleado | null;
}

export const RolDePagosModal: React.FC<RolDePagosModalProps> = ({
  isOpen,
  onClose,
  pago,
}) => {
  if (!pago) return null;

  const emp = pago.empleado;
  const empNombre = emp?.nombre || 'Colaborador';
  const empCedula = emp?.cedula || 'N/A';
  const empTelefono = emp?.telefono || '';
  const empCargo = emp?.cargo || 'Personal General';
  const empFrecuencia = (pago.tipo_periodo || (emp as any)?.frecuencia_pago || emp?.tipo_pago || 'MENSUAL').toUpperCase();

  const fechaInicioStr = pago.fecha_inicio ? formatDate(pago.fecha_inicio) : '';
  const fechaFinStr = pago.fecha_fin ? formatDate(pago.fecha_fin) : '';
  const rangoFechas = fechaInicioStr && fechaFinStr ? `${fechaInicioStr} al ${fechaFinStr}` : pago.periodo;

  const montoBaseNum = Number(pago.monto_base || 0);
  const bonosNum = Number(pago.bonos || 0);
  const deduccionesNum = Number(pago.deducciones || 0);
  const totalNetoNum = Number(pago.total || 0);
  const saldoPendienteNum = Number(pago.saldo_pendiente || 0);

  // Filtrar detalles ingresados o desglosados
  const ingresosItems = (pago.detalles || []).filter((d) => d.tipo === 'INGRESO');
  const deduccionesItems = (pago.detalles || []).filter((d) => d.tipo === 'DEDUCCION');

  // Armar mensaje formateado para WhatsApp
  const phoneClean = empTelefono.replace(/[^0-9]/g, '');
  const mensajeWhatsApp = [
    `🥋 *KAPAP COMBAT & FITNESS — ROL DE PAGOS OFICIAL*`,
    `----------------------------------------`,
    `👤 *Colaborador:* ${empNombre}`,
    `🆔 *Cédula:* ${empCedula}`,
    `💼 *Cargo:* ${empCargo}`,
    `📅 *Período Liquidado:* ${pago.periodo} (${rangoFechas})`,
    `⚙️ *Modalidad:* ${empFrecuencia}`,
    `----------------------------------------`,
    `💵 *Sueldo Base Proporcional:* ${formatCurrency(montoBaseNum)}`,
    bonosNum > 0 ? `📈 *Bonos / Horas Extras:* +${formatCurrency(bonosNum)}` : null,
    deduccionesNum > 0 ? `📉 *Deducciones / Ausencias:* -${formatCurrency(deduccionesNum)}` : null,
    `----------------------------------------`,
    `💰 *TOTAL NETO PAGADO:* ${formatCurrency(totalNetoNum)}`,
    `💳 *Método de Pago:* ${pago.metodo_pago || 'Transferencia'}`,
    pago.referencia_pago ? `🔖 *Referencia / Autorización:* ${pago.referencia_pago}` : null,
    saldoPendienteNum > 0 ? `⚠️ *Saldo Pendiente:* ${formatCurrency(saldoPendienteNum)}` : null,
    `----------------------------------------`,
    `✅ *Comprobante de nómina emitido conforme a las políticas internas de KAPAP.*`,
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappUrl = phoneClean
    ? `https://wa.me/${phoneClean.startsWith('593') ? phoneClean : `593${phoneClean.replace(/^0/, '')}`}?text=${encodeURIComponent(mensajeWhatsApp)}`
    : null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rol de Pagos y Liquidación Laboral"
      icon={<FileText size={20} />}
      maxWidth="860px"
    >
      <div className="rol-pagos-modal-container">
        {/* Barra de Acciones */}
        <div className="rol-pagos-actions-bar">
          <div className="rol-pagos-actions-left">
            <button
              type="button"
              className="rol-pagos-btn-print"
              onClick={handlePrint}
              title="Imprimir comprobante en formato A4 o guardar como PDF"
            >
              <Printer size={16} />
              <span>Imprimir / Guardar PDF (A4)</span>
            </button>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rol-pagos-btn-whatsapp"
                title={`Enviar rol de pagos al WhatsApp de ${empNombre}`}
              >
                <WhatsAppIcon size={16} />
                <span>Enviar por WhatsApp</span>
              </a>
            )}
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
          >
            <X size={15} />
            <span>Cerrar</span>
          </button>
        </div>

        {/* Hoja Imprimible Oficial */}
        <div className="rol-pagos-sheet" id="rol-de-pagos-printable">
          {/* Cabecera Institucional (Mismo estilo POS ticket) */}
          <div className="rol-pagos-header">
            <div className="rol-pagos-header-brand">
              <div className="rol-pagos-logo-badge">KP</div>
              <div className="rol-pagos-brand-info">
                <h3>KAPAP COMBAT & FITNESS</h3>
                <div className="rol-pagos-brand-sub">
                  ACADEMY & TRAINING CENTER · GESTIÓN LABORAL
                </div>
              </div>
            </div>

            <div className="rol-pagos-header-meta">
              <span className="rol-pagos-doc-title">Rol Individual de Pagos</span>
              <span className="rol-pagos-doc-num">Liquidación #{String(pago.id).padStart(6, '0')}</span>
              <span className="fs-xs text-secondary">{formatDate(pago.fecha_pago || pago.fecha_creacion)}</span>
            </div>
          </div>

          {/* Tarjeta de Datos del Trabajador */}
          <div className="rol-pagos-worker-card">
            <div className="rol-pagos-worker-col">
              <span className="rol-pagos-worker-label">Colaborador</span>
              <span className="rol-pagos-worker-val">{empNombre}</span>
            </div>

            <div className="rol-pagos-worker-col">
              <span className="rol-pagos-worker-label">Cédula</span>
              <span className="rol-pagos-worker-val text-mono">{empCedula}</span>
            </div>

            <div className="rol-pagos-worker-col">
              <span className="rol-pagos-worker-label">Cargo / Función</span>
              <span className="rol-pagos-worker-val">{empCargo}</span>
            </div>

            <div className="rol-pagos-worker-col">
              <span className="rol-pagos-worker-label">Modalidad & Período</span>
              <span className="rol-pagos-worker-val text-mono">{pago.periodo}</span>
              <span className="fs-2xs text-secondary">{rangoFechas}</span>
            </div>
          </div>

          {/* Desglose de Haberes vs Deducciones */}
          <div className="rol-pagos-rubros-grid">
            {/* Columna Ingresos */}
            <div className="rol-pagos-column">
              <div className="rol-pagos-column-header">
                <span className="rol-pagos-column-title rol-pagos-column-title--ingresos">
                  <TrendingUp size={15} />
                  <span>Ingresos / Haberes</span>
                </span>
                <span className="fs-xs text-dim">Monto</span>
              </div>

              <div className="rol-pagos-items-list">
                <div className="rol-pagos-item-row">
                  <span className="rol-pagos-item-concept">Sueldo Base ({empFrecuencia})</span>
                  <span className="rol-pagos-item-val">{formatCurrency(montoBaseNum)}</span>
                </div>

                {ingresosItems.map((item, idx) => (
                  <div key={idx} className="rol-pagos-item-row">
                    <span className="rol-pagos-item-concept">{item.concepto}</span>
                    <span className="rol-pagos-item-val text-success">+{formatCurrency(Number(item.monto))}</span>
                  </div>
                ))}

                {ingresosItems.length === 0 && bonosNum > 0 && (
                  <div className="rol-pagos-item-row">
                    <span className="rol-pagos-item-concept">Bonos / Horas Extras</span>
                    <span className="rol-pagos-item-val text-success">+{formatCurrency(bonosNum)}</span>
                  </div>
                )}
              </div>

              <div className="rol-pagos-column-footer">
                <span>Total Ingresos:</span>
                <span className="text-success text-mono">{formatCurrency(montoBaseNum + bonosNum)}</span>
              </div>
            </div>

            {/* Columna Deducciones */}
            <div className="rol-pagos-column">
              <div className="rol-pagos-column-header">
                <span className="rol-pagos-column-title rol-pagos-column-title--deducciones">
                  <AlertTriangle size={15} />
                  <span>Deducciones</span>
                </span>
                <span className="fs-xs text-dim">Monto</span>
              </div>

              <div className="rol-pagos-items-list">
                {deduccionesItems.map((item, idx) => (
                  <div key={idx} className="rol-pagos-item-row">
                    <span className="rol-pagos-item-concept">{item.concepto}</span>
                    <span className="rol-pagos-item-val text-error">-{formatCurrency(Number(item.monto))}</span>
                  </div>
                ))}

                {deduccionesItems.length === 0 && deduccionesNum > 0 && (
                  <div className="rol-pagos-item-row">
                    <span className="rol-pagos-item-concept">Penalizaciones / Anticipos</span>
                    <span className="rol-pagos-item-val text-error">-{formatCurrency(deduccionesNum)}</span>
                  </div>
                )}

                {deduccionesNum === 0 && (
                  <div className="rol-pagos-item-row text-secondary fs-xs">
                    <span>Sin penalizaciones en este ciclo</span>
                    <span className="text-mono">$0.00</span>
                  </div>
                )}
              </div>

              <div className="rol-pagos-column-footer">
                <span>Total Deducciones:</span>
                <span className="text-error text-mono">-{formatCurrency(deduccionesNum)}</span>
              </div>
            </div>
          </div>

          {/* Cuadro Destacado de Total Neto */}
          <div className="rol-pagos-total-card">
            <div className="rol-pagos-total-info">
              <span className="rol-pagos-total-label">Líquido a Percibir</span>
              <span className="rol-pagos-total-sub">
                Método: <strong>{pago.metodo_pago || 'TRANSFERENCIA'}</strong>
                {pago.referencia_pago ? ` · Ref: ${pago.referencia_pago}` : ''}
              </span>
            </div>
            <div className="rol-pagos-total-amount">
              {formatCurrency(totalNetoNum)}
            </div>
          </div>

          {/* Bloque Legal de Firmas */}
          <div className="rol-pagos-signatures-box">
            <div className="rol-pagos-sign-col">
              <div className="rol-pagos-sign-line" />
              <span className="rol-pagos-sign-title">Representante Legal</span>
              <span className="rol-pagos-sign-detail">KAPAP Combat & Fitness</span>
            </div>

            <div className="rol-pagos-sign-col">
              <div className="rol-pagos-sign-line" />
              <span className="rol-pagos-sign-title">{empNombre}</span>
              <span className="rol-pagos-sign-detail">C.I.: {empCedula} · Recibí Conforme</span>
            </div>
          </div>

          {/* Pie de Página de Auditoría */}
          <div className="rol-pagos-footer">
            Documento de control y constancia de pago de haberes emitido por el sistema ERP KAPAP. Respaldo administrativo conforme al Código del Trabajo.
          </div>
        </div>
      </div>
    </Modal>
  );
};
