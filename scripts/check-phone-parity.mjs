// The Egyptian mobile rule exists in src/lib/phone.ts (canonical, used by the
// apply form and the track page) and inline in api/apply.ts and api/track.ts,
// because each serverless function is bundled on its own and cannot import
// from src/. This check fails if the copies stop matching the canonical file.
import { readFileSync } from "node:fs";

const files = ["src/lib/phone.ts", "api/apply.ts", "api/track.ts"];
const normalise = (src, name) => {
  const start = src.indexOf(`function ${name}(`);
  if (start === -1) throw new Error(`${name} not found`);
  const next = src.indexOf("\n}\n", start);
  const body = src.slice(start, next === -1 ? src.length : next + 3);
  return body.replace(/^export /gm, "").replace(/\s+/g, " ").trim();
};

const [canonical, ...copies] = files.map((f) => readFileSync(f, "utf8"));
let failed = false;

for (const name of ["normalizeEgyptMobile", "egyptMobileLookupForms"]) {
  const want = normalise(canonical, name);
  for (const [i, copy] of copies.entries()) {
    let got;
    try {
      got = normalise(copy, name);
    } catch {
      console.error(`x ${name} is missing from ${files[i + 1]}`);
      failed = true;
      continue;
    }
    if (got !== want) {
      console.error(`x ${name} in ${files[i + 1]} has drifted from src/lib/phone.ts`);
      failed = true;
    }
  }
}

if (failed) process.exit(1);
console.log("phone rule is identical in src/lib/phone.ts, api/apply.ts and api/track.ts");
