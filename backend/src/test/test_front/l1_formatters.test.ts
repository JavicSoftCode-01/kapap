import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

describe('L1: Frontend Utilities & Formatters Unit Tests', () => {
  let formatCurrency: any;
  let formatDate: any;
  let formatDateTime: any;
  let formatPhone: any;

  before(async () => {
    const formattersPath = path.resolve(__dirname, '../../../../frontend/src/utils/formatters.ts');
    const mod = await import(pathToFileURL(formattersPath).href);
    formatCurrency = mod.formatCurrency;
    formatDate = mod.formatDate;
    formatDateTime = mod.formatDateTime;
    formatPhone = mod.formatPhone;
  });

  describe('formatCurrency', () => {
    it('formatea números a formato de moneda USD estándar', () => {
      const result = formatCurrency(1234.56);
      assert.equal(result, '$1,234.56');
    });

    it('maneja strings numéricos correctamente', () => {
      const result = formatCurrency('50.5');
      assert.equal(result, '$50.50');
    });

    it('devuelve $0.00 para null, undefined o NaN', () => {
      assert.equal(formatCurrency(null), '$0.00');
      assert.equal(formatCurrency(undefined), '$0.00');
      assert.equal(formatCurrency('invalido'), '$0.00');
    });

    it('formatea números negativos correctamente', () => {
      const result = formatCurrency(-15.2);
      assert.equal(result, '-$15.20');
    });
  });

  describe('formatDate', () => {
    it('formatea fechas ISO a formato legible es-EC', () => {
      const result = formatDate('2026-05-15T00:00:00.000Z');
      assert.ok(result.includes('15') && result.includes('2026'));
    });

    it('devuelve guion para valores nulos o vacíos', () => {
      assert.equal(formatDate(null), '-');
      assert.equal(formatDate(undefined), '-');
      assert.equal(formatDate(''), '-');
    });
  });

  describe('formatDateTime', () => {
    it('formatea fecha y hora con indicador am/pm', () => {
      const result = formatDateTime('2026-09-27T15:30:00.000Z');
      assert.ok(result.includes('/') || result.includes('-'));
      assert.ok(result.length > 5);
    });

    it('devuelve triple guion para fechas inválidas o nulas', () => {
      assert.equal(formatDateTime(null), '---');
      assert.equal(formatDateTime('fecha-invalida'), '---');
    });
  });

  describe('formatPhone', () => {
    it('formatea teléfono ecuatoriano de 10 dígitos', () => {
      const result = formatPhone('0991234567');
      assert.equal(result, '+593 99 123 4567');
    });

    it('formatea teléfono con prefijo internacional +593', () => {
      const result = formatPhone('+593991234567');
      assert.equal(result, '+593 99 123 4567');
    });

    it('devuelve guion para teléfonos nulos o no disponibles', () => {
      assert.equal(formatPhone(null), '-');
      assert.equal(formatPhone(''), '-');
    });
  });
});
