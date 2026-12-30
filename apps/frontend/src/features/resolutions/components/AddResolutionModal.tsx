import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { cn } from '@wazn/ui';
import {
  RESOLUTION_CATEGORIES,
  TRACKING_METHODS,
  type CreateResolutionInput,
  type ResolutionCategory,
  type TrackingMethod,
} from '../types';
import { CATEGORY_ACCENTS } from '../utils';
import { StyledSelect } from './StyledSelect';

interface AddResolutionModalProps {
  isOpen: boolean;
  defaultYear: number;
  onClose: () => void;
  onCreate: (input: CreateResolutionInput) => void;
  isDark?: boolean;
}

export const AddResolutionModal: React.FC<AddResolutionModalProps> = ({
  isOpen,
  defaultYear,
  onClose,
  onCreate,
  isDark = false,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ResolutionCategory>('Personal Growth');
  const [trackingMethod, setTrackingMethod] = useState<TrackingMethod>('numeric');
  const [year, setYear] = useState<number>(defaultYear);

  // Numeric fields
  const [targetValue, setTargetValue] = useState('12');
  const [unit, setUnit] = useState('books');

  // Daily / Weekly fields
  const [targetPeriods, setTargetPeriods] = useState('52');
  const [frequencyLabel, setFrequencyLabel] = useState('4x / week');

  // Milestone fields
  const [milestoneInputs, setMilestoneInputs] = useState<string[]>(['', '']);

  useEffect(() => {
    if (isOpen) {
      setYear(defaultYear);
    }
  }, [isOpen, defaultYear]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleMethodChange = (method: TrackingMethod) => {
    setTrackingMethod(method);
    if (method === 'daily') {
      setTargetPeriods('30');
      setFrequencyLabel('Daily');
    } else if (method === 'weekly') {
      setTargetPeriods('52');
      setFrequencyLabel('Weekly');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onCreate({
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      trackingMethod,
      year,
      targetValue: trackingMethod === 'numeric' ? Math.max(1, Number(targetValue) || 1) : undefined,
      currentValue: trackingMethod === 'numeric' ? 0 : undefined,
      unit: trackingMethod === 'numeric' ? unit.trim() : undefined,
      targetPeriods:
        trackingMethod === 'daily' || trackingMethod === 'weekly'
          ? Math.max(1, Number(targetPeriods) || 1)
          : undefined,
      frequencyLabel:
        trackingMethod === 'daily' || trackingMethod === 'weekly'
          ? frequencyLabel.trim() || undefined
          : undefined,
      milestones:
        trackingMethod === 'milestone'
          ? milestoneInputs.map((m) => m.trim()).filter(Boolean)
          : [],
    });

    // Reset
    setTitle('');
    setDescription('');
    setMilestoneInputs(['', '']);
    onClose();
  };

  const inputClass = cn(
    'w-full h-10 px-3 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500',
    isDark
      ? 'bg-white/[0.04] border-white/[0.1] text-white placeholder:text-slate-500'
      : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400'
  );

  const labelClass = cn(
    'block text-xs font-semibold mb-1.5',
    isDark ? 'text-slate-300' : 'text-slate-700'
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-resolution-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border p-5 shadow-xl',
          isDark
            ? 'bg-[#0e0e1c] border-white/[0.1] text-white'
            : 'bg-white border-slate-200 text-slate-900'
        )}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-white/[0.08]">
          <div>
            <h2 id="add-resolution-title" className="text-base font-bold tracking-tight">
              New Resolution
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer',
              isDark ? 'text-slate-400 hover:bg-white/[0.08]' : 'text-slate-400 hover:bg-slate-100'
            )}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          {/* Title */}
          <div>
            <label htmlFor="res-title" className={labelClass}>
              Resolution title
            </label>
            <input
              id="res-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Build an emergency fund"
              className={inputClass}
            />
          </div>

          {/* Category & Year */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <span className={labelClass}>Category</span>
              <StyledSelect
                ariaLabel="Category"
                align="left"
                value={category}
                onChange={(val) => setCategory(val)}
                options={RESOLUTION_CATEGORIES.map((cat) => ({
                  value: cat,
                  label: cat,
                  dotClass: CATEGORY_ACCENTS[cat].dot,
                }))}
              />
            </div>
            <div>
              <label htmlFor="res-year" className={labelClass}>
                Year
              </label>
              <input
                id="res-year"
                type="number"
                min={2020}
                max={2035}
                value={year}
                onChange={(e) => setYear(Number(e.target.value) || defaultYear)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Tracking Method (Styled Select) */}
          <div>
            <span className={labelClass}>Tracking method</span>
            <StyledSelect
              ariaLabel="Tracking method"
              align="left"
              value={trackingMethod}
              onChange={(val) => handleMethodChange(val)}
              options={TRACKING_METHODS.map((m) => ({
                value: m.id,
                label: m.label,
              }))}
            />
          </div>

          {/* Method-specific configuration */}
          {trackingMethod === 'numeric' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="res-target" className={labelClass}>
                  Target amount / count
                </label>
                <input
                  id="res-target"
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="res-unit" className={labelClass}>
                  Unit (optional)
                </label>
                <input
                  id="res-unit"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="AED, books, km..."
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {(trackingMethod === 'daily' || trackingMethod === 'weekly') && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="res-periods" className={labelClass}>
                  Target {trackingMethod === 'daily' ? 'days' : 'weeks'}
                </label>
                <input
                  id="res-periods"
                  type="number"
                  min={1}
                  required
                  value={targetPeriods}
                  onChange={(e) => setTargetPeriods(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="res-freq" className={labelClass}>
                  Cadence label
                </label>
                <input
                  id="res-freq"
                  type="text"
                  value={frequencyLabel}
                  onChange={(e) => setFrequencyLabel(e.target.value)}
                  placeholder={trackingMethod === 'daily' ? 'Daily' : '4x / week'}
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {trackingMethod === 'milestone' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className={labelClass + ' mb-0'}>Milestones</span>
                <button
                  type="button"
                  onClick={() => setMilestoneInputs((prev) => [...prev, ''])}
                  className="text-xs font-semibold text-violet-600 hover:text-violet-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} />
                  Add step
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {milestoneInputs.map((val, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={val}
                      onChange={(e) =>
                        setMilestoneInputs((prev) =>
                          prev.map((item, i) => (i === idx ? e.target.value : item))
                        )
                      }
                      placeholder={`Milestone ${idx + 1}`}
                      className={inputClass}
                    />
                    {milestoneInputs.length > 1 && (
                      <button
                        type="button"
                        aria-label="Remove milestone"
                        onClick={() =>
                          setMilestoneInputs((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Optional Note */}
          <div>
            <label htmlFor="res-desc" className={labelClass}>
              Why it matters (optional)
            </label>
            <textarea
              id="res-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="A brief reminder of why you set this promise..."
              className={cn(inputClass, 'h-auto py-2 resize-none')}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={cn(
                'px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                isDark
                  ? 'bg-white/[0.06] hover:bg-white/[0.1] text-slate-200'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              )}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Create resolution
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
