import { Button } from "@/components/ui/button";
import { KeyHint } from "@/components/ui/key-hint";
import type { Term } from "../../content/types.ts";

export function UndoButton({ onUndo, busy }: { onUndo?: () => void; busy: boolean }) {
  if (!onUndo) return null;
  return (
    <Button variant="ghost" onClick={onUndo} disabled={busy} aria-keyshortcuts="U">
      <KeyHint keys="U">Undo</KeyHint>
    </Button>
  );
}

export function Heading({ term }: { term: Term }) {
  const aliases = term.kind === "authored" ? term.aliases : undefined;
  return (
    <div className="flex flex-col gap-1">
      <h1 className="font-mono text-display break-words text-content-primary">{term.name}</h1>
      {aliases && <p className="font-mono text-caption text-content-tertiary">ALSO {aliases.join(", ")}</p>}
    </div>
  );
}

