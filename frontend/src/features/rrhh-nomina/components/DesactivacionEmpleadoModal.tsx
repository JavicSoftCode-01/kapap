import React, { useState } from 'react';
import { UserX, AlertTriangle } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { Button } from '../../../components/Button';
import type { Empleado } from './StaffTab';

export interface DesactivacionEmpleadoModalProps {
  isOpen: boolean;
  onClose: () => void;
  empleado: Empleado | null;
  onConfirm: (motivo: string, observacion: string) => Promise<void> | void;
  isSubmitting?: boolean;
}

const MOTIVOS_DESACTIVACION = [
  { id: 'ABANDONO_INASISTENCIA', label: 'Abandono de puesto / Inasistencia injustificada' },
  { id: 'RENUNCIA_VOLUNTARIA', label: 'Renuncia voluntaria del colaborador' },
  { id: 'DESPIDO_CESE', label: 'Terminación unilateral / Despido' },
  { id: 'SUSPENSION_TEMPORAL', label: 'Suspensión temporal / Licencia sin sueldo' },
  { id: 'FIN_CONTRATO', label: 'Conclusión de período pactado / Fin de contrato' },
];

export const DesactivacionEmpleadoModal: React.FC<DesactivacionEmpleadoModalProps> = ({
  isOpen,
  onClose,
  empleado,
  onConfirm,
  isSubmitting = false,
}) => {
  const [motivo, setMotivo] = useState<string>('ABANDONO_INASISTENCIA');
  const [observacion, setObservacion] = useState<string>('');

  if (!isOpen || !empleado) return null;

  const isInstructor = Boolean(empleado.es_instructor || (empleado.clases_activas_count && empleado.clases_activas_count > 0));

  const handleConfirm = async () => {
    await onConfirm(motivo, observacion);
  };

  const footer = (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', width: '100%' }}>
      <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
        Cancelar
      </Button>
      <Button
        variant="danger"
        onClick={handleConfirm}
        isLoading={isSubmitting}
        icon={<UserX size={16} />}
      >
        Confirmar Desactivación
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Suspensión / Desactivación de Personal"
      icon={<UserX size={20} className="text-error" />}
      maxWidth="min(640px, 95vw)"
      footer={footer}
    >
      <div className="flex-col gap-lg" style={{ textAlign: 'left' }}>
        {/* Banner Informativo del Colaborador */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '0.9rem 1.1rem',
            borderRadius: '12px',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid var(--color-border)',
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'rgba(239, 68, 68, 0.12)',
              color: '#EF4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '1.1rem',
              flexShrink: 0,
            }}
          >
            {empleado.nombre.charAt(0).toUpperCase()}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', flex: 1, minWidth: 0 }}>
            <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--color-text-main)' }}>
              {empleado.nombre}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                {empleado.cargo}
              </span>
              <span
                style={{
                  fontSize: '0.75rem',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'rgba(255, 138, 51, 0.12)',
                  color: 'var(--color-primary)',
                  fontWeight: 600,
                }}
              >
                {empleado.frecuencia_pago || empleado.tipo_pago || 'Mensual'}
              </span>
            </div>
          </div>
        </div>

        {/* Advertencia especial si es instructor con clases */}
        {isInstructor && (
          <div
            style={{
              display: 'flex',
              gap: '0.85rem',
              padding: '0.85rem 1rem',
              borderRadius: '10px',
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              color: '#F59E0B',
              alignItems: 'flex-start',
            }}
          >
            <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.85rem', lineHeight: 1.45 }}>
              <strong style={{ color: '#FBBF24' }}>Docente con clases activas asignadas</strong>
              <span>
                Este colaborador tiene {empleado.clases_activas_count || 'varias'} clase(s) programadas en el catálogo de servicios. Al suspenderlo, sus horarios quedarán sin instructor disponible en el punto de venta (POS).
              </span>
            </div>
          </div>
        )}

        {/* Selector de Motivo */}
        <div className="flex-col gap-xs">
          <label style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-text-main)' }}>
            Motivo de la Desactivación: <span style={{ color: 'var(--color-error)' }}>*</span>
          </label>
          <div className="flex-col gap-xs" style={{ marginTop: '4px' }}>
            {MOTIVOS_DESACTIVACION.map((m) => (
              <label
                key={m.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.55rem 0.85rem',
                  borderRadius: '8px',
                  background: motivo === m.id ? 'rgba(255, 107, 0, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                  border: `1px solid ${motivo === m.id ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  cursor: 'pointer',
                  fontSize: '0.88rem',
                  color: motivo === m.id ? 'var(--color-text-main)' : 'var(--color-text-secondary)',
                  transition: 'all 0.15s ease',
                }}
              >
                <input
                  type="radio"
                  name="motivo_desactivacion"
                  value={m.id}
                  checked={motivo === m.id}
                  onChange={() => setMotivo(m.id)}
                  style={{ accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                />
                <span>{m.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Justificación u Observaciones */}
        <div className="flex-col gap-xs">
          <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
            Observaciones o Justificación (Opcional):
          </label>
          <textarea
            rows={3}
            className="enterprise-input"
            placeholder="Ej. El colaborador no laboró la última semana del mes por retiro voluntario..."
            value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
            style={{ resize: 'none', fontSize: '0.88rem' }}
          />
        </div>
      </div>
    </Modal>
  );
};
