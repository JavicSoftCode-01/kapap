import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../../db';
import { VentasService } from '../../services/ventas.service';
import { disconnectTestDb } from '../helpers/testDb';

describe('L5: System Tests - Ciclo Completo de Venta y Kardex Transaccional', () => {
  let usuarioId: number;
  let cajaId: number;
  let productoId: number;
  let metodoPagoId: number;
  let ventaCreadaId: number | null = null;

  before(async () => {
    // 1. Obtener usuario de prueba
    const user = await prisma.usuario.findFirst() ||
      await prisma.usuario.create({
        data: {
          username: `sys_user_${Date.now()}`,
          password_hash: 'Password123!',
          rol: 'SUPERADMIN',
        },
      });
    usuarioId = user.id;

    // 2. Crear caja abierta de prueba
    const caja = await prisma.caja.create({
      data: {
        usuario_id: usuarioId,
        monto_inicial: 100.00,
      },
    });
    cajaId = caja.id;

    // 3. Crear marca y proveedor para producto
    const marca = await prisma.marca.findFirst({ where: { eliminado: false } }) ||
      await prisma.marca.create({ data: { nombre: `SYS_MARCA_${Date.now()}` } });

    const prov = await prisma.proveedor.findFirst({ where: { eliminado: false } }) ||
      await prisma.proveedor.create({
        data: {
          nombre_empresa: `SYS_PROV_${Date.now()}`,
          nombre_proveedor: 'Proveedor Sistema',
          telefono_empresa: '0987654321',
          ubicacion_empresa: 'Guayaquil, Ecuador',
        },
      });

    // 4. Crear producto con stock inicial 20 y PVP $15.00 (1500 centavos)
    const prod = await prisma.producto.create({
      data: {
        nombre: `SYS_PROD_${Date.now()}`,
        marca_id: marca.id,
        proveedor_id: prov.id,
        precio_costo: 800,
        precio_1: 1500,
        stock: 20,
      },
    });
    productoId = prod.id;

    // 5. Obtener método de pago
    const metodo = await prisma.metodoPago.findFirst({ where: { eliminado: false } }) ||
      await prisma.metodoPago.create({
        data: {
          nombre: 'Efectivo Sistema Test',
          calcula_vuelto: true,
        },
      });
    metodoPagoId = metodo.id;
  });

  it('debe ejecutar la venta completa: descontar stock, generar Kardex e insertar venta y pagos', async () => {
    const cantidadComprada = 2;
    const precioUnitario = 15.00;
    const totalEsperado = cantidadComprada * precioUnitario; // 30.00

    const resultado = await VentasService.processSale({
      caja_id: cajaId,
      usuario_id: usuarioId,
      detalles: [
        {
          producto_id: productoId,
          cantidad: cantidadComprada,
          precio_unitario: precioUnitario,
        },
      ],
      pagos: [
        {
          metodo_pago_id: metodoPagoId,
          monto: totalEsperado,
        },
      ],
    });

    assert.ok(resultado);
    assert.ok(resultado.id > 0);
    assert.equal(Number(resultado.total), totalEsperado);
    ventaCreadaId = resultado.id;

    // Verificar decremento de stock: 20 - 2 = 18
    const productoActualizado = await prisma.producto.findUnique({
      where: { id: productoId },
    });
    assert.equal(productoActualizado?.stock, 18);

    // Verificar movimiento de inventario Kardex generado
    const kardex = await prisma.movimientoInventario.findFirst({
      where: {
        producto_id: productoId,
        tipo: 'SALIDA_VENTA',
      },
    });
    assert.notEqual(kardex, null);
    assert.equal(kardex?.cantidad, cantidadComprada);

    // Verificar registro de pago vinculado
    const pago = await prisma.pago.findFirst({
      where: { venta_id: resultado.id },
    });
    assert.notEqual(pago, null);
    assert.equal(Number(pago?.monto), totalEsperado);
  });

  after(async () => {
    if (ventaCreadaId) {
      await prisma.pago.deleteMany({ where: { venta_id: ventaCreadaId } }).catch(() => {});
      await prisma.detalleVenta.deleteMany({ where: { venta_id: ventaCreadaId } }).catch(() => {});
      await prisma.venta.delete({ where: { id: ventaCreadaId } }).catch(() => {});
    }
    if (productoId) {
      await prisma.movimientoInventario.deleteMany({ where: { producto_id: productoId } }).catch(() => {});
      await prisma.producto.delete({ where: { id: productoId } }).catch(() => {});
    }
    if (cajaId) {
      await prisma.caja.delete({ where: { id: cajaId } }).catch(() => {});
    }
    await disconnectTestDb();
  });
});
