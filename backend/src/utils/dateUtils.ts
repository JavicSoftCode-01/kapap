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
