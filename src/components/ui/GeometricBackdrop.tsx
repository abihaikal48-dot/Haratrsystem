import React from 'react';

interface GeometricBackdropProps {
  variant?: 'login' | 'dashboard' | 'exam';
}

export const GeometricBackdrop: React.FC<GeometricBackdropProps> = ({ variant = 'login' }) => {
  if (variant === 'login' || variant === 'exam') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#faf6f1]"
      >
        <div
          className="absolute -top-44 left-1/2 -translate-x-1/2 w-[760px] h-[400px] rounded-full opacity-55 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(122,36,38,0.06) 0%, rgba(184,134,45,0.04) 45%, rgba(250,246,241,0) 75%)',
          }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#faf6f1]"
    >
      <div
        className="absolute top-0 right-0 w-[520px] h-[360px] rounded-full opacity-40 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(122,36,38,0.04) 0%, rgba(122,36,38,0) 70%)',
        }}
      />
    </div>
  );
};
