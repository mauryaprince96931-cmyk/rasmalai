import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { BirthdayCakeIllustration, BirthdayGiftIllustration, BirthdayBalloonPair } from './BirthdayDecorations';

interface EndingAnimationOverlayProps {
  type: string;
  active: boolean;
  onComplete: () => void;
}

const CONFETTI_COLORS = ['var(--primary)', 'var(--secondary)', 'var(--bg-soft)', 'var(--white)'] as const;

const CONFETTI_PARTICLES = Array.from({ length: 36 }, (_, i) => {
  const rad = ((i / 36) * 360 * Math.PI) / 180;
  const dist = 140 + (i % 6) * 45;
  return { x: Math.cos(rad) * dist, y: Math.sin(rad) * dist, color: CONFETTI_COLORS[i % 4] };
});

const BALLOON_ITEMS = Array.from({ length: 7 }, (_, i) => ({
  startX: (i - 3) * 75,
  driftX: (i - 3) * 75 + Math.sin(i * 1.5) * 35,
  delay: i * 0.04,
}));

const SPARKLE_PARTICLES = Array.from({ length: 24 }, (_, i) => {
  const rad = ((i / 24) * 360 * Math.PI) / 180;
  const dist = 100 + (i % 5) * 40;
  return { x: Math.cos(rad) * dist, y: Math.sin(rad) * dist };
});

const FIREWORK_BURSTS = [0, 1, 2].map((burstIdx) => {
  const baseX = (burstIdx - 1) * 90;
  const baseY = (burstIdx % 2 === 0 ? 1 : -1) * 45;
  const dist = 150 + burstIdx * 35;
  return {
    delay: burstIdx * 0.1,
    particles: Array.from({ length: 16 }, (_, i) => {
      const rad = ((i / 16) * 360 * Math.PI) / 180;
      return { baseX, baseY, x: baseX + Math.cos(rad) * dist, y: baseY + Math.sin(rad) * dist };
    }),
  };
});

export const EndingAnimationOverlay: React.FC<EndingAnimationOverlayProps> = React.memo(({
  type,
  active,
  onComplete,
}) => {
  const hasCompleted = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active) {
      hasCompleted.current = false;
      return;
    }
    hasCompleted.current = false;
    const timer = setTimeout(() => {
      if (!hasCompleted.current) {
        hasCompleted.current = true;
        onCompleteRef.current();
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [active]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 z-[9999] pointer-events-none flex items-center justify-center bg-black/15 backdrop-blur-[2px]">
      <AnimatePresence>
        {type === 'confetti' && (
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
            {CONFETTI_PARTICLES.map((p, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 1, scale: 0, x: 0, y: 0, rotate: 0 }}
                animate={{
                  opacity: [1, 1, 0],
                  scale: [0.4, 1.4, 0.7],
                  x: [0, p.x * 0.7, p.x],
                  y: [0, p.y * 0.7, p.y + 100],
                  rotate: [0, 360],
                }}
                transition={{ duration: 1.1, ease: "easeOut" }}
                className="absolute w-3.5 h-3.5 rounded-full"
                style={{ backgroundColor: p.color }}
              />
            ))}
          </div>
        )}

        {type === 'balloons' && (
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
            {BALLOON_ITEMS.map((b, i) => (
              <motion.div
                key={i}
                initial={{ y: 260, x: b.startX, opacity: 0, scale: 0.6 }}
                animate={{
                  y: [-180, -420],
                  opacity: [0, 0.95, 0.95, 0],
                  scale: [0.75, 1.1, 1],
                  x: b.driftX,
                }}
                transition={{ duration: 1.0, ease: "easeOut", delay: b.delay }}
                className="absolute flex flex-col items-center"
              >
                <BirthdayBalloonPair className="w-24 h-32" />
              </motion.div>
            ))}
          </div>
        )}

        {type === 'sparkles' && (
          <div className="relative w-full h-full flex items-center justify-center">
            {SPARKLE_PARTICLES.map((p, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                animate={{
                  opacity: [0, 1, 0],
                  scale: [0.3, 1.6, 0.4],
                  x: p.x,
                  y: p.y,
                }}
                transition={{ duration: 1.0, ease: "easeInOut" }}
                className="absolute text-primary"
              >
                <Sparkles className="w-7 h-7" />
              </motion.div>
            ))}
          </div>
        )}

        {type === 'fireworks' && (
          <div className="relative w-full h-full flex items-center justify-center">
            {FIREWORK_BURSTS.map((burst, burstIdx) => (
              <div key={burstIdx} className="absolute">
                {burst.particles.map((p, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0, x: p.baseX, y: p.baseY }}
                    animate={{
                      opacity: [0, 1, 0],
                      scale: [0.5, 1.3, 0.2],
                      x: p.x,
                      y: p.y,
                    }}
                    transition={{ duration: 0.9, delay: burst.delay, ease: "easeOut" }}
                    className="absolute w-3 h-3 rounded-full bg-secondary"
                  />
                ))}
              </div>
            ))}
          </div>
        )}

        {type === 'gift' && (
          <div className="relative w-full h-full flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.4, opacity: 0, rotate: -8 }}
              animate={{ scale: [0.4, 1.15, 1], opacity: [0, 1, 1, 0], rotate: [0, 4, -4, 0] }}
              transition={{ duration: 1.0, ease: "easeOut" }}
            >
              <BirthdayGiftIllustration className="w-48 h-48 drop-shadow-kawaii" />
            </motion.div>
          </div>
        )}

        {type === 'cake' && (
          <div className="relative w-full h-full flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.35, opacity: 0, y: 35 }}
              animate={{ scale: [0.35, 1.1, 1], opacity: [0, 1, 1, 0], y: [35, 0, 0, -10] }}
              transition={{ duration: 1.0, ease: "easeOut" }}
            >
              <BirthdayCakeIllustration className="w-52 h-52 drop-shadow-kawaii" />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
});

EndingAnimationOverlay.displayName = 'EndingAnimationOverlay';
