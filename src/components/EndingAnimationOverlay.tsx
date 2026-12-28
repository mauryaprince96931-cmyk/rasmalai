import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { BirthdayCakeIllustration, BirthdayGiftIllustration, BirthdayBalloonPair } from './BirthdayDecorations';

interface EndingAnimationOverlayProps {
  type: string;
  active: boolean;
  onComplete: () => void;
}

export const EndingAnimationOverlay: React.FC<EndingAnimationOverlayProps> = ({
  type,
  active,
  onComplete,
}) => {
  const hasCompleted = useRef(false);

  useEffect(() => {
    if (active) {
      hasCompleted.current = false;
      const timer = setTimeout(() => {
        if (!hasCompleted.current) {
          hasCompleted.current = true;
          onComplete();
        }
      }, 1200); // 1.2 seconds fast & snappy celebration
      return () => clearTimeout(timer);
    } else {
      hasCompleted.current = false;
    }
  }, [active, onComplete]);

  if (!active) return null;

  return (
    <div 
      className="fixed inset-0 z-[9999] pointer-events-none flex items-center justify-center bg-black/15 backdrop-blur-[2px]"
      style={{ willChange: 'opacity' }}
    >
      <AnimatePresence>
        {/* 1. Confetti Burst */}
        {type === 'confetti' && (
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
            {Array.from({ length: 42 }).map((_, i) => {
              const angle = (i / 42) * 360;
              const distance = 140 + (i % 6) * 45;
              const rad = (angle * Math.PI) / 180;
              const x = Math.cos(rad) * distance;
              const y = Math.sin(rad) * distance;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 1, scale: 0, x: 0, y: 0, rotate: 0 }}
                  animate={{
                    opacity: [1, 1, 0],
                    scale: [0.4, 1.4, 0.7],
                    x: [0, x * 0.7, x],
                    y: [0, y * 0.7, y + 100],
                    rotate: [0, 360],
                  }}
                  transition={{ duration: 1.1, ease: "easeOut" }}
                  className="absolute w-3.5 h-3.5 rounded-full"
                  style={{
                    backgroundColor: ['var(--primary)', 'var(--secondary)', 'var(--bg-soft)', 'var(--white)'][i % 4],
                  }}
                />
              );
            })}
          </div>
        )}

        {/* 2. Floating Balloons */}
        {type === 'balloons' && (
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
            {Array.from({ length: 7 }).map((_, i) => (
              <motion.div
                key={i}
                initial={{ y: 260, x: (i - 3) * 75, opacity: 0, scale: 0.6 }}
                animate={{
                  y: [-180, -420],
                  opacity: [0, 0.95, 0.95, 0],
                  scale: [0.75, 1.1, 1],
                  x: (i - 3) * 75 + Math.sin(i * 1.5) * 35,
                }}
                transition={{ duration: 1.0, ease: "easeOut", delay: i * 0.04 }}
                className="absolute flex flex-col items-center"
              >
                <BirthdayBalloonPair className="w-24 h-32" />
              </motion.div>
            ))}
          </div>
        )}

        {/* 3. Magical Sparkles */}
        {type === 'sparkles' && (
          <div className="relative w-full h-full flex items-center justify-center">
            {Array.from({ length: 28 }).map((_, i) => {
              const angle = (i / 28) * 360;
              const rad = (angle * Math.PI) / 180;
              const dist = 100 + (i % 5) * 40;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                  animate={{
                    opacity: [0, 1, 0],
                    scale: [0.3, 1.6, 0.4],
                    x: Math.cos(rad) * dist,
                    y: Math.sin(rad) * dist,
                  }}
                  transition={{ duration: 1.0, ease: "easeInOut" }}
                  className="absolute text-primary"
                >
                  <Sparkles className="w-7 h-7" />
                </motion.div>
              );
            })}
          </div>
        )}

        {/* 4. Birthday Fireworks */}
        {type === 'fireworks' && (
          <div className="relative w-full h-full flex items-center justify-center">
            {[0, 1, 2].map((fireworkIndex) => (
              <div key={fireworkIndex} className="absolute">
                {Array.from({ length: 18 }).map((_, i) => {
                  const angle = (i / 18) * 360;
                  const rad = (angle * Math.PI) / 180;
                  const dist = 150 + fireworkIndex * 35;
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, scale: 0, x: (fireworkIndex - 1) * 90, y: (fireworkIndex % 2 === 0 ? 1 : -1) * 45 }}
                      animate={{
                        opacity: [0, 1, 0],
                        scale: [0.5, 1.3, 0.2],
                        x: (fireworkIndex - 1) * 90 + Math.cos(rad) * dist,
                        y: (fireworkIndex % 2 === 0 ? 1 : -1) * 45 + Math.sin(rad) * dist,
                      }}
                      transition={{ duration: 0.9, delay: fireworkIndex * 0.1, ease: "easeOut" }}
                      className="absolute w-3 h-3 rounded-full bg-secondary"
                    />
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* 5. Gift Reveal Animation */}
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

        {/* 6. Birthday Cake Animation */}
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
};
