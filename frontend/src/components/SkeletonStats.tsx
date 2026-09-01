import React from 'react';
import './styles/Skeletons.css';

interface SkeletonStatsProps {
  count?: number;
}

export const SkeletonStats: React.FC<SkeletonStatsProps> = ({ count = 6 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={`sk-stat-${i}`} className="stat-pill skeleton-stat-pill">
          <div className="stat-pill-icon skeleton-stat-icon shimmer" />
          <div className="stat-pill-info skeleton-stat-info">
            <div className={`skeleton-stat-label shimmer skeleton-stat-label-len-${(i % 3) + 1}`} />
            <div className="skeleton-stat-value shimmer" />
          </div>
        </div>
      ))}
    </>
  );
};
