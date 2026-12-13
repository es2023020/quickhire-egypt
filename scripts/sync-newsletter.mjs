// The newsletter issue list has to live inside each serverless function. A file
// imported from src/ is not bundled the way the app is and the function dies at
// runtime, which has already cost us twice today. So src/content/newsletter/
// issues.json stays the source, and this copies it into the functions that need
// it between markers. --check fails the build when a copy has drifted.
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "src/content/newsletter/issues.json";
const TARGETS = ["api/offer-page.ts", "api/sitemap.ts"];
const BEGIN = "// ─── newsletter issues: generated from src/content/newsletter/issues.json, do not edit here ───";
const END = "// ─── end newsletter issues ───";

const issues = JSON.parse(readFileSync(SOURCE, "utf8"));
const block = `${BEGIN}\nconst NEWSLETTER_ISSUE_DATA: any[] = ${JSON.stringify(issues, null, 2)};\n${END}`;

const check = process.argv.includes("--check");
let bad = 0;

for (const target of TARGETS) {
  const text = readFileSync(target, "utf8");
  const start = text.indexOf(BEGIN);
  const end = text.indexOf(END);
  if (start === -1 || end === -1) {
    console.error(`${target}: newsletter markers missing`);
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
if (check && !bad) console.log("newsletter copies are in sync");
