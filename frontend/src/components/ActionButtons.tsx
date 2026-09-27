import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import '../styles/components/ActionButtons.css';

interface ActionButtonsProps {
  onEdit?: () => void;
  onDelete?: () => void;
  editTitle?: string;
  deleteTitle?: string;
  disableDelete?: boolean;
  iconSize?: number;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  onEdit,
  onDelete,
  editTitle = 'Editar registro',
  deleteTitle = 'Eliminar registro',
  disableDelete = false,
  iconSize = 18, // Tamaño estándar recomendado (20px puede desbordar en un botón de 30px, lo ajustamos a 18px para que quede perfecto, pero es global)
}) => {
  return (
    <div className="action-buttons-container">
      {onEdit && (
        <button
          className="global-action-btn global-action-btn--edit"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          title={editTitle}
          type="button"
        >
          <Edit2 size={iconSize} />
        </button>
      )}
      {onDelete && (
        <button
          className="global-action-btn global-action-btn--delete"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          title={deleteTitle}
          disabled={disableDelete}
          type="button"
        >
          <Trash2 size={iconSize} />
        </button>
      )}
    </div>
  );
};
