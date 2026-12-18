// Design-system validator. Reads every rule from DESIGN.md and src/components/ui/*.meta.ts,
// and runs Oxlint once so lint and validator findings come back as one list.
//
//   npx tsx scripts/ds-validate.ts           whole codebase; lowers the baseline when things got fixed
//   npx tsx scripts/ds-validate.ts --ci      whole codebase; never writes the baseline
//   npx tsx scripts/ds-validate.ts --hook    one file, path read from the Claude Code hook JSON on stdin
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import type { ComponentMeta } from "../src/components/ui/meta.ts";
import { generateTheme, readDesign, ROOT, THEME_PATH, type Design } from "./ds-theme.ts";

type Finding = { file: string; line: number; rule: string; text: string; message: string };
type Baseline = Record<string, number>;

const UI_DIR = "src/components/ui";
const BASELINE_PATH = join(ROOT, "ds-baseline.json");
const LINT_RULES_WITH_BASELINE = new Set(["shadcn/no-restyle", "shadcn/no-raw-colors", "shadcn/no-arbitrary-values"]);
const PALETTE = /\b(?:bg|text|border|ring|outline|fill|stroke|divide|from|via|to|accent|caret|decoration|placeholder|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\b(?:bg|text|border|ring|fill|stroke)-(?:white|black)\b/g;
const RAW_COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\([^)]*\)/g;

// ---------- reading the system ----------

async function readMetas(): Promise<{ meta: ComponentMeta; file: string }[]> {
  const dir = join(ROOT, UI_DIR);
  const files = readdirSync(dir).filter((f) => f.endsWith(".meta.ts"));
  const out: { meta: ComponentMeta; file: string }[] = [];
  for (const f of files) {
    const mod = (await import(join(dir, f))) as Record<string, ComponentMeta>;
    for (const meta of Object.values(mod)) out.push({ meta, file: `${UI_DIR}/${f.replace(".meta.ts", ".tsx")}` });
  }
  return out;
}

function listUiFiles(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(path);
      else if (isUiFile(path)) out.push(path);
    }
  };
  walk("src");
  return out;
}

function isUiFile(path: string): boolean {
  return path.startsWith("src/") && /\.(tsx|css)$/.test(path) && path !== "src/theme.css";
}

// ---------- colors ----------

type Lch = [number, number, number];

function hexToOklch(hex: string): Lch | null {
  let h = hex.slice(1);
  if (h.length === 3 || h.length === 4) h = [...h.slice(0, 3)].map((c) => c + c).join("");
  if (h.length !== 6 && h.length !== 8) return null;
  const lin = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const [r, g, b] = lin;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

function parseColor(raw: string): Lch | null {
  if (raw.startsWith("#")) return hexToOklch(raw);
  const m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/.exec(raw);
  if (!m) return null;
  return [Number(m[1]) / (m[2] ? 100 : 1), Number(m[3]), Number(m[4])];
}

/** The Part 1 merge threshold: close enough to be the same token. */
function sameColor(a: Lch, b: Lch): boolean {
  if (Math.abs(a[0] - b[0]) > 0.02 || Math.abs(a[1] - b[1]) > 0.02) return false;
  if (a[1] < 0.02 && b[1] < 0.02) return true;
  const dh = Math.abs(a[2] - b[2]);
  return Math.min(dh, 360 - dh) <= 10;
}

function rolesMatching(d: Design, raw: string): string[] {
  const c = parseColor(raw);
  if (!c) return [];
  const roles = new Set<string>();
  for (const [role, modes] of Object.entries(d.roles)) {
    for (const prim of Object.values(modes)) {
      const p = parseColor(d.primitives[prim]);
      if (p && sameColor(c, p)) roles.add(role);
    }
  }
  return [...roles];
}

// ---------- JSX scanning ----------

/** Every opening tag `<Name ...>` in the source, with its attribute text and line. */
function* openingTags(src: string, name: string): Generator<{ attrs: string; line: number; end: number }> {
  const re = new RegExp(`<${name}(?=[\\s/>])`, "g");
  for (let m = re.exec(src); m; m = re.exec(src)) {
    let i = m.index + m[0].length;
    let depth = 0;
    let quote = "";
    for (; i < src.length; i++) {
      const ch = src[i];
      if (quote) {
        if (ch === quote) quote = "";
      } else if (ch === '"' || ch === "'" || ch === "`") quote = ch;
      else if (ch === "{") depth++;
      else if (ch === "}") depth--;
      else if (ch === ">" && depth === 0) break;
    }
    yield { attrs: src.slice(m.index + m[0].length, i), line: lineOf(src, m.index), end: i + 1 };
  }
}

function lineOf(src: string, index: number): number {
  return src.slice(0, index).split("\n").length;
}

function attr(attrs: string, prop: string): string | undefined {
  const m = new RegExp(`\\b${prop}=(?:"([^"]*)"|'([^']*)'|\\{\\s*["'\`]([^"'\`]*)["'\`]\\s*\\})`).exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3]) : undefined;
}

// ---------- checks ----------

function checkFile(file: string, src: string, d: Design, metas: { meta: ComponentMeta; file: string }[]): Finding[] {
  const out: Finding[] = [];
  const add = (index: number, rule: string, text: string, message: string) =>
    out.push({ file, line: lineOf(src, index), rule, text, message });

  // Raw colors. A component may not hardcode one either.
  for (const m of src.matchAll(RAW_COLOR)) {
    const roles = rolesMatching(d, m[0]);
    const hint =
      roles.length === 1
        ? `${m[0]} matches ${roles[0]}: use the ${roles[0]} role.`
        : roles.length > 1
          ? `${m[0]} matches ${roles.join(", ")}: choose the role by its job in DESIGN.md.`
          : `${m[0]} is not a token. Pick the role whose job fits in DESIGN.md.`;
    add(m.index, "ds/raw-color", m[0], hint);
  }

  // Deprecated and missing tokens, by class name.
  const deprecated = new Map<string, string>();
  for (const [alias, role] of Object.entries(d.aliases)) deprecated.set(alias, role);
  for (const m of src.matchAll(/(?<=[\s"'`:])(?:bg|text|border|ring|outline|fill|stroke|divide|placeholder|caret|accent)-([a-z-]+)(?=[\s"'`/])/g)) {
    const role = deprecated.get(m[1]);
    // `accent` is both our role and a shadcn alias name; only the `-foreground` alias is deprecated.
    if (role && !(m[1] in d.roles)) {
      const fix = m[0].replace(m[1], role);
      add(m.index, "ds/deprecated-token", m[0], `${m[1]} is a deprecated shadcn alias in DESIGN.md: use ${fix}.`);
    }
  }
  for (const [kind, map] of [
    ["text", d.scaleAliases.text],
    ["rounded", d.scaleAliases.rounded],
  ] as const) {
    for (const m of src.matchAll(new RegExp(`(?<=[\\s"'\`:])${kind}-(${Object.keys(map).join("|")})(?=[\\s"'\`/])`, "g"))) {
      add(m.index, "ds/deprecated-token", m[0], `${m[0]} is a deprecated shadcn size in DESIGN.md: use ${kind}-${map[m[1]]}.`);
    }
  }
  for (const m of src.matchAll(PALETTE)) {
    add(m.index, "ds/unknown-token", m[0], `${m[0]} is Tailwind's palette, which DESIGN.md removes: use a role (text-content-*, bg-surface-*, border-border-*, accent, danger).`);
  }

  if (!file.endsWith(".tsx")) return out;

  for (const { meta, file: own } of metas) {
    const atCallSite = file !== own;

    // Raw elements a component replaces.
    if (atCallSite && file.startsWith(UI_DIR) === false) {
      for (const r of meta.replaces ?? []) {
        const [tag, ...attrParts] = r.split(" ");
        const need = attrParts.join(" ");
        for (const t of openingTags(src, tag)) {
          if (need && !t.attrs.includes(need)) continue;
          if (!need && metas.some((o) => o.meta.replaces?.some((x) => x.startsWith(`${tag} `) && t.attrs.includes(x.slice(tag.length + 1))))) continue;
          out.push({ file, line: t.line, rule: "ds/raw-element", text: `<${r}>`, message: `<${r}> is replaced by <${meta.component}>. Example: ${meta.example}` });
        }
      }
    }
    if (!atCallSite) continue;
    // Only calls of this component, not another one with the same name (demo-kit has its own Button).
    const stem = own.slice(own.lastIndexOf("/") + 1, -".tsx".length);
    const imported = new RegExp(`import\\s*\\{[^}]*\\b${meta.component}\\b[^}]*\\}\\s*from\\s*["'][^"']*components/ui/${stem}["']`).test(src);
    if (!imported) continue;

    let primaries = 0;
    for (const t of openingTags(src, meta.component)) {
      // Label length, on literal string children.
      const max = meta.limits?.maxLabelChars;
      if (max && !t.attrs.trimEnd().endsWith("/")) {
        const child = /^([^<{]*)<\//.exec(src.slice(t.end))?.[1].trim();
        if (child && child.length > max) {
          out.push({ file, line: t.line, rule: "ds/label-length", text: child, message: `<${meta.component}> label is ${child.length} characters; shorten it to ${max}.` });
        }
      }
      const per = meta.limits?.maxPerView;
      if (per) {
        const v = attr(t.attrs, per.prop);
        if (v === per.value || (v === undefined && per.omittedMatches && !new RegExp(`\\b${per.prop}=`).test(t.attrs))) {
          primaries++;
          if (primaries > per.max) {
            out.push({ file, line: t.line, rule: "ds/max-per-view", text: `<${meta.component} ${per.prop}=${per.value}>`, message: `More than ${per.max} <${meta.component} ${per.prop}="${per.value}"> in this file. Keep ${per.max} and use another ${per.prop} for the rest.` });
          }
        }
      }
      // Allowed classes and style keys, where the metadata lists them.
      if (meta.allowedClasses) {
        const cls = attr(t.attrs, "className");
        for (const c of cls?.split(/\s+/).filter(Boolean) ?? []) {
          const base = c.split(":").pop()!;
          if (!meta.allowedClasses.some((a) => (a.endsWith("-") ? base.startsWith(a) : base === a))) {
            out.push({ file, line: t.line, rule: "ds/allowed-classes", text: c, message: `"${c}" is not allowed on <${meta.component}>. Allowed: ${meta.allowedClasses.join(", ")}.` });
          }
        }
      }
      if (meta.allowedStyles) {
        const style = /\bstyle=\{\{([^}]*)\}\}/.exec(t.attrs)?.[1] ?? "";
        for (const key of style.matchAll(/([A-Za-z]+)\s*:/g)) {
          if (!meta.allowedStyles.includes(key[1])) {
            out.push({ file, line: t.line, rule: "ds/allowed-styles", text: key[1], message: `style.${key[1]} is not allowed on <${meta.component}>. Allowed: ${meta.allowedStyles.join(", ")}.` });
          }
        }
      }
    }
  }
  return out;
}

function runOxlint(paths: string[]): { findings: Finding[]; failures: string[] } {
  // Oxlint reads scripts only; the CSS checks above cover stylesheets.
  const files = paths.filter((p) => !p.endsWith(".css"));
  if (files.length === 0) return { findings: [], failures: [] };
  let raw: string;
  try {
    raw = execFileSync("npx", ["oxlint", "--format", "json", ...files], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string; message: string };
    if (!err.stdout?.trim().startsWith("{")) return { findings: [], failures: [`oxlint failed to run: ${err.stderr || err.message}`] };
    raw = err.stdout;
  }
  const report = JSON.parse(raw) as {
    diagnostics: { message: string; code: string; severity: string; filename: string; labels: { span: { offset: number; length: number; line: number } }[] }[];
  };
  const findings: Finding[] = [];
  const failures: string[] = [];
  for (const diag of report.diagnostics) {
    const rule = diag.code.replace(/^(\w+)\((.+)\)$/, "$1/$2");
    const span = diag.labels[0]?.span;
    const file = relative(ROOT, join(ROOT, diag.filename));
    const line = span?.line ?? 0;
    if (LINT_RULES_WITH_BASELINE.has(rule)) {
      const src = readFileSync(join(ROOT, file), "utf8");
      const text = span ? src.slice(span.offset, span.offset + span.length) : diag.message;
      findings.push({ file, line, rule, text, message: diag.message });
    } else if (diag.severity === "error") {
      failures.push(`${file}:${line} ${rule} ${diag.message}`);
    }
  }
  return { findings, failures };
}

/** One mistake, one error: a validator finding on the same line and class as a lint finding adds its fix to the lint message. */
function dedupe(findings: Finding[]): Finding[] {
  const lint = findings.filter((f) => f.rule.startsWith("shadcn/"));
  return findings.filter((f) => {
    if (f.rule.startsWith("shadcn/")) return true;
    const same = lint.find((l) => l.file === f.file && l.line === f.line && l.message.includes(`"${f.text}"`));
    if (same) same.message += ` (${f.message})`;
    return !same;
  });
}

const key = (f: Finding) => `${f.file}|${f.rule}|${f.text}`;

function readBaseline(): Baseline {
  return existsSync(BASELINE_PATH) ? (JSON.parse(readFileSync(BASELINE_PATH, "utf8")) as Baseline) : {};
}

function writeBaseline(b: Baseline) {
  const sorted = Object.fromEntries(Object.entries(b).sort(([a], [z]) => a.localeCompare(z)));
  writeFileSync(BASELINE_PATH, `${JSON.stringify(sorted, null, 2)}\n`);
}

async function readHookPath(): Promise<string | null> {
  let input = "";
  for await (const chunk of process.stdin) input += chunk;
  const path = (JSON.parse(input || "{}") as { tool_input?: { file_path?: string } }).tool_input?.file_path;
  return path ? relative(ROOT, path) : null;
}

async function main() {
  const mode = process.argv.includes("--hook") ? "hook" : process.argv.includes("--ci") ? "ci" : "local";
  const errors: string[] = [];

  let files: string[];
  if (mode === "hook") {
    const path = await readHookPath();
    if (!path || !isUiFile(path) || !existsSync(join(ROOT, path))) {
      if (path === "DESIGN.md") checkTheme(errors);
      return finish(errors, mode);
    }
    files = [path];
  } else {
    files = listUiFiles();
  }

  checkTheme(errors);
  const d = readDesign();
  const metas = await readMetas();
  const lint = runOxlint(mode === "hook" ? files : ["src"]);
  errors.push(...lint.failures);

  const findings = dedupe([
    ...lint.findings.filter((f) => files.includes(f.file)),
    ...files.flatMap((f) => checkFile(f, readFileSync(join(ROOT, f), "utf8"), d, metas)),
  ]);

  // Compare with the baseline, per file, rule and text.
  const baseline = readBaseline();
  const present = new Map<string, number>();
  for (const f of findings) present.set(key(f), (present.get(key(f)) ?? 0) + 1);
  const seen = new Map<string, number>();
  for (const f of findings) {
    const k = key(f);
    seen.set(k, (seen.get(k) ?? 0) + 1);
    if (seen.get(k)! > (baseline[k] ?? 0)) errors.push(`${f.file}:${f.line} ${f.rule} ${f.message}`);
  }

  // A full run also owns entries for files that no longer exist, so deleting a legacy file clears them.
  const inScope = (k: string) => {
    const file = k.split("|")[0];
    return files.includes(file) || (mode !== "hook" && !existsSync(join(ROOT, file)));
  };
  const stale = Object.entries(baseline).filter(([k, n]) => inScope(k) && (present.get(k) ?? 0) < n);
  if (mode === "ci") {
    for (const [k, n] of stale) errors.push(`ds-baseline.json ds/stale-baseline "${k}" lists ${n}, ${present.get(k) ?? 0} present: run the validator locally and commit the smaller baseline.`);
  } else if (stale.length && errors.length === 0) {
    for (const [k] of stale) {
      const n = present.get(k) ?? 0;
      if (n === 0) delete baseline[k];
      else baseline[k] = n;
    }
    writeBaseline(baseline);
  }

  if (mode === "local" && process.argv.includes("--write-baseline")) {
    writeBaseline(Object.fromEntries(present));
    console.log(`Wrote ds-baseline.json with ${findings.length} entries.`);
    return;
  }
  finish(errors, mode);
}

function checkTheme(errors: string[]) {
  const current = existsSync(THEME_PATH) ? readFileSync(THEME_PATH, "utf8") : "";
  if (current !== generateTheme()) errors.push("src/theme.css:1 ds/theme-drift src/theme.css differs from DESIGN.md: run npx tsx scripts/ds-theme.ts.");
}

function finish(errors: string[], mode: string) {
  if (errors.length === 0) {
    if (mode !== "hook") console.log("Design system: no new errors.");
    return;
  }
  for (const e of errors) console.error(e);
  process.exit(mode === "hook" ? 2 : 1);
}

await main();
