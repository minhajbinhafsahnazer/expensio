import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Sparkles, TrendingDown } from "lucide-react";

interface SpendPoint {
  label: string;
  amount: number;
  x: number;
  y: number;
}

const SPEND_POINTS: SpendPoint[] = [
  { label: "W1", amount: 1180, x: 16, y: 24 },
  { label: "W2", amount: 940, x: 112, y: 42 },
  { label: "W3", amount: 1290, x: 208, y: 14 },
  { label: "W4", amount: 870, x: 304, y: 48 },
];

const LINE_PATH =
  "M 16 24 C 48 24, 80 42, 112 42 C 144 42, 176 14, 208 14 C 240 14, 272 48, 304 48";
const AREA_PATH = `${LINE_PATH} L 304 68 L 16 68 Z`;

export default function WelcomePage() {
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activePoint = hoveredIdx !== null ? SPEND_POINTS[hoveredIdx] : null;

  return (
    <div className="h-[100dvh] w-full bg-[#080811] flex flex-col md:flex-row selection:bg-violet-900 selection:text-white font-sans overflow-hidden">
      {/* Left Side — Brand, Single Tagline & Compact Product Preview */}
      <div className="hidden md:flex md:w-[54%] h-full relative flex-col justify-between p-8 lg:p-10 xl:p-12 overflow-hidden">
        {/* Ambient Gradient Glow */}
        <div className="absolute inset-0 opacity-55 pointer-events-none">
          <div
            className="absolute -top-[20%] -left-[10%] w-[70%] h-[70%] bg-indigo-900/40 rounded-full mix-blend-screen filter blur-[120px]"
          />
          <div
            className="absolute top-[40%] right-0 w-[60%] h-[60%] bg-[#7C3AED]/30 rounded-full mix-blend-screen filter blur-[140px]"
          />
        </div>

        {/* Logo in Rounded Square */}
        <div
          className={`relative z-10 flex items-center gap-3 transition-opacity duration-500 ${
            mounted ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center p-2">
            <img
              src="/wazn-logo-white.svg"
              alt="Wazn"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="text-white font-bold tracking-tight text-lg">Wazn</span>
        </div>

        {/* Headline + Compact Spend Card */}
        <div
          className={`relative z-10 flex flex-col gap-5 my-auto max-w-lg transition-opacity duration-500 delay-100 ${mounted ? "opacity-100" : "opacity-0"
            }`}
        >
          <div className="space-y-3">
            <h1 className="text-3xl lg:text-[42px] xl:text-[48px] font-extrabold text-white leading-[1.08] tracking-tight">
              Measure. <br />
              Understand. <br />
              <span className="text-violet-400">Balance.</span>
            </h1>
            <p className="text-slate-400 text-sm lg:text-base max-w-md leading-relaxed">
              Fast expense capture, clear AED analytics, and a grounded AI assistant.
            </p>
          </div>

          {/* Compact Product Proof Card */}
          <div className="bg-[#0e0e1c]/90 backdrop-blur-xl border border-white/[0.08] rounded-[18px] p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  December Spend
                </p>
                <p className="text-xl lg:text-2xl font-bold text-white tabular-nums mt-0.5">
                  AED 4,280
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <TrendingDown className="w-3.5 h-3.5" />
                18% vs Nov
              </span>
            </div>

            {/* Smooth SVG Area / Line Chart */}
            <div className="relative pt-1">
              {activePoint && (
                <div
                  className="absolute -top-2 z-20 -translate-x-1/2 px-2 py-1 rounded-lg bg-[#16162a] border border-white/[0.12] text-[11px] font-medium text-white tabular-nums shadow-lg pointer-events-none whitespace-nowrap"
                  style={{ left: `${(activePoint.x / 320) * 100}%` }}
                >
                  {activePoint.label}: AED {activePoint.amount.toLocaleString()}
                </div>
              )}

              <svg
                viewBox="0 0 320 84"
                className="w-full h-[76px] overflow-visible"
                role="img"
                aria-label="December weekly spend trend"
              >
                <defs>
                  <linearGradient id="waznAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Subtle baseline grid */}
                <line
                  x1="12"
                  y1="20"
                  x2="308"
                  y2="20"
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="3 3"
                />
                <line
                  x1="12"
                  y1="44"
                  x2="308"
                  y2="44"
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="3 3"
                />
                <line
                  x1="12"
                  y1="68"
                  x2="308"
                  y2="68"
                  stroke="rgba(255,255,255,0.08)"
                />

                {/* Smooth area + 2px line */}
                <path d={AREA_PATH} fill="url(#waznAreaGrad)" />
                <path
                  d={LINE_PATH}
                  fill="none"
                  stroke="#8b5cf6"
                  strokeWidth="2"
                  strokeLinecap="round"
                />

                {/* Peak dots, hit targets & W1-W4 labels */}
                {SPEND_POINTS.map((pt, idx) => {
                  const isHovered = hoveredIdx === idx;
                  return (
                    <g
                      key={pt.label}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    >
                      <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                      {isHovered && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="7"
                          fill="#8b5cf6"
                          fillOpacity="0.25"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 4 : 3}
                        fill="#c4b5fd"
                        stroke="#0e0e1c"
                        strokeWidth="1.5"
                      />
                      <text
                        x={pt.x}
                        y="81"
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px] font-medium select-none"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Grounded AI Insight Strip */}
            <div className="flex items-start gap-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06] p-3">
              <Sparkles className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                <span className="font-semibold text-white">Wazn AI:</span> Dining is AED 420 under
                budget this month — on track for your Emergency Fund goal.
              </p>
            </div>
          </div>
        </div>

        {/* Spacer to keep headline+card cleanly balanced */}
        <div className="h-2" />
      </div>

      {/* Right Side — Vertically Centered Auth Card */}
      <div className="w-full md:w-[46%] h-full flex flex-col justify-center p-6 sm:p-8 lg:p-12 relative overflow-hidden bg-[#080811] md:bg-transparent md:border-l border-white/[0.08]">
        {/* Mobile Ambient Background */}
        <div className="md:hidden absolute inset-0 opacity-40 pointer-events-none">
          <div className="absolute -top-[10%] -right-[10%] w-[60%] h-[60%] bg-[#7C3AED]/30 rounded-full mix-blend-screen filter blur-[100px]" />
        </div>

        <div
          className={`relative z-10 w-full max-w-sm mx-auto flex flex-col items-center transition-opacity duration-500 delay-100 ${mounted ? "opacity-100" : "opacity-0"
            }`}
        >
          {/* Mobile Brand Header */}
          <div className="flex md:hidden items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center p-2">
              <img
                src="/wazn-logo-white.svg"
                alt="Wazn"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-white font-bold tracking-tight text-lg">Wazn</span>
          </div>

          {/* Auth Card */}
          <div className="w-full bg-[#0d0d1a]/85 backdrop-blur-xl border border-white/[0.08] rounded-[20px] p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="space-y-1.5 text-center">
              <h2 className="text-xl font-bold text-white tracking-tight">
                Get started with Wazn
              </h2>
              <p className="text-slate-400 text-xs leading-relaxed">
                Create an account in 30 seconds or sign in to your existing workspace.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="w-full py-3.5 bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm rounded-2xl shadow-lg shadow-violet-900/30 transition-colors flex items-center justify-center gap-2 cursor-pointer group border border-violet-500/50"
              >
                <span>Create free account</span>
                <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => navigate("/login")}
                className="w-full py-3.5 bg-white/[0.04] hover:bg-white/[0.08] text-white font-semibold text-sm rounded-2xl border border-white/[0.08] transition-colors cursor-pointer"
              >
                Sign in
              </button>

              <button
                type="button"
                onClick={() => navigate("/overview")}
                className="w-full py-2.5 text-xs font-medium text-violet-300 hover:text-violet-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Explore Wazn Overview</span>
                <ArrowUpRight size={14} />
              </button>
            </div>

            <p className="text-[11px] text-center text-slate-400">
              Email & password authentication · Instant local cache
            </p>
          </div>

          {/* Single Trust Row */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 mt-6 text-xs text-slate-400 font-medium">
            <span>Offline-first</span>
            <span aria-hidden="true" className="text-slate-600">•</span>
            <span>Encrypted sync</span>
            <span aria-hidden="true" className="text-slate-600">•</span>
            <span>No ads</span>
          </div>
        </div>

        {/* Bottom-Right Product Overview Button */}
        <button
          type="button"
          onClick={() => navigate("/overview")}
          className="absolute bottom-5 right-5 sm:bottom-8 sm:right-8 z-20 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-xs font-medium text-slate-200 hover:text-white backdrop-blur-md shadow-lg transition-colors cursor-pointer"
        >
          <span>Product Overview</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-violet-400" />
        </button>
      </div>
    </div>
  );
}
