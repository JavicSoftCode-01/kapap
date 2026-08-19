import React, { useState } from 'react';
import { useToast } from '../components/ToastContext';
import { fetchApi } from '../services/api';
import { Button } from '../components/Button';

export const POS: React.FC = () => {
  const { showToast } = useToast();
  const [montoInicial, setMontoInicial] = useState('100.00');

  const abrirCaja = async () => {
    try {
      await fetchApi('/cajas/apertura', {
        method: 'POST',
        body: JSON.stringify({ monto_inicial: Number(montoInicial) })
      });
      showToast('Caja abierta exitosamente', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const registrarVentaMock = async () => {
    try {
      await fetchApi('/ventas', {
        method: 'POST',
        body: JSON.stringify({
          caja_id: 1,
          tipo_venta: 'PRODUCTO',
          detalles: [
            { producto_id: 1, cantidad: 2, precio_unitario: 15.50 }
          ],
          pagos: [
            { metodo_pago_id: 1, monto: 31.00 }
          ]
        })
      });
      showToast('Venta registrada exitosamente', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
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
          <Button variant="secondary" onClick={registrarVentaMock}>
            Registrar Venta de Prueba
          </Button>
        </div>
      </div>
    </div>
  );
};
