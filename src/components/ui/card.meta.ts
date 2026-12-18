import type { ComponentMeta } from "./meta";

export const cardMeta = {
  component: "Card",
  whenNotToUse: [],
  aliases: ["panel", "review card"],
  example: "<Card><CardHeader><CardTitle>Available-to-promise</CardTitle></CardHeader><CardContent>…</CardContent></Card>",
} satisfies ComponentMeta;
