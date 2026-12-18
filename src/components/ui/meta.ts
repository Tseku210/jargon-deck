/** The shape of every `<component>.meta.ts` file. Read by scripts/ds-validate.ts. */
export type ComponentMeta = {
  component: string;
  /** Choices between this component and another one on the list. */
  whenNotToUse: { when: string; why: string; instead: string }[];
  limits?: {
    /** Longest literal string child, in characters. */
    maxLabelChars?: number;
    /** At most `max` uses per file where `prop` equals `value`. `omittedMatches`: a call without the prop counts too. */
    maxPerView?: { prop: string; value: string; max: number; omittedMatches?: boolean };
  };
  aliases?: string[];
  /** Raw HTML elements this component replaces at call sites. */
  replaces?: string[];
  /** Classes a caller may pass in `className` (exact names or prefixes ending in `-`). */
  allowedClasses?: string[];
  /** Style keys a caller may pass in `style`. */
  allowedStyles?: string[];
  example: string;
};
