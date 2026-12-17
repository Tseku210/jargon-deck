// Lenient matching of a typed answer against a term's name and aliases.

const normalize = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

/** Case, spacing and punctuation never matter; one typo in five letters is forgiven. */
export function matchesTerm(answer: string, names: string[]): boolean {
  const a = normalize(answer);
  if (a === "") return false;
  return names.some((name) => {
    const n = normalize(name);
    return a === n || editDistance(a, n) <= Math.floor(n.length / 5);
  });
}
