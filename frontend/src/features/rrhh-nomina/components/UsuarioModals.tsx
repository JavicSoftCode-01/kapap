import React from 'react';
import { UserCheck, User, Phone } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { Button } from '../../../components/Button';
import { FieldHint } from '../../../components/FieldHint';
import { formatPhoneInput } from '../../../utils/formatters';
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
}

export const UsuarioModals: React.FC<UsuarioModalsProps> = ({
  showUserModal,
  setShowUserModal,
  editingUser,
  userUsername,
  setUserUsername,
  userTelefono,
  setUserTelefono,
  onSaveUser,
  showDeleteModal,
  setShowDeleteModal,
  userToDelete,
  onConfirmDelete,
}) => {
  return (
    <>
      <Modal
        isOpen={showUserModal}
        onClose={() => setShowUserModal(false)}
        title={`Editar Usuario @${editingUser?.username || ''}`}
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
    </>
  );
};
