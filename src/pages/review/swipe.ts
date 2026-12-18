import { useRef, useSyncExternalStore } from "react";
import type { Grade } from "../../srs/model.ts";

/**
 * Swipe-to-grade on the review card, for touch. Decided in
 * notes/decisions/2026-12-18-review-swipe.md.
 *
 * Distance picks the grade: from the centre outward, Hard then Again to the left, Good then Easy
 * to the right. A fast flick short of the first threshold commits that side's near grade.
 */
export const SWIPE = { near: 72, far: 160, flick: 0.5 } as const;
const SIDES: Record<"left" | "right", [Grade, Grade]> = { left: [2, 1], right: [3, 4] };
/** The grades in the order they sit along the drag, left to right. */
export const SWIPE_ORDER: Grade[] = [1, 2, 3, 4];

export function zoneAt(x: number): Grade | null {
  const [near, far] = SIDES[x < 0 ? "left" : "right"];
  const d = Math.abs(x);
  return d >= SWIPE.far ? far : d >= SWIPE.near ? near : null;
}

/** Where the card was when the finger let go, so the throw carries on from there. */
export type Release = { x: number; rotate: number };

const COARSE = typeof matchMedia === "function" ? matchMedia("(pointer: coarse)") : null;
/** True when the main pointer is a finger: the review swipes there and shows buttons elsewhere. */
export function useCoarsePointer(): boolean {
  return useSyncExternalStore(
    (cb) => {
      COARSE?.addEventListener("change", cb);
      return () => COARSE?.removeEventListener("change", cb);
    },
    () => COARSE?.matches ?? false,
  );
}

const INTERACTIVE = "button, a, input, select, textarea, label, summary";
const rotateFor = (x: number) => Math.max(-12, Math.min(12, x * 0.04));

type Options = {
  /** Sideways drags grade only when true; a tap flips either way. */
  swipe: boolean;
  onTap: () => void;
  onCommit: (grade: Grade, release: Release) => void;
  /** The grade a release would commit now, called only when it changes. */
  onZone: (grade: Grade | null) => void;
  /** Draws the grade under the finger, or nothing. Written directly, outside React. */
  paintStamp: (grade: Grade | null, side: "left" | "right", strength: number) => void;
};

/**
 * Pointer handlers for the drag layer. While the finger is down the card follows it 1:1 through
 * direct style writes; on release it is committed (and stays where it was let go, for the throw)
 * or springs back. A vertical move hands the gesture to the browser, so a long answer scrolls.
 */
export function useSwipe({ swipe, onTap, onCommit, onZone, paintStamp }: Options) {
  const el = useRef<HTMLDivElement>(null);
  const g = useRef({
    mode: "idle" as "idle" | "pending" | "drag" | "scroll" | "done",
    x0: 0,
    y0: 0,
    x: 0,
    zone: null as Grade | null,
    onControl: false,
    dragged: false,
    samples: [] as { x: number; t: number }[],
  });

  const paint = (x: number) => {
    const card = el.current!;
    card.style.translate = `${x}px 0`;
    card.style.rotate = `${rotateFor(x)}deg`;
    const z = x === 0 ? null : zoneAt(x);
    const side = x < 0 ? "left" : "right";
    // Short of a threshold, preview faintly the grade this side reaches first.
    paintStamp(z ?? (x === 0 ? null : SIDES[side][0]), side, z ? 1 : Math.min(0.35, Math.abs(x) / SWIPE.near));
    if (z !== g.current.zone) {
      g.current.zone = z;
      onZone(z);
    }
  };

  const settle = () => {
    const card = el.current!;
    const from = { translate: card.style.translate, rotate: card.style.rotate };
    paint(0);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      card.animate([from, { translate: "0px 0", rotate: "0deg" }], { duration: 300, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
    }
  };

  const velocity = () => {
    const s = g.current.samples;
    const a = s[0];
    const b = s[s.length - 1];
    return s.length > 1 && b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || g.current.mode === "done") return;
    // Catching a card that is springing back takes it from where it is.
    el.current!.getAnimations().forEach((a) => a.cancel());
    Object.assign(g.current, {
      mode: "pending",
      x0: e.clientX,
      y0: e.clientY,
      x: 0,
      dragged: false,
      samples: [{ x: 0, t: e.timeStamp }],
      onControl: !!(e.target as Element).closest(INTERACTIVE),
    });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = g.current;
    if (!swipe || (s.mode !== "pending" && s.mode !== "drag")) return;
    const dx = e.clientX - s.x0;
    const dy = e.clientY - s.y0;
    if (s.mode === "pending") {
      // Lock the axis after 8px: sideways is the swipe, up and down is the browser's scroll.
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) return void (s.mode = "scroll");
      if (Math.abs(dx) <= 8) return;
      s.mode = "drag";
      s.dragged = true;
      // Keep the drag when the finger leaves the card. A pointer the browser no longer tracks can't be captured.
      try {
        el.current!.setPointerCapture(e.pointerId);
      } catch {}
    }
    s.x = dx;
    s.samples = [...s.samples.filter((p) => e.timeStamp - p.t < 80), { x: dx, t: e.timeStamp }];
    paint(dx);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const s = g.current;
    if (s.mode === "pending") {
      s.mode = "idle";
      if (!s.onControl && Math.hypot(e.clientX - s.x0, e.clientY - s.y0) < 8) onTap();
      return;
    }
    if (s.mode !== "drag") return void (s.mode = "idle");
    const v = velocity();
    let z = zoneAt(s.x);
    if (!z && Math.abs(v) >= SWIPE.flick && Math.sign(v) === Math.sign(s.x)) z = SIDES[s.x < 0 ? "left" : "right"][0];
    if (!z) {
      s.mode = "idle";
      return settle();
    }
    s.mode = "done";
    onCommit(z, { x: s.x, rotate: rotateFor(s.x) });
  };

  const onPointerCancel = () => {
    if (g.current.mode === "drag") settle();
    if (g.current.mode !== "done") g.current.mode = "idle";
  };

  // A drag that started on a control must not also press it.
  const onClickCapture = (e: React.MouseEvent) => {
    if (!g.current.dragged) return;
    e.preventDefault();
    e.stopPropagation();
    g.current.dragged = false;
  };

  /** Puts a committed card back, when its grade could not be saved. */
  const cancelCommit = () => {
    if (g.current.mode !== "done") return;
    g.current.mode = "idle";
    settle();
  };

  return { ref: el, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture }, cancelCommit };
}
