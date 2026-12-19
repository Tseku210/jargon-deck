import { slug, type AuthoredTerm } from "../types";
import PerceivedLatencyDemo from "./perceived-latency.demo";

export default {
  kind: "authored",
  slug: slug("perceived-latency"),
  name: "Perceived latency",
  deck: "Interaction",
  definition:
    "How long a wait feels to the person waiting. If the screen reacts right away, the wait feels shorter, even when the work takes just as long.",
  example: "An elevator button lights up the moment you press it. The elevator is no faster, but you know it heard you.",
  cues: [
    "People double-click Save because nothing changes for a second, and now you get duplicate records.",
    "The server answers in 300 ms, yet users still call the app sluggish.",
    "Should the like button wait for the API before it turns red, or turn red at once?",
  ],
  askAgent:
    "List every action where the screen waits for the server before it reacts. For each, show the result or a pending state on the first frame, and say which ones are safe to roll back on error.",
  sources: [
    {
      label: "MDN: Perceived performance",
      url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Performance/Perceived_performance",
    },
    { label: "Nielsen Norman Group: Response times, the 3 important limits", url: "https://www.nngroup.com/articles/response-times-3-important-limits/" },
  ],
  Demo: PerceivedLatencyDemo,
  demoCaption: "Click both hearts. Both apps take 1.2 s to save. Only one makes you sit through it.",
} satisfies AuthoredTerm;
