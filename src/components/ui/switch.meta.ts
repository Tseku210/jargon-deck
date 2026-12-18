import type { ComponentMeta } from "./meta";

export const switchMeta = {
  component: "Switch",
  whenNotToUse: [
    {
      when: "Flipping between two views in a demo",
      why: "A Switch is a setting that is saved, like a deck being on. A demo view is not saved.",
      instead: "<ToggleGroup>",
    },
  ],
  aliases: ["toggle setting", "on/off"],
  replaces: ['input type="checkbox"'],
  example: '<Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Commerce backend deck" />',
} satisfies ComponentMeta;
