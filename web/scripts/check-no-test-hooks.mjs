// Post-build step (SPEC-034 D4, T-068): fails a build whose output still carries test-only code. Next inlines a
// NEXT_PUBLIC_ variable only when it is set, so next.config.ts always defines the test flags and the code reads them
// literally; a build that still names a flag kept a runtime lookup, and the test code behind it shipped. Two kinds of
// marker:
//   - a test flag's name: never in any build, since every flag is defined and folds away;
//   - the scripted model's window hook and labels: only in the builds that ask for the scripted model
//     (NEXT_PUBLIC_TEST_FAKE_MODEL=1, set by scripts/build-fake-model.mjs and scripts/build-metrics-on.mjs).
// Run from web/ as `node scripts/check-no-test-hooks.mjs <outDir>`; `npm run build` runs it on out/ after the MedCPT
// check, so it also runs inside every test build with that build's flags. Exit 0 = clean, 1 = a marker found or no
// JavaScript to check.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

/** Test-only build flags that next.config.ts always defines, so their names never survive a build. */
const FLAGS = [
  "NEXT_PUBLIC_TEST_FAKE_MODEL",
  "NEXT_PUBLIC_TEST_SHOW_ANSWER",
  "NEXT_PUBLIC_TEST_SHOW_METRICS",
  "NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S",
  "NEXT_PUBLIC_ANSWER_EVAL_HOOK",
];

/** Text only the scripted test model and its window hook contain (components/answer/test-model.ts, shared-model.ts). */
const SCRIPTED_MARKERS = ["__loadSharedModel", "0.71 (95% CI 0.69-0.73)"];

/**
 * Returns the problems in a build's output folder; an empty list means it passes.
 * @param {string} outDir The build's output folder.
 * @param {{ scriptedModel: boolean }} opts Whether this build asked for the scripted model.
 * @returns {string[]}
 */
export function testHookProblems(outDir, opts) {
  if (!existsSync(outDir)) return [`${outDir}: no such folder`];
  const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.(m?js)$/.test(e.name))
    .map((e) => join(e.parentPath, e.name));
  if (files.length === 0) return [`${outDir}: no JavaScript files to check`];
  const markers = opts.scriptedModel ? FLAGS : [...FLAGS, ...SCRIPTED_MARKERS];
  const problems = [];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    const rel = relative(outDir, file).split(sep).join("/");
    for (const m of markers) if (text.includes(m)) problems.push(`${rel}: contains ${m}`);
  }
  return problems;
}

const outDir = process.argv[2];
if (!outDir) {
  console.error("usage: node scripts/check-no-test-hooks.mjs <outDir>");
  process.exit(1);
}
const scriptedModel = process.env.NEXT_PUBLIC_TEST_FAKE_MODEL === "1";
const problems = testHookProblems(outDir, { scriptedModel });
if (problems.length > 0) {
  console.error(`check-no-test-hooks: ${problems.length} problem(s) in ${outDir} (SPEC-034 D4):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`check-no-test-hooks: ${outDir} is clean${scriptedModel ? " (scripted-model test build)" : ""}`);
