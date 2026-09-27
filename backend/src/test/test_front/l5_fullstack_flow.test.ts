import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../../db';
import { startTestServer, type TestServerContext } from '../helpers/testServer';
import { createAuthHeaders } from '../helpers/testAuth';

describe('L5: Fullstack System Workflow (Frontend POS Simulation -> API -> Database -> Kardex)', () => {
  let server: TestServerContext;
  let usuarioId: number;
  let cajaId: number;
  let productoId: number;
  let metodoPagoId: number;
  let ventaCreadaId: number | null = null;
  const initialStock = 25;
  const soldQty = 3;

  before(async () => {
    server = await startTestServer();

    // 1. Obtener o crear usuario
    const user = await prisma.usuario.findFirst() ||
      await prisma.usuario.create({
        data: {
          username: `pos_user_${Date.now()}`,
          password_hash: 'HashTest123!',
          rol: 'SUPERADMIN',
        },
      });
    usuarioId = user.id;

    // 2. Crear caja abierta
    const caja = await prisma.caja.create({
      data: {
        usuario_id: usuarioId,
        monto_inicial: 50.00,
      },
    });
    cajaId = caja.id;

    // 3. Crear marca y proveedor
    const marca = await prisma.marca.findFirst({ where: { eliminado: false } }) ||
      await prisma.marca.create({ data: { nombre: `POS_MARCA_${Date.now()}` } });

    const prov = await prisma.proveedor.findFirst({ where: { eliminado: false } }) ||
      await prisma.proveedor.create({
        data: {
          nombre_empresa: `POS_PROV_${Date.now()}`,
          nombre_proveedor: 'Proveedor POS',
          telefono_empresa: '0987654321',
          ubicacion_empresa: 'Quito, Ecuador',
        },
      });

    // 4. Crear producto para POS
    const prod = await prisma.producto.create({
      data: {
        nombre: `POS_PROD_${Date.now()}`,
        marca_id: marca.id,
        proveedor_id: prov.id,
        precio_costo: 500,
        precio_1: 1200,
        stock: initialStock,
      },
    });
    productoId = prod.id;

    // 5. Metodo de pago
    const mp = await prisma.metodoPago.findFirst() ||
      await prisma.metodoPago.create({ data: { nombre: 'EFECTIVO' } });
    metodoPagoId = mp.id;
  });

  after(async () => {
    try {
      if (productoId) {
        await prisma.movimientoInventario.deleteMany({ where: { producto_id: productoId } });
      }
      if (ventaCreadaId) {
        await prisma.pago.deleteMany({ where: { venta_id: ventaCreadaId } });
        await prisma.detalleVenta.deleteMany({ where: { venta_id: ventaCreadaId } });
        await prisma.venta.delete({ where: { id: ventaCreadaId } });
      }
      if (productoId) {
        await prisma.producto.delete({ where: { id: productoId } });
      }
      if (cajaId) {
        await prisma.caja.delete({ where: { id: cajaId } });
      }
    } catch {
      // Ignorar errores de limpieza si las entidades ya fueron eliminadas
    }
  });

  it('Paso 1: Frontend consulta catálogo de productos disponibles', async () => {
    const headers = createAuthHeaders({ id: usuarioId });
    const res = await server.fetch('/api/v1/productos', { headers });
    assert.equal(res.status, 200);
    const json = await res.json();
    const productos = json.data || (Array.isArray(json) ? json : json.productos);
    assert.ok(Array.isArray(productos));

    const item = productos.find((p: any) => p.id === productoId);
    assert.ok(item, 'Producto creado debe figurar en el catálogo devuelto');
    assert.equal(item.stock, initialStock);
  });

  it('Paso 2: Frontend envía orden de compra POS y backend procesa la transacción', async () => {
    const headers = createAuthHeaders({ id: usuarioId });
    const totalVenta = soldQty * 12.00;

    const payload = {
      tipo_comprobante: 'NOTA_VENTA',
      caja_id: cajaId,
      subtotal: totalVenta,
      total: totalVenta,
      detalles: [
        {
          producto_id: productoId,
          cantidad: soldQty,
          precio_unitario: 12.00,
          subtotal: totalVenta,
        },
      ],
      pagos: [
        {
          metodo_pago_id: metodoPagoId,
          monto: totalVenta,
        },
      ],
    };

    const res = await server.fetch('/api/v1/ventas', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    assert.ok(res.status === 200 || res.status === 201, `Status debe ser 200 o 201, recibido ${res.status}`);
    const data = await res.json();
    ventaCreadaId = data.data?.id || data.id;
    assert.ok(ventaCreadaId, 'Respuesta debe retornar el ID de la venta creada');
  });

  it('Paso 3: Verificación de Kardex y decremento atómico de stock en base de datos', async () => {
    assert.ok(ventaCreadaId, 'Se requiere venta creada previa');

    // 1. Verificar stock actualizado del producto
    const prodActualizado = await prisma.producto.findUnique({
      where: { id: productoId },
    });
    assert.equal(prodActualizado?.stock, initialStock - soldQty);

    // 2. Verificar registro Kardex (MovimientoInventario)
    const kardex = await prisma.movimientoInventario.findFirst({
      where: {
        producto_id: productoId,
        tipo: 'SALIDA_VENTA',
        motivo: { contains: String(ventaCreadaId) },
      },
    });
    assert.ok(kardex, 'Kardex debe reflejar la salida de inventario generada por la venta');
    assert.equal(kardex.tipo, 'SALIDA_VENTA');
    assert.equal(kardex.cantidad, soldQty);
  });
});
