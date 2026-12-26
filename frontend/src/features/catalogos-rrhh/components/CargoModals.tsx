import React from 'react';
import { Award, AlignLeft, Banknote, Calendar, Clock, FileText, Users } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { DetailModal } from '../../../components/DetailModal';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { Button } from '../../../components/Button';
import { Textarea } from '../../../components/Textarea';
import { FieldHint } from '../../../components/FieldHint';
import { formatNombreInput, formatDateTime, formatDescripcionInput } from '../../../utils/formatters';
import type { CargoItem } from '../../../components/CargoSelector';

interface CargoModalsProps {
  showCargoModal: boolean;
  setShowCargoModal: (open: boolean) => void;
  editingCargo: CargoItem | null;
  cargoNombre: string;
  setCargoNombre: (val: string) => void;
  cargoDescripcion: string;
  setCargoDescripcion: (val: string) => void;
  cargoSueldoBase: string;
  setCargoSueldoBase: (val: string) => void;
  onSubmitCargo: (e: React.FormEvent) => void;
  showDeleteModal: boolean;
  setShowDeleteModal: (open: boolean) => void;
  cargoToDelete: CargoItem | null;
  onConfirmDelete: () => void;
  selectedCargoForDetail: CargoItem | null;
  setSelectedCargoForDetail: (cargo: CargoItem | null) => void;
}

export const CargoModals: React.FC<CargoModalsProps> = ({
  showCargoModal,
  setShowCargoModal,
  editingCargo,
  cargoNombre,
  setCargoNombre,
  cargoDescripcion,
  setCargoDescripcion,
  cargoSueldoBase,
  setCargoSueldoBase,
  onSubmitCargo,
  showDeleteModal,
  setShowDeleteModal,
  cargoToDelete,
  onConfirmDelete,
  selectedCargoForDetail,
  setSelectedCargoForDetail,
}) => {
  return (
    <>
      <Modal
        isOpen={showCargoModal}
        onClose={() => setShowCargoModal(false)}
        title={editingCargo ? 'Editar Cargo Laboral' : 'Nuevo Cargo Laboral'}
        icon={<Award size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowCargoModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="cargoForm">
              {editingCargo ? 'Guardar Cambios' : 'Guardar'}
            </Button>
          </>
        }
      >
        <form id="cargoForm" onSubmit={onSubmitCargo} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Nombre del Cargo Laboral: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><Award size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                value={cargoNombre}
                onChange={(e) => setCargoNombre(formatNombreInput(e.target.value))}
                placeholder="Ej. Instructor, Entrenador, Recepcionista, Limpieza..."
                required
                minLength={3}
                maxLength={40}
                autoFocus
              />
            </div>
            <FieldHint variant="inline">
              Define el puesto de trabajo en RRHH (Ej: &quot;Instructor&quot;, &quot;Entrenador&quot;, &quot;Cajero&quot;, &quot;Limpieza&quot;). Los cargos con prefijo <strong>Instructor/Entrenador</strong> se habilitan para dictar clases deportivas.
            </FieldHint>
          </div>

          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Sueldo Base Mensual ($): <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><Banknote size={18} /></div>
              <input
                type="number"
                step="0.01"
                min="0"
                className="enterprise-input input-with-icon input-mono"
                value={cargoSueldoBase}
                onChange={(e) => setCargoSueldoBase(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
            <FieldHint variant="inline">
              Sueldo base mensual para el cargo o disciplina.
            </FieldHint>
          </div>

          <div className="flex-col gap-sm">
            <Textarea
              label="Descripción"
              optional={true}
              icon={<AlignLeft size={18} />}
              value={cargoDescripcion}
              onChange={(e) => setCargoDescripcion(formatDescripcionInput(e.target.value, 150))}
              placeholder="Funciones y responsabilidades principales del cargo..."
              rows={3}
              maxLength={150}
              showCount={true}
            />
            <FieldHint variant="inline">
              Breve descripción opcional sobre las responsabilidades u horarios de este cargo (máx 150 caracteres).
            </FieldHint>
          </div>
        </form>
      </Modal>

      {cargoToDelete && (
        <ConfirmDialog
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={onConfirmDelete}
          title="Eliminar Disciplina / Cargo"
          message={
            <>
              ¿Está seguro de que desea eliminar la disciplina o cargo{' '}
              <strong className="text-main">{cargoToDelete.nombre}</strong>?
            </>
          }
          confirmText="Eliminar Disciplina / Cargo"
        />
      )}

      {selectedCargoForDetail && (
        <DetailModal
          isOpen={Boolean(selectedCargoForDetail)}
          onClose={() => setSelectedCargoForDetail(null)}
          title="Detalle de Disciplinas & Cargos"
          icon={<Award size={20} />}
          avatarText={selectedCargoForDetail.nombre}
          heroTitle={selectedCargoForDetail.nombre.toUpperCase()}
          heroSubtitle="Registro del Catálogo de Disciplinas & Cargos"
          statusBadge={
            <span className={`detail-status-pill ${selectedCargoForDetail.estado !== false ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
              <span>{selectedCargoForDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
            </span>
          }
          fields={[
            {
              label: 'Sueldo Base',
              value: `$${((selectedCargoForDetail.sueldo_base || 0) / 100).toFixed(2)}`,
              icon: <Banknote size={16} />,
              highlight: 'price',
            },
            {
              label: 'Personal Asignado',
              value: `${selectedCargoForDetail.empleados_count || 0} empleado(s)`,
              icon: <Users size={16} />,
            },
            {
              label: 'Descripción',
              value: selectedCargoForDetail.descripcion || <em className="text-dim">Sin descripción registrada</em>,
              icon: <FileText size={16} />,
              fullWidth: true,
            },
            {
              label: 'Fecha de Registro',
              value: formatDateTime(selectedCargoForDetail.fecha_creacion),
              icon: <Calendar size={16} />,
            },
            {
              label: 'Actualización',
              value: formatDateTime(selectedCargoForDetail.fecha_actualizacion || selectedCargoForDetail.fecha_creacion),
              icon: <Clock size={16} />,
            },
          ]}
        />
      )}
    </>
  );
};
