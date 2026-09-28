/**
 * Utilidades de dominio para cálculo y validación de horarios y disciplinas.
 * Elimina código duplicado entre controladores y componentes (100% DRY).
 */

export const normalizeDay = (day: string): string => {
  if (!day) return '';
  return day
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
};

export const parseDaysList = (daysStr: string): string[] => {
  if (!daysStr) return [];
  return daysStr
    .split(/[,/-]+/)
    .map((d) => normalizeDay(d))
    .filter(Boolean);
};

export const doDaysOverlap = (daysAStr: string, daysBStr: string): boolean => {
  const daysA = parseDaysList(daysAStr);
  const daysB = parseDaysList(daysBStr);
  return daysA.some((da) => daysB.some((db) => da.includes(db) || db.includes(da)));
};

export const timeToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  const parts = timeStr.trim().split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return h * 60 + m;
};

export const doHoursOverlap = (
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean => {
  const sA = timeToMinutes(startA);
  const eA = timeToMinutes(endA);
  const sB = timeToMinutes(startB);
  const eB = timeToMinutes(endB);
  return sA < eB && eA > sB;
};

export const isClaseSueltaPlan = (tipoPlan?: string | null): boolean => {
  if (!tipoPlan) return false;
  const t = tipoPlan.toUpperCase().trim();
  return (
    t.includes('CLASE') ||
    t.includes('SUELTA') ||
    t.includes('INDIVIDUAL') ||
    t.includes('DIARIO') ||
    t.includes('DIA')
  );
};
