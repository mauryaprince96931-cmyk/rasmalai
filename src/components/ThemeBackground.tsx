import React from 'react';

const BACKGROUND_SVG = (
  <svg
    width="100%"
    height="100%"
    viewBox="0 0 1000 1000"
    preserveAspectRatio="xMidYMid slice"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <pattern id="dotPattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.5" fill="currentColor" />
      </pattern>
    </defs>
    <circle cx="15%" cy="20%" r="180" fill="currentColor" className="opacity-[0.06]" />
    <circle cx="85%" cy="80%" r="220" fill="currentColor" className="opacity-[0.08]" />
    <circle cx="50%" cy="50%" r="120" fill="currentColor" className="opacity-[0.03]" />
    <circle cx="25%" cy="75%" r="100" fill="none" stroke="currentColor" strokeWidth="1.5" className="opacity-[0.1]" />
    <circle cx="75%" cy="25%" r="150" fill="none" stroke="currentColor" strokeWidth="1" className="opacity-[0.07]" />
    <rect width="100%" height="100%" fill="url(#dotPattern)" className="opacity-[0.04]" />
  </svg>
);

export const ThemeBackground: React.FC<{ isBuilder?: boolean }> = React.memo(() => {
  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      <div className="absolute inset-0 text-primary/15 transition-colors duration-500">
        {BACKGROUND_SVG}
      </div>

      {/* Soft radial gradients without expensive full-viewport blur() filter */}
      <div
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 12% 22%, var(--primary) 0%, transparent 55%), radial-gradient(circle at 88% 78%, var(--primary) 0%, transparent 55%)',
        }}
      />
    </div>
  );
});

ThemeBackground.displayName = 'ThemeBackground';
