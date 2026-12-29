"use client";
import { startTransition, useEffect, useState } from "react";

/**
 * False for the first paint, true right after. Long pages draw what is on the screen first and the part
 * below it a moment later, so a tap answers at once even on a slow phone.
 */
export function useSettled(): boolean {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => startTransition(() => setSettled(true)), 60);
    return () => clearTimeout(id);
  }, []);
  return settled;
}
