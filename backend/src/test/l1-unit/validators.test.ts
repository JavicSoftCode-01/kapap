import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCedulaEcuador,
  validateRucCedulaEcuador,
  validateNombreCompleto,
  validateDescripcionTextarea,
} from '../../utils/validators';

describe('L1: Unit Tests - validators (Reglas Ecuador y Negocio)', () => {
  it('validateCedulaEcuador debe validar algoritmo módulo 10 de Ecuador', () => {
    // Cédulas válidas ecuatorianas de prueba conocidas
    assert.equal(validateCedulaEcuador('1710034065'), true);
    assert.equal(validateCedulaEcuador('0924986227'), true);

    // Cédula inválida (dígito verificador incorrecto)
    assert.equal(validateCedulaEcuador('1710034069'), false);
    // Provincia fuera de rango (30 no existe)
    assert.equal(validateCedulaEcuador('3010034065'), false);
    // Longitud incorrecta
    assert.equal(validateCedulaEcuador('171003'), false);
    assert.equal(validateCedulaEcuador(''), false);
  });

  it('validateRucCedulaEcuador debe validar RUC de personas naturales con 001', () => {
    // 10 dígitos cédula válida
    assert.equal(validateRucCedulaEcuador('1710034065'), true);
    // 13 dígitos terminado en 001
    assert.equal(validateRucCedulaEcuador('1710034065001'), true);
    // 13 dígitos con sucursal inválida
    assert.equal(validateRucCedulaEcuador('1710034065002'), false);
  });

  it('validateNombreCompleto debe validar formato de nombres', () => {
    assert.equal(validateNombreCompleto('Juan Pérez'), true);
    assert.equal(validateNombreCompleto('María José Castro'), true);
    assert.equal(validateNombreCompleto('A'), false); // muy corto
    assert.equal(validateNombreCompleto('Juan123'), false); // números
  });

  it('validateDescripcionTextarea debe respetar el límite máximo de caracteres', () => {
    assert.equal(validateDescripcionTextarea('Descripción corta', 150), true);
    assert.equal(validateDescripcionTextarea(null, 150), true);
    assert.equal(validateDescripcionTextarea('a'.repeat(151), 150), false);
  });
});
