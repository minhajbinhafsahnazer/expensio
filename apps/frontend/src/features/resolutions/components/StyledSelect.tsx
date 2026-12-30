import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@wazn/ui';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  dotClass?: string;
}

interface StyledSelectProps<T extends string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
  align?: 'left' | 'right';
}

export function StyledSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  className,
  align = 'right',
}: StyledSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={cn(
          'w-full h-9 px-3 rounded-xl border bg-white border-slate-200/80 text-slate-800 shadow-2xs',
          'flex items-center justify-between gap-2 text-xs font-medium transition-colors cursor-pointer',
          'hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500'
        )}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selectedOption?.dotClass && (
            <span className={cn('w-2 h-2 rounded-full shrink-0', selectedOption.dotClass)} />
          )}
          <span className="truncate">{selectedOption?.label}</span>
        </span>
        <ChevronDown
          size={14}
          className={cn(
            'shrink-0 text-slate-400 transition-transform duration-150',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            'absolute z-50 mt-1.5 min-w-[190px] w-full rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-xl',
            'max-h-64 overflow-y-auto',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  'w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer',
                  isSelected
                    ? 'bg-violet-50 text-violet-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                )}
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  {opt.dotClass && (
                    <span className={cn('w-2 h-2 rounded-full shrink-0', opt.dotClass)} />
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <Check size={13} className="text-violet-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
