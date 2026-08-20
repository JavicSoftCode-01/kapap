import React, { useState } from 'react';
import { useToast } from '../components/ToastContext';
import { fetchApi } from '../services/api';
import { Button } from '../components/Button';

export const POS: React.FC = () => {
  const { showToast } = useToast();
  const [montoInicial, setMontoInicial] = useState('100.00');
  const [isLoading, setIsLoading] = useState(false);

  const abrirCaja = async () => {
    try {
      await fetchApi('/cajas/apertura', {
        method: 'POST',
        body: JSON.stringify({ monto_inicial: Number(montoInicial) })
      });
      showToast('Caja abierta exitosamente con fondo inicial', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const registrarVentaMock = async () => {
    setIsLoading(true);
    try {
      // 1. Obtener o garantizar proveedores y marcas para productos
      let proveedoresRes = await fetchApi('/proveedores');
      let proveedores = proveedoresRes.data || [];
      if (proveedores.length === 0) {
        const nuevoProv = await fetchApi('/proveedores', {
          method: 'POST',
          body: JSON.stringify({
            nombre_proveedor: 'Distribuidora Marcial S.A.',
            nombre_empresa: 'KAPAP Supplies',
            telefono_empresa: '0991234567',
            correo_empresa: 'ventas@kapapsupplies.com',
            ubicacion_empresa: 'Guayaquil, Ecuador'
          })
        });
        proveedores = [nuevoProv.data];
      }

      let marcasRes = await fetchApi('/marcas');
      let marcas = marcasRes.data || [];
      if (marcas.length === 0) {
        const nuevaMarca = await fetchApi('/marcas', {
          method: 'POST',
          body: JSON.stringify({ nombre: 'KAPAP Gear' })
        });
        marcas = [nuevaMarca.data];
      }

      // 2. Obtener o garantizar productos en catálogo
      let productosRes = await fetchApi('/productos');
      let productos = productosRes.data || [];

      if (productos.length === 0) {
        const nuevoProd = await fetchApi('/productos', {
          method: 'POST',
          body: JSON.stringify({
            nombre: 'Guantes de Boxeo Pro 14oz',
            codigo_barras: 'KAP-BOX-001',
            marca_id: marcas[0].id,
            proveedor_id: proveedores[0].id,
            precio_compra: 25.00,
            pvp: 45.00,
            stock: 20,
            stock_minimo: 5
          })
        });
        productos = [nuevoProd.data];
      }

      // 3. Obtener o garantizar métodos de pago
      let metodosRes = await fetchApi('/metodos-pago');
      let metodos = metodosRes.data || [];

      if (metodos.length === 0) {
        const nuevoMetodo = await fetchApi('/metodos-pago', {
          method: 'POST',
          body: JSON.stringify({ nombre: 'Efectivo', descripcion: 'Pago en efectivo en caja' })
        });
        metodos = [nuevoMetodo.data];
      }

      const prod = productos[0];
      const metodo = metodos[0];
      const cantidad = 1;
      const precioUnitario = Number(prod.pvp || prod.precio_venta || 45.00);
      const total = precioUnitario * cantidad;

      // 4. Procesar venta atómica
      await fetchApi('/ventas', {
        method: 'POST',
        body: JSON.stringify({
          tipo_venta: 'PRODUCTO',
          detalles: [
            { producto_id: prod.id, cantidad, precio_unitario: precioUnitario }
          ],
          pagos: [
            { metodo_pago_id: metodo.id, monto: total, vuelto: 0 }
          ]
        })
      });

      showToast(`Venta registrada: ${prod.nombre} ($${total.toFixed(2)})`, 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ padding: '2rem' }}>
      <h2>Punto de Venta (POS) y Caja</h2>
      
      <div style={{ display: 'flex', gap: '2rem', marginTop: '2rem' }}>
        <div style={{ flex: 1, border: '1px solid var(--color-border)', padding: '1rem', borderRadius: '8px' }}>
          <h3>Gestión de Caja</h3>
          <p>Monto Inicial:</p>
          <input 
            type="number" 
            value={montoInicial}
            onChange={(e) => setMontoInicial(e.target.value)}
            style={{ marginBottom: '1rem', padding: '0.5rem', width: '100%' }} 
          />
          <div style={{ display: 'flex', gap: '1rem' }}>
            <Button onClick={abrirCaja}>Abrir Caja</Button>
            <Button variant="danger">Cerrar Caja</Button>
          </div>
        </div>

        <div style={{ flex: 2, border: '1px solid var(--color-border)', padding: '1rem', borderRadius: '8px' }}>
          <h3>Simulador de POS</h3>
          <p>La vista real de POS incluirá escáner de código de barras, búsqueda rápida de productos y clientes, y calculadora de vuelto integrada.</p>
          <Button variant="secondary" onClick={registrarVentaMock} isLoading={isLoading}>
            Registrar Venta de Prueba
          </Button>
        </div>
      </div>
    </div>
  );
};
