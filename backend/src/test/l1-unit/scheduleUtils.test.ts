import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeDay,
  parseDaysList,
  doDaysOverlap,
  timeToMinutes,
  doHoursOverlap,
  isClaseSueltaPlan,
} from '../../utils/scheduleUtils';

describe('L1: Unit Tests - scheduleUtils', () => {
  it('normalizeDay debe normalizar tildes y mayúsculas', () => {
    assert.equal(normalizeDay('Miércoles'), 'miercoles');
    assert.equal(normalizeDay('SÁBADO'), 'sabado');
    assert.equal(normalizeDay('  Lunes  '), 'lunes');
  });

  it('parseDaysList debe tokenizar días separados por coma o barra', () => {
    const list = parseDaysList('Lunes, Miércoles, Viernes');
    assert.deepEqual(list, ['lunes', 'miercoles', 'viernes']);

    const listSlash = parseDaysList('Martes / Jueves');
    assert.deepEqual(listSlash, ['martes', 'jueves']);
  });

  it('doDaysOverlap debe detectar solapamiento de días', () => {
    assert.equal(doDaysOverlap('Lunes, Miércoles', 'Miércoles, Viernes'), true);
    assert.equal(doDaysOverlap('Lunes, Miércoles', 'Martes, Jueves'), false);
    assert.equal(doDaysOverlap('', 'Lunes'), false);
  });

  it('timeToMinutes debe convertir cadenas HH:mm a minutos', () => {
    assert.equal(timeToMinutes('08:00'), 480);
    assert.equal(timeToMinutes('17:30'), 1050);
    assert.equal(timeToMinutes('00:00'), 0);
  });

  it('doHoursOverlap debe calcular correctamente colisiones horarias', () => {
    // 08:00 - 10:00 vs 09:00 - 11:00 (Solapan)
    assert.equal(doHoursOverlap('08:00', '10:00', '09:00', '11:00'), true);
    // 08:00 - 10:00 vs 10:00 - 12:00 (Frontera contigua: No solapan)
    assert.equal(doHoursOverlap('08:00', '10:00', '10:00', '12:00'), false);
    // 08:00 - 09:00 vs 11:00 - 12:00 (Disjuntos: No solapan)
    assert.equal(doHoursOverlap('08:00', '09:00', '11:00', '12:00'), false);
  });

  it('isClaseSueltaPlan debe identificar planes de clase suelta', () => {
    assert.equal(isClaseSueltaPlan('CLASE_SUELTA'), true);
    assert.equal(isClaseSueltaPlan('Clase Suelta'), true);
    assert.equal(isClaseSueltaPlan('MENSUAL'), false);
    assert.equal(isClaseSueltaPlan(undefined), false);
  });
});
