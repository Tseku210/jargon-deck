import { createCn } from "cn/config";

/**
 * Class merging that knows our type scale. Without it, `text-title` reads as a
 * color and is dropped next to `text-accent`. The names follow `typography` in
 * DESIGN.md; scripts/type-scale.test.ts fails when the two differ.
 */
export const TYPE_SCALE = ["caption", "body", "lead", "title", "display"] as const;

export const cn = createCn({
  extend: { classGroups: { "font-size": [{ text: [...TYPE_SCALE] }] } },
});
