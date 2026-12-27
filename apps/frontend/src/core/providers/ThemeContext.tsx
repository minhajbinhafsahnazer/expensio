import React, { createContext, useContext, useEffect, useState } from "react";

export type DesktopTheme = "light" | "dark";

interface ThemeContextValue {
  theme: DesktopTheme;
  toggleTheme: () => void;
  setTheme: (theme: DesktopTheme) => void;
}

const STORAGE_KEY = "wazn_desktop_theme";
const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<DesktopTheme>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("wazn-desktop-dark");
    } else {
      root.classList.remove("wazn-desktop-dark");
    }
  }, [theme]);

  const setTheme = (next: DesktopTheme) => {
    localStorage.setItem(STORAGE_KEY, next);
    setThemeState(next);
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useDesktopTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useDesktopTheme must be used within ThemeProvider");
  }
  return ctx;
}
