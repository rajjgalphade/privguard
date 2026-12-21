"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

function applyScheme(stored: string | null) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", stored || "light dark");
  }
  const sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = stored === "dark" || (stored !== "light" && sysDark);
  document.documentElement.classList.toggle("dark", isDark);
  return isDark;
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const sync = () => {
      try {
        const stored = localStorage.getItem("color-scheme");
        setIsDark(applyScheme(stored));
      } catch {
        setIsDark(window.matchMedia("(prefers-color-scheme: dark)").matches);
      }
    };
    sync();

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onMqChange = () => {
      try {
        const stored = localStorage.getItem("color-scheme");
        if (!stored) setIsDark(applyScheme(null));
      } catch {}
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") sync();
    };
    const onCustom = () => sync();

    mq.addEventListener("change", onMqChange);
    window.addEventListener("storage", onStorage);
    window.addEventListener("privguard-theme-changed", onCustom);
    return () => {
      mq.removeEventListener("change", onMqChange);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("privguard-theme-changed", onCustom);
    };
  }, []);

  const handleToggle = () => {
    const sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const target = isDark ? "light" : "dark";
    const sysScheme = sysDark ? "dark" : "light";

    try {
      if (target === sysScheme) {
        localStorage.removeItem("color-scheme");
        setIsDark(applyScheme(null));
      } else {
        localStorage.setItem("color-scheme", target);
        setIsDark(applyScheme(target));
      }
      window.dispatchEvent(new Event("privguard-theme-changed"));
    } catch {
      document.documentElement.classList.toggle("dark", target === "dark");
      setIsDark(target === "dark");
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`p-2 rounded-lg transition-colors cursor-pointer ${className}`}
    >
      {isDark ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
    </button>
  );
}
