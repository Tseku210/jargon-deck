import { buttonVariants } from "@/components/ui/button";
import { KeyHint } from "@/components/ui/key-hint";
import { useNow } from "../../hooks.ts";
import { Link } from "../../router.tsx";
import { GRADES, GRADE_LABELS, type Grade } from "../../srs/model.ts";
import type { QueueItem } from "../../srs/queue.ts";
import { progress } from "../../store.ts";
import { relativeDue } from "../../time.ts";
import { UndoButton } from "./parts.tsx";

type CardItem = Extract<QueueItem, { type: "card" }>;
export type Graded = { reviewId: string; item: CardItem; grade: Grade };

export function SessionEnd({ graded, learned, onUndo }: { graded: Graded[]; learned: number; onUndo?: () => void }) {
  const { cards } = progress();
  const now = useNow();
  const upcoming = cards.filter((c) => !c.suspended && c.due > now).map((c) => c.due);
  const nextDue = upcoming.length > 0 ? Math.min(...upcoming) : null;
  const count = (g: Grade) => graded.filter((r) => r.grade === g).length;
  const stats: [string, number][] = [
    ["New terms", learned],
    ["Cards", graded.length],
    ...GRADES.map((g): [string, number] => [GRADE_LABELS[g], count(g)]),
  ];

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-title">{graded.length + learned === 0 ? "Nothing to study right now" : "Session done"}</h1>
      {graded.length + learned > 0 && (
        <dl className="grid grid-cols-3 gap-px border border-border-default bg-border-default sm:grid-cols-6">
          {stats.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1 bg-surface-page p-3">
              <dt className="font-mono text-caption text-content-tertiary uppercase">{label}</dt>
              <dd className="font-mono text-lead tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-content-secondary">{nextDue ? `Next card is due ${relativeDue(nextDue, now)}.` : "No cards scheduled yet."}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/" data-slot="button" className={buttonVariants({ size: "lg" })}>
          <KeyHint keys="T">Back to Today</KeyHint>
        </Link>
        <UndoButton onUndo={onUndo} busy={false} />
      </div>
    </div>
  );
}
