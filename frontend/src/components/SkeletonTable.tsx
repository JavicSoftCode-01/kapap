import React from 'react';
import './styles/Skeletons.css';

interface SkeletonTableProps {
  rows?: number;
  columns?: number;
}

export const SkeletonTable: React.FC<SkeletonTableProps> = ({ rows = 10, columns = 5 }) => {
  return (
    <div className="skeleton-table-container animate-fade-in">
      {/* Header skeleton */}
      <div className="skeleton-table-header">
        {Array.from({ length: columns }).map((_, i) => (
          <div key={`th-${i}`} className="skeleton-th shimmer" />
        ))}
      </div>
      
      {/* Body skeletons */}
      <div className="skeleton-table-body">
        {Array.from({ length: rows }).map((_, rIndex) => (
          <div key={`tr-${rIndex}`} className="skeleton-tr">
            {Array.from({ length: columns }).map((_, cIndex) => (
              <div key={`td-${rIndex}-${cIndex}`} className="skeleton-td">
                <div className={`skeleton-cell shimmer skeleton-width-${(cIndex % 3) + 1}`} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
