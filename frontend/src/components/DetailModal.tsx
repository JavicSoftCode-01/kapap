import React from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import '../styles/components/DetailModal.css';

export interface DetailCardField {
  label: React.ReactNode;
  value: React.ReactNode;
  icon?: React.ReactNode;
  headerAction?: React.ReactNode;
  fullWidth?: boolean;
  colSpan?: 3 | 5 | 7 | 10;
  highlight?: boolean | 'price' | 'success' | 'warning' | 'error';
  isMono?: boolean;
}

export interface DetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  icon?: React.ReactNode;
  avatarText?: string;
  avatarIcon?: React.ReactNode;
  heroTitle: string;
  heroSubtitle?: string;
  statusBadge?: React.ReactNode;
  fields: DetailCardField[];
  extraContent?: React.ReactNode;
  footerActions?: React.ReactNode;
  maxWidth?: string;
}

export const DetailModal: React.FC<DetailModalProps> = ({
  isOpen,
  onClose,
  title,
  icon,
  avatarText,
  avatarIcon,
  heroTitle,
  heroSubtitle,
  statusBadge,
  fields,
  extraContent,
  footerActions,
  maxWidth = '660px',
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      icon={icon}
      maxWidth={maxWidth}
      footer={
        footerActions || (
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
        )
      }
    >
      <div className="detail-modal-container">
        {/* Hero Section */}
        <div className="detail-modal-hero">
          <div className="detail-hero-avatar">
            {avatarIcon || (avatarText ? avatarText.trim().charAt(0).toUpperCase() : '•')}
          </div>
          <div className="detail-hero-info">
            <div className="detail-hero-header-row">
              <h4 className="detail-hero-title">{heroTitle}</h4>
              {statusBadge}
            </div>
            {heroSubtitle && <span className="detail-hero-subtitle">{heroSubtitle}</span>}
          </div>
        </div>

        {/* Fields Grid */}
        <div className="detail-grid">
          {fields.map((field, idx) => {
            let valueClass = 'detail-card-value';
            if (field.highlight === 'price' || field.highlight === true) {
              valueClass += ' detail-card-value--price';
            } else if (field.highlight === 'success') {
              valueClass += ' text-success fw-700';
            } else if (field.highlight === 'warning') {
              valueClass += ' text-warning fw-700';
            } else if (field.highlight === 'error') {
              valueClass += ' text-error fw-700';
            }

            if (field.isMono) {
              valueClass += ' text-mono';
            }

            const colSpanClass = field.fullWidth || field.colSpan === 10
              ? 'detail-card-item--full'
              : field.colSpan === 7
              ? 'detail-card-item--70'
              : field.colSpan === 3
              ? 'detail-card-item--30'
              : '';

            return (
              <div
                key={`detail-field-${idx}`}
                className={`detail-card-item ${colSpanClass}`}
              >
                <div className="detail-card-header-row">
                  <span className="detail-card-label">
                    {field.icon}
                    <span>{field.label}</span>
                  </span>
                  {field.headerAction && (
                    <div className="detail-card-header-action">
                      {field.headerAction}
                    </div>
                  )}
                </div>
                <span className={valueClass}>
                  {field.value !== undefined && field.value !== null && field.value !== '' ? (
                    field.value
                  ) : (
                    <em className="text-dim">No especificado</em>
                  )}
                </span>
              </div>
            );
          })}
        </div>

        {/* Custom Extra Content (Tables, lists, breakdown) */}
        {extraContent}
      </div>
    </Modal>
  );
};
