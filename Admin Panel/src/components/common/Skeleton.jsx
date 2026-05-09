import React from 'react';

const Skeleton = ({ className = '', width, height, borderRadius = '0.75rem' }) => {
  return (
    <div 
      className={`animate-pulse bg-slate-200/60 ${className}`}
      style={{ 
        width: width || '100%', 
        height: height || '1rem',
        borderRadius: borderRadius
      }}
    />
  );
};

export const TableSkeleton = ({ rows = 5, cols = 5 }) => {
  return (
    <div className="w-full space-y-4">
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="flex gap-4 p-4 border-b border-white/20">
          {[...Array(cols)].map((_, j) => (
            <Skeleton key={j} height="1.5rem" className="flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
};

export const CardSkeleton = () => {
  return (
    <div className="glass-panel p-6 rounded-2xl">
      <div className="flex items-center gap-4 mb-4">
        <Skeleton width="3rem" height="3rem" borderRadius="0.75rem" />
        <div className="flex-1 space-y-2">
          <Skeleton width="40%" height="0.75rem" />
          <Skeleton width="60%" height="1.25rem" />
        </div>
      </div>
      <Skeleton width="100%" height="0.5rem" borderRadius="1rem" />
    </div>
  );
};

export default Skeleton;
