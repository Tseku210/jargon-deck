import { useState } from "react";
import { Cue, StubBody, TermBody } from "../components/term.tsx";
import { termBySlug } from "../content/index.ts";
import { cardId, cardKindsFor, type CardKind } from "../content/types.ts";
import { useNow } from "../hooks.ts";
import { Link } from "../router.tsx";
import { progress, setSuspended } from "../store.ts";
import { relativeDue } from "../time.ts";

const KIND_LABEL: Record<CardKind, string> = { recall: "Recall (cue → term)", explain: "Explain (term → meaning)" };
const FSRS_STATE = ["New", "Learning", "Review", "Relearning"] as const;

export function TermPage({ slug }: { slug: string }) {
  const term = termBySlug(slug);
  const [error, setError] = useState<string | null>(null);
  const now = useNow();
  if (!term) {
    return (
      <div>
        <h1>No such term</h1>
        <Link href="/terms">Back to the Library</Link>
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
    <article className="term-page">
      <p className="eyebrow">
        <Link href="/terms">Library</Link> · {term.deck}
      </p>
      <h1>{term.name}</h1>
      {term.kind === "authored" ? (
        <>
          {term.aliases && <p className="aliases">Also: {term.aliases.join(", ")}</p>}
          <TermBody term={term} />
          <section className="aside-block">
            <h3>Cues</h3>
            {term.cues.map((c) => (
              <Cue key={c} text={c} />
            ))}
          </section>
        </>
      ) : (
        <StubBody term={term} />
      )}

      <section className="aside-block">
        <h3>Cards</h3>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <ul className="card-states">
          {cardKindsFor(term).map((kind) => {
            const id = cardId(term.slug, kind);
            const row = rows.get(id);
            return (
              <li key={id}>
                <strong>{KIND_LABEL[kind]}</strong>
                {row ? (
                  <>
                    <span>
                      {row.suspended ? "Suspended" : FSRS_STATE[row.fsrs.state]} · due {relativeDue(row.due, now)} ·{" "}
                      {row.fsrs.reps} reviews, {row.fsrs.lapses} lapses
                    </span>
                    <label className="switch">
                      <input type="checkbox" aria-label={`Suspend ${KIND_LABEL[kind]}`} checked={row.suspended} onChange={(e) => toggle(id, e.target.checked)} />
                      <span>Suspended</span>
                    </label>
                  </>
                ) : (
                  <span className="muted">Not introduced yet</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </article>
  );
}
