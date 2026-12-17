import { expect, test } from "vitest";
import { matchesTerm } from "./answer.ts";

const atp = ["Available-to-promise", "ATP"];

test.each(["available to promise", "AVAILABLE-TO-PROMISE!", "atp", "A.T.P.", "availble to promise"])(
  "accepts %j",
  (answer) => expect(matchesTerm(answer, atp)).toBe(true),
);

test.each(["", "on hand", "atm", "available"])("rejects %j", (answer) => expect(matchesTerm(answer, atp)).toBe(false));
