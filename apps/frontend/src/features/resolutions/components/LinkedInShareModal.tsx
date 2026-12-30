import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { cn } from '@wazn/ui';
import { type Resolution } from '../types';
import { formatNumericValue, formatShortDate, type YearlySummary } from '../utils';

export type ShareMode = 'single' | 'multiple' | 'yearly';

interface LinkedInShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  completedResolutions: Resolution[];
  initialResolution?: Resolution | null;
  initialMode?: ShareMode;
  yearlySummary: YearlySummary;
  isDark?: boolean;
}

export const LinkedInShareModal: React.FC<LinkedInShareModalProps> = ({
  isOpen,
  onClose,
  completedResolutions,
  initialResolution,
  initialMode = 'single',
  yearlySummary,
  isDark = false,
}) => {
  const [mode, setMode] = useState<ShareMode>(initialMode);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [hideFinancialDetails, setHideFinancialDetails] = useState(true);
  const [postText, setPostText] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    if (initialResolution) {
      setSelectedIds([initialResolution.id]);
    } else if (completedResolutions.length > 0) {
      setSelectedIds([completedResolutions[0].id]);
    }
    setHideFinancialDetails(true);
    setCopied(false);
  }, [isOpen, initialMode, initialResolution, completedResolutions]);

  const activeSelection = useMemo(() => {
    if (mode === 'yearly') return completedResolutions;
    const picked = completedResolutions.filter((r) => selectedIds.includes(r.id));
    return picked.length > 0 ? picked : completedResolutions.slice(0, 1);
  }, [mode, completedResolutions, selectedIds]);

  const hasFinancialSelection = useMemo(
    () => activeSelection.some((r) => r.category === 'Financial'),
    [activeSelection]
  );

  // Build suggested LinkedIn post whenever mode, selection, or privacy toggle changes
  useEffect(() => {
    if (!isOpen) return;

    const formatLine = (r: Resolution) => {
      if (r.category === 'Financial' && hideFinancialDetails) {
        return `• ${r.title} (${r.category})`;
      }
      if (r.trackingMethod === 'numeric' && r.targetValue) {
        return `• ${r.title} — ${formatNumericValue(r.targetValue, r.unit)}`;
      }
      return `• ${r.title}`;
    };

    if (mode === 'yearly') {
      const lines = activeSelection.slice(0, 5).map(formatLine).join('\n');
      setPostText(
        `Reflecting on my ${yearlySummary.year} goals with Wazn:\n\n` +
          `${yearlySummary.completedCount} resolutions completed (${yearlySummary.overallPercent}% overall progress across the year).\n\n` +
          (lines ? `Highlights:\n${lines}\n\n` : '') +
          `Small promises, consistent actions, meaningful progress.\n\n#PersonalGrowth #GoalSetting #Wazn`
      );
    } else if (mode === 'multiple' && activeSelection.length > 1) {
      const lines = activeSelection.map(formatLine).join('\n');
      setPostText(
        `Proud to share a few personal milestones I completed this year:\n\n${lines}\n\n` +
          `Tracking these steadily on Wazn made all the difference. Consistency compounds.\n\n#Goals #Consistency #Wazn`
      );
    } else if (activeSelection[0]) {
      const r = activeSelection[0];
      const detail =
        r.category === 'Financial' && hideFinancialDetails
          ? ''
          : r.trackingMethod === 'numeric' && r.targetValue
          ? ` (${formatNumericValue(r.targetValue, r.unit)})`
          : '';
      setPostText(
        `Completed a personal resolution I set for ${r.year}: ${r.title}${detail}.\n\n` +
          `Every resolution is a promise to yourself — grateful for the steady progress tracked in Wazn.\n\n#PersonalGrowth #Milestones #Wazn`
      );
    }
  }, [isOpen, mode, activeSelection, hideFinancialDetails, yearlySummary]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const handleCopyPost = async () => {
    try {
      await navigator.clipboard.writeText(postText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleOpenLinkedIn = () => {
    const url = `https://www.linkedin.com/feed/?shareActive=true&mini=true&text=${encodeURIComponent(
      postText
    )}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient matching Wazn signature dark navy card
    const grad = ctx.createLinearGradient(0, 0, 1200, 630);
    grad.addColorStop(0, '#020617');
    grad.addColorStop(0.5, '#0f172a');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    // Subtle border
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 1152, 582);

    // Brand label
    ctx.fillStyle = '#a78bfa';
    ctx.font = '600 20px Inter, sans-serif';
    ctx.fillText(`WAZN · ${yearlySummary.year} ACHIEVEMENT`, 72, 92);

    // Main title
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px Inter, sans-serif';
    const heading =
      mode === 'yearly'
        ? `${yearlySummary.year} Yearly Journey: ${yearlySummary.overallPercent}%`
        : mode === 'multiple' && activeSelection.length > 1
        ? `${activeSelection.length} Resolutions Completed`
        : activeSelection[0]?.title || 'Resolution Completed';
    ctx.fillText(heading.slice(0, 48), 72, 180);

    // Subtitle / items
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 24px Inter, sans-serif';
    if (mode === 'yearly') {
      ctx.fillText(
        `${yearlySummary.completedCount} completed · ${yearlySummary.activeCount} active resolutions`,
        72,
        240
      );
    } else {
      activeSelection.slice(0, 4).forEach((r, idx) => {
        ctx.fillText(`✓  ${r.title.slice(0, 56)}`, 72, 245 + idx * 46);
      });
    }

    // Footer tagline
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 20px Inter, sans-serif';
    ctx.fillText('Every resolution is a promise to yourself. Wazn helps you keep it.', 72, 550);

    const link = document.createElement('a');
    link.download = `wazn-achievement-${yearlySummary.year}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border p-5 sm:p-6 shadow-2xl flex flex-col gap-5',
          isDark
            ? 'bg-[#0e0e1c] border-white/[0.1] text-white'
            : 'bg-white border-slate-200 text-slate-900'
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-white/[0.08]">
          <div>
            <h2 id="share-modal-title" className="text-lg font-bold tracking-tight">
              Share on LinkedIn
            </h2>
            <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
              Preview your Wazn achievement card and customize your post before sharing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer',
              isDark ? 'text-slate-400 hover:bg-white/[0.08]' : 'text-slate-400 hover:bg-slate-100'
            )}
          >
            <X size={16} />
          </button>
        </div>

        {/* Share Scope Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'single', label: 'Single resolution' },
              { id: 'multiple', label: 'Multiple completed' },
              { id: 'yearly', label: 'Yearly summary' },
            ] as { id: ShareMode; label: string }[]
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer',
                  active
                    ? 'bg-violet-600 border-violet-600 text-white'
                    : isDark
                    ? 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.07]'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Resolution Picker for Single / Multiple */}
        {mode !== 'yearly' && completedResolutions.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {completedResolutions.map((r) => {
              const selected =
                mode === 'single'
                  ? activeSelection[0]?.id === r.id
                  : selectedIds.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() =>
                    mode === 'single' ? setSelectedIds([r.id]) : toggleId(r.id)
                  }
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer',
                    selected
                      ? isDark
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : isDark
                      ? 'bg-white/[0.02] border-white/[0.08] text-slate-400'
                      : 'bg-white border-slate-200 text-slate-600'
                  )}
                >
                  {r.title}
                </button>
              );
            })}
          </div>
        )}

        {/* Wazn-branded Achievement Card Preview */}
        <div
          className="relative overflow-hidden rounded-2xl border border-slate-800/80 p-5 sm:p-6 text-white shadow-lg"
          style={{
            background: 'linear-gradient(135deg, #020617 0%, #0f172a 50%, #1e1b4b 100%)',
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center p-1">
                <img src="/wazn-logo-white.svg" alt="Wazn" className="w-full h-full object-contain" />
              </div>
              <span className="text-xs font-bold tracking-tight">Wazn</span>
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">
              {yearlySummary.year} Achievement
            </span>
          </div>

          {mode === 'yearly' ? (
            <div className="flex flex-col gap-2">
              <div className="text-2xl font-bold tracking-tight">
                {yearlySummary.overallPercent}% Yearly Journey Completed
              </div>
              <p className="text-xs text-slate-300">
                {yearlySummary.completedCount} resolutions completed · {yearlySummary.activeCount} active
              </p>
            </div>
          ) : mode === 'multiple' && activeSelection.length > 1 ? (
            <div className="flex flex-col gap-2">
              <div className="text-lg font-bold tracking-tight">
                {activeSelection.length} Resolutions Completed
              </div>
              <ul className="flex flex-col gap-1 text-xs text-slate-200">
                {activeSelection.slice(0, 4).map((r) => (
                  <li key={r.id} className="flex items-center gap-2">
                    <Check size={13} className="text-emerald-400 shrink-0" />
                    <span className="truncate">{r.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : activeSelection[0] ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-emerald-400">
                {activeSelection[0].category}
              </span>
              <div className="text-xl font-bold tracking-tight">
                {activeSelection[0].title}
              </div>
              {activeSelection[0].completedAt && (
                <div className="text-xs text-slate-400">
                  Completed {formatShortDate(activeSelection[0].completedAt)}
                </div>
              )}
            </div>
          ) : null}

          <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
            <span>Every resolution is a promise to yourself.</span>
            <button
              type="button"
              onClick={handleDownloadCard}
              className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200 font-medium cursor-pointer"
            >
              <Download size={12} />
              <span>Save card</span>
            </button>
          </div>
        </div>

        {/* Privacy Control */}
        {hasFinancialSelection && (
          <label
            className={cn(
              'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs cursor-pointer',
              isDark
                ? 'bg-white/[0.02] border-white/[0.08] text-slate-300'
                : 'bg-slate-50 border-slate-200/80 text-slate-700'
            )}
          >
            <span className="flex items-center gap-2">
              <ShieldCheck size={15} className="text-emerald-500 shrink-0" />
              <span>Hide exact financial amounts in post text</span>
            </span>
            <input
              type="checkbox"
              checked={hideFinancialDetails}
              onChange={(e) => setHideFinancialDetails(e.target.checked)}
              className="accent-violet-600 w-4 h-4 cursor-pointer"
            />
          </label>
        )}

        {/* Editable LinkedIn Post */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="linkedin-post-editor"
            className={cn('text-xs font-semibold', isDark ? 'text-slate-300' : 'text-slate-700')}
          >
            LinkedIn post (editable)
          </label>
          <textarea
            id="linkedin-post-editor"
            rows={5}
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
            className={cn(
              'w-full p-3 rounded-xl border text-xs sm:text-sm leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-violet-500',
              isDark
                ? 'bg-white/[0.04] border-white/[0.1] text-white'
                : 'bg-white border-slate-200 text-slate-900'
            )}
          />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleCopyPost}
            className={cn(
              'h-9 px-3.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer',
              isDark
                ? 'bg-white/[0.05] border-white/[0.1] text-slate-200 hover:bg-white/[0.1]'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            )}
          >
            {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
            <span>{copied ? 'Copied' : 'Copy post'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenLinkedIn}
            className="h-9 px-4 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Share on LinkedIn</span>
            <ExternalLink size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};
