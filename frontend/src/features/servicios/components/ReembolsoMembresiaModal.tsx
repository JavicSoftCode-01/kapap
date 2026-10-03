import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/Modal';
import { Button } from '../../../components/Button';
import { useToast } from '../../../components/ToastContext';
import { fetchApi } from '../../../services/api';
import { DollarSign, AlertCircle, CreditCard, Calendar, CheckCircle2 } from 'lucide-react';
import '../../../styles/features/Servicios.css';

interface ReembolsoMembresiaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  devolucionData: {
    membresia_id: number;
    cliente_nombre: string;
    servicio_nombre: string;
    semanas_no_impartidas?: number;
    dias_restantes?: number;
    monto_devolucion: number;
    motivo?: string;
  } | null;
}

export const ReembolsoMembresiaModal: React.FC<ReembolsoMembresiaModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  devolucionData,
}) => {
  const { showToast } = useToast();
  const [metodosPago, setMetodosPago] = useState<Array<{ id: number; nombre: string; permite_desembolso: boolean }>>([]);
  const [selectedMetodoId, setSelectedMetodoId] = useState<number | null>(null);
  const [motivo, setMotivo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchApi('/metodos-pago')
        .then((res) => {
          const valid = (res.data || []).filter((m: any) => m.permite_desembolso && m.estado !== false && !m.eliminado);
          setMetodosPago(valid);
          if (valid.length > 0) {
            setSelectedMetodoId(valid[0].id);
          }
        })
        .catch(() => {});
      if (devolucionData) {
        setMotivo(devolucionData.motivo || 'Reembolso por retiro de docente / causa de fuerza mayor');
      }
    }
  }, [isOpen, devolucionData]);

  if (!devolucionData) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMetodoId) {
      showToast('Seleccione un método de desembolso para caja.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetchApi('/devoluciones/reembolso-membresia', {
        method: 'POST',
        body: JSON.stringify({
          membresia_id: devolucionData.membresia_id,
          metodo_pago_id: selectedMetodoId,
          motivo,
          monto_manual: devolucionData.monto_devolucion,
        }),
      });

      showToast(res.message || 'Reembolso procesado en caja correctamente.', 'success');
      onSuccess();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Error al procesar reembolso en caja', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Procesar Reembolso Proporcional en Caja Registradora"
      icon={<DollarSign size={22} />}
      maxWidth="560px"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', width: '100%' }}>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={submitting || !selectedMetodoId}>
            {submitting ? 'Procesando Egreso en Caja...' : `Confirmar Desembolso $${Number(devolucionData.monto_devolucion).toFixed(2)}`}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Banner de alerta financiero */}
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            borderRadius: '8px',
            padding: '0.85rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <AlertCircle size={22} style={{ color: '#ef4444', flexShrink: 0 }} />
          <div style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: '1.4' }}>
            <strong>Salida Real de Caja:</strong> Este reembolso creará un registro de egreso <code>SALIDA_DEVOLUCION</code> en la caja registradora activa del cajero/administrador, auditado en la sección de Devoluciones.
          </div>
        </div>

        {/* Resumen del Alumno y Membresía */}
        <div
          style={{
            background: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: '8px',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            fontSize: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#94a3b8' }}>Alumno:</span>
            <span style={{ fontWeight: 700, color: '#f8fafc' }}>{devolucionData.cliente_nombre}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#94a3b8' }}>Disciplina / Plan:</span>
            <span style={{ color: '#38bdf8', fontWeight: 600 }}>{devolucionData.servicio_nombre}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#94a3b8' }}>Tiempo No Impartido:</span>
            <span style={{ color: '#fbbf24', fontWeight: 600 }}>
              {devolucionData.semanas_no_impartidas ? `${devolucionData.semanas_no_impartidas} semana(s)` : `${devolucionData.dias_restantes || 0} día(s)`} restantes
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderTop: '1px solid #334155',
              paddingTop: '0.65rem',
              marginTop: '0.25rem',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 700, color: '#e2e8f0', fontSize: '1rem' }}>Monto a Reembolsar:</span>
            <span style={{ fontWeight: 800, fontSize: '1.4rem', color: '#10b981' }}>
              ${Number(devolucionData.monto_devolucion).toFixed(2)}
            </span>
          </div>
        </div>

        {/* Método de Pago para el Egreso */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <label style={{ fontSize: '0.88rem', fontWeight: 700, color: '#e2e8f0' }}>
            Método de Pago para Desembolso: <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <select
            value={selectedMetodoId || ''}
            onChange={(e) => setSelectedMetodoId(Number(e.target.value))}
            className="enterprise-input"
            required
          >
            {metodosPago.map((mp) => (
              <option key={mp.id} value={mp.id}>
                {mp.nombre} (Autorizado para Desembolso)
              </option>
            ))}
          </select>
        </div>

        {/* Motivo del Reembolso */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <label style={{ fontSize: '0.88rem', fontWeight: 700, color: '#e2e8f0' }}>
            Motivo / Justificación: <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            type="text"
            className="enterprise-input"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ej: Cese laboral de Sensei sin sustituto disponible"
            required
          />
        </div>
      </form>
    </Modal>
  );
};
