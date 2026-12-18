import type { ComponentMeta } from "./meta";

export const buttonMeta = {
  component: "Button",
  whenNotToUse: [
    {
      when: "Going to another page",
      why: "A Button announces an action. Navigation is a link, so it can open in a new tab and shows its address.",
      instead: "<a> or the router's link",
    },
  ],
  limits: {
    maxLabelChars: 24,
    maxPerView: { prop: "variant", value: "default", max: 1, omittedMatches: true },
  },
  aliases: ["CTA", "action"],
  replaces: ["button"],
  example: '<Button onClick={reveal}><KeyHint keys="Space">Show answer</KeyHint></Button>',
} satisfies ComponentMeta;
