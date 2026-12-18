import { lazy } from "react";
import { slug, type AuthoredTerm } from "../types";

export default {
  kind: "authored",
  slug: slug("coyote-time"),
  name: "Coyote time",
  deck: "Interaction",
  definition:
    "A short moment after a game character runs off a ledge when pressing jump still works, so a press that is a little late is not ignored.",
  example: "In a platform game you run off a cliff and hit jump a split second too late, and the game lets you jump anyway.",
  cues: [
    "Players say the jump “ate” their press at the edge of a platform, but the input log shows the press arrived.",
    "The character must be touching the ground to jump. Should one frame after leaving it really count as “in the air”?",
    "A swipe that ends a few pixels past the target is rejected, and people swear they hit it.",
  ],
  askAgent:
    "Add coyote time to the jump: keep a timer that refills while grounded and counts down in the air, and allow the jump while it is above zero. Start at 100 ms and put the value in one constant.",
  sources: [
    { label: "GDQuest glossary: Coyote time", url: "https://www.gdquest.com/library/glossary/coyote_time" },
    {
      label: "GameSpot: Celeste dev explains how they made the game feel good",
      url: "https://www.gamespot.com/articles/celeste-dev-explains-how-they-made-their-game-feel/1100-6474775/",
    },
  ],
  Demo: lazy(() => import("./coyote-time.demo")),
} satisfies AuthoredTerm;
