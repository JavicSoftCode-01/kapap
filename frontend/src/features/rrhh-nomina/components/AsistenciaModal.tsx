import React from 'react';
import { Clock } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { Button } from '../../../components/Button';
import { AsistenciaGrid } from '../../../components/AsistenciaGrid';
import type { Empleado } from './StaffTab';

interface AsistenciaModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetEmpleado: Empleado | null;
  asisFecha: string;
  asisHistory: any[];
  onSaveDay: (dayData: any) => Promise<void>;
  onRefreshHistory: (empId: number) => void;
}

export const AsistenciaModal: React.FC<AsistenciaModalProps> = ({
  isOpen,
  onClose,
  targetEmpleado,
  asisFecha,
  asisHistory,
  onSaveDay,
  onRefreshHistory,
}) => {
  if (!targetEmpleado) return null;
  const isHora = (targetEmpleado.tipo_pago || '').toLowerCase().includes('hora');
  const tarifa = Number(targetEmpleado.salario_base) || 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Control de Asistencia: ${targetEmpleado.nombre}`}
      icon={<Clock size={20} />}
      maxWidth="min(1380px, 96vw)"
      footer={<Button variant="secondary" onClick={onClose}>Cerrar</Button>}
    >
      <div className="asis-modal-container">
        <div
          className="asis-emp-banner"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            padding: '0.85rem 1.1rem',
            gap: '1.5rem',
            flexWrap: 'wrap',
          }}
        >
          <div className="flex-col" style={{ gap: '0.45rem', flex: 1, minWidth: '240px' }}>
            <span className="fw-700 text-main" style={{ fontSize: '1rem', letterSpacing: '0.01em' }}>
              {targetEmpleado.nombre}
            </span>
            <span className="text-secondary fw-600" style={{ fontSize: '0.955rem', textTransform: 'uppercase' }}>
              {targetEmpleado.cargo}
            </span>
            <div className="flex-col" style={{ gap: '0.2rem', marginTop: '0.15rem' }}>
              <span style={{ fontSize: '0.955rem', color: '#ffffff' }}>
                Modalidad: <strong style={{ color: '#ffffff' }}>{targetEmpleado.tipo_pago}</strong>
              </span>
              <span style={{ fontSize: '0.955rem', color: '#ffffff' }}>
                Inicio laboral: <strong style={{ color: '#ffffff' }}>{targetEmpleado.fecha_inicio_labores ? String(targetEmpleado.fecha_inicio_labores).split('T')[0] : 'No definida'}</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="flex-col gap-md mt-xs">
          <AsistenciaGrid
            horarioLaboral={targetEmpleado.horario_laboral}
            horarios={targetEmpleado.horarios}
            tarifaHora={tarifa}
            isModalidadHora={isHora}
            selectedDate={asisFecha}
            fechaInicioLabores={targetEmpleado.fecha_inicio_labores}
            diasLaborales={
              targetEmpleado.horarios && targetEmpleado.horarios.length > 0
                ? targetEmpleado.horarios.filter((h: any) => h.activo !== false).map((h: any) => Number(h.dia_semana))
                : undefined
            }
            existingHistory={asisHistory}
            onSaveDay={onSaveDay}
            onAttendanceUpdated={() => onRefreshHistory(targetEmpleado.id)}
          />
        </div>
      </div>
    </Modal>
  );
};
