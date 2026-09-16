import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  DollarSign,
  ReceiptText,
  Camera,
  Upload,
  CheckCircle2,
  X,
  FileText,
  Calendar,
  Banknote,
  ExternalLink,
  User,
  CreditCard,
  Award
} from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { Button } from '../../../components/Button';
import { Textarea } from '../../../components/Textarea';
import { FieldHint } from '../../../components/FieldHint';
import {
  MetodoDesembolsoSelector,
  type MetodoDesembolsoOption
} from '../../../components/MetodoDesembolsoSelector';
import type { PagoEmpleado } from './NominaTab';
import type { Empleado } from './StaffTab';
import type { CargoItem } from '../../../components/CargoSelector';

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
  cargos?: CargoItem[];
  comprobanteFile?: File | null;
  setComprobanteFile?: (file: File | null) => void;
  comprobantePreview?: string | null;
  setComprobantePreview?: (url: string | null) => void;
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
  cargos = [],
  comprobanteFile: propComprobanteFile,
  setComprobanteFile: propSetComprobanteFile,
  comprobantePreview: propComprobantePreview,
  setComprobantePreview: propSetComprobantePreview,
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
  // Manejo de Comprobante / Foto de Transferencia local o propagado
  const [localComprobanteFile, setLocalComprobanteFile] = useState<File | null>(null);
  const [localComprobantePreview, setLocalComprobantePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const comprobanteFile = propComprobanteFile !== undefined ? propComprobanteFile : localComprobanteFile;
  const setComprobanteFile = propSetComprobanteFile || setLocalComprobanteFile;
  const comprobantePreview = propComprobantePreview !== undefined ? propComprobantePreview : localComprobantePreview;
  const setComprobantePreview = propSetComprobantePreview || setLocalComprobantePreview;

  const [selectedMetodoOption, setSelectedMetodoOption] = useState<MetodoDesembolsoOption | null>(null);

  // Cálculos de Sueldo y Modalidad
  const frecuencia = useMemo(() => {
    return (targetEmpPago?.frecuencia_pago || targetEmpPago?.tipo_pago || 'MENSUAL').toUpperCase().trim();
  }, [targetEmpPago]);

  // Sueldo Mensual Base oficial del cargo o empleado
  const sueldoMensualBase = useMemo(() => {
    if (!targetEmpPago) return 0;
    const matchedCargo = cargos.find(
      (c) => c.nombre.trim().toLowerCase() === (targetEmpPago.cargo || '').trim().toLowerCase()
    );
    if (matchedCargo && matchedCargo.sueldo_base !== undefined) {
      return Number(matchedCargo.sueldo_base) / 100;
    }
    const salarioBase = Number(targetEmpPago.salario_base) || 0;
    if (frecuencia === 'SEMANAL') return salarioBase * 4;
    if (frecuencia === 'QUINCENAL') return salarioBase * 2;
    return salarioBase;
  }, [targetEmpPago, cargos, frecuencia]);

  // Fracción a pagar calculada según la modalidad
  const fraccionCalculada = useMemo(() => {
    if (sueldoMensualBase <= 0) return Number(pagoMontoBase) || 0;
    if (frecuencia === 'SEMANAL') return sueldoMensualBase / 4;
    if (frecuencia === 'QUINCENAL') return sueldoMensualBase / 2;
    if (frecuencia === 'POR_HORA') return sueldoMensualBase / 160;
    return sueldoMensualBase;
  }, [sueldoMensualBase, frecuencia, pagoMontoBase]);

  // Sincronizar monto a desembolsar no editable con la fracción
  useEffect(() => {
    if (showPagoModal && fraccionCalculada > 0) {
      setPagoMontoADesembolsar(fraccionCalculada.toFixed(2));
    }
  }, [showPagoModal, fraccionCalculada, setPagoMontoADesembolsar]);

  // Desglose semanal o quincenal de ejemplo para información
  const desgloseFracciones = useMemo(() => {
    if (frecuencia === 'SEMANAL') {
      const cuota = sueldoMensualBase / 4;
      return [
        { label: 'Semana 1', monto: cuota, actual: true },
        { label: 'Semana 2', monto: cuota, actual: false },
        { label: 'Semana 3', monto: cuota, actual: false },
        { label: 'Semana 4', monto: cuota, actual: false },
      ];
    }
    if (frecuencia === 'QUINCENAL') {
      const cuota = sueldoMensualBase / 2;
      return [
        { label: '1ª Quincena (Día 1-15)', monto: cuota, actual: true },
        { label: '2ª Quincena (Día 16-Fin de mes)', monto: cuota, actual: false },
      ];
    }
    return [
      { label: 'Mensual Completo (Fin de Mes)', monto: sueldoMensualBase, actual: true },
    ];
  }, [frecuencia, sueldoMensualBase]);

  const handleComprobanteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        alert('Solo se permiten imágenes (JPG, PNG, WEBP)');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        alert('La imagen no debe superar los 10MB');
        return;
      }
      setComprobanteFile(file);
      setComprobantePreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveComprobante = () => {
    setComprobanteFile(null);
    if (comprobantePreview) {
      URL.revokeObjectURL(comprobantePreview);
      setComprobantePreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Limpiar selección de método al abrir modal o si cambia targetEmpPago
  useEffect(() => {
    if (showPagoModal) {
      if (!pagoMetodo) {
        setSelectedMetodoOption(null);
      }
    }
  }, [showPagoModal, pagoMetodo]);

  // Determinar si requiere foto de comprobante y descripción estrictamente según el método seleccionado
  const requiereFotoComprobante = Boolean(
    pagoMetodo && selectedMetodoOption && (selectedMetodoOption.requiere_imagen ?? selectedMetodoOption.requiere_comprobante)
  );
  const requiereDescripcion = Boolean(
    pagoMetodo && selectedMetodoOption && selectedMetodoOption.requiere_referencia
  );

  const bonos = pagoDetalles.filter(x => x.tipo === 'INGRESO').reduce((a, c) => a + (Number(c.monto) || 0), 0);
  const deduc = pagoDetalles.filter(x => x.tipo === 'DEDUCCION').reduce((a, c) => a + (Number(c.monto) || 0), 0);
  const baseV = Number(pagoMontoBase) || fraccionCalculada;
  const totalDevengado = Math.max(0, baseV + bonos - deduc);

  return (
    <>
      <Modal
        isOpen={showPagoModal}
        onClose={() => setShowPagoModal(false)}
        title={`Pagar Nómina: ${targetEmpPago?.nombre || ''}`}
        icon={<DollarSign size={20} />}
        maxWidth="820px"
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowPagoModal(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              form="pagoForm"
              disabled={isTooEarlyForPayment.tooEarly || !pagoMetodo.trim() || (requiereFotoComprobante && !comprobanteFile)}
            >
              Confirmar y Registrar Pago
            </Button>
          </>
        }
      >
        <form id="pagoForm" onSubmit={onSavePago} className="flex-col gap-xl">
          {/* Tarjeta de Información de Sueldo y Modalidad */}
          <div className="pago-info-grid">
            <div className="pago-info-card">
              <span className="pago-info-label">Sueldo Base Mensual</span>
              <span className="pago-info-value text-mono">
                <Banknote size={17} className="text-primary" />
                ${sueldoMensualBase.toFixed(2)}
              </span>
            </div>

            <div className="pago-info-card">
              <span className="pago-info-label">Modalidad de Pago</span>
              <span className="pago-info-value" style={{ textTransform: 'capitalize' }}>
                <Calendar size={17} className="text-primary" />
                {frecuencia.toLowerCase()}
              </span>
            </div>

            <div className="pago-info-card">
              <span className="pago-info-label">Valor de Cuota</span>
              <span className="pago-info-value text-mono text-primary">
                <DollarSign size={17} />
                ${fraccionCalculada.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Desglose de Calendario del Período / Mes */}
          <div className="pago-desglose-box">
            <div className="pago-desglose-header">
              <span>Desglose y Calendario ({pagoPeriodo || 'Mes Comercial: 4 semanas + días adicionales'}):</span>
              <span className="pago-cuota-base-badge text-mono">Cuota base: ${fraccionCalculada.toFixed(2)}</span>
            </div>
            <div className="pago-fraction-chips">
              {desgloseFracciones.map((frac, idx) => (
                <div
                  key={idx}
                  className={`pago-fraction-chip ${frac.actual ? 'is-active' : ''}`}
                >
                  <span className="chip-dot" />
                  <span>{frac.label}:</span>
                  <strong className="text-mono">${frac.monto.toFixed(2)}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Si existen bonos o deducciones, mostrar card de balance */}
          {(bonos > 0 || deduc > 0) && (
            <div className="pago-summary-card">
              <div className="pago-summary-row">
                <span>Cuota Base:</span>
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
                <span className="fw-700 text-main fs-xl">Total a Liquidar:</span>
                <span className="fw-800 text-primary fs-2xl text-mono">${totalDevengado.toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Fila Dividida: Método de Pago (70%) y Monto a Pagar ($) (30%) */}
          <div className="pago-modal-row">
            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700">
                Método de Pago: <span className="text-error">*</span>
              </label>
              <MetodoDesembolsoSelector
                value={pagoMetodo}
                onChange={(val, opt) => {
                  setPagoMetodo(val);
                  setSelectedMetodoOption(opt || null);
                }}
              />
              <FieldHint variant="inline">
                Seleccione el canal contable o bancario por donde se efectúa el pago del personal.
              </FieldHint>
            </div>

            <div className="flex-col gap-sm">
              <label className="fs-xl fw-700" style={{ whiteSpace: 'nowrap' }}>
                Monto a Pagar ($): <span className="text-error">*</span>
              </label>
              <div className="input-icon-wrapper">
                <div className="input-icon"><DollarSign size={18} /></div>
                <input
                  type="text"
                  readOnly
                  tabIndex={-1}
                  className="enterprise-input input-with-icon input-mono input-readonly-locked"
                  value={Number(pagoMontoADesembolsar || fraccionCalculada).toFixed(2)}
                  title="Valor fijado según la modalidad de pago y sueldo base mensual"
                />
              </div>
              <FieldHint variant="inline">
                Valor fijado por modalidad.
              </FieldHint>
            </div>
          </div>

          {/* Componente Reutilizable de Comprobante / Foto de Pago (Mismo estilo POS) */}
          {requiereFotoComprobante && (
            <div className="transfer-comprobante-box">
              <div className="transfer-box-header">
                <span className="transfer-box-title">
                  <Camera size={16} className="transfer-icon" />
                  Foto / Comprobante de Pago
                </span>
                <span className="transfer-box-badge">* OBLIGATORIO</span>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/png, image/jpeg, image/jpg, image/webp"
                onChange={handleComprobanteChange}
                className="transfer-hidden-input"
              />

              {!comprobanteFile ? (
                <div
                  className="transfer-dropzone"
                  onClick={() => fileInputRef.current?.click()}
                  title="Seleccionar imagen de comprobante"
                >
                  <Upload size={24} className="transfer-dropzone-icon" />
                  <span className="transfer-dropzone-text">Adjuntar foto o captura de comprobante</span>
                  <span className="transfer-dropzone-hint">PNG, JPG o WEBP (Máx 10MB)</span>
                </div>
              ) : (
                <div className="transfer-preview-card">
                  {comprobantePreview && (
                    <img
                      src={comprobantePreview}
                      alt="Comprobante de nómina"
                      className="transfer-thumbnail"
                    />
                  )}
                  <div className="transfer-preview-info">
                    <span className="transfer-preview-name">{comprobanteFile.name}</span>
                    <span className="transfer-preview-status">
                      <CheckCircle2 size={13} />
                      {(comprobanteFile.size / (1024 * 1024)).toFixed(2)} MB · Listo para registrar
                    </span>
                  </div>
                  <button
                    type="button"
                    className="transfer-remove-btn"
                    onClick={handleRemoveComprobante}
                    title="Quitar comprobante"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
              <FieldHint variant="inline">
                Capture o suba el comprobante bancario emitido para auditoría y respaldo contable.
              </FieldHint>
            </div>
          )}

          {/* Textarea Reutilizable para Referencia / Observación */}
          <div className="flex-col gap-sm">
            <Textarea
              label="Descripción / Referencia"
              optional={!requiereDescripcion}
              requiredAsterisk={requiereDescripcion}
              required={requiereDescripcion}
              icon={<FileText size={18} />}
              value={pagoReferencia}
              onChange={(e) => setPagoReferencia(e.target.value)}
              placeholder="Ej. Transferencia Banco Pichincha #123456 / Pago semana 1 de septiembre"
              rows={3}
              maxLength={150}
              showCount={true}
            />
            <FieldHint variant="inline">
              Código de transacción bancaria, número de autorización o detalle breve de la liquidación (máx 150 caracteres).
            </FieldHint>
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
        maxWidth="720px"
        footer={
          <Button variant="secondary" onClick={() => {
            setShowComprobanteModal(false);
            setSelectedPagoComprobante(null);
          }}>
            Cerrar
          </Button>
        }
      >
        {selectedPagoComprobante && (() => {
          const emp = selectedPagoComprobante.empleado;
          const abonoPrincipal = selectedPagoComprobante.abonos && selectedPagoComprobante.abonos.length > 0
            ? selectedPagoComprobante.abonos[0]
            : null;
          const metodoUsado = selectedPagoComprobante.metodo_pago || abonoPrincipal?.metodo_pago || 'No especificado';
          const refUsada = selectedPagoComprobante.referencia_pago || abonoPrincipal?.referencia || selectedPagoComprobante.notas || 'Sin referencia registrada';
          const compUrl = (abonoPrincipal as any)?.comprobante_url;
          const freq = String(emp?.tipo_pago || selectedPagoComprobante.tipo_periodo || '').toUpperCase();
          let estadoTexto = selectedPagoComprobante.estado;
          if (String(selectedPagoComprobante.estado).toUpperCase() === 'PAGADO') {
            if (freq.includes('SEMAN')) estadoTexto = '1/4 Pagado (Ciclo semanal al día)';
            else if (freq.includes('QUINCEN')) estadoTexto = '1/2 Pagado (Quincena al día)';
            else estadoTexto = 'Pagado Completo';
          }

          return (
            <div className="comprobante-detail-container">
              {/* Hero del Personal y Total */}
              <div className="comprobante-hero-card">
                <div className="comprobante-hero-left">
                  <div className="comprobante-hero-avatar">
                    {emp?.nombre ? emp.nombre.charAt(0).toUpperCase() : <User size={22} />}
                  </div>
                  <div>
                    <h3 className="comprobante-hero-name">{emp?.nombre || 'Empleado'}</h3>
                    <span className="comprobante-hero-cargo">{emp?.cargo || 'Personal'}</span>
                  </div>
                </div>

                <div className="comprobante-hero-total-box">
                  <span className="comprobante-hero-total-label">Total Liquidado</span>
                  <span className="comprobante-hero-total-val text-mono">
                    ${Number(selectedPagoComprobante.total).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Grid de Información Detallada */}
              <div className="detail-grid">
                <div className="detail-card-item">
                  <span className="detail-card-label">
                    <Calendar size={15} className="text-primary" />
                    <span>Período Liquidado</span>
                  </span>
                  <span className="detail-card-value fw-700">{selectedPagoComprobante.periodo}</span>
                </div>

                <div className="detail-card-item">
                  <span className="detail-card-label">
                    <Award size={15} className="text-primary" />
                    <span>Modalidad de Pago</span>
                  </span>
                  <span className="detail-card-value fw-700" style={{ textTransform: 'capitalize' }}>
                    {freq.toLowerCase()}
                  </span>
                </div>

                <div className="detail-card-item">
                  <span className="detail-card-label">
                    <CreditCard size={15} className="text-primary" />
                    <span>Método de Pago</span>
                  </span>
                  <span className="detail-card-value fw-700 text-main">{metodoUsado}</span>
                </div>

                <div className="detail-card-item">
                  <span className="detail-card-label">
                    <CheckCircle2 size={15} className="text-primary" />
                    <span>Estado del Pago</span>
                  </span>
                  <span className="pay-status-text pay-status-text--pagado fw-700">
                    {estadoTexto}
                  </span>
                </div>

                <div className="detail-card-item detail-card-item--full">
                  <span className="detail-card-label">
                    <FileText size={15} className="text-primary" />
                    <span>Descripción / Referencia Bancaria</span>
                  </span>
                  <span className="detail-card-value">{refUsada}</span>
                </div>
              </div>

              {/* Imagen de Comprobante si existe */}
              {compUrl && (
                <div className="comprobante-image-box">
                  <span className="detail-card-label">
                    <Camera size={15} className="text-primary" />
                    <span>Foto / Comprobante Adjunto</span>
                  </span>
                  <img
                    src={compUrl}
                    alt="Foto Comprobante"
                    className="comprobante-image-preview"
                  />
                  <div>
                    <a
                      href={compUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="comprobante-image-download-link"
                    >
                      <ExternalLink size={14} />
                      <span>Abrir imagen en tamaño completo</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>
    </>
  );
};
