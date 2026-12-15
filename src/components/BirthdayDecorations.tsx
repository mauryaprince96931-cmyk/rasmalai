import React, { useMemo } from 'react';
import { motion } from 'motion/react';

/**
 * Custom dreamy Birthday SVG illustrations & lightweight ambient decorations.
 * Strictly uses the existing CSS variables (--primary, --secondary, --bg-main, --bg-soft, --white, --text-primary).
 */

export const BirthdayCakeIllustration: React.FC<{ className?: string }> = ({ className = "w-28 h-28" }) => {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Soft ambient glow behind cake */}
      <circle cx="70" cy="76" r="54" fill="var(--bg-soft)" fillOpacity="0.65" />
      <circle cx="70" cy="76" r="44" fill="var(--white)" fillOpacity="0.55" />

      {/* Plate */}
      <ellipse cx="70" cy="116" rx="48" ry="8" fill="var(--secondary)" fillOpacity="0.35" />
      <ellipse cx="70" cy="114" rx="44" ry="6" fill="var(--white)" stroke="var(--secondary)" strokeWidth="1.5" />

      {/* Bottom Cake Tier */}
      <rect x="34" y="82" width="72" height="30" rx="10" fill="var(--primary)" />
      {/* Cream Frosting Scallops on Bottom Tier */}
      <path
        d="M34 88 C34 82, 42 82, 46 88 C50 94, 58 94, 62 88 C66 82, 74 82, 78 88 C82 94, 90 94, 94 88 C98 82, 106 82, 106 88 L106 82 C106 78, 102 76, 98 76 L42 76 C38 76, 34 78, 34 82 Z"
        fill="var(--white)"
      />
      {/* Delicate Pearl Dots on Bottom Tier */}
      <circle cx="46" cy="102" r="2.2" fill="var(--bg-soft)" />
      <circle cx="58" cy="104" r="2.2" fill="var(--white)" fillOpacity="0.85" />
      <circle cx="70" cy="102" r="2.2" fill="var(--bg-soft)" />
      <circle cx="82" cy="104" r="2.2" fill="var(--white)" fillOpacity="0.85" />
      <circle cx="94" cy="102" r="2.2" fill="var(--bg-soft)" />

      {/* Top Cake Tier */}
      <rect x="44" y="56" width="52" height="24" rx="8" fill="var(--secondary)" />
      {/* Cream Frosting Drip on Top Tier */}
      <path
        d="M44 62 C44 58, 50 58, 54 63 C58 68, 64 68, 68 63 C72 58, 78 58, 82 63 C86 68, 92 67, 96 62 L96 57 C96 54, 93 52, 90 52 L50 52 C47 52, 44 54, 44 57 Z"
        fill="var(--white)"
      />

      {/* Little Ribbon Bow Accent on Cake */}
      <circle cx="70" cy="74" r="3" fill="var(--white)" />
      <path d="M67 74 C61 70, 61 78, 67 74 Z" fill="var(--bg-soft)" stroke="var(--white)" strokeWidth="1" />
      <path d="M73 74 C79 70, 79 78, 73 74 Z" fill="var(--bg-soft)" stroke="var(--white)" strokeWidth="1" />

      {/* Three Candles */}
      {/* Left Candle */}
      <rect x="53" y="36" width="5" height="17" rx="2.5" fill="var(--bg-soft)" stroke="var(--primary)" strokeWidth="1" />
      <path d="M53 41 L58 43 M53 46 L58 48" stroke="var(--primary)" strokeWidth="1" strokeOpacity="0.6" />
      {/* Center Candle */}
      <rect x="67.5" y="31" width="5" height="22" rx="2.5" fill="var(--white)" stroke="var(--primary)" strokeWidth="1" />
      <path d="M67.5 37 L72.5 39 M67.5 43 L72.5 45" stroke="var(--secondary)" strokeWidth="1.2" />
      {/* Right Candle */}
      <rect x="82" y="36" width="5" height="17" rx="2.5" fill="var(--bg-soft)" stroke="var(--primary)" strokeWidth="1" />
      <path d="M82 41 L87 43 M82 46 L87 48" stroke="var(--primary)" strokeWidth="1" strokeOpacity="0.6" />

      {/* Animated Candle Flames using existing tokens */}
      <g className="birthday-flame">
        <ellipse cx="55.5" cy="30" rx="5" ry="7" fill="var(--primary)" fillOpacity="0.25" />
        <path d="M55.5 24 C57.8 27.5, 58 31.5, 55.5 33 C53 31.5, 53.2 27.5, 55.5 24 Z" fill="var(--primary)" />
        <path d="M55.5 27 C56.6 29, 56.6 31.5, 55.5 32.3 C54.4 31.5, 54.4 29, 55.5 27 Z" fill="var(--white)" />
      </g>

      <g className="birthday-flame" style={{ animationDelay: '0.35s' }}>
        <ellipse cx="70" cy="24.5" rx="5.5" ry="7.5" fill="var(--primary)" fillOpacity="0.3" />
        <path d="M70 18 C72.6 22, 72.8 26.5, 70 28 C67.2 26.5, 67.4 22, 70 18 Z" fill="var(--primary)" />
        <path d="M70 21.5 C71.2 23.8, 71.2 26.5, 70 27.3 C68.8 26.5, 68.8 23.8, 70 21.5 Z" fill="var(--white)" />
      </g>

      <g className="birthday-flame" style={{ animationDelay: '0.7s' }}>
        <ellipse cx="84.5" cy="30" rx="5" ry="7" fill="var(--primary)" fillOpacity="0.25" />
        <path d="M84.5 24 C86.8 27.5, 87 31.5, 84.5 33 C82 31.5, 82.2 27.5, 84.5 24 Z" fill="var(--primary)" />
        <path d="M84.5 27 C85.6 29, 85.6 31.5, 84.5 32.3 C83.4 31.5, 83.4 29, 84.5 27 Z" fill="var(--white)" />
      </g>

      {/* Delicate 4-point Sparkles */}
      <path d="M26 42 L27.5 46 L31.5 47.5 L27.5 49 L26 53 L24.5 49 L20.5 47.5 L24.5 46 Z" fill="var(--primary)" fillOpacity="0.7" />
      <path d="M114 48 L115.2 51.2 L118.4 52.4 L115.2 53.6 L114 56.8 L112.8 53.6 L109.6 52.4 L112.8 51.2 Z" fill="var(--secondary)" fillOpacity="0.8" />
      <circle cx="32" cy="68" r="2" fill="var(--primary)" fillOpacity="0.45" />
      <circle cx="109" cy="70" r="2" fill="var(--primary)" fillOpacity="0.45" />
    </svg>
  );
};

export const BirthdayGiftIllustration: React.FC<{ className?: string }> = ({ className = "w-24 h-24" }) => {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Soft glow */}
      <circle cx="60" cy="64" r="46" fill="var(--bg-soft)" fillOpacity="0.7" />

      {/* Ground shadow */}
      <ellipse cx="60" cy="100" rx="34" ry="5.5" fill="var(--secondary)" fillOpacity="0.3" />

      {/* Gift Box Body */}
      <rect x="28" y="54" width="64" height="44" rx="10" fill="var(--white)" stroke="var(--secondary)" strokeWidth="2" />
      {/* Soft pattern stripes */}
      <rect x="28" y="54" width="64" height="44" rx="10" fill="var(--bg-soft)" fillOpacity="0.35" />

      {/* Vertical Ribbon */}
      <rect x="54" y="54" width="12" height="44" fill="var(--primary)" />

      {/* Gift Box Lid */}
      <rect x="23" y="42" width="74" height="16" rx="7" fill="var(--white)" stroke="var(--primary)" strokeWidth="2" />
      <rect x="53" y="42" width="14" height="16" fill="var(--primary)" />

      {/* Bow Loops */}
      <path
        d="M60 42 C46 42, 36 26, 46 21 C54 17, 60 32, 60 42 Z"
        fill="var(--secondary)"
        stroke="var(--primary)"
        strokeWidth="1.8"
      />
      <path
        d="M60 42 C74 42, 84 26, 74 21 C66 17, 60 32, 60 42 Z"
        fill="var(--secondary)"
        stroke="var(--primary)"
        strokeWidth="1.8"
      />
      {/* Bow Center Knot */}
      <circle cx="60" cy="40" r="5.5" fill="var(--primary)" stroke="var(--white)" strokeWidth="1.5" />

      {/* Sparkles */}
      <path d="M22 30 L23.5 34 L27.5 35.5 L23.5 37 L22 41 L20.5 37 L16.5 35.5 L20.5 34 Z" fill="var(--primary)" fillOpacity="0.75" />
      <path d="M98 26 L99.2 29.5 L102.7 30.7 L99.2 31.9 L98 35.4 L96.8 31.9 L93.3 30.7 L96.8 29.5 Z" fill="var(--primary)" fillOpacity="0.6" />
    </svg>
  );
};

export const BirthdayBalloonPair: React.FC<{ className?: string }> = ({ className = "w-20 h-24" }) => {
  return (
    <svg
      viewBox="0 0 100 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Strings */}
      <path d="M35 66 Q30 88 38 112" stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.65" />
      <path d="M66 58 Q72 84 62 112" stroke="var(--secondary)" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.75" />

      {/* Left Balloon (Soft Cream / White) */}
      <ellipse cx="35" cy="42" rx="20" ry="24" fill="var(--bg-soft)" stroke="var(--primary)" strokeWidth="1.5" />
      <path d="M26 30 C23 35, 23 42, 26 47" stroke="var(--white)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M33 66 L37 66 L35 69 Z" fill="var(--primary)" />

      {/* Right Balloon (Primary Rose) */}
      <ellipse cx="66" cy="34" rx="21" ry="25" fill="var(--primary)" />
      <path d="M56 22 C53 27, 53 34, 56 39" stroke="var(--white)" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.7" />
      <path d="M64 59 L68 59 L66 62 Z" fill="var(--primary)" />

      {/* Tiny sparkle */}
      <path d="M49 12 L50 15 L53 16 L50 17 L49 20 L48 17 L45 16 L48 15 Z" fill="var(--primary)" fillOpacity="0.65" />
    </svg>
  );
};

export const BirthdayBuntingGarland: React.FC<{ className?: string }> = ({ className = "w-full h-10" }) => {
  return (
    <svg
      viewBox="0 0 360 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {/* Draped Ribbon String */}
      <path
        d="M8 6 Q180 26 352 6"
        stroke="var(--primary)"
        strokeOpacity="0.35"
        strokeWidth="1.5"
        fill="none"
      />
      {/* Pennants adapted strictly to palette */}
      <path d="M34 10 L56 12 L43 29 Z" fill="var(--secondary)" fillOpacity="0.6" />
      <path d="M76 13 L98 15 L86 32 Z" fill="var(--bg-soft)" stroke="var(--secondary)" strokeWidth="1" />
      <path d="M120 15 L142 16 L131 34 Z" fill="var(--primary)" fillOpacity="0.65" />
      <path d="M169 16 L191 16 L180 35 Z" fill="var(--white)" stroke="var(--primary)" strokeWidth="1" />
      <path d="M218 16 L240 15 L229 34 Z" fill="var(--primary)" fillOpacity="0.65" />
      <path d="M262 15 L284 13 L274 32 Z" fill="var(--bg-soft)" stroke="var(--secondary)" strokeWidth="1" />
      <path d="M304 12 L326 10 L317 29 Z" fill="var(--secondary)" fillOpacity="0.6" />
    </svg>
  );
};

export const BirthdayConfettiOverlay: React.FC<{ active?: boolean }> = ({ active = true }) => {
  const pieces = useMemo(
    () =>
      [...Array(26)].map((_, i) => ({
        id: i,
        left: `${(i * 3.8 + (i % 3) * 2.1) % 96 + 2}%`,
        delay: (i % 7) * 0.45,
        duration: 5.5 + (i % 5) * 1.1,
        size: 6 + (i % 4) * 2.5,
        drift: ((i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 8)),
        rotateEnd: (i % 2 === 0 ? 1 : -1) * (140 + (i % 3) * 60),
        shape: i % 3, // 0: circle, 1: ribbon pill, 2: sparkle star
        colorVar: ['var(--primary)', 'var(--secondary)', 'var(--bg-soft)', 'var(--white)'][i % 4],
      })),
    []
  );

  if (!active) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-20" aria-hidden="true">
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: -24, x: 0, opacity: 0, rotate: 0 }}
          animate={{
            y: ['0vh', '105vh'],
            x: [0, p.drift, -p.drift * 0.5],
            opacity: [0, 0.75, 0.75, 0],
            rotate: [0, p.rotateEnd],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: 'linear',
          }}
          style={{
            position: 'absolute',
            left: p.left,
            top: 0,
          }}
        >
          {p.shape === 0 && (
            <div
              style={{
                width: p.size,
                height: p.size,
                borderRadius: '999px',
                backgroundColor: p.colorVar,
                border: p.colorVar === 'var(--white)' ? '1px solid var(--secondary)' : undefined,
              }}
            />
          )}
          {p.shape === 1 && (
            <div
              style={{
                width: p.size * 1.6,
                height: p.size * 0.65,
                borderRadius: '999px',
                backgroundColor: p.colorVar,
                border: p.colorVar === 'var(--white)' ? '1px solid var(--primary)' : undefined,
              }}
            />
          )}
          {p.shape === 2 && (
            <svg width={p.size * 1.5} height={p.size * 1.5} viewBox="0 0 16 16" fill="none">
              <path
                d="M8 1 L9.5 6.5 L15 8 L9.5 9.5 L8 15 L6.5 9.5 L1 8 L6.5 6.5 Z"
                fill={p.colorVar}
              />
            </svg>
          )}
        </motion.div>
      ))}
    </div>
  );
};
