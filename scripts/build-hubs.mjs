#!/usr/bin/env node
/**
 * Inlines src/content/job-hubs.json into the two serverless functions that need
 * it, so the hub pages are server-rendered with exactly the copy the React page
 * uses.
 *
 * Why a copy instead of an import: an api/ function is bundled on its own and a
 * shared import from src/ broke every Arabic page in production once before
 * (see the note in api/offer-page.ts). The block below is generated, never
 * hand-edited, and `--check` fails the build if the two drift.
 *
 *   npm run hubs:build     rewrite the blocks
 *   npm run check:hubs     fail if the blocks are stale
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "src/content/job-hubs.json");
const START = "// ─── job hubs: generated from src/content/job-hubs.json, do not edit here ───";
const END = "// ─── end job hubs ───";
const TARGETS = ["api/offer-page.ts", "api/sitemap.ts"];
const ANCHOR = "// ─── end newsletter issues ───";

const check = process.argv.includes("--check");

const data = JSON.parse(fs.readFileSync(DATA, "utf8"));
const hubs = Array.isArray(data.hubs) ? data.hubs : [];

// One line per hub keeps the generated block readable in a diff: a changed
// sentence shows up as a changed line, not a rewritten wall.
const body = hubs.map((hub) => `  ${JSON.stringify(hub)},`).join("\n");
const block = `${START}\nconst JOB_HUBS: any[] = [\n${body}\n];\n${END}`;

let stale = false;

for (const rel of TARGETS) {
  const file = path.join(ROOT, rel);
  const original = fs.readFileSync(file, "utf8");
  let next;

  if (original.includes(START) && original.includes(END)) {
    const from = original.indexOf(START);
    const to = original.indexOf(END) + END.length;
    next = `${original.slice(0, from)}${block}${original.slice(to)}`;
  } else {
    const at = original.indexOf(ANCHOR);
    if (at === -1) {
      console.error(`build-hubs: no anchor (${ANCHOR}) in ${rel}`);
      process.exit(1);
    }
    const cut = at + ANCHOR.length;
    next = `${original.slice(0, cut)}\n\n${block}${original.slice(cut)}`;
  }

  if (next === original) continue;
  stale = true;
  if (!check) fs.writeFileSync(file, next);
}

if (check) {
  if (stale) {
    console.error("check:hubs — api/offer-page.ts or api/sitemap.ts is out of date. Run: npm run hubs:build");
    process.exit(1);
  }
  console.log(`check:hubs — ${hubs.length} hubs, api blocks in sync.`);
} else {
  console.log(`hubs:build — wrote ${hubs.length} hubs into ${TARGETS.join(", ")}.`);
}
