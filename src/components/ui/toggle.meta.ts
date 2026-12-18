import type { ComponentMeta } from "./meta";

export const toggleMeta = {
  component: "Toggle",
  whenNotToUse: [
    {
      when: "Anywhere in a screen or demo",
      why: "Toggle is the building block of ToggleGroup and is not on the component list.",
      instead: "<ToggleGroup> for a view, <Switch> for a saved setting",
    },
  ],
  example: "Used only inside toggle-group.tsx.",
} satisfies ComponentMeta;
