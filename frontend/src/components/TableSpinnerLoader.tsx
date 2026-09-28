import React from 'react';
import '../styles/components/TableSpinnerLoader.css';

interface TableSpinnerLoaderProps {
  message?: string;
  className?: string;
}

export const TableSpinnerLoader: React.FC<TableSpinnerLoaderProps> = ({
  message = 'Cargando registros...',
  className = '',
}) => {
  return (
    <div className={`table-spinner-container ${className}`.trim()} aria-live="polite" aria-label={message}>
      <div className="table-spinner-orb">
        <div className="table-spinner-ring" />
        <div className="table-spinner-glow" />
        <div className="table-spinner-core" />
      </div>
      <p className="table-spinner-text">{message}</p>
    </div>
  );
};
