import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { playSound } from '@/lib/sound';
import type { Ending, Option, Statement } from '@/types';

const BLAST_OFFSETS = [
  { x: -38, y: -32 },
  { x: 42, y: -28 },
  { x: -24, y: 36 },
  { x: 34, y: 30 },
  { x: -46, y: 6 },
  { x: 18, y: -44 },
] as const;

interface StatementPreviewDialogProps {
  statement: Statement | null;
  statements: Statement[];
  endings: Ending[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const getOptionAtStage = (opt: Option, stage: number): any => {
  let depth = 0;
  let current: any = opt;
  while (current.camoOption && depth < stage) {
    current = current.camoOption;
    depth++;
  }
  return current;
};

export const StatementPreviewDialog: React.FC<StatementPreviewDialogProps> = ({
  statement,
  statements,
  endings,
  open,
  onOpenChange,
}) => {
  const [camoStages, setCamoStages] = useState<Record<string, number>>({});
  const [gimmickHits, setGimmickHits] = useState<Record<string, number>>({});
  const [nullClicks, setNullClicks] = useState<Record<string, number>>({});
  const [nullPositions, setNullPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [nullBlasts, setNullBlasts] = useState<Record<string, boolean>>({});
  const [nullScales, setNullScales] = useState<Record<string, number>>({});
  const [glitchId, setGlitchId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'correct' | 'wrong' | 'info'; text: string } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const lastMoveRef = useRef<Record<string, number>>({});

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const resetPreview = () => {
    clearTimers();
    setCamoStages({});
    setGimmickHits({});
    setNullClicks({});
    setNullPositions({});
    setNullBlasts({});
    setNullScales({});
    setGlitchId(null);
    setFeedback(null);
    lastMoveRef.current = {};
  };

  useEffect(() => {
    if (open) resetPreview();
    return () => clearTimers();
  }, [open, statement?.id]);

  const schedule = (fn: () => void, ms: number) => {
    const t = setTimeout(fn, ms);
    timersRef.current.push(t);
    return t;
  };

  const handleNullMove = (optionId: string, force = false) => {
    if (!containerRef.current || nullBlasts[optionId]) return;
    const now = Date.now();
    if (!force && now - (lastMoveRef.current[optionId] || 0) < 160) return;
    lastMoveRef.current[optionId] = now;

    const rect = containerRef.current.getBoundingClientRect();
    const maxX = Math.max(40, Math.min(110, rect.width * 0.32));
    const maxY = 44;
    const prev = nullPositions[optionId] || { x: 0, y: 0 };

    let newX = 0;
    let newY = 0;
    for (let attempt = 0; attempt < 6; attempt++) {
      newX = (Math.random() - 0.5) * 2 * maxX;
      newY = (Math.random() - 0.5) * 2 * maxY;
      if (Math.hypot(newX - prev.x, newY - prev.y) >= 40) break;
    }

    setNullPositions((p) => ({ ...p, [optionId]: { x: Math.round(newX), y: Math.round(newY) } }));
    playSound('pop', { mode: 'viewer', forceBuilderSound: true });
    setNullScales((p) => ({ ...p, [optionId]: 0.9 }));
    schedule(() => setNullScales((p) => ({ ...p, [optionId]: 1 })), 120);
  };

  const handleSelect = (opt: Option) => {
    if (!statement) return;
    const stage = camoStages[opt.id] || 0;
    const active = getOptionAtStage(opt, stage);

    if (opt.camoEnabled && active.camoOption) {
      setGlitchId(opt.id);
      playSound('glitch', { mode: 'viewer', forceBuilderSound: true });
      schedule(() => {
        setCamoStages((p) => ({ ...p, [opt.id]: (p[opt.id] || 0) + 1 }));
        setFeedback({ kind: 'info', text: 'Camo swapped option text ✨' });
      }, 100);
      schedule(() => setGlitchId(null), 220);
      return;
    }

    const finalOpt = opt.camoEnabled ? active : opt;

    if (!finalOpt.isCorrect && finalOpt.gimmick) {
      playSound(finalOpt.gimmick === 'dizzy' ? 'wrong' : 'pop', { mode: 'viewer', forceBuilderSound: true });
      setGimmickHits((p) => ({ ...p, [opt.id]: (p[opt.id] || 0) + 1 }));
      setFeedback({ kind: 'info', text: `Triggered ${finalOpt.gimmick} gimmick!` });
      return;
    }

    if (!finalOpt.isCorrect && finalOpt.nullModeEnabled) {
      if (nullBlasts[opt.id]) return;
      const clicks = (nullClicks[opt.id] || 0) + 1;
      if (clicks >= 5) {
        setNullBlasts((p) => ({ ...p, [opt.id]: true }));
        setFeedback({ kind: 'info', text: 'Null button blasted after 5 taps 💥' });
        schedule(() => {
          setNullClicks((p) => ({ ...p, [opt.id]: 0 }));
          setNullPositions((p) => ({ ...p, [opt.id]: { x: 0, y: 0 } }));
          setNullScales((p) => ({ ...p, [opt.id]: 1 }));
          setNullBlasts((p) => ({ ...p, [opt.id]: false }));
        }, 900);
        return;
      }
      setNullClicks((p) => ({ ...p, [opt.id]: clicks }));
      handleNullMove(opt.id, true);
      setFeedback({ kind: 'info', text: `Null dodge (${clicks}/5)` });
      return;
    }

    if (!finalOpt.isCorrect) {
      playSound('wrong', { mode: 'viewer', forceBuilderSound: true });
      const msg =
        finalOpt.wrongMessage && finalOpt.wrongMessage.trim() !== ''
          ? finalOpt.wrongMessage
          : opt.wrongMessage || 'Oops! Try again 🧸';
      setFeedback({ kind: 'wrong', text: msg });
      return;
    }

    playSound('correct', { mode: 'viewer', forceBuilderSound: true });
    if (finalOpt.nextId) {
      const nextIdx = statements.findIndex((s) => s.id === finalOpt.nextId);
      setFeedback({
        kind: 'correct',
        text: nextIdx >= 0 ? `Correct! Goes to #${nextIdx + 1}` : 'Correct! Goes to next step',
      });
    } else if (finalOpt.endingId) {
      const ending = endings.find((e) => e.id === finalOpt.endingId);
      setFeedback({
        kind: 'correct',
        text: ending ? `Ending: "${ending.title}"` : 'Goes to custom ending',
      });
    } else {
      setFeedback({ kind: 'correct', text: 'Goes to default ending 💖' });
    }
  };

  if (!statement) return null;

  const growTaps = statement.options.reduce(
    (sum, o) => sum + (o.gimmick === 'grow' ? gimmickHits[o.id] || 0 : 0),
    0
  );
  const answer = statement.options.find((o) => o.isCorrect);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-[32px] border-2 border-white bg-[#FFF5F7] p-6 sm:p-8 shadow-premium">
        <div className="flex items-center justify-between gap-2 pr-6">
          <div>
            <DialogTitle className="text-lg font-heading font-extrabold text-[#b83254]">
              Instant Option Preview
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold text-muted-foreground">
              Tap or hover options to test effects without leaving the builder.
            </DialogDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetPreview}
            className="rounded-full shrink-0 gap-1.5 text-xs font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </Button>
        </div>

        <div className="mt-2 rounded-[24px] bg-white p-6 shadow-soft border border-secondary/20 space-y-6">
          <h3 className="text-2xl font-heading font-extrabold text-gradient leading-snug text-balance">
            {statement.text || 'Untitled statement…'}
          </h3>

          <div ref={containerRef} className="flex flex-col gap-3 relative">
            {statement.options.map((opt) => {
              const stage = camoStages[opt.id] || 0;
              const displayedOpt = getOptionAtStage(opt, stage);
              const pos = nullPositions[opt.id] || { x: 0, y: 0 };
              const isBlasting = !!nullBlasts[opt.id];
              const isOffset = displayedOpt.nullModeEnabled && (pos.x !== 0 || pos.y !== 0);
              const hits = gimmickHits[opt.id] || 0;
              const gimmick = displayedOpt.isCorrect ? null : displayedOpt.gimmick;
              const shrunk = gimmick === 'grow' && hits >= 5;
              const dizzy = gimmick === 'dizzy' && hits > 0;

              return (
                <motion.div
                  key={opt.id}
                  onMouseEnter={
                    displayedOpt.nullModeEnabled && !displayedOpt.isCorrect && !isBlasting
                      ? () => handleNullMove(opt.id)
                      : undefined
                  }
                  animate={{
                    x: displayedOpt.nullModeEnabled ? pos.x : 0,
                    y: displayedOpt.nullModeEnabled ? pos.y : 0,
                  }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20, mass: 0.7 }}
                  style={{ willChange: displayedOpt.nullModeEnabled ? 'transform' : undefined }}
                  className={cn('relative', isOffset ? 'z-20' : 'z-0')}
                >
                  <AnimatePresence>
                    {isBlasting && (
                      <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center" aria-hidden="true">
                        {BLAST_OFFSETS.map((offset, i) => (
                          <motion.span
                            key={i}
                            initial={{ opacity: 1, scale: 0.3, x: 0, y: 0, rotate: 0 }}
                            animate={{
                              opacity: [1, 1, 0],
                              scale: [0.3, 1.35, 0.9],
                              x: offset.x,
                              y: offset.y,
                              rotate: (i % 2 === 0 ? 1 : -1) * 45,
                            }}
                            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute text-2xl select-none"
                          >
                            {['💨', '✨', '🎀', '🧸'][i % 4]}
                          </motion.span>
                        ))}
                      </div>
                    )}
                  </AnimatePresence>

                  <motion.div
                    animate={{
                      scale: isBlasting
                        ? [1, 1.12, 0]
                        : gimmick === 'grow'
                          ? shrunk
                            ? 0
                            : Math.max(0.28, 1 - hits * 0.18)
                          : displayedOpt.isCorrect
                            ? 1 + Math.min(growTaps, 4) * 0.03
                            : nullScales[opt.id] || 1,
                      opacity: isBlasting ? [1, 1, 0] : shrunk ? 0 : 1,
                    }}
                    transition={
                      isBlasting
                        ? { duration: 0.55, times: [0, 0.25, 1], ease: [0.22, 1, 0.36, 1] }
                        : { type: 'spring', stiffness: 320, damping: 22 }
                    }
                    style={{ pointerEvents: isBlasting || shrunk ? 'none' : 'auto' }}
                  >
                    {dizzy && (
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1.6 }}
                        className="absolute inset-0 flex items-center justify-center font-bold text-muted-foreground"
                      >
                        *sigh* I give up 😮‍💨
                      </motion.p>
                    )}
                    <motion.div
                      animate={
                        dizzy
                          ? { rotate: [0, -12, 12, -10, 720, 740], y: [0, 0, 0, 0, 0, 120], opacity: [1, 1, 1, 1, 1, 0] }
                          : { rotate: 0, y: 0, opacity: 1 }
                      }
                      transition={{ duration: dizzy ? 1.8 : 0.2 }}
                      style={{ pointerEvents: dizzy || shrunk ? 'none' : 'auto' }}
                    >
                      <Button
                        type="button"
                        onClick={() => handleSelect(opt)}
                        className={cn(
                          'option-btn group/opt relative w-full min-h-[54px] text-base border border-secondary/20 transition-[box-shadow,background-color] hover:shadow-premium',
                          glitchId === opt.id && 'glitch-lite'
                        )}
                      >
                        <AnimatePresence mode="wait">
                          <motion.span
                            key={`${opt.id}-${stage}-${gimmick === 'clone' && hits > 0 ? 'sure' : 'orig'}`}
                            initial={{ opacity: 0, scale: 0.94 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.06 }}
                            transition={{ duration: 0.08, ease: 'easeOut' }}
                            className="flex items-center justify-center gap-2 w-full h-full"
                          >
                            <span>
                              {gimmick === 'clone' && hits > 0
                                ? 'Are you sure? 🥺'
                                : displayedOpt.text || 'Untitled option'}
                            </span>
                            <Sparkles
                              className="w-4 h-4 text-primary opacity-0 group-hover/opt:opacity-70 transition-opacity shrink-0"
                              aria-hidden="true"
                            />
                          </motion.span>
                        </AnimatePresence>
                      </Button>
                    </motion.div>

                    {gimmick === 'clone' && hits > 0 && answer && (
                      <div className="mt-2 flex flex-wrap justify-center gap-2">
                        {Array.from({ length: Math.min(hits * 3, 12) }, (_, i) => (
                          <motion.button
                            key={i}
                            type="button"
                            initial={{ scale: 0, rotate: -30 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ type: 'spring', delay: (i % 3) * 0.08 }}
                            onClick={() => handleSelect(answer)}
                            className="min-h-10 rounded-full bg-primary px-4 text-sm font-bold text-white shadow-soft"
                          >
                            {answer.text} 💖
                          </motion.button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                </motion.div>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {feedback && (
            <motion.div
              key={`${feedback.kind}-${feedback.text}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              role="status"
              aria-live="polite"
              className={cn(
                'flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold',
                feedback.kind === 'correct' && 'bg-highlight/10 text-highlight border border-highlight/20',
                feedback.kind === 'wrong' && 'bg-[#fff0f3] text-[#9e1c3b] border border-[#e8a5b5]',
                feedback.kind === 'info' && 'bg-primary/15 text-[#8a2340] border border-primary/25'
              )}
            >
              {feedback.kind === 'correct' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
};
