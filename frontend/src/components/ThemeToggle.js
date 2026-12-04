"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle({ className = "" }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`inline-flex h-10 w-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-border bg-surface text-foreground hover:bg-surface-2 transition-colors duration-200 focus-ring ${className}`}
    >
      {mounted ? (
        isDark ? (
          <Sun className="h-4 w-4 stroke-[1.8] text-amber-400" />
        ) : (
          <Moon className="h-4 w-4 stroke-[1.8] text-indigo-600" />
        )
      ) : (
        <span className="h-4 w-4" />
      )}
    </button>
  );
}
