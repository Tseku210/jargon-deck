// The parts of a term that the Learn screen, the card backs and the term page share.
import { Suspense } from "react";
import type { AuthoredTerm, Source, StubTerm } from "../content/types.ts";

export function Cue({ text }: { text: string }) {
  return (
    <p className="cue">
      <span aria-hidden="true">&gt; </span>
      {text}
    </p>
  );
}

export function Demo({ term }: { term: AuthoredTerm }) {
  if (!term.Demo) return null;
  return (
    <figure className="demo">
      <Suspense fallback={<div className="demo-loading">Loading demo…</div>}>
        <term.Demo />
      </Suspense>
      {term.demoCaption && <figcaption>{term.demoCaption}</figcaption>}
    </figure>
  );
}

export function Mine({ term }: { term: AuthoredTerm }) {
  if (!term.mine) return null;
  return (
    <section className="aside-block">
      <h3>In your project</h3>
      <p>{term.mine}</p>
    </section>
  );
}

export function AskAgent({ term }: { term: AuthoredTerm }) {
  if (!term.askAgent) return null;
  return (
    <section className="aside-block">
      <h3>Ask an agent</h3>
      <p className="mono">{term.askAgent}</p>
    </section>
  );
}

export function Sources({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;
  return (
    <section className="aside-block">
      <h3>Sources</h3>
      <ul className="sources">
        {sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer">
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Everything about an authored term, in reading order. */
export function TermBody({ term }: { term: AuthoredTerm }) {
  return (
    <>
      <p className="definition">{term.definition}</p>
      <Demo term={term} />
      <Mine term={term} />
      <AskAgent term={term} />
      <Sources sources={term.sources} />
    </>
  );
}

/** A stub has no explanation here; send the reader to the one that exists. */
export function StubBody({ term }: { term: StubTerm }) {
  return (
    <div className="stub">
      <p>No explanation written yet.</p>
      {term.sources.map((s) => (
        <a key={s.url} className="button primary" href={s.url} target="_blank" rel="noreferrer">
          Open on {s.label} ↗
        </a>
      ))}
    </div>
  );
}
