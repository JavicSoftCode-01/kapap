/**
 * Utilidades centralizadas para manejo robusto de fechas y zonas horarias (ISO 8601)
 * Diseñado bajo estándares de ingeniería y consistencia transaccional.
 * Potenciado con date-fns para cálculos exactos de fin de mes y años bisiestos.
 */

import {
  addDays,
  addMonths,
  addYears,
  setHours,
  setMinutes,
  setSeconds,
  setMilliseconds,
  isValid,
  parseISO,
  format,
} from 'date-fns';

/**
 * Normaliza fechas de calendario (como fecha de ingreso, fechas de corte, fechas de vencimiento)
 * anclándolas a mediodía UTC (12:00:00Z).
 * 
 * Evita el desfase de día común en zonas horarias negativas (América/Pacífico UTC-5)
 * donde una medianoche UTC (00:00:00Z) se convertía erróneamente en el día anterior.
 */
export function parseCalendarDate(val: string | Date | null | undefined): Date | null {
  if (!val) return null;
  if (val instanceof Date) {
    if (!isValid(val)) return null;
    return new Date(Date.UTC(val.getUTCFullYear(), val.getUTCMonth(), val.getUTCDate(), 12, 0, 0));
  }

  const clean = String(val).trim().split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3) {
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
      return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    }
  }

  const parsed = parseISO(String(val));
  return isValid(parsed) ? parsed : null;
}

/**
 * Obtiene la estampa de tiempo UTC ISO 8601 estricta para eventos de auditoría y trazabilidad.
 */
export function toIsoAuditTimestamp(d: Date = new Date()): string {
  return d.toISOString();
}

/**
 * Retorna un objeto Date con la fecha y hora actual exacta calibrada a Ecuador (UTC-5).
 * Neutraliza el 'bug de medianoche' de husos horarios y entornos de servidor divergentes.
 */
export function getNowEcuador(): Date {
  const now = new Date();
  const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
  const ecuadorOffsetMs = -5 * 3600000;
  return new Date(utcMs + ecuadorOffsetMs);
}

/**
 * Retorna la fecha actual en formato 'YYYY-MM-DD' según la hora de Ecuador (UTC-5).
 */
export function getEcuadorDateString(d: Date = new Date()): string {
  const nowEc = getNowEcuador();
  return format(nowEc, 'yyyy-MM-dd');
}

/**
 * Calcula la fecha de finalización (fecha_fin) sumando matemáticamente el lapso según el tipo_plan
 * multiplicado por la cantidad de periodos adquiridos (ej. cantidad = 3 meses).
 * Utiliza date-fns para garantizar precisión absoluta en meses con 28, 30 o 31 días.
 */
export function calculateFechaFinPlan(fechaInicio: Date, tipoPlan: string, cantidad: number = 1): Date {
  const tipoUpper = (tipoPlan || '').toUpperCase().trim();
  const qty = Math.max(1, Number(cantidad) || 1);

  if (
    tipoUpper.includes('CLASE') ||
    tipoUpper.includes('SUELTA') ||
    tipoUpper.includes('INDIVIDUAL') ||
    tipoUpper.includes('DIARIO') ||
    tipoUpper.includes('DIA')
  ) {
    // Clase Suelta / Individual: Expira al final del día (23:59:59.999).
    const finDias = addDays(fechaInicio, qty - 1);
    return setMilliseconds(setSeconds(setMinutes(setHours(finDias, 23), 59), 59), 999);
  }

  if (tipoUpper.includes('BIMESTRAL')) {
    return addMonths(fechaInicio, 2 * qty);
  }

  if (tipoUpper.includes('TRIMESTRAL')) {
    return addMonths(fechaInicio, 3 * qty);
  }

  if (tipoUpper.includes('SEMESTRAL')) {
    return addMonths(fechaInicio, 6 * qty);
  }

  if (tipoUpper.includes('ANUAL') || tipoUpper.includes('ANO') || tipoUpper.includes('AÑO')) {
    return addYears(fechaInicio, 1 * qty);
  }

  // Por defecto 1 mes estándar por cada unidad
  return addMonths(fechaInicio, 1 * qty);
}

/**
 * Calcula el ciclo de nómina continuo de fecha a fecha según la modalidad pactada:
 * - SEMANAL: 7 días continuos (inicio + 6 días).
 * - QUINCENAL: 15 días continuos (inicio + 14 días).
 * - MENSUAL: 1 mes continuo (inicio + 1 mes calendario - 1 día).
 * - POR_HORA: 15 días continuos como corte estándar por defecto.
 */
export function calculateCicloNomina(
  fechaInicio: Date,
  frecuencia: string
): { fechaInicio: Date; fechaFin: Date; dias: number } {
  const freq = (frecuencia || 'MENSUAL').toUpperCase().trim();
  const inicio = parseCalendarDate(fechaInicio) || new Date(fechaInicio);

  if (freq === 'SEMANAL') {
    const fin = addDays(inicio, 6);
    return { fechaInicio: inicio, fechaFin: fin, dias: 7 };
  }

  if (freq === 'QUINCENAL') {
    const fin = addDays(inicio, 14);
    return { fechaInicio: inicio, fechaFin: fin, dias: 15 };
  }

  if (freq === 'POR_HORA') {
    const fin = addDays(inicio, 14);
    return { fechaInicio: inicio, fechaFin: fin, dias: 15 };
  }

  // MENSUAL: Exactamente 1 mes continuo (ej: 19 de Octubre al 18 de Noviembre)
  const finMes = addDays(addMonths(inicio, 1), -1);
  const diffTime = finMes.getTime() - inicio.getTime();
  const dias = Math.max(1, Math.round(diffTime / (1000 * 3600 * 24)) + 1);
  return { fechaInicio: inicio, fechaFin: finMes, dias };
}

/**
 * Calcula la fecha de vencimiento de un contrato laboral a plazo fijo
 * sumando exactamente la cantidad de meses pactados (1, 3, 6, 12 meses).
 */
export function calculateFechaFinContrato(
  fechaInicio: Date,
  duracionMeses: number
): Date {
  const inicio = parseCalendarDate(fechaInicio) || new Date(fechaInicio);
  return addMonths(inicio, Math.max(1, duracionMeses));
}

