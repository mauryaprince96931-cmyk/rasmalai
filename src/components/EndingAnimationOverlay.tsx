import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles } from 'lucide-react';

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
    }, 1100);
    return () => clearTimeout(timer);
  }, [active]);

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="ending-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="fixed inset-0 z-[9999] pointer-events-none flex items-center justify-center bg-black/15 backdrop-blur-[2px]"
        >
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
                  transition={{ duration: 1.0, ease: "easeOut" }}
                  className="absolute w-3.5 h-3.5 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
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
                  transition={{ duration: 0.95, ease: "easeInOut" }}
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
                      transition={{ duration: 0.85, delay: burst.delay, ease: "easeOut" }}
                      className="absolute w-3 h-3 rounded-full bg-secondary"
                    />
                  ))}
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
});

EndingAnimationOverlay.displayName = 'EndingAnimationOverlay';
