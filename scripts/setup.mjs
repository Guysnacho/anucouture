// First-time local setup: create the gitignored .dev.vars files from the
// examples (never overwriting existing ones), then migrate and seed local D1.
import { copyFileSync } from "node:fs";
import { existsSync, pathInRoot, yarn } from "./lib.mjs";

const pairs = [
  [".dev.vars.example", ".dev.vars"],
  ["workers/stripe-webhook/.dev.vars.example", "workers/stripe-webhook/.dev.vars"],
];

for (const [example, target] of pairs) {
  if (existsSync(pathInRoot(target))) {
    console.log(`kept    ${target} (already exists)`);
  } else {
    copyFileSync(pathInRoot(example), pathInRoot(target));
    console.log(`created ${target}  <- fill in your Stripe TEST keys`);
  }
}

await yarn("db:migrate:local");
await yarn("db:seed:local");
await yarn("db:seed:images");
console.log("\nSetup done. Next: `yarn dev`.");
