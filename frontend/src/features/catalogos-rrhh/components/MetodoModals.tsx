import React from 'react';
import { CreditCard, AlignLeft, FileCheck, Layers, Store, Users, Calendar, Clock, CheckCircle2, XCircle, FileText, RotateCcw } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { Button } from '../../../components/Button';
import { Textarea } from '../../../components/Textarea';
import { FieldHint } from '../../../components/FieldHint';
import { formatNombreInput, formatDateTime } from '../../../utils/formatters';
import { Toggle as ToggleComponent } from '../../../components/Toggle';
import type { MetodoPagoItem } from '../../../pages/CatalogosRRHH';
import { getMetodoIcon } from './MetodosPagoTab';

interface MetodoModalsProps {
  showMetodoModal: boolean;
  setShowMetodoModal: (open: boolean) => void;
  editingMetodo: MetodoPagoItem | null;
  metodoNombre: string;
  setMetodoNombre: (val: string) => void;
  metodoDescripcion: string;
  setMetodoDescripcion: (val: string) => void;
  metodoAplicaPos: boolean;
  setMetodoAplicaPos: (val: boolean) => void;
  metodoAplicaNomina: boolean;
  setMetodoAplicaNomina: (val: boolean) => void;
  metodoPermiteDesembolso: boolean;
  setMetodoPermiteDesembolso: (val: boolean) => void;
  metodoRequiereImagen: boolean;
  setMetodoRequiereImagen: (val: boolean) => void;
  metodoRequiereReferencia: boolean;
  setMetodoRequiereReferencia: (val: boolean) => void;
  onSubmitMetodo: (e: React.FormEvent) => void;
  showDeleteModal: boolean;
  setShowDeleteModal: (open: boolean) => void;
  metodoToDelete: MetodoPagoItem | null;
  onConfirmDelete: () => void;
  selectedMetodoForDetail: MetodoPagoItem | null;
  setSelectedMetodoForDetail: (metodo: MetodoPagoItem | null) => void;
}

export const MetodoModals: React.FC<MetodoModalsProps> = ({
  showMetodoModal,
  setShowMetodoModal,
  editingMetodo,
  metodoNombre,
  setMetodoNombre,
  metodoDescripcion,
  setMetodoDescripcion,
  metodoAplicaPos,
  setMetodoAplicaPos,
  metodoAplicaNomina,
  setMetodoAplicaNomina,
  metodoPermiteDesembolso,
  setMetodoPermiteDesembolso,
  metodoRequiereImagen,
  setMetodoRequiereImagen,
  metodoRequiereReferencia,
  setMetodoRequiereReferencia,
  onSubmitMetodo,
  showDeleteModal,
  setShowDeleteModal,
  metodoToDelete,
  onConfirmDelete,
  selectedMetodoForDetail,
  setSelectedMetodoForDetail,
}) => {
  return (
    <>
      <Modal
        isOpen={showMetodoModal}
        onClose={() => setShowMetodoModal(false)}
        title={editingMetodo ? 'Editar Método de Pago' : 'Nuevo Método de Pago'}
        icon={<CreditCard size={20} />}
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setShowMetodoModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="metodoForm">
              {editingMetodo ? 'Guardar Cambios' : 'Guardar'}
            </Button>
          </>
        }
      >
        <form id="metodoForm" onSubmit={onSubmitMetodo} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Nombre del Método de Pago: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><CreditCard size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                value={metodoNombre}
                onChange={(e) => setMetodoNombre(formatNombreInput(e.target.value))}
                placeholder="Ej. Efectivo Administrativo, Transferencia Banco Pichincha, Deuna..."
                required
                minLength={3}
                maxLength={50}
                autoFocus
              />
            </div>
            <FieldHint variant="inline">
              Nombre descriptivo y claro del medio de desembolso o cobro institucional.
            </FieldHint>
          </div>

          <div className="flex-col gap-sm">
            <Textarea
              label="Descripción"
              optional={true}
              icon={<AlignLeft size={18} />}
              value={metodoDescripcion}
              onChange={(e) => setMetodoDescripcion(e.target.value)}
              placeholder="Breve descripción o detalle operativo del método..."
              rows={3}
              maxLength={120}
              showCount={true}
            />
            <FieldHint variant="inline">
              Información de referencia (ej. datos de cuenta, billetera o condiciones del medio de pago).
            </FieldHint>
          </div>

          <div className="flex-col gap-md" style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
            <span className="fw-700 text-main" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem' }}>
              <Layers size={18} style={{ color: 'var(--color-primary, #ff6b00)' }} />
              <span>Ámbitos de Disponibilidad</span>
            </span>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '4px 0' }}>
              <div className="flex-col" style={{ flex: 1, paddingRight: '0.75rem' }}>
                <span className="fw-600" style={{ fontSize: '0.988rem' }}>Disponible en Nómina & RR.HH.</span>
                <span className="text-muted" style={{ fontSize: '0.955rem', marginTop: '2px' }}>Habilitar en el selector de desembolsos a empleados</span>
              </div>
              <div style={{ flexShrink: 0 }}>
                <ToggleComponent
                  checked={metodoAplicaNomina}
                  onChange={() => setMetodoAplicaNomina(!metodoAplicaNomina)}
                />
              </div>
            </div>

            <div className="metodo-toggle-divider" />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '4px 0' }}>
              <div className="flex-col" style={{ flex: 1, paddingRight: '0.75rem' }}>
                <span className="fw-600" style={{ fontSize: '0.988rem' }}>Disponible en Punto de Venta (POS)</span>
                <span className="text-muted" style={{ fontSize: '0.955rem', marginTop: '2px' }}>Habilitar en la caja para cobro de ventas y membresías</span>
              </div>
              <div style={{ flexShrink: 0 }}>
                <ToggleComponent
                  checked={metodoAplicaPos}
                  onChange={() => {
                    const nextAplicaPos = !metodoAplicaPos;
                    setMetodoAplicaPos(nextAplicaPos);
                    if (!nextAplicaPos) {
                      setMetodoPermiteDesembolso(false);
                    }
                  }}
                />
              </div>
            </div>

            {metodoAplicaPos && (
              <>
                <div className="metodo-toggle-divider" />

                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', padding: '4px 0' }}>
                  <div className="flex-col" style={{ flex: 1, paddingRight: '0.75rem', gap: '4px' }}>
                    <span className="fw-600" style={{ fontSize: '0.988rem' }}>Permite Devoluciones / Desembolsos</span>
                    <FieldHint variant="inline">
                      Autoriza a los cajeros a usar este método para devolver dinero a clientes en el Punto de Venta.
                    </FieldHint>
                  </div>
                  <div style={{ flexShrink: 0, marginTop: '2px' }}>
                    <ToggleComponent
                      checked={metodoPermiteDesembolso}
                      onChange={() => setMetodoPermiteDesembolso(!metodoPermiteDesembolso)}
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex-col gap-md" style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
            <span className="fw-700 text-main" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem' }}>
              <FileCheck size={18} style={{ color: 'var(--color-primary, #ff6b00)' }} />
              <span>Opciones Operativas</span>
            </span>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '4px 0' }}>
              <div className="flex-col" style={{ flex: 1, paddingRight: '0.75rem' }}>
                <span className="fw-600" style={{ fontSize: '0.988rem' }}>Exigir Foto / Comprobante de Pago</span>
                <span className="text-muted" style={{ fontSize: '0.955rem', marginTop: '2px' }}>Obliga a adjuntar la foto o captura del comprobante</span>
              </div>
              <div style={{ flexShrink: 0 }}>
                <ToggleComponent
                  checked={metodoRequiereImagen}
                  onChange={() => setMetodoRequiereImagen(!metodoRequiereImagen)}
                />
              </div>
            </div>

            <div className="metodo-toggle-divider" />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '4px 0' }}>
              <div className="flex-col" style={{ flex: 1, paddingRight: '0.75rem' }}>
                <span className="fw-600" style={{ fontSize: '0.988rem' }}>Exigir Descripción / Referencia Escrita</span>
                <span className="text-muted" style={{ fontSize: '0.955rem', marginTop: '2px' }}>Obliga a redactar el código o motivo de transacción</span>
              </div>
              <div style={{ flexShrink: 0 }}>
                <ToggleComponent
                  checked={metodoRequiereReferencia}
                  onChange={() => setMetodoRequiereReferencia(!metodoRequiereReferencia)}
                />
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {metodoToDelete && (
        <ConfirmDialog
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={onConfirmDelete}
          title="Eliminar Método de Pago"
          message={
            <>
              ¿Está seguro de que desea eliminar el método de pago{' '}
              <strong className="text-main">{metodoToDelete.nombre}</strong>?
            </>
          }
          confirmText="Eliminar Método de Pago"
        />
      )}

      <Modal
        isOpen={Boolean(selectedMetodoForDetail)}
        onClose={() => setSelectedMetodoForDetail(null)}
        title="Detalle del Método de Pago"
        icon={<CreditCard size={20} />}
        maxWidth="560px"
        footer={
          <Button variant="secondary" onClick={() => setSelectedMetodoForDetail(null)}>
            Cerrar
          </Button>
        }
      >
        {selectedMetodoForDetail && (
          <div className="detail-modal-container">
            <div className="detail-modal-hero">
              <div className="detail-hero-avatar">
                {getMetodoIcon(selectedMetodoForDetail.nombre, 24)}
              </div>
              <div className="detail-hero-info">
                <h4 className="detail-hero-title">{selectedMetodoForDetail.nombre.toUpperCase()}</h4>
                <span className="detail-hero-subtitle">Parámetro Central de Métodos de Pago</span>
              </div>
            </div>

            <div className="detail-grid">
              <div className="detail-card-item">
                <span className="detail-card-label">
                  <CheckCircle2 size={20} />
                  <span>Estado del Registro</span>
                </span>
                <span className={`detail-status-pill ${selectedMetodoForDetail.estado !== false ? 'detail-status-pill--active' : 'detail-status-pill--inactive'}`}>
                  {selectedMetodoForDetail.estado !== false ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                  <span>{selectedMetodoForDetail.estado !== false ? 'Activo' : 'Inactivo'}</span>
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Layers size={20} />
                  <span>Ámbitos Habilitados</span>
                </span>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {selectedMetodoForDetail.aplica_nomina && (
                    <span className="pago-tarifa-badge" style={{ padding: '4px 10px' }}>
                      <Users size={14} />
                      <span>Nómina</span>
                    </span>
                  )}
                  {selectedMetodoForDetail.aplica_pos && (
                    <span className="pago-tarifa-badge" style={{ padding: '4px 10px', marginLeft: selectedMetodoForDetail.aplica_nomina ? 'auto' : undefined }}>
                      <Store size={14} />
                      <span>POS</span>
                    </span>
                  )}
                  {selectedMetodoForDetail.aplica_pos && selectedMetodoForDetail.permite_desembolso && (
                    <span className="pago-tarifa-badge" style={{ padding: '4px 10px', color: 'var(--color-success, #10b981)', borderColor: 'rgba(16, 185, 129, 0.3)' }} title="Autorizado para devoluciones y desembolsos a clientes en el POS">
                      <RotateCcw size={14} />
                      <span>Devoluciones</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="detail-card-item detail-card-item--full">
                <span className="detail-card-label">
                  <FileText size={20} />
                  <span>Descripción</span>
                </span>
                <span className="detail-card-value">
                  {selectedMetodoForDetail.descripcion || <em className="text-dim">Sin descripción registrada</em>}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Calendar size={20} />
                  <span>Fecha de Creación</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedMetodoForDetail.fecha_creacion)}
                </span>
              </div>

              <div className="detail-card-item">
                <span className="detail-card-label">
                  <Clock size={20} />
                  <span>Actualización</span>
                </span>
                <span className="detail-card-value">
                  {formatDateTime(selectedMetodoForDetail.fecha_actualizacion || selectedMetodoForDetail.fecha_creacion)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
