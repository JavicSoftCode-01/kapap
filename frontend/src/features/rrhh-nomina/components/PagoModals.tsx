import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  DollarSign,
  ReceiptText,
  Camera,
  Upload,
  CheckCircle2,
  XCircle,
  X,
  FileText,
  Calendar,
  Banknote,
  ExternalLink,
  User,
  CreditCard,
  Award,
  AlertTriangle,
  Clock,
  TrendingUp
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
import { formatDateTime, getTodayEcuadorString } from '../../../utils/formatters';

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
  pagoHorasTrabajadas?: number;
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
  pagoHorasTrabajadas = 0,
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

  // Sincronizar monto a desembolsar no editable con total devengado (cuota neta descontada)
  useEffect(() => {
    if (showPagoModal && fraccionCalculada > 0) {
      const b = pagoDetalles.filter(x => x.tipo === 'INGRESO').reduce((a, c) => a + (Number(c.monto) || 0), 0);
      const d = pagoDetalles.filter(x => x.tipo === 'DEDUCCION').reduce((a, c) => a + (Number(c.monto) || 0), 0);
      const base = Number(pagoMontoBase) || fraccionCalculada;
      const net = Math.max(0, base + b - d);
      setPagoMontoADesembolsar(net.toFixed(2));
    }
  }, [showPagoModal, fraccionCalculada, pagoMontoBase, pagoDetalles, setPagoMontoADesembolsar]);

  // Desglose semanal o quincenal dinámico con detección de semanas laboradas
  const desgloseFracciones = useMemo(() => {
    const fCeseStr = targetEmpPago?.fecha_cese ? String(targetEmpPago.fecha_cese).split('T')[0] : null;
    const fInicioStr = targetEmpPago?.fecha_inicio_labores ? String(targetEmpPago.fecha_inicio_labores).split('T')[0] : '';

    // Extraer año y mes del período o fecha de inicio
    let refYear = new Date().getFullYear();
    let refMonth = new Date().getMonth();

    const matchYear = (pagoPeriodo || '').match(/(20\d{2})/);
    if (matchYear) refYear = Number(matchYear[1]);

    const matchMonth = (pagoPeriodo || '').match(/\b(0[1-9]|1[0-2])\b/);
    if (matchMonth) {
      refMonth = Number(matchMonth[1]) - 1;
    } else if (fInicioStr) {
      const parts = fInicioStr.split('-');
      if (parts[0] && parts[1]) {
        refYear = Number(parts[0]);
        refMonth = Number(parts[1]) - 1;
      }
    }

    const pad = (n: number) => String(n).padStart(2, '0');
    const y = refYear;
    const m = refMonth;
    const maxDays = new Date(y, m + 1, 0).getDate();
    const todayStr = getTodayEcuadorString();

    if (frecuencia === 'SEMANAL') {
      const cuota = sueldoMensualBase / 4;
      const semanas = [
        { label: 'Semana 1', ini: `${y}-${pad(m + 1)}-01`, fin: `${y}-${pad(m + 1)}-07` },
        { label: 'Semana 2', ini: `${y}-${pad(m + 1)}-08`, fin: `${y}-${pad(m + 1)}-14` },
        { label: 'Semana 3', ini: `${y}-${pad(m + 1)}-15`, fin: `${y}-${pad(m + 1)}-21` },
        { label: 'Semana 4', ini: `${y}-${pad(m + 1)}-22`, fin: `${y}-${pad(m + 1)}-${pad(maxDays)}` },
      ];

      return semanas.map((s, idx) => {
        const contratoActivo = (!fInicioStr || s.fin >= fInicioStr) && (!fCeseStr || s.ini <= fCeseStr);
        const enRangoPasado = s.ini <= todayStr;
        const laborada = contratoActivo && enRangoPasado && pagoHorasTrabajadas > 0;

        return {
          label: `Semana ${idx + 1}`,
          monto: cuota,
          actual: laborada,
        };
      });
    }

    if (frecuencia === 'QUINCENAL') {
      const cuota = sueldoMensualBase / 2;
      const q1Fin = `${y}-${pad(m + 1)}-15`;
      const q1Laborada = (!fInicioStr || q1Fin >= fInicioStr) && (!fCeseStr || `${y}-${pad(m + 1)}-01` <= fCeseStr) && pagoHorasTrabajadas > 0;
      const q2Laborada = (!fInicioStr || `${y}-${pad(m + 1)}-${pad(maxDays)}` >= fInicioStr) && (!fCeseStr || `${y}-${pad(m + 1)}-16` <= fCeseStr) && pagoHorasTrabajadas > 0;
      return [
        { label: '1ª Quincena', monto: cuota, actual: q1Laborada },
        { label: '2ª Quincena', monto: cuota, actual: q2Laborada },
      ];
    }

    if (frecuencia === 'POR_HORA') {
      return [
        {
          label: `Horas Acumuladas (${pagoHorasTrabajadas.toFixed(1)} hrs)`,
          monto: Number(pagoMontoADesembolsar) || 0,
          actual: pagoHorasTrabajadas > 0,
        },
      ];
    }

    return [
      {
        label: `Mes Completo (${pagoPeriodo || `${y}-${pad(m + 1)}`})`,
        monto: sueldoMensualBase,
        actual: pagoHorasTrabajadas > 0,
      },
    ];
  }, [frecuencia, sueldoMensualBase, targetEmpPago, pagoPeriodo, pagoHorasTrabajadas, pagoMontoADesembolsar]);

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

  // Derivar opción de método efectiva sin efectos secundarios
  const effectiveMetodoOption = pagoMetodo ? selectedMetodoOption : null;

  // Determinar si requiere foto de comprobante y descripción estrictamente según el método seleccionado
  const requiereFotoComprobante = Boolean(
    pagoMetodo && effectiveMetodoOption && (effectiveMetodoOption.requiere_imagen ?? effectiveMetodoOption.requiere_comprobante)
  );
  const requiereDescripcion = Boolean(
    pagoMetodo && effectiveMetodoOption && effectiveMetodoOption.requiere_referencia
  );

  const bonos = pagoDetalles.filter(x => x.tipo === 'INGRESO').reduce((a, c) => a + (Number(c.monto) || 0), 0);
  const deduc = pagoDetalles.filter(x => x.tipo === 'DEDUCCION').reduce((a, c) => a + (Number(c.monto) || 0), 0);
  const baseV = Number(pagoMontoBase) || fraccionCalculada;
  const totalDevengado = Math.max(0, baseV + bonos - deduc);

  // Desglose de incumplimientos de horario / ausencias (filtrando fechas posteriores a cese)
  const detallesIncumplimiento = useMemo(() => {
    return pagoDetalles.filter(x => {
      if (x.tipo !== 'DEDUCCION') return false;
      if (targetEmpPago?.fecha_cese) {
        const ceseDateStr = String(targetEmpPago.fecha_cese).split('T')[0];
        const match = x.concepto.match(/(\d{2})\/(\d{2})\/(\d{4})/);
        if (match) {
          const itemDateStr = `${match[3]}-${match[2]}-${match[1]}`;
          if (itemDateStr > ceseDateStr) return false;
        }
      }
      return true;
    });
  }, [pagoDetalles, targetEmpPago]);

  const totalDeduccionIncumplimiento = useMemo(() => {
    return detallesIncumplimiento.reduce((acc, curr) => acc + (Number(curr.monto) || 0), 0);
  }, [detallesIncumplimiento]);

  // Desglose de horas extras / bonificaciones adicionales
  const detallesHorasExtras = useMemo(() => {
    return pagoDetalles.filter(x => x.tipo === 'INGRESO');
  }, [pagoDetalles]);

  const totalBonosHorasExtras = useMemo(() => {
    return detallesHorasExtras.reduce((acc, curr) => acc + (Number(curr.monto) || 0), 0);
  }, [detallesHorasExtras]);

  // Tarifa por hora normal y tarifa con recargo legal extra (1.5x)
  const { tarifaHoraNormal, tarifaHoraExtra } = useMemo(() => {
    let horasSemana = 0;
    if (targetEmpPago?.horarios && targetEmpPago.horarios.length > 0) {
      for (const h of targetEmpPago.horarios) {
        if (h.activo !== false && h.hora_entrada && h.hora_salida) {
          const [h1, m1] = h.hora_entrada.split(':').map(Number);
          const [h2, m2] = h.hora_salida.split(':').map(Number);
          const mins = (h2 * 60 + (m2 || 0)) - (h1 * 60 + (m1 || 0));
          if (mins > 0) horasSemana += mins / 60;
        }
      }
    }
    const horasSemanales = horasSemana > 0 ? horasSemana : 40;
    const horasMes = horasSemanales * 4;
    const sueldoBase = sueldoMensualBase > 0 ? sueldoMensualBase : (Number(targetEmpPago?.salario_base) || 0);
    const normal = horasMes > 0 ? sueldoBase / horasMes : 0;
    const extra = normal * 1.5;
    return {
      tarifaHoraNormal: Number(normal.toFixed(2)),
      tarifaHoraExtra: Number(extra.toFixed(2)),
    };
  }, [targetEmpPago, sueldoMensualBase]);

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
              disabled={
                isTooEarlyForPayment.tooEarly ||
                pagoHorasTrabajadas <= 0 ||
                !pagoMetodo.trim() ||
                (requiereFotoComprobante && !comprobanteFile)
              }
            >
              Confirmar y Registrar Pago
            </Button>
          </>
        }
      >
        <form id="pagoForm" onSubmit={onSavePago} className="flex-col gap-xl">
          {/* Alerta de bloqueo si el período pactado sigue en curso */}
          {isTooEarlyForPayment?.tooEarly && (
            <div className="pago-too-early-alert">
              <Clock size={18} className="text-warning flex-shrink-0" />
              <div className="flex-col gap-2xs">
                <strong className="text-warning fs-sm">Período en curso ({pagoPeriodo})</strong>
                <span className="fs-xs text-secondary">
                  Este ciclo laboral concluye el <strong>{isTooEarlyForPayment.minDate}</strong>. La liquidación de nómina se habilitará al cumplir la fecha de corte del período pactado.
                </span>
              </div>
            </div>
          )}

          {/* Alerta de bloqueo si no registra asistencia en el período */}
          {pagoHorasTrabajadas <= 0 && (
            <div className="pago-sin-asistencia-alert">
              <AlertTriangle size={18} className="text-warning flex-shrink-0" />
              <div className="flex-col gap-2xs">
                <strong className="text-warning fs-sm">Sin registro de labor en este período</strong>
                <span className="fs-xs text-secondary">
                  El colaborador no registra horas laboradas (0.00 hrs) en el período evaluado. Se requiere al menos una jornada o turno con asistencia registrada para habilitar el pago de nómina.
                </span>
              </div>
            </div>
          )}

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
              <span>Desglose y Calendario ({pagoPeriodo || 'Período Laboral'}):</span>
            </div>
            <div className={`pago-fraction-chips pago-fraction-chips--${frecuencia.toLowerCase()}`}>
              {desgloseFracciones.map((frac, idx) => (
                <div
                  key={idx}
                  className={`pago-fraction-chip ${frac.actual ? 'is-active' : 'is-inactive'}`}
                  title={frac.actual ? `${frac.label}: laborada con asistencia` : `${frac.label}: no laborada / sin asistencia`}
                >
                  {frac.actual ? (
                    <CheckCircle2 size={13} className="text-success chip-status-icon" />
                  ) : (
                    <XCircle size={13} className="text-dim chip-status-icon" />
                  )}
                  <span className="pago-fraction-chip-title">{frac.label}:</span>
                  <strong className="text-mono pago-fraction-chip-amount">${frac.monto.toFixed(2)}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Apartados Dinámicos: Incumplimiento de Horas Laborales y Horas Extras Trabajadas */}
          {(detallesIncumplimiento.length > 0 || detallesHorasExtras.length > 0) && (
            <div className={`pago-incidencias-container ${detallesIncumplimiento.length > 0 && detallesHorasExtras.length > 0 ? 'pago-incidencias-split' : ''}`}>
              {/* Bloque: Incumplimiento de Horas Laborales */}
              {detallesIncumplimiento.length > 0 && (
                <div className="pago-incumplimiento-card">
                  <div className="pago-incumplimiento-header">
                    <span className="pago-incumplimiento-title">
                      <AlertTriangle size={17} />
                      <span>Incumplimiento de Horas Laborales</span>
                    </span>
                    <div className="flex-row items-center gap-xs">
                      {tarifaHoraNormal > 0 && (
                        <span className="pago-rate-badge pago-rate-badge--deduccion" title="Tarifa por hora ordinaria calculada">
                          1h = ${tarifaHoraNormal.toFixed(2)}
                        </span>
                      )}
                      <span className="pago-incumplimiento-badge">
                        {detallesIncumplimiento.length} registro{detallesIncumplimiento.length > 1 ? 's' : ''} detectado{detallesIncumplimiento.length > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>

                  <div className="pago-incumplimiento-items pago-incumplimiento-items--scrollable">
                    {detallesIncumplimiento.map((item, idx) => (
                      <div key={idx} className="pago-incumplimiento-item">
                        <div className="flex-row items-center gap-xs">
                          <Clock size={16} className="text-error" />
                          <span> {item.concepto}</span>
                        </div>
                        <strong className="text-mono text-error">-${Number(item.monto).toFixed(2)}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="pago-incumplimiento-footer">
                    <span className="text-dim fs-xs">Penalización horaria deducida automáticamente:</span>
                    <strong className="text-error text-mono fs-md">-${totalDeduccionIncumplimiento.toFixed(2)}</strong>
                  </div>
                </div>
              )}

              {/* Bloque: Horas Extras Trabajadas */}
              {detallesHorasExtras.length > 0 && (
                <div className="pago-extras-card">
                  <div className="pago-extras-header">
                    <span className="pago-extras-title">
                      <TrendingUp size={17} />
                      <span>Horas Extras Trabajadas</span>
                    </span>
                    <div className="flex-row items-center gap-xs">
                      {tarifaHoraExtra > 0 && (
                        <span className="pago-rate-badge pago-rate-badge--bono" title="Tarifa por hora extra (1.5x recargo legal)">
                          1h extra = ${tarifaHoraExtra.toFixed(2)}
                        </span>
                      )}
                      <span className="pago-extras-badge">
                        {detallesHorasExtras.length} registro{detallesHorasExtras.length > 1 ? 's' : ''} detectado{detallesHorasExtras.length > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>

                  <div className="pago-incumplimiento-items pago-incumplimiento-items--scrollable">
                    {detallesHorasExtras.map((item, idx) => (
                      <div key={idx} className="pago-extras-item">
                        <div className="flex-row items-center gap-xs">
                          <Clock size={16} className="text-success" />
                          <span> {item.concepto}</span>
                        </div>
                        <strong className="text-mono text-success">+${Number(item.monto).toFixed(2)}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="pago-extras-footer">
                    <span className="text-dim fs-xs">Bonificación por recargo legal agregada:</span>
                    <strong className="text-success text-mono fs-md">+${totalBonosHorasExtras.toFixed(2)}</strong>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Si existen bonos o deducciones, mostrar card de balance */}
          {(bonos > 0 || deduc > 0) && (
            <div className="pago-summary-card">
              <div className="pago-summary-row">
                <span>Cuota Base:</span>
                <span className="fw-700 text-main text-mono">${baseV.toFixed(2)}</span>
              </div>
              {bonos > 0 && (
                <div className="pago-summary-row text-success">
                  <span>+ Horas Extras Trabajadas:</span>
                  <span className="fw-700 text-mono">+${bonos.toFixed(2)}</span>
                </div>
              )}
              {deduc > 0 && (
                <div className="pago-summary-row text-error">
                  <span>- Incumplimiento de Horas Laborales:</span>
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
        title={`Detalle Comprobante de Pago #${selectedPagoComprobante?.id || ''}`}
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

                <div className="detail-card-item">
                  <span className="detail-card-label">
                    <Calendar size={15} className="text-primary" />
                    <span>Fecha de Creación</span>
                  </span>
                  <span className="detail-card-value fw-700">
                    {formatDateTime(selectedPagoComprobante.fecha_creacion)}
                  </span>
                </div>

                <div className="detail-card-item">
                  <span className="detail-card-label">
                    <Clock size={15} className="text-primary" />
                    <span>Actualización</span>
                  </span>
                  <span className="detail-card-value fw-700">
                    {formatDateTime(selectedPagoComprobante.fecha_actualizacion || selectedPagoComprobante.fecha_creacion)}
                  </span>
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
                      <ExternalLink size={16} />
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
