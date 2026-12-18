import type { ComponentMeta } from "./meta";

export const inputMeta = {
  component: "Input",
  whenNotToUse: [],
  aliases: ["text field", "search box"],
  replaces: ["input"],
  example: '<Input type="search" placeholder="Search terms" aria-label="Search terms" />',
} satisfies ComponentMeta;
