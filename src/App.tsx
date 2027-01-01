/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Play, 
  Settings, 
  Heart, 
  Star, 
  Sparkles, 
  RotateCcw, 
  Home,
  Users,
  Download, 
  Upload,
  GripVertical,
  AlertCircle,
  X as XIcon,
  Plus as PlusIcon,
  Edit2,
  ChevronRight,
  BookOpen,
  LayoutList,
  GitBranch,
  CheckCircle2,
  Check,
  ZoomIn,
  ZoomOut,
  Maximize,
  Volume2,
  VolumeX,
  Copy
} from 'lucide-react';
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const EndingMessageDialog = lazy(() =>
  import('./components/EndingMessageDialog').then((m) => ({ default: m.EndingMessageDialog }))
);
import { EndingAnimationOverlay } from './components/EndingAnimationOverlay';
const EntryMessageDialog = lazy(() =>
  import('./components/EntryMessageDialog').then((m) => ({ default: m.EntryMessageDialog }))
);
const StatementPreviewDialog = lazy(() =>
  import('./components/Builder/StatementPreviewDialog').then((m) => ({ default: m.StatementPreviewDialog }))
);
import { LoginScreen, AdminPanel } from './components/Auth';
import { Button } from '@/components/ui/button';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { fetchUserData, createUserData, deleteUserData, saveUserDataDebounced, cancelPendingSave, fetchAllUsers } from '@/lib/db';
import { doc, onSnapshot, getDocFromServer } from 'firebase/firestore';
import { loadSoundPreference, setSoundEnabled, playSound, initAudio } from './lib/sound';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from '@/lib/utils';
import { useAppContext, AppMode } from './store/AppContext';
import { BuilderTopPanel } from './components/Builder/BuilderTopPanel';
import { getErrors } from '@/lib/validation';
import { ValidationError, User, Statement, Ending, Option, EntryMessage } from './types';
import pkg from '../package.json';

const VersionTag = React.memo(() => (
  <span className="fixed bottom-2.5 right-3.5 pointer-events-none select-none text-[10px] font-bold tracking-wider text-text-secondary/50 z-40">
    v{pkg.version}
  </span>
));

// --- Components ---

interface SortableItemProps {
  id: string;
  children: React.ReactNode;
}

const SortableItem = ({ id, children }: SortableItemProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 'auto',
    willChange: 'transform'
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className={cn(
        "px-1 relative group transition-opacity duration-200",
        isDragging ? "z-50" : "z-auto"
      )}
    >
      <div 
        {...attributes} 
        {...listeners} 
        className="absolute -left-2 md:-left-8 top-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing p-2 hover:bg-primary/10 rounded-full transition-opacity duration-150 opacity-0 group-hover:opacity-100 z-20"
      >
        <GripVertical className="w-5 h-5 text-muted-foreground" />
      </div>
      <div className={cn(
        "w-full mx-auto transition-transform duration-300",
        isDragging ? "scale-[1.01] opacity-80 shadow-premium rounded-[28px]" : "scale-100 opacity-100 shadow-none"
      )}>
        {children}
      </div>
    </div>
  );
};

// --- Constants ---

const BLAST_OFFSETS = [
  { x: -38, y: -32 },
  { x: 42, y: -28 },
  { x: -24, y: 36 },
  { x: 34, y: 30 },
  { x: -46, y: 6 },
  { x: 18, y: -44 },
] as const;

const LOADING_MESSAGES = [
  "Wait a bit, Miss Cutie 💖",
  "Picking flowers just for you 🌸",
  "Be patient, my lady 🥺",
  "Pretty things take time ✨",
  "A cutie is waiting… how sweet 💕"
];

const DEFAULT_STATEMENTS: Statement[] = [
  {
    id: 'default-stmt-001',
    text: 'Do you love me? 💖',
    options: [
      {
        id: 'default-opt-001',
        text: 'Yes, forever! ✨',
        nextId: null,
        isCorrect: true,
        wrongMessage: ''
      },
      {
        id: 'default-opt-002',
        text: 'Maybe... 🙄',
        nextId: null,
        isCorrect: false,
        wrongMessage: 'Wrong answer! Try again, I know you do! 😤❤️'
      }
    ]
  }
];

type BuilderView = 'LIST' | 'FLOW';

interface NodePosition {
  x: number;
  y: number;
}

interface FlowViewProps {
  statements: Statement[] | null;
  validationErrors: ValidationError[];
  onEditNode: (id: string) => void;
}

const FlowView = ({ statements, validationErrors, onEditNode }: FlowViewProps) => {
  const [positions, setPositions] = useState<Record<string, NodePosition>>({});
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingCanvas = useRef(false);
  const lastPointerPos = useRef({ x: 0, y: 0 });
  const activePointers = useRef<Map<number, { x: number, y: number }>>(new Map());
  const lastPinchDist = useRef<number | null>(null);
  
  useEffect(() => {
    setPositions(prev => {
      const newPositions = { ...prev };
      let changed = false;
      (statements ?? []).forEach((s, i) => {
        if (!newPositions[s.id]) {
          newPositions[s.id] = { 
            x: 150 + (i % 3) * 350, 
            y: 150 + Math.floor(i / 3) * 280 
          };
          changed = true;
        }
      });
      return changed ? newPositions : prev;
    });
  }, [statements]);

  const activeNodeDrag = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);

  const handleNodePointerDown = (e: React.PointerEvent, id: string) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    const pos = positions[id] || { x: 0, y: 0 };
    activeNodeDrag.current = { id, startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };
    setDraggingNodeId(id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleNodePointerMove = (e: React.PointerEvent) => {
    const drag = activeNodeDrag.current;
    if (!drag) return;
    e.stopPropagation();
    const dx = (e.clientX - drag.startX) / transform.scale;
    const dy = (e.clientY - drag.startY) / transform.scale;
    setPositions(prev => ({
      ...prev,
      [drag.id]: { x: drag.origX + dx, y: drag.origY + dy }
    }));
  };

  const handleNodePointerUp = (e: React.PointerEvent) => {
    if (activeNodeDrag.current) {
      e.stopPropagation();
      activeNodeDrag.current = null;
      setDraggingNodeId(null);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    
    const isNode = (e.target as HTMLElement).closest('.flow-node');
    const isButton = (e.target as HTMLElement).closest('button');
    
    if (!isNode && !isButton) {
      isDraggingCanvas.current = true;
      lastPointerPos.current = { x: e.clientX, y: e.clientY };
      if (containerRef.current) {
        containerRef.current.setPointerCapture(e.pointerId);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    
    if (activePointers.current.size === 2) {
      const pts = Array.from(activePointers.current.values()) as { x: number, y: number }[];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      
      if (lastPinchDist.current !== null && lastPinchDist.current > 0) {
        const delta = dist - lastPinchDist.current;
        const zoomFactor = 1 + (delta / lastPinchDist.current);

        // Midpoint for centering zoom
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        
        if (containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          const localX = midX - rect.left;
          const localY = midY - rect.top;
          
          setTransform(prev => {
            const newScale = Math.min(Math.max(prev.scale * zoomFactor, 0.6), 2.0);
            const scaleRatio = newScale / prev.scale;
            return {
              scale: newScale,
              x: localX - (localX - prev.x) * scaleRatio,
              y: localY - (localY - prev.y) * scaleRatio
            };
          });
        }
      }
      lastPinchDist.current = dist;
    } else if (isDraggingCanvas.current && activePointers.current.size === 1) {
      const deltaX = e.clientX - lastPointerPos.current.x;
      const deltaY = e.clientY - lastPointerPos.current.y;
      
      setTransform(prev => ({
        ...prev,
        x: prev.x + deltaX,
        y: prev.y + deltaY
      }));
      lastPointerPos.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    activePointers.current.delete(e.pointerId);
    if (activePointers.current.size < 2) {
      lastPinchDist.current = null;
    }
    if (isDraggingCanvas.current && activePointers.current.size === 0) {
      isDraggingCanvas.current = false;
    }
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;

      const delta = -e.deltaY;
      const factor = delta > 0 ? 1.05 : 0.95;
      
      setTransform(prev => {
        const newScale = Math.min(Math.max(prev.scale * factor, 0.6), 2.0);
        const scaleRatio = newScale / prev.scale;
        return {
          scale: newScale,
          x: localX - (localX - prev.x) * scaleRatio,
          y: localY - (localY - prev.y) * scaleRatio
        };
      });
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  const resetView = () => setTransform({ x: 0, y: 0, scale: 1 });

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-[75vh] bg-secondary/5 rounded-[2rem] border-2 border-dashed border-secondary/20 overflow-hidden group touch-none select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{ touchAction: 'none' }}
    >
      {/* Canvas Controls */}
      <div className="absolute top-6 right-6 flex flex-col gap-2 z-50">
        <Button 
          variant="secondary" 
          size="icon" 
          className="w-10 h-10 rounded-full shadow-premium bg-white/90 backdrop-blur-sm hover:bg-white"
          onClick={() => {
            setTransform(prev => {
              const newScale = Math.min(prev.scale + 0.2, 2.0);
              return { ...prev, scale: newScale };
            });
          }}
        >
          <ZoomIn className="w-5 h-5" />
        </Button>
        <Button 
          variant="secondary" 
          size="icon" 
          className="w-10 h-10 rounded-full shadow-premium bg-white/90 backdrop-blur-sm hover:bg-white"
          onClick={() => {
            setTransform(prev => {
              const newScale = Math.max(prev.scale - 0.2, 0.6);
              return { ...prev, scale: newScale };
            });
          }}
        >
          <ZoomOut className="w-5 h-5" />
        </Button>
        <Button 
          variant="secondary" 
          size="icon" 
          className="w-10 h-10 rounded-full shadow-premium bg-white/90 backdrop-blur-sm hover:bg-white"
          onClick={resetView}
        >
          <Maximize className="w-5 h-5" />
        </Button>
      </div>

      <div
        className="absolute inset-0"
        style={{
          transformOrigin: '0 0',
          willChange: 'transform',
          transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
        }}
      >
        <div className="relative w-full h-full p-20">
          <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
            <defs>
              <marker id="arrow-correct" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#A8E6CF" />
              </marker>
              <marker id="arrow-wrong" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#FEB6BA" />
              </marker>
            </defs>
            <AnimatePresence>
              {(statements ?? []).map(s => s.options.map(opt => {
                if (!opt.nextId) return null;
                const from = positions[s.id];
                const to = positions[opt.nextId];
                if (!from || !to) return null;

                const NODE_WIDTH = 220;
                
                const x1 = from.x + NODE_WIDTH;
                const y1 = from.y + 60;
                const x2 = to.x;
                const y2 = to.y + 60;

                const dx = x2 - x1;
                const cx1 = x1 + Math.max(dx / 2, 50);
                const cx2 = x2 - Math.max(dx / 2, 50);

                return (
                  <motion.path
                    key={`${s.id}-${opt.id}`}
                    d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={opt.isCorrect ? '#A8E6CF' : '#FEB6BA'}
                    strokeWidth="3"
                    strokeDasharray={opt.isCorrect ? "0" : "8,5"}
                    markerEnd={opt.isCorrect ? "url(#arrow-correct)" : "url(#arrow-wrong)"}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.6 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="transition-colors duration-200"
                  />
                );
              }))}
            </AnimatePresence>
          </svg>

          <AnimatePresence>
            {(statements ?? []).map((s, i) => {
              const hasNodeError = validationErrors.some(e => e.statementId === s.id);
              const isDraggingThis = draggingNodeId === s.id;
              return (
                <motion.div
                  key={s.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ 
                    opacity: 1, 
                    scale: 1,
                    x: positions[s.id]?.x || 0, 
                    y: positions[s.id]?.y || 0,
                  }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={
                    isDraggingThis
                      ? { duration: 0 }
                      : {
                          type: "spring",
                          stiffness: 300,
                          damping: 30,
                          opacity: { duration: 0.2 }
                        }
                  }
                  onPointerDown={(e) => handleNodePointerDown(e, s.id)}
                  onPointerMove={handleNodePointerMove}
                  onPointerUp={handleNodePointerUp}
                  onPointerCancel={handleNodePointerUp}
                  style={{ 
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    willChange: 'transform',
                    zIndex: isDraggingThis ? 30 : 10,
                  }}
                  className={cn(
                    "w-[220px] scrapbook-card !p-5 cursor-grab active:cursor-grabbing transition-shadow border-2 rounded-[28px] flow-node",
                    hasNodeError ? "border-accent shadow-accent/10" : "border-transparent hover:border-primary/20 hover:shadow-md"
                  )}
                >
                <div className="absolute -top-1 -right-1 text-primary/40">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="bg-primary/20 text-accent px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest">
                      #{i + 1}
                    </span>
                    {hasNodeError && (
                      <AlertCircle className="w-3.5 h-3.5 text-accent animate-pulse" />
                    )}
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="w-6 h-6 rounded-full hover:bg-primary/10 text-primary"
                    onClick={() => onEditNode(s.id)}
                  >
                    <Edit2 className="w-3 h-3" />
                  </Button>
                </div>
                <p className="text-xs font-bold text-text-dark line-clamp-3 leading-relaxed mb-3">
                  {s.text || "Untitled statement…"}
                </p>
                <div className="flex flex-wrap gap-1">
                  {s.options.map(opt => (
                    <div 
                      key={opt.id} 
                      className={cn(
                        "w-2 h-2 rounded-full",
                        opt.isCorrect ? "bg-highlight" : "bg-primary"
                      )}
                      title={opt.text}
                    />
                  ))}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
    </div>
  );
};

// --- Decorative Components ---

import { ThemeBackground } from './components/ThemeBackground';

const FloatingElements = React.memo(({ isBuilder = false }: { isBuilder?: boolean }) => {
  return <ThemeBackground isBuilder={isBuilder} />;
});

// --- Main App ---

export default function App() {
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }
    testConnection();
  }, []);

  const [users, setUsers] = useState<User[]>([]);
  const { mode, setMode, currentUser, setCurrentUser, isAdmin, setIsAdmin, currentStatementId, setCurrentStatementId, endingActive, setEndingActive, statements, setStatements, endings, setEndings, ending, setEnding, entryMessage, setEntryMessage, isLoading, setIsLoading, dataLoaded, setDataLoaded } = useAppContext();
  const [builderView, setBuilderView] = useState<BuilderView>('LIST');
  const [hasError, setHasError] = useState(false);
  const [currentEndingDisplay, setCurrentEndingDisplay] = useState<{title: string, subtitle: string} | null>(null);
  const [showEndingModal, setShowEndingModal] = useState(false);
  const [showEntryDialog, setShowEntryDialog] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showWrongPopup, setShowWrongPopup] = useState(false);
  const [wrongMessage, setWrongMessage] = useState('');
  const [showEntryScreen, setShowEntryScreen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [previewStatementId, setPreviewStatementId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState('');
  const [soundOn, setSoundOn] = useState(() => loadSoundPreference());
  const [endingAnimation, setEndingAnimation] = useState<{ enabled: boolean; type: string }>({
    enabled: false,
    type: 'confetti',
  });
  const [activeEndingAnimRunning, setActiveEndingAnimRunning] = useState(false);
  const [loadingText, setLoadingText] = useState("");
  const [isExitingLoading, setIsExitingLoading] = useState(false);
  const [statementToDelete, setStatementToDelete] = useState<string | null>(null);
  const [transformedOptions, setTransformedOptions] = useState<Record<string, Option>>({});
  const [camoStages, setCamoStages] = useState<Record<string, number>>({});
  const [isGlitching, setIsGlitching] = useState(false);
  const [glitchTargetId, setGlitchTargetId] = useState<string | null>(null);
  const [sparkles, setSparkles] = useState<{id: number, x: number, y: number}[]>([]);
  const sparkleIdRef = useRef(0);
  const camoTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  
  // Null Runtime State
  const [nullModeClicks, setNullModeClicks] = useState<Record<string, number>>({});
  const [nullModePositions, setNullModePositions] = useState<Record<string, { x: number; y: number }>>({});
  const [nullModeBlasts, setNullModeBlasts] = useState<Record<string, boolean>>({});
  const [nullModeScales, setNullModeScales] = useState<Record<string, number>>({});
  const [nullModeGen, setNullModeGen] = useState<Record<string, number>>({});
  const viewerContainerRef = useRef<HTMLDivElement>(null);
  const nullModeLastMoveRef = useRef<Record<string, number>>({});
  const nullModeTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const nullModeBlastTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const clearAllNullModeTimers = () => {
    Object.values(nullModeTimersRef.current).forEach(clearTimeout);
    Object.values(nullModeBlastTimersRef.current).forEach(clearTimeout);
    nullModeTimersRef.current = {};
    nullModeBlastTimersRef.current = {};
  };

  const clearAllCamoTimers = () => {
    camoTimersRef.current.forEach(clearTimeout);
    camoTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearAllNullModeTimers();
      clearAllCamoTimers();
    };
  }, []);

  const playSoundWithMode = (type: string, options?: { forceBuilder?: boolean }) => {
    playSound(type, { mode: mode === 'viewer' ? 'viewer' : 'builder', forceBuilderSound: options?.forceBuilder });
  };

  // Grow / Clone / Dizzy taps, cleared on every new question or mode change
  const [gimmickHits, setGimmickHits] = useState<Record<string, number>>({});
  useEffect(() => {
    setGimmickHits({});
  }, [currentStatementId, mode]);

  // Null handlers
  const handleNullModeMove = (optionId: string, force = false) => {
    if (!viewerContainerRef.current || nullModeBlasts[optionId]) return;
    const now = Date.now();
    if (!force && now - (nullModeLastMoveRef.current[optionId] || 0) < 160) return;
    nullModeLastMoveRef.current[optionId] = now;

    const rect = viewerContainerRef.current.getBoundingClientRect();
    const sideRoom = Math.min(rect.left, window.innerWidth - rect.right);
    const maxX = Math.max(20, Math.min(48, Math.floor(sideRoom - 8)));
    const maxY = 42;
    const prev = nullModePositions[optionId] || { x: 0, y: 0 };
    const minDist = Math.max(26, Math.min(48, Math.hypot(maxX, maxY) * 0.65));

    // Guarantee a noticeable, playful jump away from the previous spot while staying inside viewport
    let newX = 0;
    let newY = 0;
    for (let attempt = 0; attempt < 8; attempt++) {
      newX = (Math.random() - 0.5) * 2 * maxX;
      newY = (Math.random() - 0.5) * 2 * maxY;
      if (Math.hypot(newX - prev.x, newY - prev.y) >= minDist) break;
    }

    setNullModePositions(p => ({ ...p, [optionId]: { x: Math.round(newX), y: Math.round(newY) } }));
    playSoundWithMode('pop');

    if (nullModeTimersRef.current[optionId]) {
      clearTimeout(nullModeTimersRef.current[optionId]);
    }
    setNullModeScales(p => ({ ...p, [optionId]: 0.9 }));
    nullModeTimersRef.current[optionId] = setTimeout(() => {
      setNullModeScales(p => ({ ...p, [optionId]: 1 }));
    }, 120);
  };

  const hasUserEdited = useRef(false);
  const modeRef = useRef(mode);
  const isAdminRef = useRef(isAdmin);

  useEffect(() => {
    modeRef.current = mode;
    isAdminRef.current = isAdmin;
  }, [mode, isAdmin]);

  // Persistence Sync
  useEffect(() => {
    if (!currentUser || mode !== 'builder') return;
    if (!hasUserEdited.current) return;

    const payload = {
      statements,
      endings,
      entryMessage,
      fallbackEnding: ending,
      endingAnimation
    };

    saveUserDataDebounced(currentUser.id, payload, setSaveStatus);

  }, [statements, endings, entryMessage, ending, endingAnimation, currentUser, mode]);

  // Auth state listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setIsAdmin(true);
        const userData = await fetchUserData(firebaseUser.uid);
        if (userData && modeRef.current === 'login') {
          setCurrentUser(userData);
          setMode('admin');
        }
      } else if (modeRef.current !== 'login' && isAdminRef.current) {
        cancelPendingSave();
        setIsAdmin(false);
        setCurrentUser(null);
        setMode('login');
      }
    });
    return () => unsub();
  }, []);

  // Fetch Users for Admin Panel
  useEffect(() => {
    if (isAdmin) {
      fetchAllUsers().then(setUsers).catch(console.error);
    }
  }, [isAdmin]);

  // Load Logic
  useEffect(() => {
    if (!currentUser) return;

    const userRef = doc(db, "users", currentUser.id);

    const unsub = onSnapshot(userRef, (docSnap) => {
      if (!docSnap.exists()) return;
      // Do not overwrite in-progress local edits while debounced save is pending
      if (modeRef.current === 'builder' && hasUserEdited.current) return;

      const data = docSnap.data();

      setStatements(data.data?.statements ?? []);
      setEndings(data.data?.endings ?? []);
      setEntryMessage(data.data?.entryMessage ?? {
        title: "",
        subtitle: ""
      });
      setEnding(data.data?.fallbackEnding ?? {
        title: "You chose love 💖",
        subtitle: "I knew you would… 🥺"
      });
      setEndingAnimation(data.data?.endingAnimation ?? { enabled: false, type: 'confetti' });

      hasUserEdited.current = false;
    });

    return () => unsub();
  }, [currentUser]);

  useEffect(() => {
    hasUserEdited.current = false;
  }, [currentUser]);

  useEffect(() => {
    clearAllNullModeTimers();
    clearAllCamoTimers();
    setTransformedOptions({});
    setCamoStages({});
    setIsGlitching(false);
    setGlitchTargetId(null);
    setNullModeClicks({});
    setNullModePositions({});
    setNullModeBlasts({});
    setNullModeScales({});
  }, [currentStatementId]);

  // Auth Handlers
  const handleCreateUser = async (name: string, pass: string) => {
    const newUser: Omit<User, 'id'> = {
      name,
      email: '',
      passcode: pass,
      role: 'user',
      data: {
        statements: DEFAULT_STATEMENTS,
        endings: [],
        fallbackEnding: { title: "You chose love 💖", subtitle: "I knew you would… 🥺" },
        entryMessage: { title: "Hey cutie 💖", subtitle: "I made something for you… 🥺" },
        endingAnimation: { enabled: false, type: 'confetti' }
      }
    };
    
    // Create with a random ID since these aren't Firebase Auth users
    const uid = crypto.randomUUID();
    const created = await createUserData(uid, newUser);
    setUsers([...users, created]);
  };

  const deleteUser = async (id: string) => {
    await deleteUserData(id);
    setUsers(users.filter(u => u.id !== id));
  };

  const handleDeleteUser = (id: string) => {
    deleteUser(id);
  };

  const loadUserIntoContext = (user: User) => {
    hasUserEdited.current = false;
    setCurrentUser(user);
    setStatements(user.data?.statements ?? DEFAULT_STATEMENTS);
    setEndings(user.data?.endings ?? []);
    setEnding(user.data?.fallbackEnding ?? { title: "You chose love 💖", subtitle: "I knew you would… 🥺" });
    setEndingAnimation(user.data?.endingAnimation ?? { enabled: false, type: 'confetti' });
    setEntryMessage(
      user.data?.entryMessage ?? {
        title: "Hey cutie 💖",
        subtitle: "I made something for you… 🥺"
      }
    );
  };

  const handleUserLogin = (user: User) => {
    loadUserIntoContext(user);
    setDataLoaded(true);
    setMode('loading');
  };

  const handleEnterBuilder = (user: User) => {
    loadUserIntoContext(user);
    setDataLoaded(true);
    setMode('builder');
  };

  const handleLogout = () => {
    cancelPendingSave(currentUser?.id);
    setSaveStatus('');
    if (isAdmin) {
      if (mode === 'admin') {
        auth.signOut().catch(console.error);
        setIsAdmin(false);
        setCurrentUser(null);
        setMode('login');
      } else {
        // Just go back to user list
        setMode('admin');
        setCurrentUser(null);
      }
    } else {
      // Regular user logs out
      setCurrentUser(null);
      setStatements(null);
      setEndings(null);
      setEntryMessage(null);
      setDataLoaded(false);
      setMode('login');
    }
  };

  // Sensors for DND
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // --- Loading Logic ---
  useEffect(() => {
    if (mode === 'loading') {
      setIsExitingLoading(false);
      const randomIndex = Math.floor(Math.random() * LOADING_MESSAGES.length);
      setLoadingText(LOADING_MESSAGES[randomIndex]);
      playSoundWithMode('swish');

      const baseDelay = 600 + Math.random() * 400; // 600–1000ms
      const delay = Math.max(500, baseDelay); // Min 500ms for quick feel

      const fadeTimer = setTimeout(() => setIsExitingLoading(true), delay - 250);
      const timer = setTimeout(() => {
        // Reset states before viewer
        setEndingActive(false);
        setShowWrongPopup(false);
        setCurrentEndingDisplay(null);
        setCurrentStatementId(null);
        setShowEntryScreen(true);
        setMode('viewer');
        setDataLoaded(true);
        setIsLoading(false);
      }, delay);

      return () => {
        clearTimeout(timer);
        clearTimeout(fadeTimer);
      };
    }
  }, [mode]);

  // Core Effects
  useEffect(() => {
    // Global Mode Security Guard
    if (mode === 'builder' && !isAdmin) {
      console.warn("Unauthorized access to builder mode blocked.");
      setMode('login');
    }
  }, [mode, isAdmin]);

  useEffect(() => {
    setEndingActive(currentStatementId === 'END');
  }, [currentStatementId]);

  useEffect(() => {
    document.body.classList.toggle('ending-active', endingActive);
    document.body.classList.toggle('ending-panel-open', showEndingModal);
  }, [endingActive, showEndingModal]);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      console.error('Caught global error:', event.error);
      setHasError(true);
    };
    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);


  const [highlightedErrorId, setHighlightedErrorId] = useState<string | null>(null);

  const validationErrors = useMemo(() => getErrors(statements ?? [], endings ?? []), [statements, endings]);

  useEffect(() => {
    if (highlightedErrorId) {
       const timer = setTimeout(() => setHighlightedErrorId(null), 3000);
       return () => clearTimeout(timer);
    }
  }, [highlightedErrorId]);

  const toggleSound = () => {
    const newState = !soundOn;
    setSoundOn(newState);
    setSoundEnabled(newState);
    if (newState) {
      initAudio();
      playSoundWithMode('click');
    }
  };

  const addStatement = () => {
    hasUserEdited.current = true;
    const newId = crypto.randomUUID();
    const newStatement: Statement = {
      id: newId,
      text: 'New Question? 🌸',
      options: [
        {
          id: crypto.randomUUID(),
          text: 'Option A',
          nextId: null,
          endingId: null,
          isCorrect: true,
          wrongMessage: ''
        },
        {
          id: crypto.randomUUID(),
          text: 'Option B',
          nextId: null,
          endingId: null,
          isCorrect: false,
          wrongMessage: 'Oops! Try again 🧸'
        }
      ]
    };
    const updated = [...(statements ?? []), newStatement];
    setStatements(updated);
  };

  const deleteStatement = (id: string) => {
    hasUserEdited.current = true;
    const updated = (statements ?? [])
      .filter(s => s.id !== id)
      .map(s => ({
        ...s,
        options: s.options.map(opt => ({
          ...opt,
          nextId: opt.nextId === id ? null : opt.nextId,
          camoOption: opt.camoOption
            ? { ...opt.camoOption, nextId: opt.camoOption.nextId === id ? null : opt.camoOption.nextId }
            : opt.camoOption
        }))
      }));
    setStatements(updated);
  };

  const duplicateStatement = (id: string) => {
    hasUserEdited.current = true;
    const originalStatement = statements?.find(s => s.id === id);
    if (!originalStatement) return;

    const newStatement: Statement = {
      ...originalStatement,
      id: crypto.randomUUID(),
      text: `${originalStatement.text} (copy)`,
      options: originalStatement.options.map(opt => ({
        ...opt,
        id: crypto.randomUUID(),
      }))
    };

    const index = statements?.findIndex(s => s.id === id) ?? -1;
    const updated = [...(statements ?? [])];
    updated.splice(index + 1, 0, newStatement);
    setStatements(updated);
  };

  const updateStatement = (id: string, updates: Partial<Statement>) => {
    hasUserEdited.current = true;
    const updated = (statements ?? []).map(s => s.id === id ? { ...s, ...updates } : s);
    setStatements(updated);
  };

  // Which option switches can be on together
  const applySwitchRules = (opt: Option, updates: Partial<Option>): Option => {
    const next: Option = { ...opt, ...updates };
    const trickOn = !!updates.nullModeEnabled || !!updates.gimmick;
    if (updates.isCorrect) {
      next.nullModeEnabled = false;
      next.gimmick = null;
    }
    if (updates.nullModeEnabled) next.gimmick = null;
    if (updates.gimmick) next.nullModeEnabled = false;
    if (updates.camoEnabled) {
      next.nullModeEnabled = false;
      next.gimmick = null;
    }
    if (trickOn) next.camoEnabled = false;
    if (!next.camoEnabled) delete next.camoOption;
    return next;
  };

  const updateOption = (statementId: string, optionId: string, updates: Partial<Option>) => {
    hasUserEdited.current = true;
    
    if (
      updates.nullModeEnabled === false ||
      updates.isCorrect === true ||
      updates.camoEnabled === true ||
      !!updates.gimmick
    ) {
      if (nullModeTimersRef.current[optionId]) {
        clearTimeout(nullModeTimersRef.current[optionId]);
        delete nullModeTimersRef.current[optionId];
      }
      if (nullModeBlastTimersRef.current[optionId]) {
        clearTimeout(nullModeBlastTimersRef.current[optionId]);
        delete nullModeBlastTimersRef.current[optionId];
      }
      setNullModePositions(prev => ({ ...prev, [optionId]: { x: 0, y: 0 } }));
      setNullModeClicks(prev => ({ ...prev, [optionId]: 0 }));
      setNullModeScales(prev => ({ ...prev, [optionId]: 1 }));
      setNullModeBlasts(prev => ({ ...prev, [optionId]: false }));
    }

    const updated = (statements ?? []).map(s => {
      if (s.id === statementId) {
        return {
          ...s,
          options: s.options.map(opt => opt.id === optionId ? applySwitchRules(opt, updates) : opt)
        };
      }
      return s;
    });
    setStatements(updated);
  };

  const addOption = (statementId: string) => {
    hasUserEdited.current = true;
    const updated = (statements ?? []).map(s => {
      if (s.id === statementId) {
        const newOption: Option = {
          id: crypto.randomUUID(),
          text: `Option ${String.fromCharCode(65 + s.options.length)}`,
          nextId: null,
          endingId: null,
          isCorrect: false,
          wrongMessage: 'Oops! Try again 🧸'
        };
        return {
          ...s,
          options: [...s.options, newOption]
        };
      }
      return s;
    });
    setStatements(updated);
  };

  const deleteOption = (statementId: string, optionId: string) => {
    hasUserEdited.current = true;
    const updated = (statements ?? []).map(s => {
      if (s.id === statementId) {
        if (s.options.length <= 2) return s;
        return {
          ...s,
          options: s.options.filter(opt => opt.id !== optionId)
        };
      }
      return s;
    });
    setStatements(updated);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      hasUserEdited.current = true;
      setStatements((items) => {
        const oldIndex = (items ?? []).findIndex((i) => i.id === active.id);
        const newIndex = (items ?? []).findIndex((i) => i.id === over.id);
        const updated = arrayMove(items ?? [], oldIndex, newIndex);
        return updated;
      });
    }
  };

  const startViewer = () => {
    if (!statements?.[0]) return;
    setCurrentStatementId(statements[0].id);
    setTransformedOptions({});
    setCamoStages({});
    setEndingActive(false);
    setMode('test');
    setShowEntryScreen(true);
  };

  const exportConfig = () => {
    const fullConfig = {
      statements: statements ?? [],
      endings: endings ?? [],
      entryMessage: entryMessage ?? { title: '', subtitle: '' },
      fallbackEnding: ending,
      endingAnimation
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(fullConfig, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "cute_config.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const isValidStatement = (s: any): s is Statement =>
    typeof s?.id === 'string' &&
    typeof s?.text === 'string' &&
    Array.isArray(s?.options) &&
    s.options.every((o: any) =>
      typeof o?.id === 'string' &&
      typeof o?.text === 'string' &&
      typeof o?.isCorrect === 'boolean'
    );

  const importConfig = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (Array.isArray(json) && json.every(isValidStatement)) {
          hasUserEdited.current = true;
          setStatements(json);
        } else if (json && typeof json === 'object' && Array.isArray(json.statements) && json.statements.every(isValidStatement)) {
          hasUserEdited.current = true;
          setStatements(json.statements);
          if (Array.isArray(json.endings)) setEndings(json.endings);
          if (json.entryMessage && typeof json.entryMessage.title === 'string') setEntryMessage(json.entryMessage);
          if (json.fallbackEnding && typeof json.fallbackEnding.title === 'string') setEnding(json.fallbackEnding);
          if (json.endingAnimation && typeof json.endingAnimation.enabled === 'boolean') setEndingAnimation(json.endingAnimation);
        } else {
          throw new Error('Invalid format');
        }
      } catch (err) {
        setErrorMessage('Invalid configuration file.');
        setShowErrorDialog(true);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const createRipple = (x: number, y: number) => {
    playSoundWithMode('ripple');
    const id = ++sparkleIdRef.current;
    setSparkles(prev => [...prev, { id, x, y }]);
    setTimeout(() => setSparkles(prev => prev.filter(s => s.id !== id)), 400);
  };

  function handleOptionSelect(option: Option, e: React.MouseEvent) {
    // Current stage of reveal (starts at 0)
    const stage = camoStages[option.id] || 0;

    // Helper to get option at specific stage and maximum possible stage
    const getOptionAtStageAndDepth = (opt: any, currentStage: number): { option: any, depth: number } => {
      let depth = 0;
      let currentOpt = opt;
      while (currentOpt.camoOption && depth < currentStage) {
        currentOpt = currentOpt.camoOption;
        depth++;
      }
      return { option: currentOpt, depth };
    };

    const { option: activeOption, depth: actualStage } = getOptionAtStageAndDepth(option, stage);
    
    // IF in Camo Mode and can reveal further
    // Ensure we actually have a camoOption to reveal
    if (option.camoEnabled && activeOption.camoOption) {
      playSoundWithMode('click', { forceBuilder: true });
      clearAllCamoTimers();
      setGlitchTargetId(option.id);
      setIsGlitching(true);
      
      // Phase 1: Start Glitch
      // Phase 2: Swap text mid-glitch so exit (60ms) + enter (60ms) finishes inside the 220ms glitch
      const swapTimer = setTimeout(() => {
        playSoundWithMode('camo', { forceBuilder: true });
        playSoundWithMode('bubble', { forceBuilder: true });
        // Only increment if we haven't reached the end (activeOption.camoOption existence check)
        setCamoStages(prev => ({ ...prev, [option.id]: (prev[option.id] || 0) + 1 }));
      }, 75);

      // Phase 3: End Glitch
      const endTimer = setTimeout(() => {
        setIsGlitching(false);
        setGlitchTargetId(null);
      }, 220);
      camoTimersRef.current.push(swapTimer, endTimer);
      return;
    }
    
    // If not in camo mode, or reached end of camo chain, activeOption should be used for further logic
    // Let's redefine activeOption correctly if it wasn't done above
    const finalActiveOption = option.camoEnabled ? activeOption : option;
    
    // Grow / Clone / Dizzy logic for wrong answers
    if (!finalActiveOption.isCorrect && finalActiveOption.gimmick) {
      playSoundWithMode(finalActiveOption.gimmick === 'dizzy' ? 'wrong' : 'pop');
      setGimmickHits(prev => ({ ...prev, [option.id]: (prev[option.id] || 0) + 1 }));
      return;
    }

    // NULL logic for wrong answers
    if (!finalActiveOption.isCorrect && finalActiveOption.nullModeEnabled) {
      if (nullModeBlasts[option.id]) return;
      const currentClicks = (nullModeClicks[option.id] || 0) + 1;
      
      if (currentClicks >= 5) {
        setNullModeBlasts(prev => ({ ...prev, [option.id]: true }));
        if (nullModeBlastTimersRef.current[option.id]) {
          clearTimeout(nullModeBlastTimersRef.current[option.id]);
        }
        nullModeBlastTimersRef.current[option.id] = setTimeout(() => {
          setNullModeClicks(prev => ({ ...prev, [option.id]: 0 }));
          setNullModePositions(prev => ({ ...prev, [option.id]: { x: 0, y: 0 } }));
          setNullModeScales(prev => ({ ...prev, [option.id]: 1 }));
          setNullModeBlasts(prev => ({ ...prev, [option.id]: false }));
          setNullModeGen(prev => ({ ...prev, [option.id]: (prev[option.id] || 0) + 1 }));
        }, 850);
        return;
      }

      setNullModeClicks(prev => ({ ...prev, [option.id]: currentClicks }));
      handleNullModeMove(option.id, true);
      return;
    }

    if (!finalActiveOption.isCorrect && (!finalActiveOption.camoOption || (camoStages[option.id] || 0) > 0)) {
      playSoundWithMode('wrong');
      
      // Determine the best message:
      // 1. If camo is enabled, revealed, and has a wrongMessage, use it
      // 2. Fallback to main option's wrong message if set
      // 3. Default message
      const message = 
        (activeOption as any).wrongMessage !== undefined && (activeOption as any).wrongMessage !== "" ? (activeOption as any).wrongMessage :
        (option.wrongMessage !== undefined && option.wrongMessage !== "" ? option.wrongMessage : 'Oops! Try again 🧸');
        
      setWrongMessage(message);
      setShowWrongPopup(true);
      return;
    }

    createRipple(e.clientX, e.clientY);
    playSoundWithMode('click');

  const triggerEndingFlow = (targetEnding: { title: string; subtitle: string }) => {
    setCurrentEndingDisplay(targetEnding);
    if (endingAnimation?.enabled && !activeEndingAnimRunning) {
      setActiveEndingAnimRunning(true);
    } else {
      setEndingActive(true);
      setCurrentStatementId('END');
    }
  };

    if (activeOption.endingId) {
      const foundEnding = (endings ?? []).find(e => e.id === activeOption.endingId);
      triggerEndingFlow(foundEnding ?? ending);
      return;
    }

    if (activeOption.nextId) {
      if (activeOption.nextId === 'END') {
        triggerEndingFlow(ending);
      } else {
        setCurrentStatementId(activeOption.nextId);
      }
      return;
    }

    triggerEndingFlow(ending);
  }

  const currentStatement = (statements ?? []).find(s => s.id === currentStatementId) ?? (statements ?? [])[0];

  // Screen Returns

  if (mode === 'login') {
    return (
      <div className="fixed inset-0 w-full flex flex-col items-center justify-center bg-background text-text-dark overflow-x-hidden overflow-y-auto overscroll-none">
        <FloatingElements isBuilder={false} />
        <LoginScreen onUserLogin={handleUserLogin} />
        <VersionTag />
      </div>
    );
  }

  if (mode === 'admin') {
    return (
      <div className="min-h-screen bg-background text-text-dark relative overflow-hidden flex flex-col">
        <FloatingElements isBuilder={true} />
        <div className="flex justify-between items-center p-6 border-b border-secondary/20 bg-white/50 backdrop-blur-md">
           <h1 className="text-xl font-bold font-heading text-[#b83254]">Cute Admin</h1>
           <Button variant="outline" onClick={handleLogout} className="rounded-full">Logout 🚪</Button>
        </div>
        <ScrollArea className="flex-grow">
          <AdminPanel users={users} onCreateUser={handleCreateUser} onEnterBuilder={handleEnterBuilder} onDeleteUser={handleDeleteUser} />
        </ScrollArea>
        <VersionTag />
      </div>
    );
  }

  if (mode === 'loading' || !dataLoaded) {
    return (
      <div 
        className={cn(
          "min-h-screen flex flex-col items-center justify-center relative overflow-hidden transition-[opacity,transform] duration-300 ease-out",
          (isExitingLoading && dataLoaded) ? "opacity-0 scale-95" : "opacity-100 scale-100"
        )}
      >
        {/* Reuse app background layers */}
        <div className="fixed inset-0 bg-background z-[-1]" />
        <div 
          className="fixed inset-0 z-[-1]" 
          style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(90, 62, 59, 0.03) 1px, transparent 0)',
            backgroundSize: '24px 24px'
          }}
        />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          exit={{ opacity: 0, scale: 0.95 }}
          className="scrapbook-card max-w-[90%] w-[320px] flex flex-col items-center gap-8 relative z-10"
        >
          {/* Theme-consistent Bouncing Loader */}
          <div className="relative">
            <motion.div 
              animate={{ 
                scale: [1, 1.08, 1],
                y: [0, -6, 0]
              }}
              transition={{ 
                duration: 1.5, 
                repeat: Infinity, 
                ease: "easeInOut" 
              }}
              className="w-20 h-20 rounded-2xl bg-primary shadow-soft flex items-center justify-center relative z-20 border-2 border-dashed border-white/40"
            >
              <Heart className="w-10 h-10 text-white fill-white" />
            </motion.div>
            
            <motion.div 
              animate={{ 
                scale: [1, 1.5],
                opacity: [0.4, 0]
              }}
              transition={{ 
                duration: 2, 
                repeat: Infinity, 
                ease: "easeOut" 
              }}
              className="absolute inset-0 rounded-2xl bg-primary/30 z-10"
            />
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4 text-center"
          >
            <p className="text-xl font-heading font-extrabold text-text-dark leading-tight">
              {loadingText}
            </p>
            
            {/* Minimal Dot Indicator */}
            <div className="flex justify-center gap-1.5">
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  animate={{ 
                    scale: [1, 1.4, 1],
                    opacity: [0.3, 1, 0.3] 
                  }}
                  transition={{ 
                    duration: 1.2, 
                    repeat: Infinity, 
                    delay: i * 0.2 
                  }}
                  className="w-2.5 h-2.5 rounded-full bg-primary/60"
                />
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={cn("min-h-screen relative overflow-x-clip bg-background", mode === 'builder' && "admin-mode")}>
      <div className="bg-animation-layer fixed inset-0 pointer-events-none" id="bg-animation-layer" />
      <div className="relative z-10 p-4 md:p-8 pb-24 flex flex-col items-center">
        <FloatingElements isBuilder={mode === 'builder'} />
        
        {/* Header Controls */}
        <div className="fixed top-6 left-6 right-6 flex justify-between items-center z-[5000]">
          <div className="flex bg-white/80 backdrop-blur-sm p-1.5 rounded-full shadow-premium border border-primary/20">
            <Button variant="ghost" size="icon" onClick={toggleSound} className="w-10 h-10 rounded-full text-[#b83254]">
              {soundOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </Button>
            
            {/* Play/Settings Toggle - Hidden in viewer, shown in test/builder for admin */}
            {(mode === 'builder' || mode === 'test') && (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => {
                  if (mode === 'builder') startViewer();
                  else if (isAdmin) setMode('builder');
                }}
                className={cn(
                  "w-10 h-10 rounded-full text-[#b83254]",
                  (mode === 'test' && !isAdmin) && "hidden"
                )}
              >
                {mode === 'builder' ? <Play className="w-5 h-5" /> : <Settings className="w-5 h-5" />}
              </Button>
            )}

            <Button variant="ghost" size="icon" onClick={handleLogout} className="w-10 h-10 rounded-full text-[#b83254]">
              {isAdmin ? <Users className="w-5 h-5" /> : <RotateCcw className="w-5 h-5" />}
            </Button>

            {mode === 'viewer' && (
              <></>
            )}
          </div>
        </div>

        {/* Logo */}
        <header className="text-center mb-10 space-y-1.5 mt-20">
          <div className="flex items-center justify-center gap-3">
            <Sparkles className="w-8 h-8 text-primary" />
            <h1 className="text-5xl md:text-6xl font-heading font-extrabold tracking-tight text-gradient">
              Cutie
            </h1>
            <Heart className="w-8 h-8 text-primary fill-primary" />
          </div>
        </header>

        <main className="w-full max-w-4xl relative z-10">
          <AnimatePresence mode="wait">
            {(mode === 'builder') ? (
              <motion.div
                key="builder"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-8"
              >
                {/* Toolbar */}
                {builderView === 'LIST' && (
                  <div className="bg-white/90 backdrop-blur-md p-5 rounded-[32px] shadow-soft sticky top-4 z-10 border border-white/50 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className={cn(
                        "flex items-center gap-2 px-4 py-1.5 rounded-full border",
                        validationErrors.length > 0 ? "bg-accent/5 border-accent/20 text-accent" : "bg-highlight/5 border-highlight/20 text-highlight"
                      )}>
                        <span className="text-[10px] font-bold uppercase tracking-widest">
                          {validationErrors.length > 0 ? `${validationErrors.length} ${validationErrors.length === 1 ? 'error' : 'errors'} 💔` : 'Ready 💖'}
                        </span>
                      </div>
                      
                      {(() => {
                        const realErrors = validationErrors.filter(e => e.type !== 'warning');
                        return (
                          <Button 
                            onClick={() => {
                                if (realErrors.length > 0) {
                                    setShowErrorDialog(true);
                                    setErrorMessage(`${realErrors.length} errors found.`);
                                } else {
                                    startViewer();
                                }
                            }} 
                            className={cn(
                              "pill-button font-bold text-sm px-6 h-10",
                              realErrors.length > 0 ? "bg-accent text-white" : "bg-premium-gradient"
                            )}
                          >
                              {realErrors.length > 0 ? `Errors (${realErrors.length})` : 'Finish & Run ▶'}
                          </Button>
                        );
                      })()}
                    </div>
                    <BuilderTopPanel 
                      onExport={exportConfig}
                      onImport={importConfig}
                      onOpenIntro={() => setShowEntryDialog(true)}
                      onOpenEndings={() => setShowEndingModal(true)}
                      saveStatus={saveStatus}
                      validationErrors={validationErrors}
                    />
                  </div>
                )}

                {builderView === 'LIST' ? (
                  <div className="space-y-6 pb-20">
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                      <SortableContext items={(statements ?? []).map(s => s.id)} strategy={verticalListSortingStrategy}>
                        {(statements ?? []).map((statement, index) => (
                          <SortableItem key={statement.id} id={statement.id}>
                            <Card className="scrapbook-card relative overflow-hidden" id={`statement-${statement.id}`}>
                              <CardHeader className="pb-4 flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
                                <div className="flex items-center gap-3">
                                  <span className="bg-primary/20 text-accent px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest">#{index + 1}</span>
                                  <CardTitle className="text-2xl font-heading font-extrabold text-text-dark">Statement</CardTitle>
                                </div>
                                 <div className="flex items-center gap-2">
                                     <Button
                                       type="button"
                                       variant="outline"
                                       size="sm"
                                       onClick={() => setPreviewStatementId(statement.id)}
                                       className="rounded-full h-9 px-3.5 gap-1.5 text-xs font-bold bg-[#fff0f4] border-[#d98ca3] text-[#a82d4d] hover:bg-[#ffe0e9]"
                                       aria-label={`Preview statement ${index + 1} options`}
                                     >
                                       <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                                       <span>Preview</span>
                                     </Button>
                                     <Button variant="ghost" size="icon" onClick={() => duplicateStatement(statement.id)} className="icon-action rounded-full"><Copy className="w-5 h-5" /></Button>
                                     <Button variant="ghost" size="icon" onClick={() => setStatementToDelete(statement.id)} className="icon-action rounded-full"><Trash2 className="w-5 h-5" /></Button>
                                 </div>

                              </CardHeader>
                              <CardContent className="space-y-6">
                                <Textarea 
                                  value={statement.text}
                                  onChange={(e) => updateStatement(statement.id, { text: e.target.value })}
                                  className="stitched-input min-h-[100px] text-lg font-bold"
                                  placeholder="Question text…"
                                />
                                <div className="space-y-4">
                                  {statement.options.map((opt, optIdx) => (
                                    <div key={opt.id} className="p-4 rounded-2xl bg-secondary/10 border border-secondary/20 space-y-3">
                                      <div className="flex items-center gap-3">
                                        <Input 
                                          value={opt.text} 
                                          onChange={(e) => updateOption(statement.id, opt.id, { text: e.target.value })}
                                          className="flex-grow font-semibold"
                                          placeholder="Option text…"
                                        />
                                        <Button variant="ghost" size="icon" onClick={() => deleteOption(statement.id, opt.id)} disabled={statement.options.length <= 2} className="icon-action hover:bg-accent/10"><Trash2 className="w-4 h-4" /></Button>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-4 text-xs font-bold uppercase tracking-wider">
                                        <div className="flex items-center gap-2">
                                          <Switch checked={opt.isCorrect} onCheckedChange={(v) => updateOption(statement.id, opt.id, { isCorrect: v, nullModeEnabled: v ? false : opt.nullModeEnabled, gimmick: v ? null : opt.gimmick })} />
                                          <span>{opt.isCorrect ? 'Correct' : 'Wrong'}</span>
                                        </div>
                                        {!opt.isCorrect && ([['grow', 'Grow 🌱'], ['clone', 'Clone 👯'], ['dizzy', 'Dizzy 😵']] as const).map(([key, label]) => (
                                          <div key={key} className="flex items-center gap-2">
                                            <Switch
                                              checked={opt.gimmick === key}
                                              onCheckedChange={(v) => updateOption(statement.id, opt.id, v ? { gimmick: key, nullModeEnabled: false } : { gimmick: null })}
                                            />
                                            <span>{label}</span>
                                          </div>
                                        ))}
                                        {!opt.isCorrect && (
                                          <div className="flex items-center gap-2">
                                            <Switch 
                                              checked={!!opt.nullModeEnabled} 
                                              onCheckedChange={(v) => updateOption(statement.id, opt.id, v ? { nullModeEnabled: true, gimmick: null } : { nullModeEnabled: false })} 
                                            />
                                            <span>Null 😏</span>
                                          </div>
                                        )}
                                        <div className="flex items-center gap-2">
                                            <Switch checked={!!opt.camoEnabled} onCheckedChange={(v) => updateOption(statement.id, opt.id, { camoEnabled: v, camoOption: v ? { text: 'Transformed Text', isCorrect: true, nextId: null, endingId: null } : undefined })} />
                                            <span>Camo Mode 🧬</span>
                                        </div>

                                        {opt.camoEnabled && opt.camoOption && (
                                            <div className="w-full p-4 bg-white/50 rounded-xl mt-2 border border-secondary/40 shadow-soft">
                                                <p className="text-xs font-bold text-[#b83254] mb-3">🛠️ Camo Transformed Option Editor</p>
                                                
                                                <div className="space-y-3">
                                                  <Input 
                                                    value={opt.camoOption.text} 
                                                    onChange={(e) => {
                                                        hasUserEdited.current = true;
                                                        updateOption(statement.id, opt.id, { 
                                                          camoOption: { ...opt.camoOption!, text: e.target.value }
                                                        });
                                                    }} 
                                                    className="text-sm font-semibold" 
                                                    placeholder="Ghost option text…" 
                                                  />

                                                  <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-secondary/20">
                                                    <div className="flex items-center gap-2">
                                                      <Switch 
                                                        checked={opt.camoOption.isCorrect ?? true} 
                                                        onCheckedChange={(v) => updateOption(statement.id, opt.id, { camoOption: { ...opt.camoOption!, isCorrect: v } })} 
                                                      />
                                                      <span className="text-[10px]">{(opt.camoOption.isCorrect ?? true) ? 'Correct' : 'Wrong'}</span>
                                                    </div>

                                                    {(opt.camoOption.isCorrect ?? true) ? (
                                                      <div className="flex flex-col gap-2 min-w-[140px] flex-grow">
                                                        <Select 
                                                          value={opt.camoOption.nextId || 'END'} 
                                                          onValueChange={(v) => {
                                                            const nextId = v === 'END' ? null : v;
                                                            updateOption(statement.id, opt.id, { 
                                                              camoOption: { ...opt.camoOption!, nextId, endingId: nextId ? null : opt.camoOption!.endingId }
                                                            });
                                                          }}
                                                        >
                                                          <SelectTrigger className="h-8 text-[11px]"><SelectValue placeholder="Next Step" /></SelectTrigger>
                                                          <SelectContent className="z-[9999]">
                                                            <SelectItem value="END">Ending</SelectItem>
                                                            {(statements ?? []).filter(s => s.id !== statement.id).map((s, i) => (
                                                              <SelectItem key={s.id} value={s.id}>
                                                                Next #{(statements ?? []).indexOf(s) + 1}
                                                              </SelectItem>
                                                            ))}
                                                          </SelectContent>
                                                        </Select>
            
                                                        {/* Specific Ending Selector */}
                                                        {!opt.camoOption.nextId && (endings ?? []).length > 0 && (
                                                          <Select 
                                                            value={opt.camoOption.endingId || 'GLOBAL'} 
                                                            onValueChange={(v) => updateOption(statement.id, opt.id, { camoOption: { ...opt.camoOption!, endingId: v === 'GLOBAL' ? null : v } })}
                                                          >
                                                            <SelectTrigger className="h-7 text-[10px] bg-primary/10 border-primary/20 text-[#a82d4d]">
                                                              <SelectValue placeholder="Select Ending" />
                                                            </SelectTrigger>
                                                            <SelectContent className="z-[9999]">
                                                              <SelectItem value="GLOBAL">Global Fallback 🏠</SelectItem>
                                                              {(endings ?? []).map((e) => (
                                                                <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>
                                                              ))}
                                                            </SelectContent>
                                                          </Select>
                                                        )}
                                                      </div>
                                                    ) : (
                                                      <Input 
                                                        value={opt.camoOption.wrongMessage ?? ''}
                                                        onChange={(e) => updateOption(statement.id, opt.id, { camoOption: { ...opt.camoOption!, wrongMessage: e.target.value } })}
                                                        className="h-8 text-xs flex-grow"
                                                        placeholder="Oops message…"
                                                      />
                                                    )}
                                                  </div>
                                                </div>
                                            </div>
                                        )}
                                        {opt.isCorrect ? (
                                          <div className="flex flex-col gap-2 min-w-[140px]">
                                            <Select 
                                              value={opt.nextId || 'END'} 
                                              onValueChange={(v) => {
                                                const nextId = v === 'END' ? null : v;
                                                updateOption(statement.id, opt.id, { 
                                                  nextId,
                                                  endingId: nextId ? null : opt.endingId
                                                });
                                              }}
                                            >
                                              <SelectTrigger className="h-8"><SelectValue placeholder="Next Step" /></SelectTrigger>
                                              <SelectContent className="z-[9999]">
                                                <SelectItem value="END">Ending</SelectItem>
                                                {(statements ?? []).filter(s => s.id !== statement.id).map((s, i) => (
                                                  <SelectItem key={s.id} value={s.id}>
                                                    Next #{(statements ?? []).indexOf(s) + 1}
                                                  </SelectItem>
                                                ))}
                                              </SelectContent>
                                            </Select>

                                            {/* Specific Ending Selector */}
                                            {!opt.nextId && (endings ?? []).length > 0 && (
                                              <Select 
                                                value={opt.endingId || 'GLOBAL'} 
                                                onValueChange={(v) => updateOption(statement.id, opt.id, { endingId: v === 'GLOBAL' ? null : v })}
                                              >
                                                <SelectTrigger className="h-7 text-[10px] font-bold bg-primary/10 border-primary/20 text-[#a82d4d] rounded-lg">
                                                  <SelectValue placeholder="Select Ending" />
                                                </SelectTrigger>
                                                <SelectContent className="z-[9999]">
                                                  <SelectItem value="GLOBAL">Global Fallback 🏠</SelectItem>
                                                  {(endings ?? []).map((e) => (
                                                    <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>
                                                  ))}
                                                </SelectContent>
                                              </Select>
                                            )}
                                          </div>
                                        ) : (
                                          <Input 
                                            value={opt.wrongMessage}
                                            onChange={(e) => updateOption(statement.id, opt.id, { wrongMessage: e.target.value })}
                                            className="h-8 flex-grow"
                                            placeholder="Oops message…"
                                          />
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                  <Button variant="outline" onClick={() => addOption(statement.id)} className="w-full border-dashed border-2"><PlusIcon className="w-4 h-4 mr-2" /> Add Option</Button>
                                </div>
                              </CardContent>
                            </Card>
                          </SortableItem>
                        ))}
                      </SortableContext>
                    </DndContext>
                  </div>
                ) : (
                  <FlowView 
                    statements={statements} 
                    validationErrors={validationErrors}
                    onEditNode={(id) => {
                      setBuilderView('LIST');
                      setTimeout(() => document.getElementById(`statement-${id}`)?.scrollIntoView({ behavior: 'smooth' }), 100);
                    }} 
                  />
                )}
              </motion.div>
            ) : (
              <motion.div key={mode} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center min-h-[60vh] w-full">
                <AnimatePresence mode="wait">
                  {showEntryScreen ? (
                    <motion.div 
                      key="entry" 
                      initial={{ opacity: 0, y: 16, scale: 0.96 }} 
                      animate={{ opacity: 1, y: 0, scale: 1 }} 
                      exit={{ opacity: 0, y: -12, scale: 1.02 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="relative overflow-hidden text-center space-y-7 max-w-2xl w-full px-6 md:px-10 py-12 bg-white/65 backdrop-blur-md rounded-[48px] border border-white/50 shadow-premium"
                    >
                      <div className="space-y-4">
                        {entryMessage && (
                          <>
                            <h1 className="text-4xl md:text-5xl font-heading font-extrabold text-gradient leading-tight text-balance">{entryMessage.title}</h1>
                            <p className="text-lg md:text-xl font-bold opacity-75 leading-relaxed font-sans max-w-lg mx-auto">{entryMessage.subtitle}</p>
                          </>
                        )}
                      </div>
                      <Button 
                        onClick={() => {
                          setShowEntryScreen(false);
                          playSoundWithMode('swish');
                        }} 
                        className="pill-button bg-premium-gradient px-12 h-14 text-xl font-bold shadow-premium scale-105 hover:scale-110 transition-transform inline-flex items-center gap-2.5"
                      >
                        <span>Start 💖</span>
                      </Button>
                    </motion.div>
                  ) : currentStatementId === 'END' ? (
                    <motion.div 
                      key="end" 
                      initial={{ opacity: 0, y: 18, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -12, scale: 0.98 }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="relative w-full max-w-xl"
                    >
                      <Card className="scrapbook-card relative overflow-hidden py-12 px-8 md:px-12 text-center space-y-6 shadow-premium">
                        <div className="space-y-3">
                          <h1 className="text-4xl md:text-5xl font-heading font-extrabold text-gradient leading-tight text-balance">{currentEndingDisplay?.title || ending.title}</h1>
                          <p className="text-xl md:text-2xl font-bold opacity-80 leading-relaxed">{currentEndingDisplay?.subtitle || ending.subtitle}</p>
                        </div>
                        {(mode === 'test' || isAdmin) && (
                          <div className="pt-2">
                            <Button onClick={() => setMode('builder')} className="pill-button bg-premium-gradient px-12">Edit 💖</Button>
                          </div>
                        )}
                      </Card>
                    </motion.div>
                  ) : currentStatement ? (
                    <motion.div 
                      key={currentStatement.id} 
                      initial={{ opacity: 0, y: 14, scale: 0.98 }} 
                      animate={{ opacity: 1, y: 0, scale: 1 }} 
                      exit={{ opacity: 0, y: -12, scale: 0.98 }} 
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full max-w-lg"
                    >
                      <Card className="scrapbook-card relative py-10 px-8 md:px-12 space-y-8 shadow-premium">
                        <h2 className="text-3xl font-heading font-extrabold text-gradient leading-snug text-balance">{currentStatement.text}</h2>
                        <div ref={viewerContainerRef} className="flex flex-col gap-4 relative">
                          {currentStatement.options.map((opt) => {
                            const stage = camoStages[opt.id] || 0;
                            // Helper to get option at specific stage
                            const getOptionAtStage = (o: any, s: number): any => {
                              let depth = 0;
                              let currentOpt = o;
                              while (currentOpt.camoOption && depth < s) {
                                currentOpt = currentOpt.camoOption;
                                depth++;
                              }
                              return currentOpt;
                            };
                            const displayedOpt = getOptionAtStage(opt, stage);
                            const pos = nullModePositions[opt.id] || { x: 0, y: 0 };
                            const isBlasting = nullModeBlasts[opt.id];
                            const gen = nullModeGen[opt.id] || 0;
                            const isOffset = displayedOpt.nullModeEnabled && (pos.x !== 0 || pos.y !== 0);
                            const hits = gimmickHits[opt.id] || 0;
                            const gimmick = displayedOpt.isCorrect ? null : displayedOpt.gimmick;
                            const growTaps = currentStatement.options.reduce((n, o) => n + (o.gimmick === 'grow' ? gimmickHits[o.id] || 0 : 0), 0);
                            const answer = currentStatement.options.find(o => o.isCorrect);
                            const dizzy = gimmick === 'dizzy' && hits > 0;
                            const shrunk = gimmick === 'grow' && hits >= 4;

                            return (
                              <motion.div
                                key={`${opt.id}-${gen}`}
                                initial={gen > 0 ? { opacity: 0, scale: 0.8 } : false}
                                onMouseEnter={displayedOpt.nullModeEnabled && !displayedOpt.isCorrect && !isBlasting ? () => handleNullModeMove(opt.id) : undefined}
                                animate={{
                                  opacity: 1,
                                  scale: 1,
                                  x: displayedOpt.nullModeEnabled ? pos.x : 0,
                                  y: displayedOpt.nullModeEnabled ? pos.y : 0,
                                }}
                                transition={{
                                  type: "spring",
                                  stiffness: 260,
                                  damping: 20,
                                  mass: 0.7,
                                }}
                                style={{ willChange: displayedOpt.nullModeEnabled ? 'transform' : undefined }}
                                className={cn("relative", isOffset ? "z-20" : "z-0")}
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
                                        ? (shrunk ? 0 : Math.max(0.28, 1 - hits * 0.18))
                                        : displayedOpt.isCorrect
                                          ? 1 + Math.min(growTaps, 4) * 0.03
                                          : (nullModeScales[opt.id] || 1),
                                    opacity: isBlasting ? [1, 1, 0] : shrunk ? 0 : 1,
                                  }}
                                  transition={
                                    isBlasting
                                      ? { duration: 0.55, times: [0, 0.25, 1], ease: [0.22, 1, 0.36, 1] }
                                      : { type: "spring", stiffness: 320, damping: 22 }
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
                                    animate={dizzy
                                      ? { rotate: [0, -12, 12, -10, 720, 740], y: [0, 0, 0, 0, 0, 160], opacity: [1, 1, 1, 1, 1, 0] }
                                      : { rotate: 0, y: 0, opacity: 1 }}
                                    transition={{ duration: dizzy ? 1.8 : 0.2 }}
                                    style={{ pointerEvents: dizzy || shrunk ? 'none' : 'auto' }}
                                  >
                                    <Button 
                                      onClick={(e) => handleOptionSelect(opt, e)} 
                                      className={cn(
                                        "option-btn group/opt relative w-full min-h-[60px] text-lg border border-secondary/20 transition-[box-shadow,background-color] hover:shadow-premium",
                                        glitchTargetId === opt.id && isGlitching && "glitch-lite"
                                      )}
                                    >
                                      <AnimatePresence mode="wait">
                                        <motion.span
                                          key={`${opt.id}-${stage}-${gimmick === 'clone' && hits > 0 ? 'sure' : 'orig'}`}
                                          initial={{ opacity: 0, scale: 0.94 }}
                                          animate={{ opacity: 1, scale: 1 }}
                                          exit={{ opacity: 0, scale: 1.06 }}
                                          transition={{ duration: 0.06, ease: "easeOut" }}
                                          className="flex items-center justify-center gap-2 w-full h-full"
                                        >
                                          <span>{gimmick === 'clone' && hits > 0 ? 'Are you sure? 🥺' : displayedOpt.text}</span>
                                          <Sparkles className="w-4 h-4 text-primary opacity-0 group-hover/opt:opacity-70 transition-opacity shrink-0" aria-hidden="true" />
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
                                          onClick={(e) => handleOptionSelect(answer, e)}
                                          className="min-h-11 rounded-full bg-primary px-4 text-sm font-bold text-white shadow-soft"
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
                      </Card>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Floating UI Elements */}
      <AnimatePresence>
        {mode === 'builder' && (
          <>
            <motion.div initial={{ y: 50 }} animate={{ y: 0 }} exit={{ y: 50 }} className="fixed bottom-[calc(20px+env(safe-area-inset-bottom,24px))] left-6 flex bg-white/90 backdrop-blur-md p-1.5 rounded-full shadow-premium border border-primary/20 z-[5000]">
                <Button variant={builderView === 'LIST' ? 'secondary' : 'ghost'} onClick={() => setBuilderView('LIST')} className={cn("rounded-full px-6", builderView === 'LIST' && "bg-premium-gradient text-white")}>List</Button>
                <Button variant={builderView === 'FLOW' ? 'secondary' : 'ghost'} onClick={() => setBuilderView('FLOW')} className={cn("rounded-full px-6", builderView === 'FLOW' && "bg-premium-gradient text-white")}>Flow</Button>
            </motion.div>
            {builderView === 'LIST' && (
                <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} onClick={addStatement} className="fixed bottom-[calc(20px+env(safe-area-inset-bottom,24px))] right-6 w-16 h-16 bg-premium-gradient rounded-full shadow-premium flex items-center justify-center z-[5000] text-white">
                <PlusIcon className="w-8 h-8" />
                </motion.button>
            )}
          </>
        )}
      </AnimatePresence>

      {/* Particles */}
      {sparkles.map(s => (
        <div 
          key={s.id} 
          className="sparkle" 
          style={{ left: s.x, top: s.y }}
        />
      ))}

      {/* Modals */}
      <Dialog open={showWrongPopup} onOpenChange={setShowWrongPopup}>
        <DialogContent className="sm:max-w-[400px] rounded-[32px] border-4 border-white bg-[#FFF5F7] p-12 text-center shadow-xl">
          <DialogTitle className="sr-only">Try Again</DialogTitle>
          <DialogDescription className="sr-only">The selected option was incorrect.</DialogDescription>
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: "spring", damping: 12, stiffness: 200 }}
          >
            <p className="text-xl font-bold text-text-dark mb-6">{wrongMessage}</p>
          </motion.div>
          <Button onClick={() => setShowWrongPopup(false)} className="pill-button bg-premium-gradient w-full">Try again 💖</Button>
        </DialogContent>
      </Dialog>
      
      <EndingAnimationOverlay
        type={endingAnimation.type}
        active={activeEndingAnimRunning}
        onComplete={() => {
          setActiveEndingAnimRunning(false);
          setEndingActive(true);
          setCurrentStatementId('END');
        }}
      />

      <Suspense fallback={null}>
        {showEndingModal && (
          <EndingMessageDialog 
            open={showEndingModal} 
            onOpenChange={setShowEndingModal} 
            ending={ending} 
            setEnding={(e) => { 
              hasUserEdited.current = true; 
              setEnding(e);
            }} 
            endings={endings ?? []} 
            setEndings={(e) => { 
              hasUserEdited.current = true; 
              setEndings(e); 
            }} 
          />
        )}
        
        {showEntryDialog && (
          <EntryMessageDialog 
            open={showEntryDialog} 
            onOpenChange={setShowEntryDialog} 
            entryMessage={entryMessage ?? { title: "", subtitle: "" }} 
            setEntryMessage={(e) => { 
              hasUserEdited.current = true; 
              setEntryMessage(e); 
            }} 
          />
        )}

        {previewStatementId && (
          <StatementPreviewDialog
            open={!!previewStatementId}
            onOpenChange={(v) => {
              if (!v) setPreviewStatementId(null);
            }}
            statement={(statements ?? []).find((s) => s.id === previewStatementId) ?? null}
            statements={statements ?? []}
            endings={endings ?? []}
          />
        )}
      </Suspense>

      <Dialog open={showErrorDialog} onOpenChange={setShowErrorDialog}>
        <DialogContent className="sm:max-w-[500px] rounded-[28px] p-10">
          <DialogTitle className="text-2xl font-bold mb-4 text-center">Errors found</DialogTitle>
          <DialogDescription className="sr-only">Review the errors in your quiz configuration.</DialogDescription>
          <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar">
            {validationErrors.map((err, i) => (
               <div 
                 key={i} 
                 className={`p-3 rounded-xl border cursor-pointer hover:opacity-80 transition-all flex items-center justify-between ${err.type === 'warning' ? 'bg-primary/10 border-primary/20' : 'bg-accent/10 border-accent/20'}`}
                 onClick={() => {
                   setShowErrorDialog(false);
                   setHighlightedErrorId(err.statementId);
                   const el = document.getElementById(`statement-${err.statementId}`);
                   if (el) {
                       el.scrollIntoView({ behavior: 'smooth' });
                       el.classList.add('error-highlight');
                       setTimeout(() => el.classList.remove('error-highlight'), 3000);
                   }
                 }}
               >
                 <span className={`text-sm font-semibold ${err.type === 'warning' ? 'text-text-dark' : 'text-accent'}`}>
                    {err.type === 'warning' ? '⚠ ' : ''}{err.message}
                 </span>
                 <span className={`text-xs font-bold px-2 py-1 rounded-full uppercase ${err.type === 'warning' ? 'bg-primary/20 text-text-dark' : 'bg-accent/20 text-accent'}`}>
                    Q{(statements ?? []).findIndex(s => s.id === err.statementId) + 1}
                 </span>
               </div>
            ))}
          </div>
          <Button onClick={() => setShowErrorDialog(false)} className="pill-button bg-premium-gradient w-full mt-6">Close</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={!!statementToDelete} onOpenChange={(v) => !v && setStatementToDelete(null)}>
        <DialogContent className="p-10 text-center rounded-[28px]">
          <Trash2 className="w-12 h-12 text-accent mx-auto mb-4" />
          <DialogTitle className="text-2xl font-bold mb-6">Delete this statement?</DialogTitle>
          <DialogDescription className="sr-only">Confirm if you want to permanently delete this statement.</DialogDescription>
          <div className="flex gap-4">
            <Button variant="outline" onClick={() => setStatementToDelete(null)} className="flex-1 rounded-full">Cancel</Button>
            <Button onClick={() => { deleteStatement(statementToDelete!); setStatementToDelete(null); }} className="flex-1 rounded-full bg-accent text-white">Delete</Button>
          </div>
        </DialogContent>
      </Dialog>

      <footer className="fixed bottom-4 left-0 right-0 pointer-events-none flex justify-center opacity-40 text-[10px] font-bold uppercase tracking-widest z-0">
        Made with 💖 for cuties
      </footer>
      <VersionTag />
      </div>
  );
}
