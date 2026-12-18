import { cn } from "@/lib/utils";

const LABELS: Record<string, string> = { " ": "SPACE", Escape: "ESC", ArrowUp: "↑", ArrowDown: "↓", Enter: "ENTER" };

/** A mono `[KEY] LABEL` hint, shown beside every action that has a key. */
function KeyHint({ keys, children, className }: { keys: string; children?: React.ReactNode; className?: string }) {
  const key = LABELS[keys] ?? keys.toUpperCase();
  return (
    <span data-slot="key-hint" className={cn("inline-flex items-baseline gap-1.5 font-mono text-caption uppercase", className)}>
      <kbd className="font-mono text-content-tertiary">[{key}]</kbd>
      {children != null && <span className="text-content-primary">{children}</span>}
    </span>
  );
}

export { KeyHint };
