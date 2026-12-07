// Turn the original founder photos (assets-src/founder, gitignored, never deployed)
// into web-sized WebP files in public/brand/founder. sharp drops EXIF (camera,
// dates, GPS) unless asked to keep it, and .rotate() applies the orientation first.
// Re-run after changing the list below: yarn photos
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { pathInRoot } from "./lib.mjs";

const SRC = pathInRoot("assets-src", "founder");
const OUT = pathInRoot("public", "brand", "founder");

const photos = [
  // Studio portrait: hero and About. Already web-sized, so it is only converted.
  { from: "founder-studio.jpg", to: "founder-studio", width: 1280 },
  { from: "founder-portrait.jpg", to: "founder-portrait", width: 1100 },
  { from: "founder-graduation.jpg", to: "founder-graduation", width: 1600 },
  // The bottom of this frame has a stranger's head in it: crop the lower 8% away.
  { from: "founder-park.jpg", to: "founder-park", width: 1600, cropBottom: 0.08 },
];

mkdirSync(OUT, { recursive: true });
for (const p of photos) {
  let image = sharp(`${SRC}/${p.from}`).rotate();
  if (p.cropBottom) {
    const { width, height } = await sharp(`${SRC}/${p.from}`).rotate().metadata();
    image = sharp(await sharp(`${SRC}/${p.from}`).rotate().extract({
      left: 0, top: 0, width, height: Math.round(height * (1 - p.cropBottom)),
    }).toBuffer());
  }
  const info = await image
    .resize({ width: p.width, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(`${OUT}/${p.to}.webp`);
  console.log(`${p.to}.webp  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
}
