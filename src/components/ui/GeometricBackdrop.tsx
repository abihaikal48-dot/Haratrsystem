import React from 'react';

interface GeometricBackdropProps {
  variant?: 'login' | 'dashboard';
}

export const GeometricBackdrop: React.FC<GeometricBackdropProps> = ({ variant = 'login' }) => {
  if (variant === 'login') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#F8F9FB]"
      >
        {/* Clean, Subtle Ambient Brand Wash — Zero Clutter, Zero Corner Ornaments */}
        <div
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full opacity-60 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(150,23,27,0.07) 0%, rgba(212,139,30,0.04) 45%, rgba(248,249,251,0) 75%)',
          }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#F8FAFC]"
    >
      <div
        className="absolute top-0 right-0 w-[520px] h-[360px] rounded-full opacity-40 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(150,23,27,0.05) 0%, rgba(150,23,27,0) 70%)',
        }}
      />
    </div>
  );
};
