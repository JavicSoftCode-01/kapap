import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, type TestServerContext } from '../helpers/testServer';
import { createAuthHeaders } from '../helpers/testAuth';

describe('L4: Schema Parity & Contract Tests (Frontend Types vs Backend Responses)', () => {
  let server: TestServerContext;

  before(async () => {
    server = await startTestServer();
  });

  it('contrato Categoria: coincide con interfaz frontend Categoria (id, nombre, estado)', async () => {
    const headers = createAuthHeaders();
    const res = await server.fetch('/api/v1/categorias', { headers });
    assert.equal(res.status, 200);
    const json = await res.json();
    const categorias = json.data || json;
    assert.ok(Array.isArray(categorias));

    if (categorias.length > 0) {
      const cat = categorias[0];
      assert.equal(typeof cat.id, 'number');
      assert.equal(typeof cat.nombre, 'string');
      assert.equal(typeof cat.estado, 'boolean');
      if (cat.descripcion !== null && cat.descripcion !== undefined) {
        assert.equal(typeof cat.descripcion, 'string');
      }
    }
  });

  it('contrato Marca: coincide con interfaz frontend Marca (id, nombre, estado)', async () => {
    const headers = createAuthHeaders();
    const res = await server.fetch('/api/v1/marcas', { headers });
    assert.equal(res.status, 200);
    const json = await res.json();
    const marcas = json.data || json;
    assert.ok(Array.isArray(marcas));

    if (marcas.length > 0) {
      const marca = marcas[0];
      assert.equal(typeof marca.id, 'number');
      assert.equal(typeof marca.nombre, 'string');
      assert.equal(typeof marca.estado, 'boolean');
    }
  });

  it('contrato Producto: contiene campos requeridos por catálogo POS e inventario', async () => {
    const headers = createAuthHeaders();
    const res = await server.fetch('/api/v1/productos', { headers });
    assert.equal(res.status, 200);
    const json = await res.json();
    const productos = json.data || (Array.isArray(json) ? json : json.productos);
    assert.ok(Array.isArray(productos));

    if (productos.length > 0) {
      const prod = productos[0];
      assert.equal(typeof prod.id, 'number');
      assert.equal(typeof prod.nombre, 'string');
      assert.ok('stock' in prod, 'Producto debe tener campo stock');
      assert.ok('precio_1' in prod || 'precio' in prod, 'Producto debe tener campo precio');
    }
  });

  it('seguridad de contrato Usuario: omite password_hash en respuestas para el frontend', async () => {
    const headers = createAuthHeaders({ rol: 'ADMIN' });
    const res = await server.fetch('/api/v1/auth/usuarios', { headers });
    assert.equal(res.status, 200);
    const json = await res.json();
    const usuarios = json.data || (Array.isArray(json) ? json : json.usuarios);
    assert.ok(Array.isArray(usuarios));

    if (usuarios.length > 0) {
      const user = usuarios[0];
      assert.equal(typeof user.id, 'number');
      assert.equal(typeof user.username, 'string');
      assert.equal(typeof user.rol, 'string');
      // Verificación de seguridad crítica: el frontend nunca debe recibir password_hash
      assert.equal(user.password_hash, undefined, 'password_hash no debe exponerse al frontend');
    }
  });
});
