// Every serverless function is bundled on its own, so a function that does not
// parse fails only in production. This bundles each one the way Vercel does and
// fails loudly if any of them cannot be built.
import { readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const files = readdirSync("api").filter((f) => f.endsWith(".ts")).map((f) => `api/${f}`);
const failed = [];
for (const file of files) {
  try {
    execFileSync(
      "npx",
      ["--no-install", "esbuild", file, "--bundle", "--platform=node", "--format=esm", "--external:*", "--log-level=error", "--outfile=/dev/null"],
      { stdio: "pipe" },
    );
  } catch (err) {
    failed.push(`${file}\n${(err.stderr || "").toString().split("\n").slice(0, 6).join("\n")}`);
  }
}
if (failed.length) {
  console.error(`These functions do not build:\n\n${failed.join("\n\n")}`);
  process.exit(1);
}
console.log(`All ${files.length} functions build.`);
