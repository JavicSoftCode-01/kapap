import React from 'react';
import { UserCheck, User, Phone, Shield, ShieldCheck, Calendar, Clock } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { DetailModal } from '../../../components/DetailModal';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { Button } from '../../../components/Button';
import { FieldHint } from '../../../components/FieldHint';
import { formatPhoneInput, formatPhone, formatDateTime } from '../../../utils/formatters';
import type { UsuarioSistema } from './RolesTab';

interface UsuarioModalsProps {
  showUserModal: boolean;
  setShowUserModal: (val: boolean) => void;
  editingUser: UsuarioSistema | null;
  userUsername: string;
  setUserUsername: (val: string) => void;
  userTelefono: string;
  setUserTelefono: (val: string) => void;
  onSaveUser: (e: React.FormEvent) => void;
  showDeleteModal: boolean;
  setShowDeleteModal: (val: boolean) => void;
  userToDelete: UsuarioSistema | null;
  onConfirmDelete: () => void;
  selectedDetail: UsuarioSistema | null;
  setSelectedDetail: (val: UsuarioSistema | null) => void;
}

export const UsuarioModals: React.FC<UsuarioModalsProps> = ({
  showUserModal,
  setShowUserModal,
  editingUser: _editingUser,
  userUsername,
  setUserUsername,
  userTelefono,
  setUserTelefono,
  onSaveUser,
  showDeleteModal,
  setShowDeleteModal,
  userToDelete,
  onConfirmDelete,
  selectedDetail,
  setSelectedDetail,
}) => {
  return (
    <>
      <Modal
        isOpen={showUserModal}
        onClose={() => setShowUserModal(false)}
        title="Editar Usuario"
        icon={<UserCheck size={20} />}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowUserModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="userForm">
              Guardar Cambios
            </Button>
          </>
        }
      >
        <form id="userForm" onSubmit={onSaveUser} className="flex-col gap-xl">
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">
              Nombre de Usuario: <span className="text-error">*</span>
            </label>
            <div className="input-icon-wrapper">
              <div className="input-icon"><User size={18} /></div>
              <input
                type="text"
                className="enterprise-input input-with-icon"
                value={userUsername}
                onChange={(e) => setUserUsername(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="flex-col gap-sm">
            <label className="fs-xl fw-700">Teléfono (WhatsApp):</label>
            <div className="input-icon-wrapper">
              <div className="input-prefix-block">
                <Phone size={14} />
                <span>+593</span>
              </div>
              <input
                type="text"
                className="enterprise-input input-with-prefix input-mono"
                placeholder="## ### ####"
                maxLength={11}
                value={userTelefono}
                onChange={(e) => setUserTelefono(formatPhoneInput(e.target.value))}
              />
            </div>
            <FieldHint variant="inline">
              Ingresa el número celular (ej: 99 999 9999). El prefijo internacional +593 se añadirá automáticamente.
            </FieldHint>
          </div>
        </form>
      </Modal>

      {userToDelete && (
        <ConfirmDialog
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={onConfirmDelete}
          title="Eliminar Cuenta de Usuario"
          message={
            <>
              ¿Está seguro de eliminar la cuenta del usuario <strong className="text-main">@{userToDelete.username}</strong>?
            </>
          }
          confirmText="Eliminar Cuenta"
        />
      )}

      {selectedDetail && (
        <DetailModal
          isOpen={Boolean(selectedDetail)}
          onClose={() => setSelectedDetail(null)}
          title="Detalle de Cuenta & Permisos"
          icon={<Shield size={20} />}
          avatarText={selectedDetail.username}
          heroTitle={`@${selectedDetail.username}`}
          heroSubtitle={
            selectedDetail.username === 'jscAdmin'
              ? 'PROPIETARIO & ADMINISTRADOR PRINCIPAL'
              : `ROL: ${selectedDetail.rol}`
          }
          statusBadge={
            <span
              className={`detail-status-pill ${
                selectedDetail.rol !== 'PENDIENTE'
                  ? 'detail-status-pill--active'
                  : 'detail-status-pill--inactive'
              }`}
            >
              <span>
                {selectedDetail.rol !== 'PENDIENTE'
                  ? 'Acceso Activo'
                  : 'Pendiente de Aprobación'}
              </span>
            </span>
          }
          fields={[
            {
              label: 'Nombre de Usuario',
              value: `@${selectedDetail.username}`,
              icon: <User size={16} />,
              isMono: true,
            },
            {
              label: 'Rol en el Sistema',
              value:
                selectedDetail.rol === 'PENDIENTE'
                  ? 'Sin Rol (Acceso Bloqueado)'
                  : selectedDetail.rol === 'ADMIN'
                  ? 'ADMIN (Acceso Total y Configuración)'
                  : `${selectedDetail.rol} (Operaciones)`,
              icon: <ShieldCheck size={16} />,
              highlight: selectedDetail.rol !== 'PENDIENTE' ? 'success' : undefined,
            },
            {
              label: 'Teléfono / WhatsApp',
              value: selectedDetail.telefono
                ? formatPhone(selectedDetail.telefono)
                : 'No registrado',
              icon: <Phone size={16} />,
              isMono: Boolean(selectedDetail.telefono),
              fullWidth: true,
            },
            {
              label: 'Fecha de Registro',
              value: formatDateTime(selectedDetail.fecha_creacion),
              icon: <Calendar size={16} />,
              colSpan: 5 as const,
            },
            {
              label: 'Actualización',
              value: formatDateTime(selectedDetail.fecha_actualizacion || selectedDetail.fecha_creacion),
              icon: <Clock size={16} />,
              colSpan: 5 as const,
            },
          ]}
        />
      )}
    </>
  );
};
