import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFechaFinPlan,
  parseCalendarDate,
  getNowEcuador,
  getEcuadorDateString,
  toIsoAuditTimestamp,
} from '../../utils/dateUtils';

describe('L1: Unit Tests - dateUtils (date-fns engine)', () => {
  it('calculateFechaFinPlan debe sumar meses exactamente para MENSUAL', () => {
    const start = new Date(2026, 0, 15);
    const end = calculateFechaFinPlan(start, 'MENSUAL', 1);
    assert.equal(end.getFullYear(), 2026);
    assert.equal(end.getMonth(), 1); // Febrero (0-indexed)
    assert.equal(end.getDate(), 15);
  });

  it('calculateFechaFinPlan debe calcular 1 año para ANUAL', () => {
    const start = new Date(2026, 4, 10);
    const end = calculateFechaFinPlan(start, 'ANUAL', 1);
    assert.equal(end.getFullYear(), 2027);
    assert.equal(end.getMonth(), 4);
    assert.equal(end.getDate(), 10);
  });

  it('calculateFechaFinPlan para clase suelta debe vencer al final del día', () => {
    const start = new Date(2026, 2, 10);
    const end = calculateFechaFinPlan(start, 'CLASE_SUELTA', 1);
    assert.equal(end.getDate(), 10);
    assert.equal(end.getHours(), 23);
    assert.equal(end.getMinutes(), 59);
  });

  it('parseCalendarDate debe anclar la fecha a mediodía UTC para evitar desfases UTC-5', () => {
    const d = parseCalendarDate('2026-07-20');
    assert.notEqual(d, null);
    if (d) {
      assert.equal(d.getUTCFullYear(), 2026);
      assert.equal(d.getUTCMonth(), 6); // Julio
      assert.equal(d.getUTCDate(), 20);
      assert.equal(d.getUTCHours(), 12);
    }
  });

  it('getEcuadorDateString debe retornar string en formato YYYY-MM-DD', () => {
    const dateStr = getEcuadorDateString();
    assert.match(dateStr, /^\d{4}-\d{2}-\d{2}$/);
  });

  it('toIsoAuditTimestamp debe retornar timestamp ISO válido', () => {
    const ts = toIsoAuditTimestamp();
    assert.match(ts, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });
});
