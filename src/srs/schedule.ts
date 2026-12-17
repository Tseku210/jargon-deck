// The scheduler, shared by the Worker (the source of truth) and the browser
// (interval previews on the grade buttons). Pure: `now` is always passed in.
import {
  dateChrono,
  defineScheduler,
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerStatsMiddleware,
} from "ts-fsrs";
import { FSRS7Model, migrateFSRS7Parameters } from "ts-fsrs/models/fsrs-7";
import type { Grade, Settings, StoredFsrs } from "./model.ts";

// The same middleware stack as ts-fsrs's DefaultScheduler, built synchronously.
const definition = defineScheduler({ model: FSRS7Model, chrono: dateChrono }).use(
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerStatsMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware,
);

const create = (desiredRetention: number) =>
  definition.create({
    config: {
      fractionalDays: true,
      weights: migrateFSRS7Parameters(),
      desiredRetention,
      enableShortTerm: true,
      learningSteps: ["1m", "10m"],
      relearningSteps: ["10m"],
      numRelearningSteps: 1,
      // FSRS-7 would otherwise jump a new card straight to days on Good,
      // and the learning steps would never bring it back in the session.
      allowModelOverride: false,
      enableFuzz: false,
      maximumInterval: 36_500,
    },
  });

type Scheduler = ReturnType<typeof create>;
type FsrsCard = ReturnType<Scheduler["newCard"]>;

const schedulers = new Map<number, Scheduler>();
const schedulerFor = (settings: Pick<Settings, "desiredRetention">): Scheduler => {
  let s = schedulers.get(settings.desiredRetention);
  if (!s) {
    s = create(settings.desiredRetention);
    schedulers.set(settings.desiredRetention, s);
  }
  return s;
};

const serialize = (c: FsrsCard): StoredFsrs => ({
  ...c,
  state: c.state as StoredFsrs["state"],
  dueAt: c.dueAt.getTime(),
  lastReviewAt: c.lastReviewAt ? c.lastReviewAt.getTime() : null,
});

const parse = (c: StoredFsrs): FsrsCard =>
  ({
    ...c,
    dueAt: new Date(c.dueAt),
    lastReviewAt: c.lastReviewAt === null ? null : new Date(c.lastReviewAt),
  }) as FsrsCard;

/** A card nobody has reviewed yet, due at `now`. */
export function newCard(cardId: string, now: number, settings: Pick<Settings, "desiredRetention">): StoredFsrs {
  return serialize(schedulerFor(settings).newCard({ now: new Date(now), cardId }));
}

/** The card after one grade. `due` is the value for the cards.due column. */
export function review(
  card: StoredFsrs,
  grade: Grade,
  now: number,
  settings: Pick<Settings, "desiredRetention">,
): { card: StoredFsrs; due: number } {
  const next = serialize(schedulerFor(settings).review({ card: parse(card), grade, now: new Date(now) }).card);
  return { card: next, due: next.dueAt };
}

/** What each grade would do, as a short label for its button: "1m", "10m", "3d". */
export function preview(
  card: StoredFsrs,
  now: number,
  settings: Pick<Settings, "desiredRetention">,
): Record<Grade, string> {
  const out = {} as Record<Grade, string>;
  for (const item of schedulerFor(settings).preview({ card: parse(card), now: new Date(now) })) {
    out[item.grade as Grade] = formatInterval(item.card.dueAt.getTime() - now);
  }
  return out;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function formatInterval(ms: number): string {
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / MINUTE))}m`;
  if (ms < DAY) return `${Math.round(ms / HOUR)}h`;
  if (ms < 30 * DAY) return `${Math.round(ms / DAY)}d`;
  if (ms < 365 * DAY) return `${Math.round(ms / (30 * DAY))}mo`;
  return `${(ms / (365 * DAY)).toFixed(1)}y`;
}
