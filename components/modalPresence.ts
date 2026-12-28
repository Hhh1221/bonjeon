"use client";

import { useEffect, useState } from "react";

export function useModalPresence(open: boolean, duration = 220) {
  const [mounted, setMounted] = useState(open);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (open) {
      setMounted(true);
      setLeaving(false);
      return;
    }
    if (!mounted) return;
    if (reduce) {
      setMounted(false);
      setLeaving(false);
      return;
    }
    setLeaving(true);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setLeaving(false);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [duration, mounted, open]);

  return { mounted, leaving };
}
