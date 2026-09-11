import React from 'react';
import { Award, AlignLeft, Banknote, Calendar, Clock } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { Button } from '../../../components/Button';
import { Textarea } from '../../../components/Textarea';
import { FieldHint } from '../../../components/FieldHint';
import { formatNombreInput, formatDateTime } from '../../../utils/formatters';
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
        title={editingCargo ? 'Editar Disciplina / Cargo' : 'Nueva Disciplina / Cargo'}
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
              Nombre del Cargo / Disciplina: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><Award size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                value={cargoNombre}
                onChange={(e) => setCargoNombre(formatNombreInput(e.target.value))}
                placeholder="Ej. Instructor Boxeo, Entrenador Personal, Recepción..."
                required
                minLength={3}
                maxLength={40}
                autoFocus
              />
            </div>
            <FieldHint variant="inline">
              Nombre oficial del cargo o disciplina deportiva asignada a los instructores o personal administrativo.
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
              Sueldo base de referencia para el cargo. Al asociarlo a un colaborador con modalidad Mensual, Quincenal o Semanal se fraccionará de forma proporcional automática.
            </FieldHint>
          </div>

          <div className="flex-col gap-sm">
            <Textarea
              label="Descripción"
              optional={true}
              icon={<AlignLeft size={18} />}
              value={cargoDescripcion}
              onChange={(e) => setCargoDescripcion(e.target.value)}
              placeholder="Funciones y responsabilidades principales del cargo..."
              rows={3}
              maxLength={200}
              showCount={true}
            />
            <FieldHint variant="inline">
              Breve descripción opcional sobre las responsabilidades u horarios de este cargo.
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

      <Modal
        isOpen={Boolean(selectedCargoForDetail)}
        onClose={() => setSelectedCargoForDetail(null)}
        title="Detalle de Disciplinas & Cargos"
        icon={<Award size={20} />}
        maxWidth="560px"
        footer={
          <Button variant="secondary" onClick={() => setSelectedCargoForDetail(null)}>
            Cerrar
          </Button>
        }
      >
        {selectedCargoForDetail && (
          <div className="detail-modal-container">
            <div className="detail-modal-hero">
              <div className="detail-hero-avatar">
                {selectedCargoForDetail.nombre.trim().charAt(0).toUpperCase()}
              </div>
              <div className="detail-hero-info">
                <h4 className="detail-hero-title">{selectedCargoForDetail.nombre.toUpperCase()}</h4>
                <span className="detail-hero-subtitle">Registro del Catálogo de Disciplinas & Cargos</span>
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-card-item">
                <span className="detail-card-label">
                  <span>Estado del Registro</span>
                </span>
                <span className={`detail-status-pill ${selectedCargoForDetail.estado !== false ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
                  <span>{selectedCargoForDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Banknote size={20} />
                  <span>Sueldo Base</span>
                </span>
                <span className="detail-card-value detail-card-value--price">
                  ${((selectedCargoForDetail.sueldo_base || 0) / 100).toFixed(2)}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <span>Personal Asignado</span>
                </span>
                <span className="detail-card-value">
                  {selectedCargoForDetail.empleados_count || 0} empleado(s)
                </span>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <span>Descripción</span>
                </span>
                <span className="detail-card-value">
                  {selectedCargoForDetail.descripcion || <em className="text-dim">Sin descripción registrada</em>}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Calendar size={20} />
                  <span>Fecha de Registro</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedCargoForDetail.fecha_creacion)}
                </span>
              </div>
              
              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Clock size={20} />
                  <span>Actualización</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedCargoForDetail.fecha_actualizacion || selectedCargoForDetail.fecha_creacion)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
