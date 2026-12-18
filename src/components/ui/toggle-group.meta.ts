import type { ComponentMeta } from "./meta";

export const toggleGroupMeta = {
  component: "ToggleGroup",
  whenNotToUse: [
    {
      when: "A setting that is saved, like a deck being on or a card suspended",
      why: "A ToggleGroup flips a view for the moment. A saved on/off setting reads as a Switch.",
      instead: "<Switch>",
    },
  ],
  limits: { maxLabelChars: 24 },
  aliases: ["segmented control", "before/after"],
  example: '<ToggleGroup value={[mode]} onValueChange={([m]) => setMode(m)}><ToggleGroupItem value="onHand">On hand</ToggleGroupItem><ToggleGroupItem value="atp">Available-to-promise</ToggleGroupItem></ToggleGroup>',
} satisfies ComponentMeta;
