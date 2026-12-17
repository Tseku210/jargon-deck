// Primitives for term demos. A demo is one self-contained component built
// from these: no network, no global state, no CSS of its own, keyboard
// reachable. Styles live under "Demo kit" in src/styles.css.
import { useId, type ReactNode } from "react";

export type Tone = "neutral" | "accent" | "muted" | "ok" | "danger";

/** The mock UI's window: a titled panel. */
export function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="dk-frame" aria-label={title}>
      <header className="dk-frame-bar">
        <span className="dk-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        {title}
      </header>
      <div className="dk-frame-body">{children}</div>
    </section>
  );
}

/** The before/after switch. Native radios, so arrow keys work. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="dk-segmented">
      <legend>{label}</legend>
      <div className="dk-segmented-track">
        {options.map((o) => (
          <label key={o.value} className="dk-segment">
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A labelled number. */
export function Readout({ label, value, tone = "neutral" }: { label: string; value: ReactNode; tone?: Tone }) {
  return (
    <div className="dk-readout" data-tone={tone}>
      <span className="dk-readout-label">{label}</span>
      <span className="dk-readout-value">{value}</span>
    </div>
  );
}

/** One countable thing (a unit, a request, a retry), drawn as a block. */
export function Token({ tone, label, mark }: { tone: Tone; label: string; mark?: string }) {
  return (
    <span className="dk-token" data-tone={tone} role="img" aria-label={label} title={label}>
      {mark}
    </span>
  );
}

export function Row({ children, wrap = true }: { children: ReactNode; wrap?: boolean }) {
  return <div className={wrap ? "dk-row dk-wrap" : "dk-row"}>{children}</div>;
}

export function Stack({ children }: { children: ReactNode }) {
  return <div className="dk-stack">{children}</div>;
}

export function Button({
  children,
  onClick,
  disabled,
  label,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  /** Accessible name when the visible text is a symbol. */
  label?: string;
}) {
  return (
    <button type="button" className="dk-button" onClick={onClick} disabled={disabled} aria-label={label}>
      {children}
    </button>
  );
}

/** A one-line outcome. Announced to screen readers when it changes. */
export function Note({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <p className="dk-note" data-tone={tone} aria-live="polite">
      {children}
    </p>
  );
}
