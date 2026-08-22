import React from 'react';
import './Table.css';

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
                style={{
                  width: col.width,
                  textAlign: col.align || 'left',
                }}
                className={col.className || ''}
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
              onClick={() => onRowClick && onRowClick(row)}
              className={onRowClick ? 'clickable' : ''}
            >
              {columns.map((col, colIndex) => (
                <td
                  key={String(col.key) + colIndex}
                  style={{
                    width: col.width,
                    textAlign: col.align || 'left',
                  }}
                  className={col.className || ''}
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
