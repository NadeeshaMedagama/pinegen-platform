"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Moon, Sun } from "lucide-react";
import { cmsBtnIcon } from "./cms-ui-classes";

export type CmsTheme = "light" | "dark";

const STORAGE_KEY = "cms-editor-theme";

type CmsThemeContextValue = {
  theme: CmsTheme;
  setTheme: (theme: CmsTheme) => void;
  toggleTheme: () => void;
};

const CmsThemeContext = createContext<CmsThemeContextValue | null>(null);

export function useCmsTheme(): CmsThemeContextValue {
  const ctx = useContext(CmsThemeContext);
  if (!ctx) {
    throw new Error("useCmsTheme must be used within CmsThemeProvider");
  }
  return ctx;
}

export function CmsThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<CmsTheme>("dark");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "dark" || stored === "light") {
        setThemeState(stored);
      }
    } catch {
      // ignore storage errors
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme, ready]);

  const setTheme = (next: CmsTheme) => setThemeState(next);
  const toggleTheme = () =>
    setThemeState((current) => (current === "light" ? "dark" : "light"));

  return (
    <CmsThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      <div className={theme === "dark" ? "dark" : undefined} data-cms-theme={theme}>
        {children}
      </div>
    </CmsThemeContext.Provider>
  );
}

export function CmsThemeToggle() {
  const { theme, toggleTheme } = useCmsTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={cmsBtnIcon}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Light mode" : "Dark mode"}
    >
      {theme === "dark" ? (
        <Sun className="h-5 w-5" aria-hidden />
      ) : (
        <Moon className="h-5 w-5" aria-hidden />
      )}
    </button>
  );
}
