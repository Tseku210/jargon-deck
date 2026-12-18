// Primitives for term demos. A demo is one self-contained component built
// from these: no network, no global state, no CSS of its own, keyboard
// reachable. A loop demo is a <LoopPlayer> around a Scene (loop.tsx). They draw with the DESIGN.md roles, so demos follow light and dark.
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

/** "ok" has no color of its own yet: it reads as accent, the good outcome. */
export type Tone = "neutral" | "accent" | "muted" | "ok" | "danger";

const VALUE_TONE: Record<Tone, string> = {
  neutral: "text-content-primary",
  accent: "text-accent",
  ok: "text-accent",
  muted: "text-content-tertiary",
  danger: "text-danger",
};

const TOKEN_TONE: Record<Tone, string> = {
  neutral: "border-border-strong bg-surface-raised",
  accent: "border-accent bg-accent/15",
  ok: "border-accent bg-accent/15",
  muted: "border-dashed border-border-strong bg-surface-sunken text-content-tertiary",
  danger: "border-danger bg-danger/15",
};

const NOTE_TONE: Record<Tone, string> = {
  neutral: "border-border-strong text-content-primary",
  accent: "border-accent text-content-primary",
  ok: "border-accent text-content-primary",
  muted: "border-border-default text-content-secondary",
  danger: "border-danger text-danger",
};

/** The mock UI's window: a titled panel. */
export function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border border-border-default bg-surface-raised" aria-label={title}>
      <header className="flex items-center gap-3 border-b border-border-default px-4 py-2 font-mono text-caption text-content-secondary">
        <span className="inline-flex gap-1" aria-hidden="true">
          <i className="size-2 rounded-pill bg-border-strong" />
          <i className="size-2 rounded-pill bg-border-strong" />
          <i className="size-2 rounded-pill bg-border-strong" />
        </span>
        {title}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

/** The before/after switch. Arrow keys move between options. */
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
  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-caption text-content-secondary uppercase">{label}</span>
      <ToggleGroup
        variant="outline"
        spacing={0}
        aria-label={label}
        value={[value]}
        onValueChange={(values) => {
          // Pressing the chosen option again would clear it; a demo always shows one view.
          const next = options.find((o) => o.value !== value && values.includes(o.value));
          if (next) onChange(next.value);
        }}
      >
        {options.map((o) => (
          <ToggleGroupItem key={o.value} value={o.value}>
            {o.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

/** A labelled number. */
export function Readout({ label, value, tone = "neutral" }: { label: string; value: ReactNode; tone?: Tone }) {
  return (
    <div className="grid min-w-20">
      <span className="text-caption text-content-secondary">{label}</span>
      <span className={cn("font-mono text-title tabular-nums", VALUE_TONE[tone])}>{value}</span>
    </div>
  );
}

/** One countable thing (a unit, a request, a retry), drawn as a block. */
export function Token({ tone, label, mark }: { tone: Tone; label: string; mark?: string }) {
  return (
    <span
      className={cn("inline-grid size-10 place-items-center border font-mono text-caption transition-colors duration-fast", TOKEN_TONE[tone])}
      role="img"
      aria-label={label}
      title={label}
    >
      {mark}
    </span>
  );
}

export function Row({ children, wrap = true }: { children: ReactNode; wrap?: boolean }) {
  return <div className={cn("flex items-center gap-3", wrap && "flex-wrap")}>{children}</div>;
}

export function Stack({ children }: { children: ReactNode }) {
  return <div className="grid gap-4">{children}</div>;
}

const BUTTON_LOOK = {
  box: "inline-flex h-9 min-w-9 items-center justify-center border border-border-strong bg-surface-raised px-3 text-caption whitespace-nowrap text-content-primary transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-50",
  /** No box of its own: the children draw it. A loop's step bar is a row of these. */
  bare: "group grid h-11 min-w-6 cursor-pointer items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
};

export function Button({
  children,
  onClick,
  disabled,
  label,
  look = "box",
  style,
  current,
  pressed,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  /** Accessible name when the visible text is a symbol. */
  label?: string;
  look?: keyof typeof BUTTON_LOOK;
  style?: CSSProperties;
  /** Marks the step being shown, in a row of steps. */
  current?: boolean;
  /** For an on/off button, such as a like. */
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      className={BUTTON_LOOK[look]}
      style={style}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-current={current ? "step" : undefined}
      aria-pressed={pressed}
    >
      {children}
    </button>
  );
}

/** A one-line outcome. Announced to screen readers when it changes. */
export function Note({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <p className={cn("border-l-2 bg-surface-sunken px-4 py-3 text-body", NOTE_TONE[tone])} aria-live="polite">
      {children}
    </p>
  );
}

export { easeInOut, easeOut, LoopPlayer, ramp, Tick, type Beat, type Loop } from "./loop.tsx";
