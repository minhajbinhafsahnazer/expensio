import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Share2, Sparkles, X } from 'lucide-react';
import { cn } from '@wazn/ui';
import { type Resolution } from '../types';
import { type ResolutionCelebrationEvent } from '../useResolutions';
import { formatShortDate } from '../utils';

interface CelebrationOverlayProps {
  event: ResolutionCelebrationEvent | null;
  onDismiss: () => void;
  onShareResolution: (resolution: Resolution) => void;
  isDark?: boolean;
}

const ConfettiCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const colors = ['#7c3aed', '#10b981', '#38bdf8', '#a855f7', '#f59e0b', '#e2e8f0'];
    const particles = Array.from({ length: 64 }, () => ({
      x: width * 0.5 + (Math.random() - 0.5) * 180,
      y: height * 0.42 + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 11,
      vy: -Math.random() * 10 - 3,
      size: Math.random() * 5 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.2,
      alpha: 1,
    }));

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24; // gravity
        p.vx *= 0.99;
        p.rotation += p.vr;
        p.alpha = Math.max(0, p.alpha - 0.009);
        if (p.alpha > 0 && p.y < height + 20) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        }
      }
      if (alive) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[60] w-full h-full"
      aria-hidden="true"
    />
  );
};

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  event,
  onDismiss,
  onShareResolution,
  isDark = false,
}) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!event || event.type !== 'milestone') return;
    const timer = setTimeout(onDismiss, 4200);
    return () => clearTimeout(timer);
  }, [event, onDismiss]);

  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [event, onDismiss]);

  return (
    <AnimatePresence>
      {event?.type === 'milestone' && (
        <motion.div
          key="milestone-toast"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
          transition={{ duration: 0.2 }}
          role="status"
          aria-live="polite"
          className={cn(
            'fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm rounded-xl border px-4 py-3 shadow-lg flex items-center gap-3',
            isDark
              ? 'bg-[#121224] border-emerald-500/30 text-white'
              : 'bg-white border-emerald-200 text-slate-900'
          )}
        >
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle2 size={17} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Milestone reached
            </p>
            <p className="text-xs truncate font-medium mt-0.5">
              {event.milestoneTitle || event.resolution.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X size={14} />
          </button>
        </motion.div>
      )}

      {event?.type === 'resolution' && (
        <div
          key="resolution-celebration"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="celebration-title"
        >
          <ConfettiCanvas />

          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className={cn(
              'relative z-[61] w-full max-w-md rounded-2xl border p-6 sm:p-7 shadow-2xl text-center flex flex-col items-center gap-4',
              isDark
                ? 'bg-[#0e0e1c] border-white/[0.12] text-white'
                : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-500 flex items-center justify-center">
              <Sparkles size={22} />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Promise kept
              </span>
              <h2 id="celebration-title" className="text-xl font-bold tracking-tight">
                Resolution Completed
              </h2>
              <p
                className={cn(
                  'text-xs sm:text-sm leading-relaxed',
                  isDark ? 'text-slate-400' : 'text-slate-500'
                )}
              >
                Consistent follow-through turns quiet intentions into lasting progress.
              </p>
            </div>

            <div
              className={cn(
                'w-full rounded-xl border p-4 text-left',
                isDark
                  ? 'bg-white/[0.03] border-white/[0.08]'
                  : 'bg-slate-50 border-slate-200/80'
              )}
            >
              <div className="text-xs font-medium text-slate-400">
                {event.resolution.category}
              </div>
              <div className="text-sm font-semibold mt-0.5">{event.resolution.title}</div>
              {event.resolution.completedAt && (
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1.5">
                  Achieved on {formatShortDate(event.resolution.completedAt)}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row w-full gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const res = event.resolution;
                  onDismiss();
                  onShareResolution(res);
                }}
                className="flex-1 h-10 px-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Share2 size={14} />
                <span>Share Achievement</span>
              </button>
              <button
                type="button"
                onClick={onDismiss}
                className={cn(
                  'flex-1 h-10 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
                  isDark
                    ? 'bg-white/[0.06] hover:bg-white/[0.1] text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                )}
              >
                Continue
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
