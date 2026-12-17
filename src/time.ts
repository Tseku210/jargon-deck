import { formatInterval } from "./srs/schedule.ts";

/** Midnight of the user's local day, as epoch ms. */
export function startOfLocalDay(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** "now", "in 10m", "in 3d", or "2d ago". */
export function relativeDue(due: number, now: number): string {
  const delta = due - now;
  if (Math.abs(delta) < 60_000) return "now";
  return delta > 0 ? `in ${formatInterval(delta)}` : `${formatInterval(-delta)} ago`;
}
