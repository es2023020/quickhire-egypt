// The email module is copied into each api/ function that sends mail, for the
// same reason the rate limiter is: an imported module is not bundled the way the
// app is and the function dies at runtime.
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "api/_email.ts";
const TARGETS = ["api/apply.ts", "api/employer.ts", "api/offer-page.ts"];
const BEGIN = "// ─── email: generated from api/_email.ts, do not edit here ───";
const END = "// ─── end email ───";

const body = readFileSync(SOURCE, "utf8")
  .split("\n")
  .filter((line) => !line.startsWith("import ") || line.includes("node:crypto"))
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
    console.error(`${target}: email markers missing`);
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
if (check && !bad) console.log("email copies are in sync");
