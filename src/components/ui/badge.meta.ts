import type { ComponentMeta } from "./meta";

export const badgeMeta = {
  component: "Badge",
  whenNotToUse: [],
  limits: { maxLabelChars: 16 },
  aliases: ["tag", "chip", "status"],
  example: '<Badge variant="outline">Learning</Badge>',
} satisfies ComponentMeta;
