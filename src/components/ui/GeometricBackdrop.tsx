import React from 'react';

interface GeometricBackdropProps {
  variant?: 'subtle' | 'vibrant' | 'exam' | 'login' | 'dashboard';
}

export const GeometricBackdrop: React.FC<GeometricBackdropProps> = ({ variant = 'subtle' }) => {
  return (
    <div
      className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none bg-[#F8FAFC]"
      aria-hidden="true"
    >
      {/* Subtle architectural dot-grid canvas across all variants (calm, zero loud blobs) */}
      <div
        className="absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Quiet hairline top accent */}
      <div
        className={`absolute inset-x-0 top-0 h-px ${
          variant === 'login' ? 'bg-[#96171B]/20' : 'bg-slate-200/80'
        }`}
      />

      {/* Very subtle corner architectural wash on login/exam only */}
      {variant === 'login' && (
        <div
          className="absolute inset-x-0 top-0 h-72 opacity-50"
          style={{
            background:
              'linear-gradient(180deg, rgba(241, 245, 249, 0.9) 0%, rgba(248, 250, 252, 0) 100%)',
          }}
        />
      )}
    </div>
  );
};
