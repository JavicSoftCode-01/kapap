import React from 'react';
import '../styles/components/EmptyState.css';

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div className={`empty-state-card ${className}`.trim()}>
      <div className="empty-icon-orb">
        {icon}
      </div>
      <div className="empty-state-text">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {action && (
        <div className="empty-state-action">
          {action}
        </div>
      )}
    </div>
  );
};
