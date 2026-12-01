/* Copies the site to dist/ and makes light versions of every uploaded image.
   Runs on Vercel after every save in the control panel. Originals are never changed. */
import { cp, mkdir, readdir, rm, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const OUT = "dist", WIDTHS = [480, 960, 1600];
const SKIP = new Set([OUT, "node_modules", "scripts", "package.json", "package-lock.json", "vercel.json"]);

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT);
for (const f of await readdir(".")) {
  if (f.startsWith(".") || SKIP.has(f) || f.endsWith(".md")) continue;
  await cp(f, path.join(OUT, f), { recursive: true });
}

const sizes = {};
let before = 0, small = 0;
for (const w of WIDTHS) await mkdir(`${OUT}/uploads/_t/${w}`, { recursive: true });
for (const f of await readdir("uploads")) {
  if (!/\.(webp|jpe?g|png|avif)$/i.test(f)) continue;
  try {
    const src = `uploads/${f}`, meta = await sharp(src).rotate().toBuffer({ resolveWithObject: true });
    for (const w of WIDTHS) {
      const file = `${OUT}/uploads/_t/${w}/${f}.webp`;
      await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: w === 1600 ? 84 : 78 }).toFile(file);
      if (w === 480) small += (await stat(file)).size;
    }
    sizes[f] = [meta.info.width, meta.info.height];   // only listed when every version exists
    before += (await stat(src)).size;
  } catch (e) {
    console.warn(`Skipped ${f} (the original will be used): ${e.message}`);
  }
}
await writeFile(`${OUT}/uploads/_t/sizes.json`, JSON.stringify(sizes));
console.log(`${Object.keys(sizes).length} images: originals ${(before / 1e6).toFixed(1)} MB, 480px versions ${(small / 1e6).toFixed(1)} MB`);
