import type { ComponentMeta } from "./meta";

export const keyHintMeta = {
  component: "KeyHint",
  whenNotToUse: [],
  limits: { maxLabelChars: 24 },
  aliases: ["kbd", "shortcut", "key hint"],
  replaces: ["kbd"],
  example: '<KeyHint keys="r">Review</KeyHint>',
} satisfies ComponentMeta;
