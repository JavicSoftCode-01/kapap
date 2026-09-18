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

  // Calcular días laborales únicos configurados en su horario
  const diasLaboralesActivos = React.useMemo(() => {
    if (targetEmpleado.horarios && targetEmpleado.horarios.length > 0) {
      const activeIds = targetEmpleado.horarios
        .filter((h: any) => h.activo !== false && h.hora_entrada && h.hora_salida)
        .map((h: any) => Number(h.dia_semana));
      const unique = Array.from(new Set(activeIds));
      if (unique.length > 0) return unique.sort();
    }
    // Si no tiene horarios[] específicos, por defecto de lunes a jueves (1..4)
    return [1, 2, 3, 4];
  }, [targetEmpleado.horarios]);

  const numDiasConfigurados = diasLaboralesActivos.length;

  const modalMaxWidth = React.useMemo(() => {
    if (numDiasConfigurados <= 4) return '1020px';
    if (numDiasConfigurados === 5) return '1190px';
    if (numDiasConfigurados === 6) return '1370px';
    return '1540px';
  }, [numDiasConfigurados]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Control de Asistencia — ${targetEmpleado.nombre}`}
      icon={<Clock size={20} className="text-primary" />}
      maxWidth={modalMaxWidth}
      footer={<Button variant="secondary" onClick={onClose}>Cerrar</Button>}
    >
      <div className="asis-modal-container" style={{ width: '100%' }}>
        {/* Banner Superior Horizontal con Jerarquía y Tarjetas Informativas */}
        <div className="asis-emp-header-banner">
          <div className="asis-emp-main-info">
            <div className="asis-emp-avatar">
              {targetEmpleado.nombre.charAt(0).toUpperCase()}
            </div>
            <div className="asis-emp-text-group">
              <span className="asis-emp-name-title">{targetEmpleado.nombre}</span>
              <span className="asis-emp-cargo-pill">{targetEmpleado.cargo}</span>
            </div>
          </div>

          <div className="asis-emp-meta-pills">
            <div className="asis-meta-card">
              <span className="asis-meta-label">Modalidad</span>
              <span className="asis-meta-val">{targetEmpleado.tipo_pago || 'Mensual'}</span>
            </div>

            <div className="asis-meta-card">
              <span className="asis-meta-label">Inicio Laboral</span>
              <span className="asis-meta-val text-mono">
                {targetEmpleado.fecha_inicio_labores ? String(targetEmpleado.fecha_inicio_labores).split('T')[0] : 'No definida'}
              </span>
            </div>

            <div className="asis-meta-card asis-meta-card--primary">
              <span className="asis-meta-label">Días Programados</span>
              <span className="asis-meta-val">{numDiasConfigurados} día(s) / sem</span>
            </div>
          </div>
        </div>

        <div className="flex-col gap-md mt-sm">
          <AsistenciaGrid
            horarioLaboral={targetEmpleado.horario_laboral}
            horarios={targetEmpleado.horarios}
            tarifaHora={tarifa}
            isModalidadHora={isHora}
            selectedDate={asisFecha}
            fechaInicioLabores={targetEmpleado.fecha_inicio_labores}
            diasLaborales={diasLaboralesActivos}
            existingHistory={asisHistory}
            onSaveDay={onSaveDay}
            onAttendanceUpdated={() => onRefreshHistory(targetEmpleado.id)}
          />
        </div>
      </div>
    </Modal>
  );
};
