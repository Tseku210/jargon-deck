import { useHotkey } from "@tanstack/react-hotkeys";
import { useState } from "react";
import { KeyHint } from "@/components/ui/key-hint";
import { Switch } from "@/components/ui/switch";
import { Cue, Label, StubBody, TermBody } from "../components/term.tsx";
import { termBySlug } from "../content/index.ts";
import { cardId, cardKindsFor, type CardKind } from "../content/types.ts";
import { useNow } from "../hooks.ts";
import { Link, navigate } from "../router.tsx";
import { progress, setSuspended } from "../store.ts";
import { relativeDue } from "../time.ts";

const KIND_LABEL: Record<CardKind, string> = { recall: "Recall (cue → term)", explain: "Explain (term → meaning)" };
const FSRS_STATE = ["New", "Learning", "Review", "Relearning"] as const;

function BackLink() {
  return (
    <Link href="/terms" className="text-content-secondary hover:text-content-primary" aria-keyshortcuts="Escape">
      <KeyHint keys="Escape">Library</KeyHint>
    </Link>
  );
}

export function TermPage({ slug }: { slug: string }) {
  const term = termBySlug(slug);
  const [error, setError] = useState<string | null>(null);
  const now = useNow();
  useHotkey("Escape", () => navigate("/terms"), { meta: { name: "Back to the Library", group: "Term" } });

  if (!term) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-title">No such term</h1>
        <BackLink />
      </div>
    );
  }

  const { cards } = progress();
  const rows = new Map(cards.map((c) => [c.id, c]));

  const toggle = async (id: string, suspended: boolean) => {
    setError(null);
    try {
      await setSuspended(id, suspended);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <article className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <p className="flex items-baseline gap-2 font-mono text-caption text-content-tertiary uppercase">
          <BackLink /> · {term.deck}
        </p>
        <h1 className="font-mono text-display break-words">{term.name}</h1>
        {term.kind === "authored" && term.aliases && <p className="font-mono text-caption text-content-tertiary">ALSO {term.aliases.join(", ")}</p>}
      </div>

      {term.kind === "authored" ? (
        <>
          <TermBody term={term} />
          <section className="flex flex-col gap-3">
            <Label>Cues</Label>
            {term.cues.map((c) => (
              <Cue key={c} text={c} />
            ))}
          </section>
        </>
      ) : (
        <StubBody term={term} />
      )}

      <section className="flex flex-col gap-3">
        <Label>Cards</Label>
        {error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}
        <ul className="flex flex-col border-t border-border-default">
          {cardKindsFor(term).map((kind) => {
            const id = cardId(term.slug, kind);
            const row = rows.get(id);
            return (
              <li key={id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border-default py-3">
                <div className="flex flex-col gap-1">
                  <span>{KIND_LABEL[kind]}</span>
                  <span className="text-caption text-content-tertiary">
                    {row
                      ? `${row.suspended ? "Suspended" : FSRS_STATE[row.fsrs.state]} · due ${relativeDue(row.due, now)} · ${row.fsrs.reps} reviews, ${row.fsrs.lapses} lapses`
                      : "Not introduced yet"}
                  </span>
                </div>
                {row && (
                  <label className="flex items-center gap-3 text-caption text-content-secondary">
                    Suspended
                    <Switch aria-label={`Suspend ${KIND_LABEL[kind]}`} checked={row.suspended} onCheckedChange={(checked) => toggle(id, checked)} />
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </article>
  );
}
