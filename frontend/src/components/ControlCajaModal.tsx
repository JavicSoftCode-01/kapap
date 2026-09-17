import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, 
  Coins, 
  Banknote, 
  Calculator, 
  AlertTriangle, 
  CheckCircle2, 
  User, 
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Loader2,
  Receipt,
  CreditCard,
  Layers,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { Modal } from './Modal';
import { Toggle } from './Toggle';
import { Button } from './Button';
import { fetchApi } from '../services/api';
import './styles/ControlCajaModal.css';

interface MetodoPagoEstado {
  metodo_pago_id: number;
  nombre_metodo: string;
  es_efectivo: boolean;
  cantidad_transacciones: number;
  monto_esperado: number;
}

interface EstadoCajaData {
  caja_id: number;
  monto_inicial: number;
  cajero: string;
  fecha_apertura: string;
  metodos_pago: MetodoPagoEstado[];
  total_esperado_ventas: number;
}

interface DenominacionDef {
  id: string;
  label: string;
  valor: number;
  tipo: 'moneda' | 'billete';
}

const DENOMINACIONES: DenominacionDef[] = [
  // Monedas
  { id: 'm_001', label: '1¢', valor: 0.01, tipo: 'moneda' },
  { id: 'm_005', label: '5¢', valor: 0.05, tipo: 'moneda' },
  { id: 'm_010', label: '10¢', valor: 0.10, tipo: 'moneda' },
  { id: 'm_025', label: '25¢', valor: 0.25, tipo: 'moneda' },
  { id: 'm_050', label: '50¢', valor: 0.50, tipo: 'moneda' },
  { id: 'm_100', label: '$1', valor: 1.00, tipo: 'moneda' },
  // Billetes
  { id: 'b_1', label: '$1', valor: 1.00, tipo: 'billete' },
  { id: 'b_2', label: '$2', valor: 2.00, tipo: 'billete' },
  { id: 'b_5', label: '$5', valor: 5.00, tipo: 'billete' },
  { id: 'b_10', label: '$10', valor: 10.00, tipo: 'billete' },
  { id: 'b_20', label: '$20', valor: 20.00, tipo: 'billete' },
  { id: 'b_50', label: '$50', valor: 50.00, tipo: 'billete' },
  { id: 'b_100', label: '$100', valor: 100.00, tipo: 'billete' },
];

export interface ControlCajaModalProps {
  isOpen: boolean;
  onClose: () => void;
  cajaId?: number;
  onConfirmCierre: (payloadAuditoria: any) => Promise<void>;
  showToast: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const ControlCajaModal: React.FC<ControlCajaModalProps> = ({
  isOpen,
  onClose,
  cajaId,
  onConfirmCierre,
  showToast,
}) => {
  const [loadingEstado, setLoadingEstado] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [estadoCaja, setEstadoCaja] = useState<EstadoCajaData | null>(null);

  // Fase 2: Estado de Auditoría Bancaria (Medios Digitales)
  // Map de metodo_pago_id -> { activo: boolean, valorReal: string }
  const [ajustesDigitales, setAjustesDigitales] = useState<Record<number, { activo: boolean; valorReal: string }>>({});

  // Fase 3: Conteo Físico por Denominaciones
  // Map de denominacion_id -> cantidad (string o number)
  const [conteoDenominaciones, setConteoDenominaciones] = useState<Record<string, string>>({});

  // Cargar estado actual de caja al abrir el modal
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const loadEstado = async () => {
      setLoadingEstado(true);
      try {
        const url = cajaId ? `/cajas/estado-actual?caja_id=${cajaId}` : '/cajas/estado-actual';
        const res = await fetchApi(url);
        if (isMounted && res.data) {
          setEstadoCaja(res.data);
          
          // Inicializar ajustes digitales para cada método no-efectivo con su valor ingresado
          const initDigital: Record<number, { activo: boolean; valorReal: string }> = {};
          (res.data.metodos_pago || []).forEach((m: MetodoPagoEstado) => {
            if (!m.es_efectivo) {
              initDigital[m.metodo_pago_id] = {
                activo: true,
                valorReal: m.monto_esperado.toFixed(2),
              };
            }
          });
          setAjustesDigitales(initDigital);
        }
      } catch (err: any) {
        showToast(err.message || 'Error al obtener estado actual de caja', 'error');
      } finally {
        if (isMounted) setLoadingEstado(false);
      }
    };

    loadEstado();
    return () => {
      isMounted = false;
    };
  }, [isOpen, cajaId]);

  // Manejo de cambio en conteo de denominación
  const handleDenominacionChange = (id: string, value: string) => {
    const cleanVal = value.replace(/\D/g, '');
    setConteoDenominaciones((prev) => ({
      ...prev,
      [id]: cleanVal,
    }));
  };

  const handleDigitalInputChange = (metodoId: number, val: string) => {
    setAjustesDigitales((prev) => ({
      ...prev,
      [metodoId]: {
        activo: true,
        valorReal: val,
      },
    }));
  };

  // CÁLCULOS FÍSICOS
  const totalFisicoReal = useMemo(() => {
    let total = 0;
    DENOMINACIONES.forEach((d) => {
      const cant = Number(conteoDenominaciones[d.id] || 0);
      total += cant * d.valor;
    });
    return Number(total.toFixed(2));
  }, [conteoDenominaciones]);

  // Efectivo esperado = Monto Inicial + Ventas en Efectivo
  const efectivoMetodo = useMemo(() => {
    if (!estadoCaja) return null;
    return estadoCaja.metodos_pago.find((m) => m.es_efectivo) || null;
  }, [estadoCaja]);

  const totalEsperadoEfectivo = useMemo(() => {
    if (!estadoCaja) return 0;
    const ventasEfectivo = efectivoMetodo?.monto_esperado || 0;
    const inicial = estadoCaja.monto_inicial || 0;
    return Number((inicial + ventasEfectivo).toFixed(2));
  }, [estadoCaja, efectivoMetodo]);

  const descuadreFisico = useMemo(() => {
    return Number((totalFisicoReal - totalEsperadoEfectivo).toFixed(2));
  }, [totalFisicoReal, totalEsperadoEfectivo]);

  // CÁLCULOS DIGITALES
  const digitalCalculations = useMemo(() => {
    if (!estadoCaja) return { totalEsperado: 0, totalReal: 0, descuadreTotal: 0, totalTransacciones: 0, items: [] };

    const digitalMethods = estadoCaja.metodos_pago.filter((m) => !m.es_efectivo);
    let totalEsperado = 0;
    let totalReal = 0;
    let totalTransacciones = 0;

    const items = digitalMethods.map((m) => {
      const ajuste = ajustesDigitales[m.metodo_pago_id];
      const isAdjusted = Boolean(ajuste?.activo);
      const realVal = isAdjusted ? (parseFloat(ajuste.valorReal) || 0) : m.monto_esperado;
      const diff = Number((realVal - m.monto_esperado).toFixed(2));

      totalEsperado += m.monto_esperado;
      totalReal += realVal;
      totalTransacciones += m.cantidad_transacciones;

      return {
        metodo_id: m.metodo_pago_id,
        nombre: m.nombre_metodo,
        transacciones: m.cantidad_transacciones,
        monto_esperado: m.monto_esperado,
        isAdjusted,
        valor_real: realVal,
        descuadre: diff,
      };
    });

    totalEsperado = Number(totalEsperado.toFixed(2));
    totalReal = Number(totalReal.toFixed(2));
    const descuadreTotal = Number((totalReal - totalEsperado).toFixed(2));

    return { totalEsperado, totalReal, descuadreTotal, totalTransacciones, items };
  }, [estadoCaja, ajustesDigitales]);

  // TOTALES GENERALES DE OPERACIONES
  const resumenOperaciones = useMemo(() => {
    const totalTransaccionesGlobal = (efectivoMetodo?.cantidad_transacciones || 0) + digitalCalculations.totalTransacciones;
    const totalVentasGlobal = estadoCaja?.total_esperado_ventas || 0;
    return {
      totalTransaccionesGlobal,
      totalVentasGlobal,
      numMetodos: (estadoCaja?.metodos_pago || []).length,
    };
  }, [efectivoMetodo, digitalCalculations, estadoCaja]);

  // CONSOLIDACIÓN GLOBAL
  const consolidacionGlobal = useMemo(() => {
    const totalEsperadoGlobal = Number((totalEsperadoEfectivo + digitalCalculations.totalEsperado).toFixed(2));
    const totalRealGlobal = Number((totalFisicoReal + digitalCalculations.totalReal).toFixed(2));
    const descuadreGlobal = Number((descuadreFisico + digitalCalculations.descuadreTotal).toFixed(2));

    return {
      totalEsperadoGlobal,
      totalRealGlobal,
      descuadreGlobal,
    };
  }, [totalEsperadoEfectivo, digitalCalculations, totalFisicoReal, descuadreFisico]);

  // Formato helper para insignias de descuadre
  const renderDiffBadge = (diff: number) => {
    if (Math.abs(diff) < 0.01) {
      return (
        <span className="diff-badge diff-badge--cuadrado">
          <CheckCircle2 size={13} />
          <span>Cuadrado ($0.00)</span>
        </span>
      );
    }
    if (diff > 0) {
      return (
        <span className="diff-badge diff-badge--sobrante">
          <TrendingUp size={13} />
          <span>Sobrante +${diff.toFixed(2)}</span>
        </span>
      );
    }
    return (
      <span className="diff-badge diff-badge--faltante">
        <TrendingDown size={13} />
        <span>Faltante -${Math.abs(diff).toFixed(2)}</span>
      </span>
    );
  };

  // Enviar auditoría y cerrar caja
  const handleGuardarArqueo = async () => {
    setIsSubmitting(true);
    try {
      const payloadAuditoria = {
        caja_id: estadoCaja?.caja_id,
        fecha_arqueo: new Date().toISOString(),
        cajero: estadoCaja?.cajero,
        desglose_efectivo: {
          monto_inicial: estadoCaja?.monto_inicial || 0,
          ventas_efectivo: efectivoMetodo?.monto_esperado || 0,
          total_esperado: totalEsperadoEfectivo,
          total_fisico_real: totalFisicoReal,
          descuadre_fisico: descuadreFisico,
          denominaciones: DENOMINACIONES.map((d) => ({
            id: d.id,
            label: d.label,
            valor: d.valor,
            cantidad: Number(conteoDenominaciones[d.id] || 0),
            subtotal: Number((Number(conteoDenominaciones[d.id] || 0) * d.valor).toFixed(2)),
          })).filter((d) => d.cantidad > 0),
        },
        auditoria_digital: digitalCalculations.items.map((item) => ({
          metodo_pago_id: item.metodo_id,
          nombre_metodo: item.nombre,
          transacciones: item.transacciones,
          monto_esperado: item.monto_esperado,
          auditado_app_bancaria: item.isAdjusted,
          monto_real_declarado: item.valor_real,
          descuadre: item.descuadre,
        })),
        resumen: {
          totalEsperadoGlobal: consolidacionGlobal.totalEsperadoGlobal,
          totalRealGlobal: consolidacionGlobal.totalRealGlobal,
          totalFisicoReal,
          totalDigitalReal: digitalCalculations.totalReal,
          descuadreFisico,
          descuadreDigital: digitalCalculations.descuadreTotal,
          descuadreGlobal: consolidacionGlobal.descuadreGlobal,
        },
      };

      await onConfirmCierre(payloadAuditoria);
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Error al guardar el arqueo de caja', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="control-caja-modal-title">
          <span>Arqueo & Auditoría de Caja #{estadoCaja?.caja_id || cajaId || ''}</span>
          <span className="diff-badge diff-badge--sobrante">
            <ShieldCheck size={13} />
            <span>Auditoría Dual Blindada</span>
          </span>
        </div>
      }
      icon={<Calculator size={20} className="text-primary" />}
      maxWidth="940px"
      footer={
        <div className="control-caja-footer">
          <div className="control-caja-footer-diff">
            <span className="control-caja-footer-label">Balance Global del Turno:</span>
            {renderDiffBadge(consolidacionGlobal.descuadreGlobal)}
          </div>
          <div className="control-caja-footer-actions">
            <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button 
              variant={Math.abs(consolidacionGlobal.descuadreGlobal) > 0.01 ? 'warning' : 'primary'}
              onClick={handleGuardarArqueo}
              isLoading={isSubmitting}
              loadingText="Guardando Arqueo..."
            >
              <span>Guardar Arqueo & Cerrar Turno</span>
              <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      }
    >
      <div className="control-caja-container">
        {loadingEstado ? (
          <div className="control-caja-loading">
            <Loader2 size={36} className="pos-spinner-spin text-primary" />
            <span>Consolidando auditoría y registros contables de la caja...</span>
          </div>
        ) : (
          <>
            {/* 1. Cabecera Informativa de Sesión */}
            {estadoCaja && (
              <div className="control-caja-header-summary">
                <div className="control-caja-stat-item">
                  <span className="control-caja-stat-label">Cajero Responsable</span>
                  <span className="control-caja-stat-val control-caja-stat-user">
                    <User size={15} />
                    <span>@{estadoCaja.cajero}</span>
                  </span>
                </div>
                <div className="control-caja-stat-item">
                  <span className="control-caja-stat-label">Fondo Inicial Gaveta</span>
                  <span className="control-caja-stat-val text-primary">
                    ${estadoCaja.monto_inicial.toFixed(2)}
                  </span>
                </div>
                <div className="control-caja-stat-item">
                  <span className="control-caja-stat-label">Ventas del Turno</span>
                  <span className="control-caja-stat-val text-success">
                    ${estadoCaja.total_esperado_ventas.toFixed(2)}
                  </span>
                </div>
                <div className="control-caja-stat-item">
                  <span className="control-caja-stat-label">Apertura de Turno</span>
                  <span className="control-caja-stat-val text-muted">
                    {new Date(estadoCaja.fecha_apertura).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            )}

            {/* 2. Resumen Desglosado por Métodos de Pago */}
            {estadoCaja && estadoCaja.metodos_pago.length > 0 && (
              <div className="control-caja-methods-overview">
                <div className="control-caja-methods-header">
                  <div className="flex-align-center gap-sm">
                    <Receipt size={16} className="text-primary" />
                    <span className="control-caja-methods-title">Resumen de Ventas por Método de Pago</span>
                  </div>
                  <span className="control-caja-methods-meta">
                    {resumenOperaciones.totalTransaccionesGlobal} cobros registrados • Total: ${resumenOperaciones.totalVentasGlobal.toFixed(2)}
                  </span>
                </div>

                <div className="control-caja-methods-grid">
                  {estadoCaja.metodos_pago.map((m) => (
                    <div 
                      key={m.metodo_pago_id} 
                      className={`method-stat-card ${m.es_efectivo ? 'method-stat-card--cash' : 'method-stat-card--digital'}`}
                    >
                      <div className="method-stat-card-top">
                        <div className="method-stat-icon-wrap">
                          {m.es_efectivo ? <Coins size={16} /> : <Building2 size={16} />}
                        </div>
                        <span className="method-stat-name">{m.nombre_metodo}</span>
                      </div>
                      <div className="method-stat-card-bottom">
                        <span className="method-stat-amount">${m.monto_esperado.toFixed(2)}</span>
                        <span className="method-stat-trx">
                          {m.cantidad_transacciones} {m.cantidad_transacciones === 1 ? 'cobro' : 'cobros'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FASE 2: AUDITORÍA DE MEDIOS DIGITALES */}
            <div className="control-caja-section">
              <div className="control-caja-section-title">
                <div className="control-caja-section-title-left">
                  <div className="section-title-icon-box section-title-icon-box--blue">
                    <Building2 size={16} />
                  </div>
                  <div>
                    <span className="section-title-text">Medios Digitales & Cuentas Bancarias</span>
                    <span className="section-title-sub">Verificación de transferencias, depósitos y cobros digitales</span>
                  </div>
                </div>
                {renderDiffBadge(digitalCalculations.descuadreTotal)}
              </div>

              {digitalCalculations.items.length > 0 ? (
                <div className="control-caja-digital-list">
                  {digitalCalculations.items.map((m) => {
                    const ajuste = ajustesDigitales[m.metodo_id];
                    const isChecked = Boolean(ajuste?.activo);

                    return (
                      <div key={m.metodo_id} className="control-caja-digital-card">
                        <div className="control-caja-digital-card-main">
                          <div className="digital-card-info">
                            <span className="digital-card-info-title">{m.nombre}</span>
                            <div className="digital-card-badges">
                              <span className="badge-transacciones">
                                <Receipt size={12} />
                                {m.transacciones} {m.transacciones === 1 ? 'Transacción' : 'Transacciones'}
                              </span>
                              <span className="badge-esperado">
                                Esperado en Sistema: ${m.monto_esperado.toFixed(2)}
                              </span>
                            </div>
                          </div>

                          <div className="digital-card-audit-controls">
                            <div className="digital-audit-input-container">
                              <label className="digital-audit-label">Monto Real en Banco:</label>
                              <div className="digital-input-currency-wrapper">
                                <span className="digital-input-currency-symbol">$</span>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  className="digital-input-field"
                                  placeholder="0.00"
                                  value={ajuste?.valorReal ?? ''}
                                  onChange={(e) => handleDigitalInputChange(m.metodo_id, e.target.value)}
                                />
                              </div>
                            </div>
                            {renderDiffBadge(m.descuadre)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="control-caja-empty-notice">
                  <CreditCard size={20} />
                  <span>No se registraron cobros digitales o transferencias durante este turno.</span>
                </div>
              )}
            </div>

            {/* FASE 3: CONTEO DE EFECTIVO FÍSICO */}
            <div className="control-caja-section">
              <div className="control-caja-section-title">
                <div className="control-caja-section-title-left">
                  <div className="section-title-icon-box section-title-icon-box--green">
                    <Coins size={16} />
                  </div>
                  <div>
                    <span className="section-title-text">Efectivo Físico en Gaveta (Desglose por Denominaciones)</span>
                    <span className="section-title-sub">Recuento detallado de monedas y billetes presentes en caja</span>
                  </div>
                </div>
                {renderDiffBadge(descuadreFisico)}
              </div>

              <div className="control-caja-efectivo-box">
                <div className="efectivo-box-header">
                  <div className="efectivo-box-header-item">
                    <span className="efectivo-header-label">Efectivo Teórico en Gaveta:</span>
                    <span className="efectivo-header-val text-primary">
                      ${totalEsperadoEfectivo.toFixed(2)}
                    </span>
                    <span className="efectivo-header-breakdown">
                      (${estadoCaja?.monto_inicial.toFixed(2)} Fondo + ${(efectivoMetodo?.monto_esperado || 0).toFixed(2)} Ventas · {efectivoMetodo?.cantidad_transacciones || 0} cobros)
                    </span>
                  </div>
                  <div className="efectivo-box-header-item efectivo-box-header-item--right">
                    <span className="efectivo-header-label">Total Físico Recontado:</span>
                    <span className="efectivo-header-val text-success">
                      ${totalFisicoReal.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="denominaciones-grid-container">
                  {/* Columna Monedas */}
                  <div className="denominaciones-column">
                    <div className="denominaciones-col-header">
                      <div className="denominaciones-icon-pill denominaciones-icon-pill--warning">
                        <Coins size={14} />
                      </div>
                      <span className="denominaciones-col-title">Monedas</span>
                    </div>
                    <div className="denominaciones-list">
                      {DENOMINACIONES.filter((d) => d.tipo === 'moneda').map((d) => {
                        const qty = Number(conteoDenominaciones[d.id] || 0);
                        const sub = qty * d.valor;
                        return (
                          <div key={d.id} className="denominacion-row">
                            <span className="denominacion-label">{d.label}</span>
                            <div className="denominacion-input-wrapper">
                              <input
                                type="text"
                                inputMode="numeric"
                                placeholder="0"
                                value={conteoDenominaciones[d.id] || ''}
                                onChange={(e) => handleDenominacionChange(d.id, e.target.value)}
                                className="denominacion-input"
                              />
                            </div>
                            <span className="denominacion-subtotal">${sub.toFixed(2)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Columna Billetes */}
                  <div className="denominaciones-column">
                    <div className="denominaciones-col-header">
                      <div className="denominaciones-icon-pill denominaciones-icon-pill--success">
                        <Banknote size={14} />
                      </div>
                      <span className="denominaciones-col-title">Billetes</span>
                    </div>
                    <div className="denominaciones-list">
                      {DENOMINACIONES.filter((d) => d.tipo === 'billete').map((d) => {
                        const qty = Number(conteoDenominaciones[d.id] || 0);
                        const sub = qty * d.valor;
                        return (
                          <div key={d.id} className="denominacion-row">
                            <span className="denominacion-label">{d.label}</span>
                            <div className="denominacion-input-wrapper">
                              <input
                                type="text"
                                inputMode="numeric"
                                placeholder="0"
                                value={conteoDenominaciones[d.id] || ''}
                                onChange={(e) => handleDenominacionChange(d.id, e.target.value)}
                                className="denominacion-input"
                              />
                            </div>
                            <span className="denominacion-subtotal">${sub.toFixed(2)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="efectivo-box-totals-footer">
                  <span className="efectivo-footer-text">
                    Balance de Efectivo (Recontado vs. Esperado en Gaveta):
                  </span>
                  {renderDiffBadge(descuadreFisico)}
                </div>
              </div>
            </div>

            {/* FASE 4: CONSOLIDACIÓN GLOBAL */}
            <div className="control-caja-consolidacion-card">
              <div className="consolidacion-card-header">
                <div className="flex-align-center gap-sm">
                  <Layers size={16} className="text-primary" />
                  <span className="consolidacion-card-title">Consolidación General & Auditoría Contable</span>
                </div>
                {renderDiffBadge(consolidacionGlobal.descuadreGlobal)}
              </div>

              <div className="consolidacion-grid">
                <div className="consolidacion-metric">
                  <span className="consolidacion-metric-title">Gran Total Esperado</span>
                  <span className="consolidacion-metric-value">
                    ${consolidacionGlobal.totalEsperadoGlobal.toFixed(2)}
                  </span>
                  <span className="consolidacion-metric-sub">
                    Fondo + Ventas Efectivo + Digitales
                  </span>
                </div>
                <div className="consolidacion-metric">
                  <span className="consolidacion-metric-title">Gran Total Recontado</span>
                  <span className="consolidacion-metric-value text-primary">
                    ${consolidacionGlobal.totalRealGlobal.toFixed(2)}
                  </span>
                  <span className="consolidacion-metric-sub">
                    Físico en mano + Cuentas bancarias
                  </span>
                </div>
                <div className="consolidacion-metric">
                  <span className="consolidacion-metric-title">Descuadre en Gaveta</span>
                  <span className={`consolidacion-metric-value ${Math.abs(descuadreFisico) < 0.01 ? 'text-success' : descuadreFisico > 0 ? 'text-info' : 'text-error'}`}>
                    {descuadreFisico >= 0 ? `+$${descuadreFisico.toFixed(2)}` : `-$${Math.abs(descuadreFisico).toFixed(2)}`}
                  </span>
                  <span className="consolidacion-metric-sub">
                    Físico real vs. Efectivo teórico
                  </span>
                </div>
                <div className="consolidacion-metric">
                  <span className="consolidacion-metric-title">Descuadre Digital</span>
                  <span className={`consolidacion-metric-value ${Math.abs(digitalCalculations.descuadreTotal) < 0.01 ? 'text-success' : digitalCalculations.descuadreTotal > 0 ? 'text-info' : 'text-error'}`}>
                    {digitalCalculations.descuadreTotal >= 0 
                      ? `+$${digitalCalculations.descuadreTotal.toFixed(2)}` 
                      : `-$${Math.abs(digitalCalculations.descuadreTotal).toFixed(2)}`}
                  </span>
                  <span className="consolidacion-metric-sub">
                    App bancaria vs. Cobros en sistema
                  </span>
                </div>
              </div>

              {Math.abs(consolidacionGlobal.descuadreGlobal) < 0.01 ? (
                <div className="consolidacion-global-alert consolidacion-global-alert--cuadrado">
                  <CheckCircle2 size={18} />
                  <span>¡Caja Perfectamente Cuadrada! Todos los fondos físicos y bancarios concuerdan al 100% con los registros contables.</span>
                </div>
              ) : consolidacionGlobal.descuadreGlobal > 0 ? (
                <div className="consolidacion-global-alert consolidacion-global-alert--sobrante">
                  <TrendingUp size={18} />
                  <span>Sobrante Total de +${consolidacionGlobal.descuadreGlobal.toFixed(2)} registrado entre efectivo y cuentas bancarias. Este valor quedará asentado en la auditoría inmutable de cierre.</span>
                </div>
              ) : (
                <div className="consolidacion-global-alert consolidacion-global-alert--descuadre">
                  <AlertTriangle size={18} />
                  <span>Faltante Total de -${Math.abs(consolidacionGlobal.descuadreGlobal).toFixed(2)} detectado. Se guardará constancia en el historial de arqueos para control administrativo.</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};
