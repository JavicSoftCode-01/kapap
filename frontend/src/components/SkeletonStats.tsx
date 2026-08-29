import React from 'react';
import './styles/Skeletons.css';

interface SkeletonStatsProps {
  count?: number;
}

export const SkeletonStats: React.FC<SkeletonStatsProps> = ({ count = 5 }) => {
  return (
    <div className="skeleton-stats-container animate-fade-in">
      {Array.from({ length: count }).map((_, i) => (
        <div key={`stat-${i}`} className="skeleton-stat-pill shimmer">
          <div className="skeleton-stat-icon" />
          <div className="skeleton-stat-info">
            <div className="skeleton-stat-title" />
            <div className="skeleton-stat-value" />
          </div>
        </div>
      ))}
    </div>
  );
};
