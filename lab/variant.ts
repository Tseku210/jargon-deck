/** What a demo in the lab says about itself. Exported as `variant` beside the demo component. */
export type Variant = {
  /** One or two words, shown in the picker. */
  name: string;
  /** What makes this demo different from the others, in one line. */
  idea: string;
  /** The line under an interactive demo: what to notice. A loop's captions are its beats. */
  caption?: string;
};
