/**
 * Utilidades centralizadas para manejo robusto de fechas y zonas horarias (ISO 8601)
 * Diseñado bajo estándares de ingeniería y consistencia transaccional.
 */

/**
 * Normaliza fechas de calendario (como fecha de ingreso, fechas de corte, fechas de vencimiento)
 * anclándolas a mediodía UTC (12:00:00Z).
 * 
 * Esto evita el desfase de día común en zonas horarias negativas (América/Pacífico UTC-5 a UTC-10)
 * donde una medianoche UTC (00:00:00Z) se convertía erróneamente en el día anterior.
 */
export function parseCalendarDate(val: string | Date | null | undefined): Date | null {
  if (!val) return null;
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return null;
    const y = val.getUTCFullYear();
    const m = String(val.getUTCMonth() + 1).padStart(2, '0');
    const d = String(val.getUTCDate()).padStart(2, '0');
    return new Date(`${y}-${m}-${d}T12:00:00Z`);
  }

  const clean = String(val).trim().split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3) {
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
      const mm = String(m).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      return new Date(`${y}-${mm}-${dd}T12:00:00Z`);
    }
  }

  const parsed = new Date(val);
  return isNaN(parsed.getTime()) ? null : parsed;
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
  // Ecuador está permanentemente en UTC-5 (sin horario de verano)
  // Convertimos a string ISO en UTC y creamos la fecha equivalente con offset UTC-5
  const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
  const ecuadorOffsetMs = -5 * 3600000;
  return new Date(utcMs + ecuadorOffsetMs);
}

/**
 * Retorna la fecha actual en formato 'YYYY-MM-DD' según la hora de Ecuador (UTC-5).
 */
export function getEcuadorDateString(d: Date = new Date()): string {
  const utcMs = d.getTime() + (d.getTimezoneOffset() * 60000);
  const ecDate = new Date(utcMs - (5 * 3600000));
  const y = ecDate.getFullYear();
  const m = String(ecDate.getMonth() + 1).padStart(2, '0');
  const day = String(ecDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Calcula la fecha de finalización (fecha_fin) sumando matemáticamente el lapso según el tipo_plan
 * multiplicado por la cantidad de periodos adquiridos (ej. cantidad = 3 meses).
 * Soporta: Mensual (+1 mes * cant), Bimestral (+2 meses * cant), Trimestral (+3 meses * cant),
 * Semestral (+6 meses * cant), Anual (+12 meses * cant), Clase Suelta / Diario (+1 día * cant).
 */
export function calculateFechaFinPlan(fechaInicio: Date, tipoPlan: string, cantidad: number = 1): Date {
  const fin = new Date(fechaInicio);
  const tipoUpper = (tipoPlan || '').toUpperCase().trim();
  const qty = Math.max(1, Number(cantidad) || 1);

  if (tipoUpper.includes('CLASE') || tipoUpper.includes('SUELTA') || tipoUpper.includes('INDIVIDUAL') || tipoUpper.includes('DIARIO') || tipoUpper.includes('DIA')) {
    // Para Clase Suelta / Individual: Expira al final del día (23:59:59.999).
    // Si compró cantidad > 1 (ej. 3 clases), suma (cantidad - 1) días a la fecha_fin.
    fin.setDate(fin.getDate() + (qty - 1));
    fin.setHours(23, 59, 59, 999);
  } else if (tipoUpper.includes('MENSUAL') && !tipoUpper.includes('BIMESTRAL') && !tipoUpper.includes('TRIMESTRAL') && !tipoUpper.includes('SEMESTRAL')) {
    fin.setMonth(fin.getMonth() + (1 * qty));
  } else if (tipoUpper.includes('BIMESTRAL')) {
    fin.setMonth(fin.getMonth() + (2 * qty));
  } else if (tipoUpper.includes('TRIMESTRAL')) {
    fin.setMonth(fin.getMonth() + (3 * qty));
  } else if (tipoUpper.includes('SEMESTRAL')) {
    fin.setMonth(fin.getMonth() + (6 * qty));
  } else if (tipoUpper.includes('ANUAL') || tipoUpper.includes('ANO') || tipoUpper.includes('AÑO')) {
    fin.setFullYear(fin.getFullYear() + (1 * qty));
  } else {
    // Por defecto 1 mes estándar por cada unidad
    fin.setMonth(fin.getMonth() + (1 * qty));
  }

  return fin;
}
