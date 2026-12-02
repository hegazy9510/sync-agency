/* SYNC AGENCY — share a poster: a branded 6-second story video (1080×1920) plus a link that opens that poster */
(() => {
  const $ = s => document.querySelector(s);
  const isAr = t => /[؀-ۿ]/.test(t);
  const load = src => new Promise((ok, no) => { const i = new Image(); i.decoding = "async"; i.onload = () => ok(i); i.onerror = no; i.src = src });
  const T = () => document.documentElement.lang === "ar"
    ? { share: "شارك", link: "انسخ اللينك", copied: "اتنسخ اللينك", saved: "الفيديو اتنزل واللينك اتنسخ", making: "بنجهّز الفيديو…" }
    : { share: "Share", link: "Copy link", copied: "Link copied", saved: "Video saved and link copied", making: "Making the video…" };

  function toast(msg){
    let t = $("#toast"); if (!t){ t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t) }
    t.textContent = msg; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 2600);
  }
  const url = w => `${location.origin}/p/${encodeURIComponent(w.slug)}/`;
  async function copy(text){ try { await navigator.clipboard.writeText(text); return true } catch (e) { return false } }

  function lines(ctx, text, max, n = 2){ const words = text.split(/\s+/), out = []; let cur = "";
    for (const w of words){ const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > max && cur){ out.push(cur); cur = w } else cur = t }
    if (cur) out.push(cur); if (out.length > n){ out.length = n; out[n - 1] += " …" } return out }

  /* the story: a 6s motion clip (1080×1920) — poster rises in, slow push, light sweep, title reveal, site tag */
  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  async function scene(w){
    const S = window.SYNC, W = 1080, H = 1920;
    const [im, logo] = await Promise.all([load(S.thumb(w.img, 1600)).catch(() => load(w.img)), load("/logo-sm.webp").catch(() => null)]);
    await document.fonts?.ready;
    // blurred backdrop, drawn once
    const bg = document.createElement("canvas"); bg.width = W; bg.height = H;
    { const s = document.createElement("canvas"); s.width = 27; s.height = 48; const sx = s.getContext("2d"), r0 = Math.max(27 / im.width, 48 / im.height);
      sx.drawImage(im, (27 - im.width * r0) / 2, (48 - im.height * r0) / 2, im.width * r0, im.height * r0);
      const bx = bg.getContext("2d"); bx.imageSmoothingQuality = "high"; bx.drawImage(s, 0, 0, W, H);
      const g = bx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(8,8,10,.6)"); g.addColorStop(.5, "rgba(8,8,10,.38)"); g.addColorStop(1, "rgba(8,8,10,.94)");
      bx.fillStyle = g; bx.fillRect(0, 0, W, H) }
    const r = im.width / im.height; const cap = (w.caption || "").replace(/s+/g, " ").trim(), MH = cap ? 860 : 1040;
    let pw = 860, ph = pw / r; if (ph > MH){ ph = MH; pw = ph * r }
    const pcx = W / 2, pcy = 300 + MH / 2, rad = 34, TY = 300 + MH + 150;
    const ar = isAr(w.title), ac = getComputedStyle(document.documentElement).getPropertyValue("--ac").trim() || "#ff2d55";
    const meta = [S.cat(w.cat), w.date].filter(Boolean).join(" · "), host = /localhost|127.0/.test(location.host) ? "sync-agency.vercel.app" : location.host;
    return { W, H, dur: 6, draw(x, t){
      // backdrop breathes slowly
      const z = 1.06 - .06 * ease(t / 6); x.globalAlpha = ease(t / .6);
      x.drawImage(bg, W * (1 - z) / 2, H * (1 - z) / 2, W * z, H * z); x.globalAlpha = 1;
      // poster: rises and settles, then a slow push-in
      const k = ease((t - .15) / 1.1), sc = (.86 + .14 * k) * (1 + .035 * Math.max(0, t - 1.2) / 4.8);
      const w2 = pw * sc, h2 = ph * sc, px = pcx - w2 / 2, py = pcy - h2 / 2 + (1 - k) * 220;
      x.save(); x.globalAlpha = k;
      x.shadowColor = "rgba(0,0,0,.65)"; x.shadowBlur = 90; x.shadowOffsetY = 40; x.fillStyle = "#000";
      x.beginPath(); x.roundRect(px, py, w2, h2, rad); x.fill(); x.shadowColor = "transparent";
      x.beginPath(); x.roundRect(px, py, w2, h2, rad); x.clip(); x.drawImage(im, px, py, w2, h2);
      // light sweep across the poster
      const sw = (t - 1.3) / 1.1; if (sw > 0 && sw < 1){ const lx = px - w2 * .6 + sw * w2 * 2.2, g = x.createLinearGradient(lx - 160, 0, lx + 160, 0);
        g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.5, "rgba(255,255,255,.28)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(px, py, w2, h2) }
      x.restore();
      x.globalAlpha = k * .9; x.strokeStyle = "rgba(255,255,255,.18)"; x.lineWidth = 2; x.beginPath(); x.roundRect(px, py, w2, h2, rad); x.stroke();
      // logo
      if (logo){ const a = ease((t - .3) / .7), lh = 140, lw = lh * logo.width / logo.height; x.globalAlpha = a; x.drawImage(logo, (W - lw) / 2, 110 - (1 - a) * 30, lw, lh) }
      // title, line by line
      x.textAlign = "center"; x.direction = ar ? "rtl" : "ltr"; x.font = `800 74px ${ar ? "Cairo" : "Syne"}, sans-serif`;
      const tl = lines(x, w.title, 940);
      tl.forEach((l, i) => { const a = ease((t - 1.5 - i * .15) / .7); x.globalAlpha = a; x.fillStyle = "#fff"; x.fillText(l, W / 2, TY + i * 90 + (1 - a) * 40) });
      { const a = ease((t - 1.9) / .7); x.globalAlpha = a; x.font = "600 38px Cairo, sans-serif"; x.fillStyle = "rgba(255,255,255,.72)"; x.direction = "rtl";
        x.fillText(meta, W / 2, TY + tl.length * 90 + 20 + (1 - a) * 30);
        x.fillStyle = ac; x.fillRect(W / 2 - 60 * a, TY + tl.length * 90 + 52, 120 * a, 4) }
      // the post text, line by line
      if (cap){ x.font = "500 36px Cairo, sans-serif"; x.direction = isAr(cap) ? "rtl" : "ltr";
        const cl = lines(x, cap, 900, tl.length > 1 ? 2 : 3), y0 = TY + tl.length * 90 + 116;
        cl.forEach((l, i) => { const a = ease((t - 2.2 - i * .18) / .7); x.globalAlpha = a; x.fillStyle = "rgba(255,255,255,.9)"; x.fillText(l, W / 2, y0 + i * 54 + (1 - a) * 24) }) }
      // site tag
      { const a = ease((t - 2.9) / .7), label = host; x.globalAlpha = a; x.direction = "ltr"; x.font = "700 36px Inter, Syne, sans-serif";
        const tw = x.measureText(label).width + 100, tx = (W - tw) / 2, ty = 1736 + (1 - a) * 30;
        x.fillStyle = "rgba(255,255,255,.12)"; x.beginPath(); x.roundRect(tx, ty, tw, 84, 42); x.fill(); x.strokeStyle = "rgba(255,255,255,.22)"; x.stroke();
        x.fillStyle = ac; x.beginPath(); x.arc(tx + 46, ty + 42, 9 + Math.sin(t * 5) * 2, 0, 7); x.fill();
        x.fillStyle = "#fff"; x.textAlign = "left"; x.fillText(label, tx + 70, ty + 55);
        x.textAlign = "center"; x.font = "500 28px Inter, sans-serif"; x.fillStyle = "rgba(255,255,255,.55)"; x.fillText("Art Direction — Mohamed Hegazy", W / 2, 1880) }
      x.globalAlpha = 1;
    } };
  }
  const still = sc => { const c = document.createElement("canvas"); c.width = sc.W; c.height = sc.H; sc.draw(c.getContext("2d"), sc.dur); return new Promise(ok => c.toBlob(ok, "image/jpeg", .92)) };
  const TYPES = ["video/mp4;codecs=avc1.4d002a", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
  async function clip(sc){
    const type = window.MediaRecorder && TYPES.find(m => MediaRecorder.isTypeSupported(m)); if (!type) return null;
    const c = document.createElement("canvas"); c.width = sc.W; c.height = sc.H; const x = c.getContext("2d");
    sc.draw(x, 0); const rec = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 10e6 }), parts = [];
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    const done = new Promise(ok => rec.onstop = ok); rec.start(); const t0 = performance.now();
    await new Promise(ok => { const step = () => { const t = (performance.now() - t0) / 1000; x.clearRect(0, 0, sc.W, sc.H); sc.draw(x, Math.min(t, sc.dur));
      if (t < sc.dur + .25) requestAnimationFrame(step); else ok() }; requestAnimationFrame(step) });
    rec.stop(); await done; return new Blob(parts, { type: type.split(";")[0] });
  }

  async function share(i){
    const w = WORKS[i], link = url(w), btn = $("#vshare"); if (!w) return;
    btn.disabled = true; const old = btn.querySelector("span").textContent; btn.querySelector("span").textContent = T().making;
    try {
      if (!w.img){ if (navigator.share) await navigator.share({ title: w.title, url: link }); else if (await copy(link)) toast(T().copied); return }
      const sc = await scene(w); let blob = null; try { blob = await clip(sc) } catch (e) {} if (!blob) blob = await still(sc);
      const ext = blob.type.includes("mp4") ? "mp4" : blob.type.includes("webm") ? "webm" : "jpg", file = new File([blob], `sync-${w.slug}.${ext}`, { type: blob.type });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: w.title, text: [w.title, w.caption, link].filter(Boolean).join("\n\n") });
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        await copy(link); toast(T().saved) }
    } catch (e) { if (e?.name !== "AbortError") { await copy(link); toast(T().copied) } }
    finally { btn.disabled = false; btn.querySelector("span").textContent = old }
  }

  function labels(){ const t = T(); $("#vshare span").textContent = t.share; $("#vlink").setAttribute("aria-label", t.link); $("#vlink").title = t.link }
  document.addEventListener("sync:ready", () => {
    labels(); document.getElementById("lang")?.addEventListener("click", () => setTimeout(labels, 30));
    $("#vshare").addEventListener("click", () => share(+$("#vshare").dataset.i));
    $("#vlink").addEventListener("click", async () => { const w = WORKS[+$("#vshare").dataset.i]; if (w && await copy(url(w))) toast(T().copied) });
  }, { once: true });
  window.SYNC_SHARE = { scene, clip, still };
})();
