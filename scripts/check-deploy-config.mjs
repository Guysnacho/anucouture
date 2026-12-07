// Refuse to deploy while the wrangler configs still hold local-dev placeholders.
// Only inspects files; never talks to Cloudflare.
import { readFileSync } from "node:fs";
import { pathInRoot } from "./lib.mjs";

const files = ["wrangler.jsonc", "workers/stripe-webhook/wrangler.jsonc"];
const problems = [];

for (const file of files) {
  // Ignore full-line // comments (URLs inside strings contain // too).
  const lines = readFileSync(pathInRoot(file), "utf8")
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("//"));
  const text = lines.join("\n");

  if (text.includes("00000000-0000-0000-0000-000000000000")) {
    problems.push(`${file}: database_id is still the placeholder. Put in the real D1 id.`);
  }
  if (/localhost|127\.0\.0\.1/.test(text)) {
    problems.push(`${file}: contains a localhost URL. Use the production URL.`);
  }
}

if (problems.length) {
  console.error("Deploy config is not ready:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log("Deploy config looks ready.");
