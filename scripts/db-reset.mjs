// Wipe the LOCAL D1/R2 emulation state, then re-migrate and re-seed.
// Only touches .wrangler/state in this repo. Never touches remote resources.
import { rmSync } from "node:fs";
import { pathInRoot, yarn } from "./lib.mjs";

try {
  rmSync(pathInRoot(".wrangler", "state"), {
    recursive: true,
    force: true,
    maxRetries: 3,
    retryDelay: 300,
  });
} catch (error) {
  if (["EPERM", "EBUSY", "EACCES"].includes(error.code)) {
    console.error(
      "Could not remove .wrangler/state because another process is using it.\n" +
        "Stop `yarn dev`, `yarn preview` and `yarn webhook:dev` (they keep the local\n" +
        "database open), then run `yarn db:reset:local` again.",
    );
    process.exit(1);
  }
  throw error;
}
console.log("Removed local state (.wrangler/state)");

await yarn("db:migrate:local");
await yarn("db:seed:local");
await yarn("db:seed:images");
