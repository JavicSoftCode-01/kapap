import React from 'react';
import './styles/Skeletons.css';

interface SkeletonTableProps {
  rows?: number;
  columns?: number;
}

export const SkeletonTable: React.FC<SkeletonTableProps> = ({ rows = 6 }) => {
  return (
    <div className="skeleton-table-wrapper animate-fade-in" aria-label="Cargando tabla...">
      {/* 1. Contenedor idéntico al de Table.tsx */}
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th style={{ width: '22%' }}>
                <div className="skeleton-th shimmer" style={{ width: '130px' }} />
              </th>
              <th style={{ width: '34%' }}>
                <div className="skeleton-th shimmer" style={{ width: '90px' }} />
              </th>
              <th style={{ width: '13%' }}>
                <div className="skeleton-th shimmer" style={{ width: '110px' }} />
              </th>
              <th style={{ width: '10%' }}>
                <div className="skeleton-th shimmer" style={{ width: '55px' }} />
              </th>
              <th style={{ width: '13%' }}>
                <div className="skeleton-th shimmer" style={{ width: '115px' }} />
              </th>
              <th style={{ width: '8%', textAlign: 'right' }}>
                <div className="skeleton-th shimmer" style={{ width: '60px', marginLeft: 'auto' }} />
              </th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, rIndex) => (
              <tr key={`sk-tr-${rIndex}`}>
                {/* Col 1: Avatar + Título */}
                <td style={{ width: '22%' }}>
                  <div className="skeleton-col-title">
                    <div className="skeleton-avatar shimmer" />
                    <div className={`skeleton-title-bar shimmer skeleton-len-${(rIndex % 3) + 1}`} />
                  </div>
                </td>

                {/* Col 2: Descripción */}
                <td style={{ width: '34%' }}>
                  <div className={`skeleton-desc-bar shimmer skeleton-desc-len-${(rIndex % 3) + 1}`} />
                </td>

                {/* Col 3: Badge Personal Asignado */}
                <td style={{ width: '13%' }}>
                  <div className="skeleton-badge-pill shimmer" />
                </td>

                {/* Col 4: Interruptor Toggle */}
                <td style={{ width: '10%' }}>
                  <div className="skeleton-switch-pill shimmer" />
                </td>

                {/* Col 5: Fecha de Registro */}
                <td style={{ width: '13%' }}>
                  <div className="skeleton-date-bar shimmer" />
                </td>

                {/* Col 6: Botones de Acción */}
                <td style={{ width: '8%', textAlign: 'right' }}>
                  <div className="skeleton-col-actions">
                    <div className="skeleton-action-btn shimmer" />
                    <div className="skeleton-action-btn shimmer" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 2. Barra de Paginación Skeleton idéntica a Pagination.tsx */}
      <div className="custom-pagination-container skeleton-pagination">
        <div className="skeleton-pagination-info shimmer" />
        <div className="custom-pagination-nav">
          <div className="skeleton-pagination-btn shimmer" />
          <div className="skeleton-pagination-btn skeleton-pagination-btn--active shimmer" />
          <div className="skeleton-pagination-btn shimmer" />
          <div className="skeleton-pagination-btn shimmer" />
          <div className="skeleton-pagination-btn shimmer" />
          <div className="skeleton-pagination-btn shimmer" />
        </div>
      </div>
    </div>
  );
};
