// The rate limiter has to exist inside each serverless function: a file imported
// from api/ is not bundled the way the app is, and the function dies at runtime
// (learned the hard way - see the 500 on /api/track on 13 Dec 2026).
//
// api/_ratelimit.ts stays the single source. This script copies its body into
// every function that needs it, between markers, and --check fails the build if
// a copy has drifted.
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "api/_ratelimit.ts";
const TARGETS = ["api/apply.ts", "api/upload.ts", "api/track.ts"];
const BEGIN = "// ─── rate limiting: generated from api/_ratelimit.ts, do not edit here ───";
const END = "// ─── end rate limiting ───";

const body = readFileSync(SOURCE, "utf8")
  .split("\n")
  .filter((line) => !line.startsWith("import "))
  .map((line) => line.replace(/^export /, ""))
  .join("\n")
  .trim();

const block = `${BEGIN}\n${body}\n${END}`;

const check = process.argv.includes("--check");
let bad = 0;

for (const target of TARGETS) {
  const text = readFileSync(target, "utf8");
  const start = text.indexOf(BEGIN);
  const end = text.indexOf(END);
  if (start === -1 || end === -1) {
    console.error(`${target}: rate limit markers missing`);
    bad++;
    continue;
  }
  const current = text.slice(start, end + END.length);
  if (current === block) {
    if (check) console.log(`${target}: in sync`);
    continue;
  }
  if (check) {
    console.error(`${target}: out of sync with ${SOURCE}`);
    bad++;
    continue;
  }
  writeFileSync(target, text.slice(0, start) + block + text.slice(end + END.length));
  console.log(`${target}: updated`);
}

if (check && bad) process.exit(1);
if (check && !bad) console.log("rate limiting copies are in sync");
