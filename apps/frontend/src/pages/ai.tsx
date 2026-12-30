// ai page 
import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  SlidersHorizontal,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Wallet,
  ShieldCheck,
  X,
  Check,
  OctagonAlert,
  Home,
  Target,
  BarChart3,
} from "lucide-react";
import { PageContainer, PageHeader, Stack, BottomNav, cn } from "@wazn/ui";
import { PageUtilityActions } from "../components/layout/PageUtilityActions";
import { useAuth } from "../core/providers/AuthContext";
import { useDesktopTheme } from "../core/providers/ThemeContext";
import { useIntelligenceSummary } from "../core/api/intelligence";
import { useAnalytics } from "../core/api/analytics";
import { useSetBudget } from "../core/api/budgets";
import { CumulativeSpendChart, type SpendChartRange } from "../components/CumulativeSpendChart";
import { CURRENCIES } from "../constants/currencies";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatAmount(amount: number, symbol: string): string {
  return `${symbol} ${Math.abs(Math.round(amount)).toLocaleString()}`;
}

// ─── Spend Limit Configuration Modal ──────────────────────────────────────────

interface LimitModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLimit: number;
  income: number;
  hasIncome: boolean;
  userCurrencySymbol: string;
  daysRemaining: number;
  monthKey: string;
  onSaved: () => void;
}

function SpendLimitModal({
  isOpen,
  onClose,
  currentLimit,
  income,
  hasIncome,
  userCurrencySymbol,
  daysRemaining,
  monthKey,
  onSaved,
}: LimitModalProps) {
  const [selectedPreset, setSelectedPreset] = useState<number | "custom">(
    currentLimit > 0 ? "custom" : 17
  );
  const [customValue, setCustomValue] = useState(
    currentLimit > 0 ? String(Math.round(currentLimit)) : ""
  );

  const { mutate: setBudget, isPending } = useSetBudget();

  useEffect(() => {
    if (isOpen) {
      if (currentLimit > 0) {
        setCustomValue(String(Math.round(currentLimit)));
        // Check if current limit matches 15%, 17%, or 20% of income
        if (hasIncome && income > 0) {
          const p15 = Math.round(income * 0.15);
          const p17 = Math.round(income * 0.17);
          const p20 = Math.round(income * 0.2);
          if (Math.abs(currentLimit - p15) < 2) setSelectedPreset(15);
          else if (Math.abs(currentLimit - p17) < 2) setSelectedPreset(17);
          else if (Math.abs(currentLimit - p20) < 2) setSelectedPreset(20);
          else setSelectedPreset("custom");
        } else {
          setSelectedPreset("custom");
        }
      } else if (hasIncome && income > 0) {
        setSelectedPreset(17);
        setCustomValue(String(Math.round(income * 0.17)));
      }
    }
  }, [isOpen, currentLimit, income, hasIncome]);

  if (!isOpen) return null;

  const handleSelectPreset = (pct: number) => {
    setSelectedPreset(pct);
    if (income > 0) {
      const computed = Math.round(income * (pct / 100));
      setCustomValue(String(computed));
    }
  };

  const handleSave = () => {
    const val = parseFloat(customValue);
    if (isNaN(val) || val <= 0) return;
    setBudget(
      { monthKey, amount: val },
      {
        onSuccess: () => {
          onSaved();
          onClose();
        },
      }
    );
  };

  const numericTarget = parseFloat(customValue) || 0;
  const projectedDaily =
    daysRemaining > 0 && numericTarget > 0
      ? Math.round(numericTarget / daysRemaining)
      : 0;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-slate-900 tracking-tight">
              Configure Monthly Spend Limit
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Rule-based spending ceiling for daily tolerance tracking
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5">
          {/* Income Stance Notice */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600 shrink-0 mt-0.5">
              <Wallet size={14} />
            </div>
            <div className="text-xs">
              <span className="font-semibold text-slate-800 block">
                {hasIncome && income > 0
                  ? `Recorded Monthly Income: ${formatAmount(income, userCurrencySymbol)}`
                  : "No recorded income for this cycle"}
              </span>
              <span className="text-slate-500 mt-0.5 block">
                {hasIncome && income > 0
                  ? "Standard rule defaults spend limits to 15%–20% of income."
                  : "You can set any custom fixed ceiling to govern your daily allowance."}
              </span>
            </div>
          </div>

          {/* Preset Buttons (if income > 0) */}
          {hasIncome && income > 0 && (
            <div>
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider block mb-2">
                Standard Limit Presets
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { pct: 15, label: "15%", tag: "Disciplined" },
                  { pct: 17, label: "17%", tag: "Balanced (Rec.)" },
                  { pct: 20, label: "20%", tag: "Flexible" },
                ].map((item) => {
                  const amt = Math.round(income * (item.pct / 100));
                  const isSelected = selectedPreset === item.pct;
                  return (
                    <button
                      key={item.pct}
                      type="button"
                      onClick={() => handleSelectPreset(item.pct)}
                      className={cn(
                        "p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between",
                        isSelected
                          ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                          : "border-slate-200 bg-white hover:bg-slate-50 text-slate-800"
                      )}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-semibold">{item.label}</span>
                        {isSelected && <Check size={12} className="text-white" />}
                      </div>
                      <div className="mt-1">
                        <div
                          className={cn(
                            "text-xs font-medium tabular-nums",
                            isSelected ? "text-slate-200" : "text-slate-900"
                          )}
                        >
                          {formatAmount(amt, userCurrencySymbol)}
                        </div>
                        <div
                          className={cn(
                            "text-[10px]",
                            isSelected ? "text-slate-300" : "text-slate-400"
                          )}
                        >
                          {item.tag}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Amount Input */}
          <div>
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider block mb-1.5">
              Monthly Ceiling Amount
            </label>
            <div className="flex items-center rounded-xl bg-slate-50 border border-slate-200 focus-within:border-slate-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-slate-100 transition-all overflow-hidden">
              <span className="pl-3.5 pr-1.5 text-sm text-slate-400 font-medium select-none shrink-0">
                {userCurrencySymbol}
              </span>
              <input
                type="number"
                min="1"
                step="any"
                value={customValue}
                onChange={(e) => {
                  setCustomValue(e.target.value);
                  setSelectedPreset("custom");
                }}
                placeholder="e.g. 5000"
                className="w-full py-2.5 pr-4 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          {/* Projected Daily Allowance Preview */}
          {numericTarget > 0 && daysRemaining > 0 && (
            <div className="p-3 rounded-xl bg-violet-50/70 border border-violet-100 flex items-center justify-between text-xs">
              <span className="text-violet-900 font-medium">
                Projected Daily Allowance:
              </span>
              <span className="font-semibold text-violet-950 tabular-nums">
                {formatAmount(projectedDaily, userCurrencySymbol)} / day
                <span className="text-violet-700 font-normal text-[11px] ml-1">
                  ({daysRemaining} days left)
                </span>
              </span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-slate-50/70 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending || !numericTarget || numericTarget <= 0}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            {isPending ? "Applying Target…" : "Save Spend Target"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AiPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme } = useDesktopTheme();
  const isDark = theme === "dark";
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);
  const [chartRange, setChartRange] = useState<SpendChartRange>("current_month");

  const userCurrency = user?.currency || "AED";
  const userCurrencySymbol =
    CURRENCIES.find((c) => c.code === userCurrency)?.symbol || userCurrency;

  const now = useMemo(() => new Date(), []);

  const monthKey = useMemo(() => {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  }, [now]);

  const monthLabel = useMemo(
    () =>
      now.toLocaleString("en-US", { month: "long", year: "numeric" }),
    [now]
  );

  // ── Real data ───────────────────────────────────────────────────────────────
  const {
    data: intel,
    isLoading: intelLoading,
    refetch: refetchIntel,
  } = useIntelligenceSummary(monthKey);

  const { rangeStart, rangeEnd, chartFrom, chartTo } = useMemo(() => {
    const year = now.getFullYear();
    const month = now.getMonth();
    let start: Date;
    let end: Date;

    if (chartRange === "last_3_months") {
      start = new Date(year, month - 2, 1, 0, 0, 0, 0);
      const lastDay = new Date(year, month + 1, 0).getDate();
      end = new Date(year, month, lastDay, 23, 59, 59, 999);
    } else if (chartRange === "current_year") {
      start = new Date(year, 0, 1, 0, 0, 0, 0);
      end = new Date(year, 11, 31, 23, 59, 59, 999);
    } else {
      start = new Date(year, month, 1, 0, 0, 0, 0);
      const lastDay = new Date(year, month + 1, 0).getDate();
      end = new Date(year, month, lastDay, 23, 59, 59, 999);
    }

    return {
      rangeStart: start,
      rangeEnd: end,
      chartFrom: start.toISOString(),
      chartTo: end.toISOString(),
    };
  }, [now, chartRange]);

  const { data: monthAnalytics, isLoading: analyticsLoading } = useAnalytics(
    chartFrom,
    chartTo
  );

  // ── Derived tolerance & signal values ───────────────────────────────────────
  const tolerance = intel?.tolerance;
  const topCategories = intel?.topCategories ?? [];
  const goals = intel?.goals ?? [];
  const debt = intel?.debt;
  const income = intel?.income ?? 0;
  const hasIncome = intel?.hasIncome ?? false;

  const limitUsedPct = tolerance?.limitUsedPct ?? 0;
  const paceStatus = tolerance?.paceStatus ?? "within_limit";
  const monthlyLimit = tolerance?.monthlyLimit ?? 0;
  const dailyAllowance = tolerance?.dailyAllowance ?? 0;
  const dailyAvgActual = tolerance?.dailyAvgActual ?? 0;
  const daysRemaining = tolerance?.daysRemaining ?? 0;
  const daysInMonth = tolerance?.daysInMonth ?? 30;
  const spent = tolerance?.spent ?? 0;
  const remainingBudget = tolerance?.remaining ?? 0;
  const limitSource = tolerance?.limitSource ?? "no_income";

  // Today's spend tolerance fields
  const todaySpent = tolerance?.todaySpent ?? 0;
  const todayLimitReached = tolerance?.todayLimitReached ?? false;
  const todayNearLimit = tolerance?.todayNearLimit ?? false;
  const todayRemainingAllowance = tolerance?.todayRemainingAllowance ?? 0;
  const todayUsedPct = tolerance?.todayUsedPct ?? 0;
  const todayExcess = tolerance?.todayExcess ?? 0;

  // Show nudge only when there's a real daily allowance set
  const showTodayNudge = !intelLoading && dailyAllowance > 0 && (todayLimitReached || todayNearLimit);

  const daysElapsed = Math.max(1, daysInMonth - daysRemaining);
  const monthProgressPct = Math.min(100, Math.round((daysElapsed / daysInMonth) * 100));

  const topCategory = topCategories[0] ?? null;
  const topGoal = goals[0] ?? null;

  // Financial health
  const netCashFlow = useMemo(() => {
    if (!intel) return null;
    return intel.income - intel.tolerance.spent;
  }, [intel]);

  const isPositiveCashFlow = (netCashFlow ?? 0) >= 0;

  const savingsRate = useMemo(() => {
    if (!hasIncome || income <= 0) return null;
    const rate = Math.max(0, Math.round(((income - spent) / income) * 100));
    return `${rate}%`;
  }, [income, spent, hasIncome]);

  const upcomingCommitments = useMemo(() => {
    if (!debt || debt.unsettledBorrowed === 0) return null;
    return formatAmount(debt.unsettledBorrowed, userCurrencySymbol);
  }, [debt, userCurrencySymbol]);

  // Status badge config
  const paceBadgeConfig: Record<
    "within_limit" | "approaching_limit" | "over_limit",
    { label: string; dotClass: string; badgeClass: string; icon: typeof CheckCircle2 }
  > = {
    within_limit: {
      label: "Pace On Track",
      dotClass: "bg-emerald-500",
      badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
      icon: CheckCircle2,
    },
    approaching_limit: {
      label: "Approaching Ceiling",
      dotClass: "bg-amber-500",
      badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
      icon: AlertTriangle,
    },
    over_limit: {
      label: "Ceiling Exceeded",
      dotClass: "bg-rose-500",
      badgeClass: "bg-rose-50 text-rose-800 border-rose-200/80",
      icon: AlertCircle,
    },
  };
  const activePaceBadge = paceBadgeConfig[paceStatus];

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <PageContainer>
        <Stack gap={6}>

          {/* Mobile Back Header */}
          <div className="md:hidden flex items-center justify-between pb-3 border-b border-slate-200/60">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ChevronLeft size={16} />
              <span>Dashboard</span>
            </Link>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-900" />
              <span className="text-xs font-semibold text-slate-900 tracking-tight">Wazn Intelligence</span>
            </div>
          </div>

          {/* Page Executive Header */}
          <PageHeader
            eyebrow={
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                  Rule-based Engine
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs font-medium text-slate-500">
                  {monthLabel} Cycle
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-500">
                  {daysRemaining} days remaining
                </span>
              </div>
            }
            title="Financial Intelligence"
            subtitle="Deterministic daily tolerance, cash flow balance, and outflow surveillance."
            actions={
              <>
                <div
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border shadow-2xs",
                    activePaceBadge.badgeClass
                  )}
                >
                  <span className={cn("w-2 h-2 rounded-full", activePaceBadge.dotClass)} />
                  <span>{activePaceBadge.label}</span>
                </div>

                {/* Adjust Limit Action */}
                <button
                  type="button"
                  onClick={() => setIsLimitModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors shadow-2xs cursor-pointer"
                >
                  <SlidersHorizontal size={13} className="text-slate-500" />
                  <span>Adjust Limit</span>
                </button>

                <PageUtilityActions />
              </>
            }
          />

          {/* ── TODAY'S DAILY LIMIT NUDGE ─────────────────────────────────── */}
          {showTodayNudge && (
            <div
              className={cn(
                "relative overflow-hidden flex items-start gap-4 px-5 py-4 rounded-2xl border shadow-xs",
                todayLimitReached
                  ? isDark
                    ? "bg-gradient-to-r from-[#280b1c] via-[#1c0c24] to-[#130c22] border-rose-500/25 shadow-[0_8px_30px_-8px_rgba(225,29,72,0.28)]"
                    : "bg-gradient-to-r from-rose-50 via-fuchsia-50/70 to-purple-50/80 border-rose-200/80"
                  : isDark
                    ? "bg-gradient-to-r from-[#211508] via-[#1a1118] to-[#130e1f] border-amber-500/25"
                    : "bg-amber-50 border-amber-200/80"
              )}
              role="alert"
            >
              {/* Ambient reddish-purple glow orbs */}
              {todayLimitReached && (
                <>
                  <div
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute -top-12 -left-10 w-52 h-52 rounded-full blur-3xl",
                      isDark ? "bg-rose-600/25" : "bg-rose-400/20"
                    )}
                  />
                  <div
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute -bottom-14 right-8 w-56 h-56 rounded-full blur-3xl",
                      isDark ? "bg-purple-600/25" : "bg-purple-400/20"
                    )}
                  />
                </>
              )}

              {/* Icon */}
              <div
                className={cn(
                  "relative z-10 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border",
                  todayLimitReached
                    ? isDark
                      ? "bg-rose-500/15 text-rose-300 border-rose-400/25"
                      : "bg-rose-100/90 text-rose-600 border-rose-200/70"
                    : isDark
                      ? "bg-amber-500/15 text-amber-300 border-amber-400/25"
                      : "bg-amber-100 text-amber-600 border-amber-200/70"
                )}
              >
                {todayLimitReached ? (
                  <OctagonAlert size={18} strokeWidth={2} />
                ) : (
                  <AlertTriangle size={18} strokeWidth={2} />
                )}
              </div>

              {/* Content */}
              <div className="relative z-10 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span
                    className={cn(
                      "text-sm font-semibold tracking-tight",
                      todayLimitReached
                        ? isDark ? "text-rose-50" : "text-rose-950"
                        : isDark ? "text-amber-50" : "text-amber-900"
                    )}
                  >
                    {todayLimitReached
                      ? "Today's Spend Allowance Reached"
                      : "Approaching Today's Daily Limit"}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] font-bold px-2 py-0.5 rounded-full border tabular-nums",
                      todayLimitReached
                        ? isDark
                          ? "bg-rose-500/20 text-rose-200 border-rose-400/30"
                          : "bg-rose-100/90 text-rose-700 border-rose-200"
                        : isDark
                          ? "bg-amber-500/20 text-amber-200 border-amber-400/30"
                          : "bg-amber-100 text-amber-700 border-amber-200"
                    )}
                  >
                    {Math.round(todayUsedPct)}% used today
                  </span>
                </div>

                <p
                  className={cn(
                    "text-xs leading-relaxed",
                    todayLimitReached
                      ? isDark ? "text-rose-100/80" : "text-rose-900/80"
                      : isDark ? "text-amber-100/80" : "text-amber-800"
                  )}
                >
                  {todayLimitReached ? (
                    <>
                      You've spent{" "}
                      <span className={cn("font-semibold tabular-nums", isDark && "text-white")}>
                        {formatAmount(todaySpent, userCurrencySymbol)}
                      </span>{" "}
                      today, exceeding your daily allowance of{" "}
                      <span className={cn("font-semibold tabular-nums", isDark && "text-white")}>
                        {formatAmount(dailyAllowance, userCurrencySymbol)}
                      </span>{" "}
                      by{" "}
                      <span className={cn("font-semibold tabular-nums", isDark ? "text-rose-200" : "text-rose-700")}>
                        {formatAmount(todayExcess, userCurrencySymbol)}
                      </span>
                      . Any further spending today increases your overage.
                    </>
                  ) : (
                    <>
                      You've spent{" "}
                      <span className={cn("font-semibold tabular-nums", isDark && "text-white")}>
                        {formatAmount(todaySpent, userCurrencySymbol)}
                      </span>{" "}
                      today.{" "}
                      <span className={cn("font-semibold tabular-nums", isDark && "text-white")}>
                        {formatAmount(todayRemainingAllowance, userCurrencySymbol)}
                      </span>{" "}
                      remains within today's daily allowance of{" "}
                      <span className={cn("font-semibold tabular-nums", isDark && "text-white")}>
                        {formatAmount(dailyAllowance, userCurrencySymbol)}
                      </span>
                      .
                    </>
                  )}
                </p>

                {/* Mini progress strip */}
                <div className="mt-2.5">
                  <div
                    className={cn(
                      "h-1.5 rounded-full overflow-hidden",
                      todayLimitReached
                        ? isDark ? "bg-white/10" : "bg-rose-200/80"
                        : isDark ? "bg-white/10" : "bg-amber-200"
                    )}
                  >
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        todayLimitReached
                          ? "bg-gradient-to-r from-rose-500 via-fuchsia-500 to-purple-500"
                          : "bg-amber-500"
                      )}
                      style={{ width: `${Math.min(100, todayUsedPct)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Analytics link */}
              <div className="relative z-10 shrink-0">
                <Link
                  to="/analytics"
                  className={cn(
                    "inline-block text-[11px] font-semibold px-2.5 py-1 rounded-lg border cursor-pointer transition-colors whitespace-nowrap",
                    todayLimitReached
                      ? isDark
                        ? "bg-white/10 border-white/15 text-rose-100 hover:bg-white/15"
                        : "bg-white/70 border-rose-200 text-rose-700 hover:bg-white"
                      : isDark
                        ? "bg-white/10 border-white/15 text-amber-100 hover:bg-white/15"
                        : "bg-amber-100 border-amber-200 text-amber-700 hover:bg-amber-200"
                  )}
                >
                  View analytics
                </Link>
              </div>
            </div>
          )}

          {/* ── SECTION 1: Executive Tolerance & Vitals Stance ── */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">

              {/* Left: Daily Tolerance & Spend Velocity (7 cols) */}
              <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Daily Spend Tolerance
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      Day {daysElapsed} of {daysInMonth} ({monthProgressPct}% elapsed)
                    </span>
                  </div>

                  {/* Primary Allowance Readout */}
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
                      {intelLoading
                        ? "—"
                        : dailyAllowance > 0
                        ? formatAmount(dailyAllowance, userCurrencySymbol)
                        : "No limit set"}
                    </span>
                    <span className="text-sm font-medium text-slate-500">
                      {dailyAllowance > 0 ? "/ day remaining allowance" : ""}
                    </span>
                  </div>

                  {/* Actual Pace vs Allowance Comparison */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-700">
                      <span className="text-slate-400">Actual pace:</span>
                      <span className="font-semibold tabular-nums">
                        {intelLoading
                          ? "—"
                          : `${formatAmount(dailyAvgActual, userCurrencySymbol)} / day`}
                      </span>
                    </div>

                    {dailyAllowance > 0 && (
                      <div
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border",
                          dailyAvgActual <= dailyAllowance
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                            : "bg-amber-50 text-amber-700 border-amber-200/70"
                        )}
                      >
                        {dailyAvgActual <= dailyAllowance ? (
                          <>
                            <TrendingDown size={13} />
                            <span>
                              Under pace by{" "}
                              {formatAmount(
                                dailyAllowance - dailyAvgActual,
                                userCurrencySymbol
                              )}
                              /day
                            </span>
                          </>
                        ) : (
                          <>
                            <TrendingUp size={13} />
                            <span>
                              Over pace by{" "}
                              {formatAmount(
                                dailyAvgActual - dailyAllowance,
                                userCurrencySymbol
                              )}
                              /day
                            </span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Cumulative Spend vs Allowed Line Chart */}
                <CumulativeSpendChart
                  dailyData={monthAnalytics?.dailyData}
                  range={chartRange}
                  onRangeChange={setChartRange}
                  rangeStart={rangeStart}
                  rangeEnd={rangeEnd}
                  periodBudget={
                    chartRange === "last_3_months"
                      ? monthlyLimit * 3
                      : chartRange === "current_year"
                      ? monthlyLimit * 12
                      : monthlyLimit
                  }
                  currencySymbol={userCurrencySymbol}
                  isDark={isDark}
                  isLoading={analyticsLoading || intelLoading}
                />

                {/* Calibrated Spending Runway Bar */}
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-slate-500 font-medium">
                      Cycle Spending Runway
                    </span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {formatAmount(spent, userCurrencySymbol)}
                      {monthlyLimit > 0 && (
                        <span className="text-slate-400 font-normal">
                          {" "}
                          / {formatAmount(monthlyLimit, userCurrencySymbol)} (
                          {Math.round(limitUsedPct)}%)
                        </span>
                      )}
                    </span>
                  </div>

                  {/* Progress track */}
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden relative">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        paceStatus === "over_limit"
                          ? "bg-rose-500"
                          : paceStatus === "approaching_limit"
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      )}
                      style={{ width: `${Math.min(100, limitUsedPct)}%` }}
                    />
                  </div>

                  {/* Footnote details */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between text-xs text-slate-500">
                    <span>
                      {monthlyLimit > 0
                        ? `${formatAmount(remainingBudget, userCurrencySymbol)} remaining runway`
                        : "Spend limit inactive"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span>
                        {limitSource === "user"
                          ? "Custom ceiling"
                          : limitSource === "no_income"
                          ? "No income baseline"
                          : "17% income rule"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsLimitModalOpen(true)}
                        className="text-slate-900 font-medium underline underline-offset-2 hover:text-slate-600 cursor-pointer"
                      >
                        Adjust
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Key Diagnostic Vitals (5 cols) */}
              <div className="lg:col-span-5 p-6 sm:p-7 bg-slate-50/50 flex flex-col justify-between gap-4">
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-4">
                    Core Financial Diagnostics
                  </span>

                  <div className="space-y-4">
                    {/* Diagnostic 1: Cash Flow */}
                    <div
                      className={cn(
                        "p-3.5 rounded-xl shadow-2xs",
                        isPositiveCashFlow
                          ? "bg-emerald-50 border border-emerald-200/80"
                          : "bg-rose-50 border border-rose-200/80"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            "text-xs font-medium",
                            isPositiveCashFlow ? "text-emerald-700" : "text-rose-600"
                          )}
                        >
                          Net Cash Flow
                        </span>
                        <span
                          className={cn(
                            "text-xs font-semibold px-2 py-0.5 rounded-md",
                            isPositiveCashFlow
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          )}
                        >
                          {isPositiveCashFlow ? "Surplus" : "Deficit"}
                        </span>
                      </div>
                      <div
                        className={cn(
                          "text-xl font-bold tracking-tight mt-1 tabular-nums",
                          isPositiveCashFlow ? "text-emerald-800" : "text-rose-600"
                        )}
                      >
                        {intelLoading
                          ? "�"
                          : netCashFlow !== null
                          ? `${netCashFlow >= 0 ? "+" : ""}${formatAmount(netCashFlow, userCurrencySymbol)}`
                          : "�"}
                      </div>
                      <div
                        className={cn(
                          "text-[11px] mt-0.5",
                          isPositiveCashFlow ? "text-emerald-500" : "text-rose-400"
                        )}
                      >
                        Inflows: {formatAmount(income, userCurrencySymbol)} • Outflows:{" "}
                        {formatAmount(spent, userCurrencySymbol)}
                      </div>
                    </div>

                    {/* Diagnostic 2: Savings Rate */}
                    <div className="p-3.5 rounded-xl bg-white border border-slate-200/70 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          Savings Retention Rate
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          Post-outflow
                        </span>
                      </div>
                      <div className="text-xl font-bold tracking-tight text-slate-900 mt-1 tabular-nums">
                        {intelLoading ? "—" : savingsRate ?? "No income recorded"}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {savingsRate
                          ? "Proportion of active month income retained"
                          : "Log monthly income to unlock retention rate"}
                      </div>
                    </div>

                    {/* Diagnostic 3: Liabilities */}
                    <div className="p-3.5 rounded-xl bg-white border border-slate-200/70 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          Unsettled Commitments
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          {debt?.count ?? 0} active
                        </span>
                      </div>
                      <div className="text-xl font-bold tracking-tight text-slate-900 mt-1 tabular-nums">
                        {intelLoading ? "—" : upcomingCommitments ?? "Zero liabilities"}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Borrowed obligations requiring settlement
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck size={13} className="text-slate-500" />
                  <span>Calculated deterministically from local records.</span>
                </div>
              </div>

            </div>
          </div>

          {/* ── SECTION 2: Structural Signals & Drivers Grid ── */}
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Portfolio Drivers & Signals
              </h2>
              <span className="text-xs text-slate-400">
                Rule-evaluated drivers
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

              {/* Signal 1: Leading Category */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Primary Outflow Driver
                    </span>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[11px] font-semibold border",
                        !topCategory
                          ? "bg-slate-50 text-slate-500 border-slate-100"
                          : topCategory.signal === "rising"
                          ? "bg-amber-50 text-amber-700 border-amber-200/60"
                          : topCategory.signal === "falling"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200/60"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      )}
                    >
                      {!topCategory
                        ? "None"
                        : topCategory.signal === "rising"
                        ? "Velocity Rising"
                        : topCategory.signal === "falling"
                        ? "Velocity Falling"
                        : "Velocity Stable"}
                    </span>
                  </div>

                  <div className="text-xl font-bold tracking-tight text-slate-900 mt-1">
                    {intelLoading ? "—" : topCategory ? topCategory.name : "No expenses"}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {topCategory
                      ? `${formatAmount(topCategory.amount, userCurrencySymbol)} spent (${Math.round(topCategory.percentage)}% of total)`
                      : "No category concentration logged"}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Monthly delta:</span>
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {topCategory?.changeVsPrevMonthPct !== null &&
                    topCategory?.changeVsPrevMonthPct !== undefined
                      ? `${topCategory.changeVsPrevMonthPct >= 0 ? "+" : ""}${topCategory.changeVsPrevMonthPct.toFixed(0)}% vs last month`
                      : "No baseline"}
                  </span>
                </div>
              </div>

              {/* Signal 2: Milestone & Goal Pace */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Portfolio Milestone
                    </span>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[11px] font-semibold border",
                        !topGoal
                          ? "bg-slate-50 text-slate-500 border-slate-100"
                          : topGoal.onTrack
                          ? isDark
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/25"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200/60"
                          : isDark
                            ? "bg-amber-500/15 text-amber-300 border-amber-400/25"
                            : "bg-amber-50 text-amber-700 border-amber-200/60"
                      )}
                    >
                      {!topGoal
                        ? "No Goals"
                        : topGoal.onTrack
                        ? "On Track"
                        : "Behind Pace"}
                    </span>
                  </div>

                  <div className="text-xl font-bold tracking-tight text-slate-900 mt-1">
                    {intelLoading ? "—" : topGoal ? topGoal.title : "No active goals"}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {topGoal
                      ? `${topGoal.progressPercentage.toFixed(0)}% of target funded`
                      : "Create goals in Portfolio to track milestones"}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Target runway:</span>
                  <span className="font-semibold text-slate-800">
                    {topGoal?.daysUntilTarget !== null && topGoal?.daysUntilTarget !== undefined
                      ? topGoal.daysUntilTarget > 0
                        ? `${topGoal.daysUntilTarget} days left`
                        : "Target date reached"
                      : "Open target"}
                  </span>
                </div>
              </div>

              {/* Signal 3: Counterparty Position */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Obligations Balance
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold border bg-slate-50 text-slate-700 border-slate-200">
                      {debt?.count ?? 0} Records
                    </span>
                  </div>

                  <div className="text-xl font-bold tracking-tight text-slate-900 mt-1 tabular-nums">
                    {intelLoading
                      ? "—"
                      : debt && debt.unsettledBorrowed > 0
                      ? formatAmount(debt.unsettledBorrowed, userCurrencySymbol)
                      : "Zero Debt"}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {debt && debt.unsettledLent > 0
                      ? `Lent out: ${formatAmount(debt.unsettledLent, userCurrencySymbol)} receivable`
                      : "No active lending entries"}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Net exposure:</span>
                  <span className="font-semibold text-slate-800">
                    {!debt || debt.count === 0
                      ? "Balanced"
                      : debt.unsettledBorrowed >= debt.unsettledLent
                      ? "Net Payable"
                      : "Net Receivable"}
                  </span>
                </div>
              </div>

            </div>
          </div>

        </Stack>
      </PageContainer>

      {/* Spend Limit Modal */}
      <SpendLimitModal
        isOpen={isLimitModalOpen}
        onClose={() => setIsLimitModalOpen(false)}
        currentLimit={monthlyLimit}
        income={income}
        hasIncome={hasIncome}
        userCurrencySymbol={userCurrencySymbol}
        daysRemaining={daysRemaining}
        monthKey={monthKey}
        onSaved={() => refetchIntel()}
      />

      {/* Mobile Floating Dock Navigation */}
      <BottomNav
        className="md:hidden"
        activeTab="ai"
        variant="hero"
        items={[
          {
            id: "portfolio",
            label: "Portfolio",
            icon: <Target className="w-4 h-4 text-slate-300 stroke-[1.75]" />,
          },
          {
            id: "home",
            label: "Go Home",
            icon: <Home className="w-5 h-5 stroke-[2.5] text-slate-950" />,
          },
          {
            id: "analytics",
            label: "Analytics",
            icon: <BarChart3 className="w-4 h-4 text-slate-300 stroke-[1.75]" />,
          },
        ]}
        onTabChange={(tabId: string) => {
          if (tabId === "home") navigate("/");
          else if (tabId === "portfolio") navigate("/portfolio");
          else if (tabId === "analytics") navigate("/analytics");
        }}
      />
    </>
  );
}
