// Generate placeholder product photos (Ankara-inspired SVG patterns) and upload them
// to the LOCAL R2 bucket, matching the keys listed in seed/dev.sql.
// Local only: wrangler's --local flag never touches your Cloudflare account.
import { mkdirSync, writeFileSync } from "node:fs";
import { pathInRoot, wranglerCapture } from "./lib.mjs";

const BUCKET = "anucouture-products";
const palettes = {
  buba: ["#161412", "#c9a24b", "#e3c77f", "#0e6b6b"],
  bonnet: ["#161412", "#b5472f", "#e3c77f", "#c9a24b"],
  adire: ["#10213f", "#e9e2d0", "#6f8fc9", "#c9a24b"],
};

function svg(slug, variant, [bg, a, b, c]) {
  const tile = 100;
  let shapes = "";
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 8; x++) {
      const cx = x * tile + 50;
      const cy = y * tile + 50;
      const k = (x + y + variant) % 3;
      shapes +=
        k === 0
          ? `<circle cx="${cx}" cy="${cy}" r="34" fill="none" stroke="${a}" stroke-width="6"/><circle cx="${cx}" cy="${cy}" r="12" fill="${b}"/>`
          : k === 1
            ? `<rect x="${cx - 26}" y="${cy - 26}" width="52" height="52" fill="${c}" opacity=".85" transform="rotate(45 ${cx} ${cy})"/>`
            : `<path d="M${cx - 34} ${cy}q17 -34 34 0t34 0" fill="none" stroke="${b}" stroke-width="6"/>`;
    }
  }
  const label = slug.replace(/^demo-/, "").toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
<rect width="800" height="1000" fill="${bg}"/>${shapes}
<rect x="200" y="420" width="400" height="160" fill="${bg}" opacity=".88"/>
<text x="400" y="520" text-anchor="middle" font-family="Georgia, serif" font-size="56" letter-spacing="10" fill="${b}">${label}</text>
<text x="400" y="560" text-anchor="middle" font-family="Georgia, serif" font-size="22" letter-spacing="6" fill="${a}">ANU COUTURE</text>
</svg>`;
}

const out = pathInRoot(".wrangler", "tmp", "seed-images");
mkdirSync(out, { recursive: true });

let failed = 0;
for (const [kind, palette] of Object.entries(palettes)) {
  for (const n of [1, 2]) {
    const slug = `demo-${kind}`;
    const file = pathInRoot(".wrangler", "tmp", "seed-images", `${slug}-${n}.svg`);
    writeFileSync(file, svg(slug, n, palette));
    const { code, stderr } = await wranglerCapture([
      "r2", "object", "put", `${BUCKET}/demo/${slug}-${n}.svg`,
      "--local", "--file", file, "--content-type", "image/svg+xml",
    ]);
    console.log(`${code === 0 ? "uploaded" : "FAILED  "} demo/${slug}-${n}.svg`);
    if (code !== 0) {
      failed++;
      console.error(stderr);
    }
  }
}
process.exit(failed ? 1 : 0);
