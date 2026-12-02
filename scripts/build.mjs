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
/* one page per work: /p/<name>/ shows the poster in link previews and opens it on the site */
const SITE = "https://sync-agency.vercel.app";
const slugOf = t => (t || "").trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "work";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CATS = { film: "أفلام", series: "مسلسلات", music: "أغاني", video: "كليبات", social: "سوشيال", ai: "ذكاء اصطناعي" };
const seen = new Set(); let pages = 0;
for (const cat of Object.keys(CATS)){
  let items = []; try { items = JSON.parse(await (await import("node:fs/promises")).readFile(`content/${cat}.json`, "utf8")).items || [] } catch (e) {}
  for (const it of items){
    let video = it.video_url || it.video_file || ""; if (video.includes("interactive-examples.mdn")) video = "";
    if (it.hidden || (!it.image && !video)) continue;
    let sl = slugOf(it.title); if (seen.has(sl)) sl += "-" + cat; while (seen.has(sl)) sl += "-2"; seen.add(sl);
    const dir = `${OUT}/p/${sl}`; await mkdir(dir, { recursive: true });
    let og = "";
    const src = it.image ? it.image.replace(/^\//, "") : "";
    if (src) try {
      const bg = await sharp(src).resize(1200, 630, { fit: "cover" }).blur(40).modulate({ brightness: .45 }).toBuffer();
      const fg = await sharp(src).resize(560, 560, { fit: "inside" }).toBuffer(), m = await sharp(fg).metadata();
      await sharp(bg).composite([{ input: fg, left: Math.round((1200 - m.width) / 2), top: Math.round((630 - m.height) / 2) }]).jpeg({ quality: 84 }).toFile(`${dir}/og.jpg`);
      og = `${SITE}/p/${encodeURIComponent(sl)}/og.jpg`;
    } catch (e) { console.warn("No preview image for", it.title, e.message) }
    const t = esc(it.title), go = `/#w=${encodeURIComponent(sl)}`;
    await writeFile(`${dir}/index.html`, `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t} — SYNC AGENCY</title><meta name="description" content="${esc(CATS[cat])} · Art direction by Mohamed Hegazy — SYNC AGENCY">
<meta property="og:type" content="website"><meta property="og:site_name" content="SYNC AGENCY"><meta property="og:title" content="${t} — SYNC AGENCY">
<meta property="og:description" content="${esc(CATS[cat])} · Art direction by Mohamed Hegazy"><meta property="og:url" content="${SITE}/p/${encodeURIComponent(sl)}/">
${og ? `<meta property="og:image" content="${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:image" content="${og}">` : ""}
<meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${SITE}/"><meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0;url=${go}"><script>location.replace("${go}")</script></head>
<body style="background:#0a0a0c;color:#fff;font-family:sans-serif;text-align:center;padding:40px"><a href="${go}" style="color:#fff">${t} — SYNC AGENCY</a></body></html>`);
    pages++;
  }
}
console.log(`${pages} share pages`);
console.log(`${Object.keys(sizes).length} images: originals ${(before / 1e6).toFixed(1)} MB, 480px versions ${(small / 1e6).toFixed(1)} MB`);
