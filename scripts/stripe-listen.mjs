// Forward Stripe TEST-mode events to the local webhook Worker.
// Checks the Stripe CLI is installed and prints install help for this OS.
import { commandExists, isMac, isWindows, run } from "./lib.mjs";

if (!(await commandExists("stripe"))) {
  const hint = isWindows
    ? "  scoop install stripe        (or: winget install Stripe.StripeCLI)"
    : isMac
      ? "  brew install stripe/stripe-cli/stripe"
      : "  see https://docs.stripe.com/stripe-cli/install";
  console.error(`The Stripe CLI is not installed or not on PATH.\n${hint}`);
  console.error("Then run `stripe login` once (use your TEST mode account).");
  process.exit(1);
}

const port = process.env.WEBHOOK_PORT ?? "8788";
process.exit(await run("stripe", ["listen", "--forward-to", `localhost:${port}/stripe`]));
