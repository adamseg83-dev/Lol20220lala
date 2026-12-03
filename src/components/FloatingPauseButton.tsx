import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GripVertical, Pause, Play } from 'lucide-react';

export interface FloatingPauseButtonProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  opacity?: number;
  hudScale?: number;
  resetTrigger?: number;
}

interface FloatingPos {
  x: number;
  y: number;
}

const STORAGE_KEY = 'mmd_studio_floating_pause_pos_v1';
const FALLBACK_WIDTH = 96;
const FALLBACK_HEIGHT = 38;
const MARGIN = 8;
const TOP_SAFE = 44;
const DRAG_THRESHOLD_PX = 6;

function clampPosition(pos: FloatingPos, width: number, height: number): FloatingPos {
  const maxX = Math.max(MARGIN, window.innerWidth - width - MARGIN);
  const maxY = Math.max(TOP_SAFE, window.innerHeight - height - MARGIN);
  return {
    x: Math.min(maxX, Math.max(MARGIN, pos.x)),
    y: Math.min(maxY, Math.max(TOP_SAFE, pos.y)),
  };
}

function getDefaultPosition(): FloatingPos {
  if (typeof window === 'undefined') return { x: 16, y: 120 };
  return clampPosition(
    {
      x: window.innerWidth - FALLBACK_WIDTH - 14,
      y: window.innerHeight - FALLBACK_HEIGHT - 14,
    },
    FALLBACK_WIDTH,
    FALLBACK_HEIGHT
  );
}

function loadSavedPosition(): FloatingPos {
  if (typeof window === 'undefined') return { x: 16, y: 120 };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FloatingPos>;
      if (
        typeof parsed.x === 'number' &&
        Number.isFinite(parsed.x) &&
        typeof parsed.y === 'number' &&
        Number.isFinite(parsed.y)
      ) {
        return clampPosition({ x: parsed.x, y: parsed.y }, FALLBACK_WIDTH, FALLBACK_HEIGHT);
      }
    }
  } catch {
    // ignore storage errors
  }
  return getDefaultPosition();
}

export const FloatingPauseButton: React.FC<FloatingPauseButtonProps> = React.memo(
  ({ isPlaying, onTogglePlay, opacity = 0.95, hudScale = 1.0, resetTrigger = 0 }) => {
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [pos, setPos] = useState<FloatingPos>(() => loadSavedPosition());
    const [dragging, setDragging] = useState(false);

    const posRef = useRef(pos);
    posRef.current = pos;

    const dragStateRef = useRef<{
      pointerId: number | null;
      startClientX: number;
      startClientY: number;
      startPosX: number;
      startPosY: number;
      hasMoved: boolean;
    }>({
      pointerId: null,
      startClientX: 0,
      startClientY: 0,
      startPosX: 0,
      startPosY: 0,
      hasMoved: false,
    });

    const getSize = useCallback(() => {
      const el = buttonRef.current;
      return {
        width: el?.offsetWidth || FALLBACK_WIDTH,
        height: el?.offsetHeight || FALLBACK_HEIGHT,
      };
    }, []);

    useEffect(() => {
      const handleResize = () => {
        const { width, height } = getSize();
        setPos((prev) => clampPosition(prev, width, height));
      };
      handleResize();
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }, [getSize]);

    useEffect(() => {
      if (resetTrigger <= 0) return;
      const def = getDefaultPosition();
      setPos(def);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    }, [resetTrigger]);

    const persistPosition = useCallback((nextPos: FloatingPos) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPos));
      } catch {
        // ignore storage errors
      }
    }, []);

    const handlePointerDown = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStateRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPosX: posRef.current.x,
        startPosY: posRef.current.y,
        hasMoved: false,
      };
    }, []);

    const handlePointerMove = useCallback(
      (e: React.PointerEvent<HTMLButtonElement>) => {
        const drag = dragStateRef.current;
        if (drag.pointerId !== e.pointerId) return;
        e.stopPropagation();

        const dx = e.clientX - drag.startClientX;
        const dy = e.clientY - drag.startClientY;

        if (!drag.hasMoved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
          drag.hasMoved = true;
          setDragging(true);
        }

        if (drag.hasMoved) {
          const { width, height } = getSize();
          const next = clampPosition(
            { x: drag.startPosX + dx, y: drag.startPosY + dy },
            width,
            height
          );
          setPos(next);
        }
      },
      [getSize]
    );

    const finishPointer = useCallback(
      (e: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
        const drag = dragStateRef.current;
        if (drag.pointerId !== e.pointerId) return;
        e.stopPropagation();
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        const didMove = drag.hasMoved;
        drag.pointerId = null;
        drag.hasMoved = false;
        setDragging(false);

        if (didMove) {
          persistPosition(posRef.current);
        } else if (!cancelled) {
          onTogglePlay();
        }
      },
      [onTogglePlay, persistPosition]
    );

    return (
      <button
        ref={buttonRef}
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishPointer(e, false)}
        onPointerCancel={(e) => finishPointer(e, true)}
        style={{
          transform: `translate3d(${Math.round(pos.x)}px, ${Math.round(pos.y)}px, 0) scale(${hudScale})`,
          transformOrigin: 'top left',
          opacity,
        }}
        title={isPlaying ? 'Tap to Pause · Drag to move' : 'Tap to Play · Drag to move'}
        aria-label={isPlaying ? 'Pause motion (drag to move)' : 'Play motion (drag to move)'}
        className={`fixed top-0 left-0 z-30 touch-none select-none flex items-center gap-1.5 px-2.5 py-2 rounded-full ui-hud-surface neon-frame-anim border transition-colors ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        } ${
          isPlaying
            ? 'neon-cyan'
            : 'border-[#ff4fd8]/90 neon-pink'
        }`}
      >
        <GripVertical className="w-3.5 h-3.5 opacity-65 shrink-0" />
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5 fill-current shrink-0" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current shrink-0 ml-0.5" />
        )}
        <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap pr-0.5">
          {isPlaying ? 'Pause' : 'Play'}
        </span>
      </button>
    );
  }
);
