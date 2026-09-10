import React from 'react';
import { DollarSign, ReceiptText } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { Button } from '../../../components/Button';
import { Textarea } from '../../../components/Textarea';
import { MetodoDesembolsoSelector } from '../../../components/MetodoDesembolsoSelector';
import type { PagoEmpleado } from './NominaTab';
import type { Empleado } from './StaffTab';

interface PagoModalsProps {
  showPagoModal: boolean;
  setShowPagoModal: (val: boolean) => void;
  targetEmpPago: Empleado | null;
  pagoPeriodo: string;
  pagoMontoBase: string;
  pagoMontoADesembolsar: string;
  setPagoMontoADesembolsar: (val: string) => void;
  pagoMetodo: string;
  setPagoMetodo: (val: string) => void;
  pagoReferencia: string;
  setPagoReferencia: (val: string) => void;
  pagoDetalles: { id: number; tipo: 'INGRESO' | 'DEDUCCION'; concepto: string; monto: string }[];
  isTooEarlyForPayment: { tooEarly: boolean; minDate: string };
  onSavePago: (e: React.FormEvent) => void;
  showAbonoModal: boolean;
  setShowAbonoModal: (val: boolean) => void;
  targetPagoAbono: PagoEmpleado | null;
  abonoMonto: string;
  setAbonoMonto: (val: string) => void;
  abonoMetodo: string;
  setAbonoMetodo: (val: string) => void;
  abonoReferencia: string;
  setAbonoReferencia: (val: string) => void;
  onSaveAbono: (e: React.FormEvent) => void;
  showComprobanteModal: boolean;
  setShowComprobanteModal: (val: boolean) => void;
  selectedPagoComprobante: PagoEmpleado | null;
  setSelectedPagoComprobante: (p: PagoEmpleado | null) => void;
}

export const PagoModals: React.FC<PagoModalsProps> = ({
  showPagoModal,
  setShowPagoModal,
  targetEmpPago,
  pagoPeriodo,
  pagoMontoBase,
  pagoMontoADesembolsar,
  setPagoMontoADesembolsar,
  pagoMetodo,
  setPagoMetodo,
  pagoReferencia,
  setPagoReferencia,
  pagoDetalles,
  isTooEarlyForPayment,
  onSavePago,
  showAbonoModal,
  setShowAbonoModal,
  targetPagoAbono,
  abonoMonto,
  setAbonoMonto,
  abonoMetodo,
  setAbonoMetodo,
  abonoReferencia,
  setAbonoReferencia,
  onSaveAbono,
  showComprobanteModal,
  setShowComprobanteModal,
  selectedPagoComprobante,
  setSelectedPagoComprobante,
}) => {
  const baseV = Number(pagoMontoBase) || 0;
  const bonos = pagoDetalles.filter(x => x.tipo === 'INGRESO').reduce((a, c) => a + (Number(c.monto) || 0), 0);
  const deduc = pagoDetalles.filter(x => x.tipo === 'DEDUCCION').reduce((a, c) => a + (Number(c.monto) || 0), 0);
  const totalDevengado = Math.max(0, baseV + bonos - deduc);

  return (
    <>
      <Modal
        isOpen={showPagoModal}
        onClose={() => setShowPagoModal(false)}
        title={`Pagar Nómina: ${targetEmpPago?.nombre || ''}`}
        icon={<DollarSign size={20} />}
        maxWidth="780px"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowPagoModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="pagoForm" disabled={isTooEarlyForPayment.tooEarly}>
              Confirmar y Registrar Pago
            </Button>
          </>
        }
      >
        <form id="pagoForm" onSubmit={onSavePago} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <span className="pay-type-badge pay-type-badge--fijo">
              Período: {pagoPeriodo}
            </span>
          </div>

          <div className="pago-summary-card">
            <div className="pago-summary-row">
              <span>Monto Base:</span>
              <span className="fw-700 text-main text-mono">${baseV.toFixed(2)}</span>
            </div>
            {bonos > 0 && (
              <div className="pago-summary-row text-success">
                <span>+ Bonos:</span>
                <span className="fw-700 text-mono">+${bonos.toFixed(2)}</span>
              </div>
            )}
            {deduc > 0 && (
              <div className="pago-summary-row text-error">
                <span>- Deducciones:</span>
                <span className="fw-700 text-mono">-${deduc.toFixed(2)}</span>
              </div>
            )}
            <div className="pago-summary-divider" />
            <div className="pago-summary-row">
              <span className="fw-700 text-main fs-xl">Total Devengado:</span>
              <span className="fw-800 text-primary fs-2xl text-mono">${totalDevengado.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Monto a Desembolsar ($):</label>
            <input
              type="number"
              step="0.01"
              min="0"
              className="enterprise-input input-mono"
              value={pagoMontoADesembolsar}
              onChange={(e) => setPagoMontoADesembolsar(e.target.value)}
              required
            />
          </div>

          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Método de Desembolso:</label>
            <MetodoDesembolsoSelector value={pagoMetodo} onChange={setPagoMetodo} />
          </div>

          <div className="flex-col gap-sm">
            <Textarea
              label="Referencia / Comprobante:"
              value={pagoReferencia}
              onChange={(e) => setPagoReferencia(e.target.value)}
              placeholder="Ej. Transferencia #123456"
              rows={2}
            />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showAbonoModal}
        onClose={() => setShowAbonoModal(false)}
        title={`Abonar a Nómina: ${targetPagoAbono?.empleado?.nombre || ''}`}
        icon={<DollarSign size={20} />}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowAbonoModal(false)}>Cancelar</Button>
            <Button type="submit" form="abonoForm">Confirmar Abono</Button>
          </>
        }
      >
        <form id="abonoForm" onSubmit={onSaveAbono} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Monto a Abonar ($):</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="enterprise-input input-mono"
              value={abonoMonto}
              onChange={(e) => setAbonoMonto(e.target.value)}
              required
            />
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Método:</label>
            <MetodoDesembolsoSelector value={abonoMetodo} onChange={setAbonoMetodo} />
          </div>
          <div className="flex-col gap-sm">
            <Textarea
              label="Referencia:"
              value={abonoReferencia}
              onChange={(e) => setAbonoReferencia(e.target.value)}
              rows={2}
            />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showComprobanteModal}
        onClose={() => {
          setShowComprobanteModal(false);
          setSelectedPagoComprobante(null);
        }}
        title={`Comprobante de Pago #${selectedPagoComprobante?.id || ''}`}
        icon={<ReceiptText size={20} />}
        footer={
          <Button variant="secondary" onClick={() => {
            setShowComprobanteModal(false);
            setSelectedPagoComprobante(null);
          }}>
            Cerrar
          </Button>
        }
      >
        {selectedPagoComprobante && (
          <div className="flex-col gap-lg">
            <div className="comprobante-header-card">
              <h4>{selectedPagoComprobante.empleado?.nombre}</h4>
              <p>Período: {selectedPagoComprobante.periodo}</p>
              <p className="fw-700 text-main fs-lg">${Number(selectedPagoComprobante.total).toFixed(2)}</p>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
