"use client";
import { useAnimate, useReducedMotion } from "motion/react";
import { useCallback, useRef } from "react";
import type { Trick } from "@/lib/game/care";

type Move = Trick | "munch" | "hop" | "wriggle";

/**
 * Everything a Kin does with its body. The whole drawing moves as one piece, so it keeps working when an
 * illustrator replaces the art. A new move always cuts in on the one before it.
 */
export function useTricks() {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const reduce = useReducedMotion();
  const running = useRef<{ stop: () => void } | null>(null);
  const perform = useCallback(
    async (move: Move) => {
      const el = scope.current;
      if (!el || reduce) return;
      running.current?.stop();
      const beat = (n: number, a: number, b: number) => Array.from({ length: n }, (_, i) => (i === n - 1 ? 0 : i % 2 ? a : b));
      const go = {
        wave: () => animate(el, { rotate: [0, -11, 9, -9, 7, 0], y: [0, -6, 0, -4, 0, 0] }, { duration: 0.95, ease: "easeInOut" }),
        spin: () => animate(el, { scaleX: [1, -1, 1, -1, 1], y: [0, -34, -40, -26, 0], scaleY: [1, 1.04, 1.04, 1, 1] }, { duration: 0.85, ease: "easeInOut" }),
        budots: () => animate(el, { x: beat(17, 20, -20), rotate: beat(17, 13, -13), scaleY: beat(17, 0.9, 1.06), y: beat(17, 4, -8) }, { duration: 2.9, ease: "easeInOut" }),
        mano: () => animate(el, { rotate: [0, 30, 30, 0], y: [0, 6, 6, 0], scaleY: [1, 0.95, 0.95, 1] }, { duration: 1.5, times: [0, 0.3, 0.72, 1], ease: "easeInOut" }),
        munch: () => animate(el, { scaleY: [1, 0.9, 1.05, 0.92, 1.04, 0.95, 1], scaleX: [1, 1.07, 0.97, 1.05, 0.98, 1.03, 1] }, { duration: 0.8, ease: "easeInOut" }),
        hop: () => animate(el, { y: [0, 5, -46, 0, -14, 0], scaleY: [1, 0.88, 1.08, 0.92, 1.02, 1], scaleX: [1, 1.08, 0.95, 1.05, 1, 1] }, { duration: 0.9, times: [0, 0.14, 0.42, 0.66, 0.84, 1], ease: "easeOut" }),
        wriggle: () => animate(el, { rotate: [0, -5, 5, -4, 3, 0], scaleY: [1, 0.96, 1.02, 0.98, 1, 1] }, { duration: 0.5, ease: "easeInOut" }),
      }[move]();
      running.current = go;
      await go;
    },
    [animate, reduce, scope],
  );
  return { ref: scope, perform };
}
