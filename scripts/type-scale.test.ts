import { describe, expect, test } from "vitest";
import { readDesign } from "./ds-theme.ts";
import { cn, TYPE_SCALE } from "../src/lib/utils.ts";

describe("cn", () => {
  const sizes = Object.keys(readDesign().typography);

  test("knows every DESIGN.md type size", () => {
    expect([...TYPE_SCALE].sort()).toEqual([...sizes].sort());
  });

  test.each(sizes)("keeps text-%s next to a text color", (size) => {
    expect(cn(`text-${size}`, "text-accent")).toBe(`text-${size} text-accent`);
  });

  test("a later type size replaces an earlier one", () => {
    expect(cn("text-caption", "text-content-primary", "text-body")).toBe("text-content-primary text-body");
  });
});
