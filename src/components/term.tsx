// The parts of a term that the Learn screen, the review cards and the term page share.
import { Suspense, type ReactNode } from "react";
import type { AuthoredTerm, Source, StubTerm } from "../content/types.ts";

/** A mono label above a block: `IN YOUR PROJECT`. */
export function Label({ children }: { children: ReactNode }) {
  return <p className="font-mono text-caption text-content-tertiary uppercase">{children}</p>;
}

export function Cue({ text }: { text: string }) {
  return (
    <p className="font-sans text-lead text-content-primary">
      <span aria-hidden="true" className="font-mono text-content-tertiary">
        &gt;{" "}
      </span>
      {text}
    </p>
  );
}

export function Definition({ text }: { text: string }) {
  return <p className="font-sans text-lead text-content-primary">{text}</p>;
}

/** The definition with real numbers in it. */
export function Example({ text }: { text: string }) {
  return (
    <p className="border-l-2 border-border-strong pl-3 font-sans text-body text-content-secondary">
      <span className="font-mono text-caption text-content-tertiary uppercase">Example: </span>
      {text}
    </p>
  );
}

/** The definition, then its example when the term has one. */
export function Meaning({ term }: { term: AuthoredTerm }) {
  return (
    <div className="flex flex-col gap-3">
      <Definition text={term.definition} />
      {term.example && <Example text={term.example} />}
    </div>
  );
}

export function Demo({ term }: { term: AuthoredTerm }) {
  if (!term.Demo) return null;
  return (
    <figure className="flex flex-col gap-3">
      <div className="border border-border-default bg-surface-sunken p-4 font-sans">
        <Suspense fallback={<p className="text-caption text-content-tertiary">Loading demo…</p>}>
          <term.Demo />
        </Suspense>
      </div>
      {term.demoCaption && <figcaption className="font-sans text-body text-content-secondary">{term.demoCaption}</figcaption>}
    </figure>
  );
}

function Aside({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {children}
    </section>
  );
}

export function Mine({ term }: { term: AuthoredTerm }) {
  if (!term.mine) return null;
  return (
    <Aside label="In your project">
      <p className="font-sans text-body text-content-secondary">{term.mine}</p>
    </Aside>
  );
}

export function AskAgent({ term }: { term: AuthoredTerm }) {
  if (!term.askAgent) return null;
  return (
    <Aside label="Ask an agent">
      <p className="font-mono text-caption text-content-secondary">{term.askAgent}</p>
    </Aside>
  );
}

export function Sources({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;
  return (
    <Aside label="Sources">
      <ul className="flex flex-col gap-1">
        {sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer" className="text-body text-accent underline-offset-4 hover:underline">
              {s.label} ↗
            </a>
          </li>
        ))}
      </ul>
    </Aside>
  );
}

/** Everything about an authored term, in reading order. */
export function TermBody({ term }: { term: AuthoredTerm }) {
  return (
    <div className="flex flex-col gap-8">
      <Meaning term={term} />
      <Demo term={term} />
      <Mine term={term} />
      <AskAgent term={term} />
      <Sources sources={term.sources} />
    </div>
  );
}

/** A stub has no explanation here; send the reader to the one that exists. */
export function StubBody({ term }: { term: StubTerm }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="font-sans text-body text-content-secondary">No explanation written yet.</p>
      {term.sources.map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="text-body text-accent underline-offset-4 hover:underline">
          Open on {s.label} ↗
        </a>
      ))}
    </div>
  );
}
