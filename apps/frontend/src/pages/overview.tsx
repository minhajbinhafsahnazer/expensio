import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Cpu,
  Globe,
  Lock,
  Sparkles,
  WifiOff,
  Zap,
} from "lucide-react";

const PILLARS = [
  {
    index: "01",
    icon: Zap,
    title: "Instant Capture",
    summary: "Log expenses in under two seconds. Local-first storage means zero waiting, online or offline.",
  },
  {
    index: "02",
    icon: BarChart3,
    title: "Deterministic Analytics",
    summary: "Clear category breakdowns, period trends, and daily cash-flow tolerance computed with exact math.",
  },
  {
    index: "03",
    icon: Sparkles,
    title: "Grounded AI",
    summary: "Ask questions across your real transactions, budgets, and goals — strictly grounded in your ledger.",
  },
];

const FOUNDATION = [
  {
    icon: WifiOff,
    label: "Offline-First Sync",
    detail: "IndexedDB + background outbox",
  },
  {
    icon: Lock,
    label: "Zero-Trust Privacy",
    detail: "Encrypted sync · No ads · No resale",
  },
  {
    icon: Globe,
    label: "Multi-Currency",
    detail: "EUR, AED, USD & global workflows",
  },
  {
    icon: Cpu,
    label: "Deterministic Core",
    detail: "Auditable figures before AI",
  },
];

export default function OverviewPage() {
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-violet-600 selection:text-white relative overflow-x-hidden">
      {/* Subtle Ambient Light Wash */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-[18%] left-[8%] w-[520px] h-[520px] rounded-full bg-violet-200/40 blur-[140px]" />
        <div className="absolute top-[30%] -right-[10%] w-[460px] h-[460px] rounded-full bg-indigo-200/35 blur-[140px]" />
      </div>

      {/* Minimal Sticky Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/welcome" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200/90 flex items-center justify-center p-1.5 group-hover:border-violet-300 transition-colors">
              <img
                src="/wazn-logo.svg"
                alt="Wazn"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-slate-950 font-bold tracking-tight text-base">Wazn</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/welcome")}
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Welcome
            </button>
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-sm shadow-violet-600/20 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span>Get started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8">
        {/* Hero Section */}
        <section
          className={`pt-14 pb-16 sm:pt-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center transition-opacity duration-500 ${
            mounted ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200/90 shadow-2xs text-[11px] font-semibold text-violet-700 tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Financial Clarity, Engineered</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold text-slate-950 tracking-tight leading-[1.05]">
              Measure. Understand.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-indigo-600">
                Balance.
              </span>
            </h1>

            <p className="text-slate-600 text-base sm:text-lg max-w-xl leading-relaxed">
              Offline-first expense capture, deterministic cash-flow analytics, and grounded AI
              intelligence — designed for speed, precision, and privacy.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="px-6 py-3.5 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-lg shadow-violet-600/20 transition-all flex items-center gap-2 cursor-pointer group"
              >
                <span>Create free account</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => navigate("/login")}
                className="px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold border border-slate-200/90 shadow-2xs transition-colors cursor-pointer"
              >
                Sign in
              </button>
            </div>
          </div>

          {/* Minimal Product Proof Card */}
          <div className="lg:col-span-5">
            <div className="rounded-[22px] bg-white border border-slate-200/90 p-6 shadow-[0_14px_40px_rgba(15,23,42,0.06)] space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Monthly Cash Flow
                  </p>
                  <p className="text-2xl font-bold text-slate-950 tabular-nums mt-1">
                    EUR 3,420
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  On track
                </span>
              </div>

              {/* Minimal SVG Curve */}
              <div className="pt-1">
                <svg
                  viewBox="0 0 320 88"
                  className="w-full h-[84px] overflow-visible"
                  role="img"
                  aria-label="Cash flow trend"
                >
                  <defs>
                    <linearGradient id="overviewAreaLight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <line
                    x1="0"
                    y1="24"
                    x2="320"
                    y2="24"
                    stroke="rgba(148,163,184,0.22)"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="0"
                    y1="52"
                    x2="320"
                    y2="52"
                    stroke="rgba(148,163,184,0.22)"
                    strokeDasharray="3 3"
                  />
                  <path
                    d="M 8 56 C 56 54, 88 30, 136 34 C 184 38, 224 18, 268 20 C 292 21, 304 14, 312 12 L 312 78 L 8 78 Z"
                    fill="url(#overviewAreaLight)"
                  />
                  <path
                    d="M 8 56 C 56 54, 88 30, 136 34 C 184 38, 224 18, 268 20 C 292 21, 304 14, 312 12"
                    fill="none"
                    stroke="#7c3aed"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <circle cx="312" cy="12" r="4.5" fill="#7c3aed" stroke="#ffffff" strokeWidth="2" />
                </svg>
              </div>

              {/* Grounded Insight Strip */}
              <div className="rounded-xl bg-violet-50/70 border border-violet-200/70 p-3.5 flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-700 leading-relaxed">
                  <span className="font-semibold text-slate-950">Wazn AI:</span> Daily tolerance is
                  EUR 114/day. Discretionary spend is 14% below your 30-day baseline.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Product Visual Showcase */}
        <section className="pb-14 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 group relative rounded-[24px] overflow-hidden border border-slate-200/90 bg-white shadow-[0_12px_36px_rgba(15,23,42,0.06)]">
              <img
                src="/images/wazn-on-table.png"
                alt="Wazn mobile expense tracking on desk"
                className="w-full h-[280px] sm:h-[360px] object-cover object-center group-hover:scale-[1.015] transition-transform duration-500"
              />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                <span className="px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/80 text-[11px] font-semibold text-slate-900 shadow-sm">
                  Mobile Capture · Offline-First
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 group relative rounded-[24px] overflow-hidden border border-slate-200/90 bg-white shadow-[0_12px_36px_rgba(15,23,42,0.06)]">
              <img
                src="/images/wazn-editorial.jpg"
                alt="Wazn desktop analytics dashboard"
                className="w-full h-[280px] sm:h-[360px] object-cover object-center group-hover:scale-[1.015] transition-transform duration-500"
              />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                <span className="px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/80 text-[11px] font-semibold text-slate-900 shadow-sm">
                  Desktop Analytics · Deterministic Core
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Core Pillars */}
        <section id="capabilities" className="py-12 sm:py-16 border-t border-slate-200/80">
          <div className="mb-10 max-w-xl space-y-2">
            <p className="text-[11px] uppercase tracking-widest text-violet-600 font-semibold">
              Core Capabilities
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
              Built around the essentials.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.index}
                  className="rounded-[20px] bg-white border border-slate-200/90 p-6 space-y-4 shadow-2xs hover:border-violet-300 hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-200/70 flex items-center justify-center text-violet-600">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono text-slate-400">{item.index}</span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-slate-950 tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Architecture & Trust Strip */}
        <section id="architecture" className="py-12 sm:py-16 border-t border-slate-200/80">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FOUNDATION.map((spec) => {
              const Icon = spec.icon;
              return (
                <div
                  key={spec.label}
                  className="rounded-2xl bg-white border border-slate-200/80 p-5 flex items-start gap-3.5 shadow-2xs"
                >
                  <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-700 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-950">{spec.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{spec.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Minimal Closing CTA */}
        <section className="py-12 sm:py-20 border-t border-slate-200/80">
          <div className="rounded-[24px] bg-gradient-to-br from-white to-violet-50/70 border border-slate-200/90 p-8 sm:p-12 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex items-start gap-4 max-w-lg">
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-2 shrink-0 hidden sm:flex items-center justify-center">
                <img
                  src="/wazn-logo-512.png"
                  alt="Wazn"
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
                  Experience Wazn in 30 seconds.
                </h2>
                <p className="text-sm text-slate-600">
                  No credit card, no ads, and instant local-first workspace setup.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="px-6 py-3.5 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-md shadow-violet-600/20 transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>Create free account</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/welcome")}
                className="px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold border border-slate-200/90 transition-colors cursor-pointer"
              >
                Back to Welcome
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 border-t border-slate-200/80 bg-white/60 py-8">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800">Wazn</span>
            <span>·</span>
            <span>Offline-first financial intelligence</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/welcome" className="hover:text-slate-900 transition-colors">
              Welcome
            </Link>
            <Link to="/privacy" className="hover:text-slate-900 transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-slate-900 transition-colors">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
