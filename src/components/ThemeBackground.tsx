import React from 'react';

export const ThemeBackground: React.FC<{ isBuilder?: boolean }> = ({ isBuilder = false }) => {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      {/* Container that provides the base color via opacity */}
      <div className="absolute inset-0 text-primary/15 transition-colors duration-500">
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1000 1000"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Soft ambient balloons & glow silhouettes */}
          {!isBuilder && (
            <>
              <g className="opacity-[0.14] birthday-drift-slow">
                <ellipse cx="12%" cy="22%" rx="42" ry="52" fill="currentColor" />
                <path d="M120 274 Q112 315 126 358" stroke="currentColor" strokeWidth="1.5" fill="none" />
              </g>

              <g className="opacity-[0.12] birthday-drift-alt">
                <ellipse cx="88%" cy="28%" rx="38" ry="46" fill="var(--secondary)" />
                <path d="M880 326 Q890 368 876 410" stroke="var(--secondary)" strokeWidth="1.5" fill="none" />
              </g>

              <g className="opacity-[0.10] birthday-drift-slow" style={{ animationDelay: '-6s' }}>
                <ellipse cx="82%" cy="76%" rx="46" ry="56" fill="currentColor" />
                <path d="M820 816 Q810 865 824 910" stroke="currentColor" strokeWidth="1.5" fill="none" />
              </g>

              {/* Gentle drifting ribbons */}
              <path
                d="M-20 180 Q140 130 280 200 T560 175"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="6 8"
                className="opacity-[0.16]"
              />
              <path
                d="M640 840 Q780 790 920 850 T1060 820"
                fill="none"
                stroke="var(--secondary)"
                strokeWidth="2"
                strokeDasharray="6 8"
                className="opacity-[0.18]"
              />
            </>
          )}

          {/* Soft Balanced Rings */}
          <circle
            cx="24%"
            cy="76%"
            r="96"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            className="opacity-[0.09]"
          />
          <circle
            cx="76%"
            cy="24%"
            r="138"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="opacity-[0.07]"
          />

          {/* Dotted Confetti Pattern */}
          <defs>
            <pattern id="dotPattern" x="0" y="0" width="48" height="48" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.5" fill="currentColor" />
              <circle cx="28" cy="22" r="1.2" fill="var(--secondary)" />
            </pattern>
          </defs>
          <rect
            width="100%"
            height="100%"
            fill="url(#dotPattern)"
            className={isBuilder ? "opacity-[0.03]" : "opacity-[0.06]"}
          />
        </svg>
      </div>

      {/* CSS Fallback layer (Radial Gradients using CSS variables) */}
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          background: `
            radial-gradient(circle at 12% 20%, var(--primary) 0%, transparent 40%),
            radial-gradient(circle at 88% 80%, var(--secondary) 0%, transparent 40%)
          `,
          filter: 'blur(90px)',
        }}
      />
    </div>
  );
};
