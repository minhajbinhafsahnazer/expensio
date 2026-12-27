import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  Home,
  Target,
  BarChart3,
  Sparkles,
  SlidersHorizontal,
  Plus,
  WifiOff,
  RefreshCw,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useAuth } from "../../core/providers/AuthContext";
import { useSyncEngine } from "../../core/sync/SyncEngine";
import { useDesktopTheme } from "../../core/providers/ThemeContext";
import { cn } from "@wazn/ui";

const SIDEBAR_STORAGE_KEY = "wazn_sidebar_collapsed";

const navItems = [
  { id: "home", label: "Dashboard", path: "/", icon: Home },
  { id: "portfolio", label: "Portfolio & Goals", path: "/portfolio", icon: Target },
  { id: "analytics", label: "Analytics", path: "/analytics", icon: BarChart3 },
  { id: "ai", label: "AI Intelligence", path: "/ai", icon: Sparkles },
  { id: "profile", label: "Settings", path: "/profile", icon: SlidersHorizontal },
];

export interface DesktopSidebarProps {
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  collapsed: controlledCollapsed,
  onToggleCollapsed,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isOnline, pendingCount, syncStatus, flush } = useSyncEngine();
  const { theme } = useDesktopTheme();
  const isDark = theme === "dark";
  const prefersReducedMotion = useReducedMotion();

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [internalCollapsed, setInternalCollapsed] = useState<boolean>(() => {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  });

  const collapsed = controlledCollapsed ?? internalCollapsed;

  const toggleCollapsed = () => {
    if (onToggleCollapsed) {
      onToggleCollapsed();
      return;
    }
    setInternalCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      return next;
    });
  };

  const handleAddClick = () => {
    navigate("/?action=add-expense");
  };

  const userInitials = user?.fullName
    ? user.fullName
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : user?.email
    ? user.email.slice(0, 2).toUpperCase()
    : "WZ";

  const displayName =
    user?.fullName || (user?.email ? user.email.split("@")[0] : "Account");

  const glideTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 520, damping: 38, mass: 0.55 };

  return (
    <aside
      aria-label="Primary Navigation"
      className={cn(
        "hidden md:flex flex-col justify-between md:fixed md:inset-y-0 md:left-0 h-[100dvh] shrink-0 z-40 select-none",
        "bg-white border-r border-slate-200/70 wazn-sidebar-transition",
        collapsed ? "w-[72px]" : "w-[248px]"
      )}
    >
      {/* Top: Brand + Primary Action + Navigation */}
      <div className="flex flex-col gap-4 px-3 pt-4 pb-3">
        {/* Brand Row */}
        <div
          className={cn(
            "flex items-center h-9",
            collapsed ? "justify-center" : "justify-between px-1.5"
          )}
        >
          <Link
            to="/"
            className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
            aria-label="Wazn Home"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center shrink-0 p-1.5 transition-transform duration-150 group-hover:scale-[1.03]">
              <img
                src="/wazn-logo-white.svg"
                alt="Wazn"
                className="w-full h-full object-contain"
              />
            </div>
            {!collapsed && (
              <span className="font-bold text-[15px] tracking-tight text-slate-950 whitespace-nowrap">
                Wazn
              </span>
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100/80 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
            >
              <PanelLeftClose size={15} />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="mx-auto p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100/80 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
          >
            <PanelLeftOpen size={15} />
          </button>
        )}

        {/* Primary Action: + New Transaction */}
        <button
          type="button"
          onClick={handleAddClick}
          title={collapsed ? "New Transaction (Ctrl+N)" : "Log new expense or income (Ctrl+N)"}
          aria-label="New Transaction"
          className={cn(
            "relative group flex items-center justify-center gap-2 h-9 rounded-lg text-xs font-semibold text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer",
            isDark
              ? "bg-violet-600 hover:bg-violet-500"
              : "bg-slate-950 hover:bg-slate-800",
            collapsed ? "w-10 mx-auto px-0" : "w-full px-3"
          )}
        >
          <Plus size={15} strokeWidth={2.5} className="shrink-0" />
          {!collapsed && <span className="whitespace-nowrap">New Transaction</span>}
          {collapsed && (
            <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 shadow-lg z-50">
              New Transaction
            </span>
          )}
        </button>

        {/* Primary Navigation Links with Gliding Hover Pill */}
        <nav
          className="flex flex-col gap-0.5"
          aria-label="Main Sections"
          onMouseLeave={() => setHoveredId(null)}
        >
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const isHovered = hoveredId === item.id;
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                to={item.path}
                aria-current={isActive ? "page" : undefined}
                onMouseEnter={() => setHoveredId(item.id)}
                className={cn(
                  "relative group flex items-center gap-3 h-9 rounded-lg text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 select-none",
                  collapsed ? "justify-center px-0 w-10 mx-auto" : "px-2.5",
                  isActive
                    ? isDark
                      ? "text-white font-semibold"
                      : "text-slate-950 font-semibold"
                    : isDark
                    ? "text-slate-400 hover:text-white"
                    : "text-slate-600 hover:text-slate-950"
                )}
              >
                {/* Gliding Hover Highlight */}
                {isHovered && !isActive && (
                  <motion.span
                    layoutId="wazn-sidebar-hover"
                    transition={glideTransition}
                    className={cn(
                      "absolute inset-0 rounded-lg pointer-events-none",
                      isDark ? "bg-white/[0.06]" : "bg-slate-900/[0.045]"
                    )}
                  />
                )}

                {/* Active Background + Left Accent */}
                {isActive && (
                  <motion.span
                    layoutId="wazn-sidebar-active"
                    transition={glideTransition}
                    className={cn(
                      "absolute inset-0 rounded-lg pointer-events-none",
                      isDark ? "bg-white/[0.09]" : "bg-slate-900/[0.06]"
                    )}
                  />
                )}
                {isActive && !collapsed && (
                  <span
                    className={cn(
                      "absolute left-0 top-2 bottom-2 w-[2.5px] rounded-full",
                      isDark ? "bg-violet-400" : "bg-violet-600"
                    )}
                  />
                )}

                <Icon
                  size={16}
                  strokeWidth={isActive ? 2.2 : 1.8}
                  className={cn(
                    "relative z-10 shrink-0 transition-colors duration-150",
                    isActive && (isDark ? "text-violet-400" : "text-violet-600")
                  )}
                />
                {!collapsed && (
                  <span className="relative z-10 truncate whitespace-nowrap">
                    {item.label}
                  </span>
                )}
                {collapsed && (
                  <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 shadow-lg z-50">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom: Quiet Sync Status & Borderless Account Row */}
      <div className="px-3 pb-3 pt-2 flex flex-col gap-1.5">
        <div
          className={cn(
            "flex items-center",
            collapsed ? "justify-center" : "px-2 py-1"
          )}
        >
          <button
            type="button"
            onClick={() => {
              if (isOnline && pendingCount > 0) flush();
            }}
            title={
              !isOnline
                ? `Offline: ${pendingCount} queued`
                : syncStatus === "syncing"
                ? "Syncing..."
                : pendingCount > 0
                ? `${pendingCount} pending — click to sync`
                : "All data synced"
            }
            className="flex items-center gap-1.5 py-1 rounded-md text-[11px] font-medium text-slate-500 hover:text-slate-800 transition-colors duration-150"
          >
            {!isOnline ? (
              <WifiOff size={12} className="text-amber-500" />
            ) : syncStatus === "syncing" ? (
              <RefreshCw size={12} className="animate-spin text-sky-500" />
            ) : (
              <span
                className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  pendingCount > 0 ? "bg-violet-500" : "bg-emerald-500"
                )}
              />
            )}
            {!collapsed && (
              <span>
                {!isOnline
                  ? "Offline"
                  : syncStatus === "syncing"
                  ? "Syncing"
                  : pendingCount > 0
                  ? `${pendingCount} pending`
                  : "Synced"}
              </span>
            )}
          </button>
        </div>

        {/* Borderless Account Profile Row */}
        <Link
          to="/profile"
          title={collapsed ? `${displayName} · Settings` : undefined}
          className={cn(
            "flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-100/80 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500",
            collapsed && "justify-center p-1.5"
          )}
        >
          <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center font-semibold text-[11px] shrink-0">
            {userInitials}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {displayName}
              </div>
              {user?.email && (
                <div className="text-[11px] text-slate-400 truncate">
                  {user.email}
                </div>
              )}
            </div>
          )}
        </Link>
      </div>
    </aside>
  );
};
