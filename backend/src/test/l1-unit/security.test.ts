import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { containsSqlInjection } from '../../utils/security';

describe('L1: Unit Tests - security (SQL Injection Defense & Zero False Positives)', () => {
  it('debe detectar patrones reales de inyección SQL destructiva', () => {
    assert.equal(containsSqlInjection("admin' OR 1=1 --"), true);
    assert.equal(containsSqlInjection('UNION SELECT null, username, password FROM users'), true);
    assert.equal(containsSqlInjection('; DROP TABLE usuarios; --'), true);
    assert.equal(containsSqlInjection('1; TRUNCATE TABLE ventas;'), true);
  });

  it('NO debe generar falsos positivos con almohadillas (#) ni comillas en nombres legítimos', () => {
    // Colores Hexadecimales
    assert.equal(containsSqlInjection('#ffffff'), false);
    assert.equal(containsSqlInjection('#1E293B'), false);
    // Hashtags o códigos de comprobante
    assert.equal(containsSqlInjection('REF#12345'), false);
    // Nombres legítimos con apóstrofe
    assert.equal(containsSqlInjection("D'Angelo"), false);
    assert.equal(containsSqlInjection("O'Connor"), false);
  });

  it('debe inspeccionar objetos y estructuras anidadas', () => {
    const maliciousPayload = {
      cliente: {
        nombre: 'Carlos',
        query: 'OR 1 = 1',
      },
    };
    assert.equal(containsSqlInjection(maliciousPayload), true);

    const safePayload = {
      cliente: {
        nombre: "O'Brien",
        color: '#FF5733',
      },
    };
    assert.equal(containsSqlInjection(safePayload), false);
  });
});
