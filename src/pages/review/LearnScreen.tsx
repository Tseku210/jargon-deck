import { useHotkey } from "@tanstack/react-hotkeys";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { KeyHint } from "@/components/ui/key-hint";
import { Label, TermBody } from "../../components/term.tsx";
import type { QueueItem } from "../../srs/queue.ts";
import { Heading, UndoButton } from "./parts.tsx";

export type LearnItem = Extract<QueueItem, { type: "learn" }>;

export function LearnScreen({ item, busy, onStart, onUndo }: { item: LearnItem; busy: boolean; onStart: (item: LearnItem) => void; onUndo?: () => void }) {
  useHotkey("Enter", () => onStart(item), { enabled: !busy, meta: { name: "Start remembering", group: "Review" } });
  return (
    <Card>
      <CardContent>
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <Label>New term · {item.term.deck}</Label>
            <Heading term={item.term} />
          </div>
          <TermBody term={item.term} />
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={() => onStart(item)} disabled={busy} aria-keyshortcuts="Enter">
              <KeyHint keys="Enter">Start remembering</KeyHint>
            </Button>
            <UndoButton onUndo={onUndo} busy={busy} />
          </div>
          <p className="text-caption text-content-tertiary">Its cards come back as questions later in this session.</p>
        </div>
      </CardContent>
    </Card>
  );
}

