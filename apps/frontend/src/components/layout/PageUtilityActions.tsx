import React from "react";
import { HelpCircle, Moon, Sun } from "lucide-react";
import { useDesktopTheme } from "../../core/providers/ThemeContext";
import { useTour } from "../../core/providers/TourProvider";

export const PageUtilityActions: React.FC = () => {
  const { theme, toggleTheme } = useDesktopTheme();
  const { startTour } = useTour();
  const isDark = theme === "dark";

  return (
    <div className="hidden md:flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? "Switch to light mode" : "Switch to dark mode"}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        className="flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-slate-200/80 hover:bg-slate-100 text-slate-600 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
      >
        {isDark ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} />}
      </button>
      <button
        type="button"
        onClick={startTour}
        title="Guided Tour"
        aria-label="Guided Tour"
        className="flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-slate-200/80 hover:bg-slate-100 text-slate-600 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
      >
        <HelpCircle size={15} className="text-indigo-500" />
      </button>
    </div>
  );
};
