/**
 * Utilidades de dominio para cálculo y validación de horarios y disciplinas en Frontend.
 * Consistente 100% con backend/src/utils/scheduleUtils.ts (DRY).
 */

export const normalizeDay = (d: string): string => {
  if (!d) return '';
  return d
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
};

export const parseDaysList = (diasStr: string): string[] => {
  if (!diasStr) return [];
  return diasStr
    .split(/[,/-]+/)
    .map(normalizeDay)
    .filter(Boolean);
};

export const doDaysOverlap = (dias1: string, dias2: string): boolean => {
  const set1 = new Set(parseDaysList(dias1));
  const list2 = parseDaysList(dias2);
  return list2.some((d) => set1.has(d));
};

export const timeToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  const [hStr, mStr] = timeStr.trim().split(':');
  const h = parseInt(hStr, 10) || 0;
  const m = parseInt(mStr, 10) || 0;
  return h * 60 + m;
};

export const doHoursOverlap = (
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean => {
  const s1 = timeToMinutes(start1);
  const e1 = timeToMinutes(end1);
  const s2 = timeToMinutes(start2);
  const e2 = timeToMinutes(end2);
  return s1 < e2 && e1 > s2;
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
