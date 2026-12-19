import { useHotkey } from "@tanstack/react-hotkeys";
import { useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { KeyHint } from "@/components/ui/key-hint";
import { cn } from "@/lib/utils";
import { deckLabel, terms } from "../content/index.ts";
import { useNow } from "../hooks.ts";
import { Link, navigate } from "../router.tsx";
import { newTermsLeft, nextItems } from "../srs/queue.ts";
import { progress } from "../store.ts";
import { relativeDue, startOfLocalDay } from "../time.ts";
import { cellStatus, LEVELS, plural, termCells, waitingSummary, type Cell, type Level } from "./today/map.ts";

export function TodayPage() {
  const { cards, settings } = progress();
  const now = useNow();
  const startOfDay = startOfLocalDay(now);
  const items = nextItems({ terms, cards, settings, now, startOfDay });

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-title">Today</h1>
      {items.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Start />
          <p className="tabular-nums">{waitingSummary(items, now)}</p>
        </div>
      ) : (
        <AllDone now={now} startOfDay={startOfDay} />
      )}
      <TermMap cells={termCells(terms, cards, items)} now={now} />
    </div>
  );
}

/** Enter on a focused link or button does that control's own job. */
const onControl = () => !!document.activeElement?.closest("a, button");

function Start() {
  useHotkey("Enter", () => navigate("/review"), { enabled: () => !onControl(), meta: { name: "Start review", group: "Today" } });
  return (
    <Link href="/review" data-slot="button" className={cn(buttonVariants({ size: "lg" }), "pointer-coarse:h-11 pointer-coarse:px-4")} aria-keyshortcuts="Enter">
      <KeyHint keys="Enter">Start</KeyHint>
    </Link>
  );
}

function AllDone({ now, startOfDay }: { now: number; startOfDay: number }) {
  const { cards, settings } = progress();
  const reviewed = cards.filter((c) => (c.fsrs.lastReviewAt ?? 0) >= startOfDay).length;
  const upcoming = cards.filter((c) => !c.suspended && c.due > now).map((c) => c.due);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-lead">All done for today</p>
      <p className="font-sans text-content-secondary">
        {reviewed > 0 && `${plural(reviewed, "card")} reviewed. `}
        {upcoming.length > 0 ? `The next one is due ${relativeDue(Math.min(...upcoming), now)}. ` : "No cards are scheduled. "}
        {/* Another deck adds nothing today once the daily limit is reached. */}
        {newTermsLeft({ cards, settings, startOfDay }) === 0 ? (
          "You have reached today’s limit for new terms."
        ) : (
          <>
            For more new terms, turn on a deck in the{" "}
            <Link href="/terms" className="text-accent underline underline-offset-4">
              Library
            </Link>
            .
          </>
        )}
      </p>
    </div>
  );
}

const FILL: Record<Level, string> = { new: "h-0", learning: "h-1/3", review: "h-2/3", known: "h-full" };

function Box({ level, waiting = false, suspended = false }: { level: Level; waiting?: boolean; suspended?: boolean }) {
  return (
    <span className={cn("flex size-6 flex-col justify-end border border-border-strong", suspended && "border-dashed", waiting && "border-accent")}>
      <span className={cn(FILL[level], waiting ? "bg-accent" : "bg-content-secondary")} />
    </span>
  );
}

/** Every term as one cell. The fill is how well it holds; blue is waiting today. */
function TermMap({ cells, now }: { cells: Cell[]; now: number }) {
  const grid = useRef<HTMLDivElement>(null);
  // Nothing is named until you pick a cell: a waiting term may be the answer to the next card.
  const [picked, setPicked] = useState<number | null>(null);
  const at = picked ?? Math.max(0, cells.findIndex((c) => c.waiting));
  const cell = picked === null ? null : cells[picked];
  const started = cells.filter((c) => c.level !== "new").length;
  const known = cells.filter((c) => c.level === "known").length;

  const links = () => [...(grid.current?.querySelectorAll<HTMLAnchorElement>("a") ?? [])];
  const inGrid = () => !!grid.current?.contains(document.activeElement);
  // The first press goes to the cell that is picked, the next ones move from there.
  const move = (step: number) => {
    const to = inGrid() ? at + step : at;
    links()[to]?.focus();
  };
  /** How many cells the window width fits in a row. */
  const perRow = () => {
    const all = links();
    const second = all.findIndex((l) => l.offsetTop > all[0].offsetTop);
    return second === -1 ? all.length : second;
  };

  useHotkey("J", () => move(1), { meta: { name: "Next term", group: "Today" } });
  useHotkey("K", () => move(-1), { meta: { name: "Previous term", group: "Today" } });
  useHotkey("ArrowDown", () => move(perRow()), { meta: { name: "Term below", group: "Today" } });
  useHotkey("ArrowUp", () => move(-perRow()), { meta: { name: "Term above", group: "Today" } });

  return (
    <section className="flex flex-col gap-4" aria-label="Every term">
      <p className="text-content-secondary tabular-nums">
        <span className="text-content-primary">{started}</span> of {cells.length} terms started, <span className="text-content-primary">{known}</span> known
      </p>
      {/* Above the cells, so a finger on the map doesn't cover it. */}
      <div className="flex min-h-16 items-center justify-between gap-4 border-y border-border-default py-2">
        {cell ? (
          <>
            <div className="min-w-0">
              <p className="truncate">{cell.term.name}</p>
              <p className="truncate text-caption text-content-tertiary tabular-nums">
                {cellStatus(cell, now)} · {deckLabel(cell.term.deck)}
              </p>
            </div>
            <Link
              href={`/terms/${cell.term.slug}`}
              className="hidden min-h-11 shrink-0 items-center text-accent underline underline-offset-4 pointer-coarse:flex"
            >
              Open
            </Link>
          </>
        ) : (
          <p className="text-content-tertiary">Pick a cell to see its term</p>
        )}
      </div>
      <div ref={grid} className="-mx-0.5 flex flex-wrap" role="group" aria-label={`${cells.length} terms. J and K move, Enter opens.`}>
        {cells.map((c, n) => (
          <Link
            key={c.term.slug}
            href={`/terms/${c.term.slug}`}
            tabIndex={n === at ? 0 : -1}
            aria-label={`${c.term.name}, ${cellStatus(c, now)}${c.waiting ? ", waiting today" : ""}`}
            onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(n)}
            onFocus={() => setPicked(n)}
            onClick={(e) => {
              // A finger can't hover, so a tap names the cell and Open goes there. `detail` is 0 for a keyboard.
              if (e.detail === 0 || !window.matchMedia("(pointer: coarse)").matches) return;
              e.preventDefault();
              setPicked(n);
            }}
            className={cn(
              "p-0.5 outline-none focus-visible:outline-accent",
              n === picked && "relative outline-2 -outline-offset-1 outline-content-primary outline-solid",
            )}
          >
            <Box {...c} />
          </Link>
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-caption text-content-secondary" aria-label="What the cells mean">
        {(Object.keys(LEVELS) as Level[]).map((level) => (
          <li key={level} className="flex items-center gap-2">
            <Box level={level} />
            {level === "known" ? "Known, holds 3 weeks or more" : LEVELS[level]}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <Box level="review" waiting />
          Waiting today
        </li>
      </ul>
    </section>
  );
}
