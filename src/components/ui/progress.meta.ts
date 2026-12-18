import type { ComponentMeta } from "./meta";

export const progressMeta = {
  component: "Progress",
  whenNotToUse: [],
  aliases: ["progress bar"],
  replaces: ["progress"],
  example: '<Progress value={done} max={total} aria-label="Session progress" />',
} satisfies ComponentMeta;
