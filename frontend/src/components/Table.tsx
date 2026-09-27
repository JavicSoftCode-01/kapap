import React from 'react';
import '../styles/components/Table.css';

export interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (row: T) => React.ReactNode;
  width?: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
  className?: string;
}

export function Table<T>({ columns, data, onRowClick, isLoading, className = '' }: TableProps<T>) {
  if (isLoading) {
    return <div className="table-loading">Cargando...</div>;
  }

  if (!data || data.length === 0) {
    return <div className="table-empty">No hay datos para mostrar</div>;
  }

  return (
    <div className={`table-container ${className}`}>
      <table className="table">
        <thead>
          <tr>
            {columns.map((col, index) => (
              <th
                key={String(col.key) + index}
                style={col.width ? { width: col.width } : undefined}
                className={`${col.align ? `text-${col.align}` : ''} ${col.className || ''}`.trim()}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr 
              key={rowIndex} 
              onClick={(e) => {
                if (!onRowClick) return;
                // Si el clic fue en un botón, toggle, enlace o input de acción, no abrir el modal de fila
                const target = e.target as HTMLElement;
                if (target.closest('button, a, input, select, textarea, .action-buttons, .custom-toggle-container, .toggle-container, [data-prevent-row-click]')) {
                  return;
                }
                onRowClick(row);
              }}
              className={onRowClick ? 'clickable' : ''}
            >
              {columns.map((col, colIndex) => (
                <td
                  key={String(col.key) + colIndex}
                  style={col.width ? { width: col.width } : undefined}
                  className={`${col.align ? `text-${col.align}` : ''} ${col.className || ''}`.trim()}
                >
                  {col.render ? col.render(row) : (row as any)[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
