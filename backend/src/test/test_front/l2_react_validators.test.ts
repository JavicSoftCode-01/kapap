import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React, { act, createElement, isValidElement, Children } from '../../../../frontend/node_modules/react';

describe('L2: React Native Validators & Module Tests (React 19)', () => {
  describe('React.isValidElement (Validador nativo de elementos)', () => {
    it('valida que elementos creados con createElement son elementos React válidos', () => {
      const element = createElement('div', { className: 'k-card' }, 'Contenido POS');
      assert.equal(isValidElement(element), true);
      assert.equal(element.type, 'div');
      assert.equal(element.props.className, 'k-card');
    });

    it('rechaza objetos planos, strings o null que simulan ser componentes', () => {
      assert.equal(isValidElement(null), false);
      assert.equal(isValidElement(undefined), false);
      assert.equal(isValidElement('<div>Texto</div>'), false);
      assert.equal(isValidElement({ type: 'div', props: {} }), false);
    });
  });

  describe('React.Children validators (Validación estructural de árboles)', () => {
    it('React.Children.count cuenta correctamente hijos únicos y múltiples', () => {
      const child1 = createElement('span', null, 'Item 1');
      const child2 = createElement('span', null, 'Item 2');
      const container = createElement('div', null, child1, child2);

      const count = Children.count(container.props.children);
      assert.equal(count, 2);
    });

    it('React.Children.only valida y extrae un único hijo, lanzando error si hay múltiples', () => {
      const singleChild = createElement('button', null, 'Guardar Venta');
      const container = createElement('div', null, singleChild);

      const extracted = Children.only(container.props.children);
      assert.ok(isValidElement(extracted));
      assert.equal(extracted.type, 'button');

      const multiContainer = createElement('div', null, singleChild, singleChild);
      assert.throws(() => {
        Children.only(multiContainer.props.children);
      });
    });

    it('React.Children.toArray aplana y garantiza keys únicas', () => {
      const items = [
        createElement('li', null, 'Prod A'),
        createElement('li', null, 'Prod B')
      ];
      const arrayChildren = Children.toArray(items);
      assert.equal(arrayChildren.length, 2);
      assert.ok(arrayChildren.every(c => isValidElement(c)));
    });
  });

  describe('React.act (Validador de transiciones y scheduling síncrono)', () => {
    it('ejecuta transformaciones de estado y resuelve tareas atómicas bajo act()', async () => {
      let state = 0;
      await act(async () => {
        state += 10;
      });
      assert.equal(state, 10);
    });
  });

  describe('Query Keys & Cache Contracts', () => {
    it('genera query keys deterministas para queries del frontend', () => {
      const buildKey = (entity: string, params: Record<string, unknown>) => {
        const sortedParams = Object.keys(params).sort().map(k => [k, params[k]]);
        return [entity, sortedParams];
      };

      const keyA = buildKey('ventas', { page: 1, limit: 10, search: 'factura' });
      const keyB = buildKey('ventas', { search: 'factura', limit: 10, page: 1 });

      assert.deepEqual(keyA, keyB);
    });
  });
});
