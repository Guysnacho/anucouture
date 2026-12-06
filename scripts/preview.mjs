// Build with OpenNext and run the app in the real Workers runtime (workerd).
// OpenNext is not fully compatible with Windows, so say so up front.
import { isWindows, yarn } from "./lib.mjs";

if (isWindows) {
  console.warn(
    "Note: OpenNext Cloudflare is only partly supported on native Windows.\n" +
      "If the build or preview fails, run this same command inside WSL.\n",
  );
}

await yarn("opennextjs-cloudflare", "build");
await yarn("opennextjs-cloudflare", "preview", ...process.argv.slice(2));
