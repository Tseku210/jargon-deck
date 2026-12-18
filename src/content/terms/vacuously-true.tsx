import { lazy } from "react";
import { slug, type AuthoredTerm } from "../types";

export default {
  kind: "authored",
  slug: slug("vacuously-true"),
  name: "Vacuously true",
  deck: "Logic",
  definition: "A rule like “every one of them is X” counts as true when there are none of them, because nothing can break the rule.",
  example: "“Every cookie in this jar has chocolate chips” is true for an empty jar. There is no cookie without chips.",
  cues: [
    "A check says “all orders are paid” and passes for a customer who has no orders at all.",
    "A test asserts every item in the list is valid. It stays green after a bug makes the list empty.",
    "Should “all tasks done” show a checkmark on a project that has no tasks yet?",
  ],
  askAgent:
    "Find every every() or “all of” check whose list can be empty. For each, decide whether empty should pass, and add a length check or a test where it should not.",
  sources: [
    { label: "Wikipedia: Vacuous truth", url: "https://en.wikipedia.org/wiki/Vacuous_truth" },
    {
      label: "MDN: Array.prototype.every()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every",
    },
  ],
  Demo: lazy(() => import("./vacuously-true.demo")),
} satisfies AuthoredTerm;
