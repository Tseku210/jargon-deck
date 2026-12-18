import { formatForDisplay, type Hotkey } from "@tanstack/react-hotkeys";
import { cn } from "@/lib/utils";

// Spelled out: the bracket style reads better with words than with ␣ and ↵.
const WORDS: Record<string, string> = { Space: "Space", Enter: "Enter", Escape: "Esc" };

/** A mono `[KEY] LABEL` hint, shown beside every action that has a key. `keys` is a TanStack Hotkeys string. */
function KeyHint({ keys, children, className }: { keys: Hotkey; children?: React.ReactNode; className?: string }) {
  const label = (typeof keys === "string" ? WORDS[keys] : undefined) ?? formatForDisplay(keys);
  return (
    <span data-slot="key-hint" className={cn("inline-flex items-baseline gap-1.5 font-mono text-caption uppercase", className)}>
      <kbd className="font-mono text-content-tertiary pointer-coarse:hidden group-data-[slot=button]/button:text-current group-data-[slot=button]/button:opacity-70">[{label}]</kbd>
      {children != null && <span>{children}</span>}
    </span>
  );
}

export { KeyHint };
