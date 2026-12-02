/* =====================================================================
   SYNC AGENCY — main script
   1. Helpers            5. Portfolio (filter + load more)
   2. Data loading       6. Viewer (cinematic lightbox)
   3. Demo poster art    7. Motion (cursor, reveals, wall, marquee…)
   4. Render             8. Boot
   Defaults live in js/content.js — real content comes from /admin.
   ===================================================================== */
(() => {
"use strict";

/* ---------- 1. Helpers ---------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const isAr = t => /[؀-ۿ]/.test(t);
const FINE = matchMedia("(hover:hover) and (pointer:fine)").matches;
const REDUCE = matchMedia("(prefers-reduced-motion:reduce)").matches;
const MOBILE = innerWidth < 760;
const PAL = [["#ff2d55","#2a0010"],["#7b5cff","#140a3a"],["#00d4ff","#001a2a"],["#ffb800","#3a1500"],["#2bd48a","#00281a"],["#ff6a00","#3a0a00"]];
const store = { get(k){ try{ return localStorage.getItem(k) }catch(e){ return null } }, set(k,v){ try{ localStorage.setItem(k,v) }catch(e){} } };

let L = store.get("lang") || (navigator.language.startsWith("ar") ? "ar" : "en");
let F = "all", LIM = 12, lenis = null;
const slugOf = t => (t || "").trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "work";
const seen = new Set();
/* phones show an odd number so the 2-column grid has no gap next to the featured poster */
const PAGE = () => innerWidth <= 900 ? 11 : 12;
const t = k => TXT[L][k] ?? "";
const cat = c => CATS[c][L === "ar" ? 0 : 1];

/* ---------- 2. Data loading (control panel JSON) ---------- */
let SIZES = {};
const base = src => { const m = /^\/?uploads\/([^/?]+)$/.exec(src || ""); if (!m) return ""; try { return decodeURIComponent(m[1]) } catch (e) { return m[1] } };
const thumb = (src, w) => { const b = base(src); return SIZES[b] ? `uploads/_t/${w}/${encodeURIComponent(b)}.webp` : src };
const ratio = w => { const s = SIZES[base(w.img)]; return s ? s[0] / s[1] : w.img ? 1 : .8 };
document.addEventListener("error", e => { const i = e.target; if (i.tagName !== "IMG" || !i.dataset.full) return;
  const full = i.dataset.full; delete i.dataset.full; i.removeAttribute("srcset"); i.src = full }, true);
const getJSON = async u => { try { const r = await fetch(u, { cache: "no-cache" }); if (r.ok) return await r.json() } catch (e) {} return null };

async function loadContent(){
  const cats = Object.keys(CATS);
  const [sizes, settings, ...lists] = await Promise.all([getJSON("uploads/_t/sizes.json"), getJSON("content/settings.json"), ...cats.map(c => getJSON(`content/${c}.json`))]);

  SIZES = sizes || {};
  const works = [];
  lists.forEach((d, n) => (d?.items || []).forEach(it => {
    const video = (it.video_url || it.video_file || "").includes("interactive-examples.mdn") ? "" : it.video_url || it.video_file || "";
    if (it.hidden || (!it.image && !video)) return;
    let sl = slugOf(it.title); if (seen.has(sl)) sl += "-" + cats[n]; while (seen.has(sl)) sl += "-2"; seen.add(sl);
    works.push({ cat: cats[n], title: it.title || "", img: it.image || "", video, date: it.date || "", featured: !!it.featured, slug: sl, caption: (it.caption || "").trim(), added: Date.parse(it.added) || 0 });
  }));
  if (lists.some(Boolean)) WORKS = works.map((w,i) => [w,i]).sort((a,b) => (b[0].added - a[0].added) || (b[0].featured - a[0].featured) || a[1] - b[1]).map(x => x[0]);

  const s = settings; if (!s) return;
  EMAIL = s.email || "";
  if (s.portrait) PORTRAIT = s.portrait;
  if (s.links?.length) LINKS = s.links.map(l => [l.name, l.label || "", l.url]);
  if (s.clients?.length) CLIENTS = s.clients.map(c => c.logo || c.name);
  if (s.stats?.length) STATS = s.stats.map(x => [String(x.number), x.suffix || "", x.label_ar || "", x.label_en || ""]);
  if (s.services?.length) SERVICES = s.services.map(x => [x.title_ar, x.title_en, x.desc_ar || "", x.desc_en || ""]);
  if (s.tags?.length) TAGS = s.tags;
  if (s.marquee?.length) MARQUEE = s.marquee;
  for (const c in s.categories || {}) { const v = s.categories[c]; if (CATS[c] && v) CATS[c] = [v.ar || CATS[c][0], v.en || CATS[c][1]] }
  const alias = { hero: "hSub", hook: "aHook" };
  ["ar","en"].forEach(l => { const tx = s["text_" + l]; if (!tx) return;
    for (const k in tx) { if (tx[k] == null || tx[k] === "") continue;
      if (k === "about") TXT[l].about = String(tx[k]).split(/\n\s*\n/); else TXT[l][alias[k] || k] = tx[k] } });
  const R = document.documentElement.style;
  if (s.accent) R.setProperty("--ac", s.accent);
  if (s.background) R.setProperty("--bg", s.background);
  if (s.logo) R.setProperty("--logo", `url("${s.logo}")`);
  if (s.site_title) document.title = s.site_title;
}
let MARQUEE = ["SYNC AGENCY","Art Direction","Film","Music","Social","AI"];

/* ---------- 3. Demo poster art (shown when a work has no image) ---------- */
function art(w, i){
  const p = PAL[i % PAL.length], T = w.title, tc = `t${isAr(T) ? " ar" : ""}`;
  const v = `style="--c1:${w.c1 || p[0]};--c2:${w.c2 || p[1]};--hh:${i*60}deg"`;
  switch (w.cat){
    case "film":   return `<div class="p film" ${v}><div class="top">SYNC PICTURES PRESENTS</div><div class="sun"></div><div class="fig"></div><div class="fog"></div><div class="${tc}">${T}</div><div class="dt">${w.date||""}</div></div>`;
    case "series": return `<div class="p series" ${v}><div class="f"></div><div class="f"></div><div class="f"></div><div class="bar"></div><div class="top">AN ORIGINAL SERIES</div><div class="${tc}">${T}</div><div class="dt">${w.date||""}</div></div>`;
    case "video":  return `<div class="p clip" ${v}><div class="sun"></div><div class="ln"></div><div class="fig"></div><span class="tg">OFFICIAL VIDEO</span><div class="${tc}">${T}</div></div>`;
    case "music":  return `<div class="p cover" ${v}><div class="disc"></div><div class="${tc}">${T}</div></div>`;
    case "social": return `<div class="p soc" ${v}><div class="gl"></div><div class="${tc}">${T}</div><span class="pill">SWIPE →</span></div>`;
    default:       return `<div class="p ai" ${v}><div class="blob"></div><div class="mesh"></div><span class="tg">AI</span><div class="${tc}">${T}</div></div>`;
  }
}
/* use: true = big (viewer), "grid" = portfolio card, nothing = small tile */
const media = (w, i, use) => { if (!w.img) return art(w, i);
  const set = use === "grid" && SIZES[base(w.img)] ? ` srcset="${thumb(w.img, 480)} 480w, ${thumb(w.img, 960)} 960w" sizes="(max-width:900px) 46vw, 400px"` : "";
  return `<img src="${thumb(w.img, use === true ? 1600 : 480)}"${set} data-full="${w.img}" alt="${w.title}" ${use === true ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` };

/* split text into words for the reveal animation */
function split(el){
  let i = 0;
  const wrap = s => s.split(/(\s+)/).map(w => !w || /^\s+$/.test(w) ? w : `<span class="w"><i style="--i:${i++}">${w}</i></span>`).join("");
  el.innerHTML = [...el.childNodes].map(n => { if (n.nodeType === 3) return wrap(n.textContent); const c = n.cloneNode(false); c.innerHTML = wrap(n.textContent); return c.outerHTML }).join("");
  el.classList.add("sp");
}

/* ---------- 4. Render (runs on load and on language switch) ---------- */
function render(){
  const A = L === "ar";
  document.documentElement.lang = L; document.documentElement.dir = A ? "rtl" : "ltr";
  $$("[data-t]").forEach(e => e.innerHTML = t(e.dataset.t));
  $("#lang").textContent = A ? "English" : "عربي";

  $("#stats").innerHTML = STATS.map(s => `<div><b data-n="${s[0]}" data-s="${s[1]}">${s[0]}${s[1]}</b><span>${A ? s[2] : s[3]}</span></div>`).join("");
  const used = ["all", ...Object.keys(CATS).filter(c => WORKS.some(w => w.cat === c))];
  $("#tabs").innerHTML = used.map(c => `<button class="${c === F ? "on" : ""}" data-f="${c}">${c === "all" ? t("all") : cat(c)}</button>`).join("");
  $("#grid").innerHTML = WORKS.map((w, i) => { const im = w.img ? thumb(w.img, 480) : "";
    return `<div class="it" data-i="${i}" tabindex="0" role="button" aria-label="${w.title}" style="--d:${i % 3}"><div class="fr">${im ? `<img class="bgb" src="${im}" alt="" loading="lazy" aria-hidden="true">` : ""}${media(w, i, "grid").replace("<img ", '<img class="pm" ')}</div>${w.video ? '<span class="badge" aria-hidden="true"></span>' : ""}<div class="cap"><h3 dir="auto">${w.title}</h3><small>${[cat(w.cat), w.date].filter(Boolean).join(" · ")}</small></div></div>` }).join("");
  $("#aboutTx").innerHTML = TXT[L].about.map(p => `<p class="tx">${p}</p>`).join("");
  $("#tags").innerHTML = TAGS.map(x => `<span>${x}</span>`).join("");
  $("#svc").innerHTML = SERVICES.map((s,i) => `<div><b>0${i+1}</b><h4>${A ? s[0] : s[1]}</h4><p>${A ? s[2] : s[3]}</p></div>`).join("");
  $("#cl").innerHTML = CLIENTS.map(c => `<div>${/\.(png|jpe?g|webp|svg)$/i.test(c) ? `<img src="${c}" alt="" loading="lazy">` : c}</div>`).join("");
  const ig = LINKS.find(l => /instagram\.com\/sync/i.test(l[2])) || LINKS[0], mail = $("#mail");
  mail.hidden = !EMAIL && !ig; mail.textContent = EMAIL ? t("ctB") : t("ctIg"); mail.href = EMAIL ? "mailto:" + EMAIL : ig ? ig[2] : "#";
  if (EMAIL) mail.removeAttribute("target"); else { mail.target = "_blank"; mail.rel = "noopener" }
  $("#links").innerHTML = (EMAIL ? `<a href="mailto:${EMAIL}">Email<small>${EMAIL}</small></a>` : "") + LINKS.map(l => `<a href="${l[2]}" target="_blank" rel="noopener">${l[0]}<small>${l[1]}</small></a>`).join("");

  $$("h2").forEach(h => { split(h); reveal.observe(h) });
  $$("#stats div").forEach(d => reveal.observe(d));
  applyFilter();
  bindHovers();
}

/* ---------- 5. Portfolio: filter + "load more" ---------- */
function applyFilter(){
  let shown = 0, total = 0, lastVis = null;
  $$("#grid .it").forEach(it => {
    const match = F === "all" || WORKS[it.dataset.i].cat === F;
    if (match) total++;
    const vis = match && shown < LIM; if (vis) shown++;
    it.classList.toggle("hide", !vis); it.classList.toggle("big", vis && shown === 1); it.classList.remove("wide"); if (vis) lastVis = it;
    if (vis && !it.classList.contains("on")) reveal.observe(it);
  });
  if (innerWidth <= 900 && lastVis && shown > 1 && shown % 2 === 0) lastVis.classList.add("wide");
  const b = $("#more"); b.hidden = total <= LIM;
  b.textContent = (L === "ar" ? "عرض المزيد" : "Load more") + ` (${Math.max(0, total - LIM)})`;
}
function initPortfolio(){
  $("#tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
    F = b.dataset.f; LIM = PAGE(); $$("#tabs button").forEach(x => x.classList.toggle("on", x === b)); applyFilter() });
  $("#grid").addEventListener("click", e => { const it = e.target.closest(".it"); if (it) Viewer.open(+it.dataset.i) });
  $("#grid").addEventListener("keydown", e => { const it = e.target.closest(".it"); if (it && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); Viewer.open(+it.dataset.i) } });
  $("#more").addEventListener("click", () => { LIM += innerWidth <= 900 ? 10 : 12; applyFilter() });
}

/* ---------- 6. Viewer — "Now Showing": big poster, video on demand ---------- */
const Viewer = (() => {
  let cur = -1, list = [], r = 1, busy = false, opener = null;
  const vw = $("#vw"), vm = $("#vmed"), vv = $("#vvid"), play = $("#vplay");
  const on = () => vw.classList.contains("on");
  const ytId = u => (u.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
  const pad = n => String(n).padStart(2, "0");
  const fwd = () => L === "ar" ? -1 : 1;

  function size(){
    const mob = innerWidth <= 900, k = vm.classList.contains("wide") ? 16 / 9 : r;
    const H = innerHeight - (mob ? 60 + 100 + 190 : 68 + 112 + 48), W = mob ? innerWidth - 32 : innerWidth - 96 - 360 - 56;
    vw.style.setProperty("--ph", Math.max(180, Math.min(H, W / k, mob ? innerHeight * .5 : 1e4)) + "px"); vw.style.setProperty("--pr", k);
  }
  function ambient(img){
    try { const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }); c.width = c.height = 12;
      x.drawImage(img, 0, 0, 12, 12); const d = x.getImageData(0, 0, 12, 12).data, s = [0, 0, 0];
      for (let n = 0; n < d.length; n += 4) for (let q = 0; q < 3; q++) s[q] += d[n + q];
      vw.style.setProperty("--amb", s.map(v => Math.min(255, Math.round(v / (d.length / 4) * 1.35))).join(",")) } catch (e) {}
  }
  const player = w => { const y = ytId(w.video);
    return y ? `<iframe src="https://www.youtube-nocookie.com/embed/${y}?autoplay=1&rel=0&playsinline=1" title="${w.title}" allow="autoplay;encrypted-media;fullscreen;picture-in-picture" allowfullscreen></iframe>`
             : `<video src="${w.video}" controls autoplay playsinline></video>` };
  function setPlay(v){
    const w = WORKS[cur]; vw.classList.toggle("playing", v); vv.innerHTML = v ? player(w) : "";
    play.querySelector("span").textContent = v ? (L === "ar" ? "رجوع للبوستر" : "Back to poster") : (L === "ar" ? "شغّل الكليب" : "Play video");
  }
  function fill(i){
    cur = i; const w = WORKS[i], k = list.indexOf(i), only = !!(w.video && !w.img);
    vm.className = "vmed" + (only ? " wide" : ""); vm.style.transform = "";
    vm.innerHTML = only ? player(w) : media(w, i, true);
    setPlay(false); play.hidden = !(w.video && w.img);
    r = ratio(w); size();
    const im = vm.querySelector("img");
    if (im){ const done = () => { if (cur === i && im.naturalWidth){ r = im.naturalWidth / im.naturalHeight; size(); ambient(im) } }; im.complete ? done() : im.addEventListener("load", done, { once: true }) }
    $("#vbg").innerHTML = w.img ? `<img src="${thumb(w.img, 480)}" data-full="${w.img}" alt="">` : art(w, i);
    $("#vmq").textContent = Array(6).fill(w.title + "   ✦   ").join("");
    $("#vnum").innerHTML = `<b>${pad(k + 1)}</b>/ ${pad(list.length)}`;
    $("#vc").textContent = [cat(w.cat), w.date].filter(Boolean).join(" · ");
    const vt = $("#vt"); vt.textContent = w.title; vt.dir = isAr(w.title) ? "rtl" : "ltr";
    const vk = $("#vcap"); vk.textContent = w.caption; vk.hidden = !w.caption; vk.dir = isAr(w.caption) ? "rtl" : "ltr";
    $("#vshare").dataset.i = i; try { history.replaceState(null, "", "#w=" + encodeURIComponent(w.slug)) } catch (e) {}
    $$("#vth button").forEach(b => b.classList.toggle("on", +b.dataset.i === i));
    const ab = $(`#vth button[data-i="${i}"]`), th = $("#vth");
    if (ab){ const a = ab.getBoundingClientRect(), b = th.getBoundingClientRect(); th.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, behavior: REDUCE ? "auto" : "smooth" }) }
  }
  function go(i){
    if (busy || i === cur) return; if (REDUCE) return fill(i);
    busy = true; vw.classList.add("swap");
    setTimeout(() => { on() && fill(i); vw.classList.remove("swap") }, 320);
    setTimeout(() => busy = false, 700);
  }
  function open(i){
    opener = document.activeElement;
    list = $$("#grid .it:not(.hide)").map(e => +e.dataset.i); if (!list.includes(i)) list.unshift(i);
    $("#vth").innerHTML = list.map(j => `<button type="button" data-i="${j}" aria-label="${WORKS[j].title}">${media(WORKS[j], j)}</button>`).join("");
    vw.classList.add("on"); document.body.style.overflow = "hidden"; lenis?.stop();
    fill(i); $("#vx").focus({ preventScroll: true });
  }
  function close(){
    try { if (location.hash) history.replaceState(null, "", location.pathname + location.search) } catch (e) {}
    vw.classList.remove("on", "swap", "playing"); busy = false; document.body.style.overflow = ""; lenis?.start();
    vv.innerHTML = ""; setTimeout(() => { if (!on()){ vm.innerHTML = ""; $("#vbg").innerHTML = "" } }, 500);
    opener?.focus?.({ preventScroll: true });
  }
  const step = d => { const k = list.indexOf(cur); go(list[(k + d + list.length) % list.length]) };

  $("#vx").onclick = close; $("#vn").onclick = () => step(1); $("#vp").onclick = () => step(-1);
  play.onclick = () => setPlay(!vw.classList.contains("playing"));
  $("#vth").addEventListener("click", e => { const b = e.target.closest("button"); if (b) go(+b.dataset.i) });
  addEventListener("keydown", e => { if (!on()) return;
    if (e.key === "Escape") close(); if (e.key === "ArrowRight") step(fwd()); if (e.key === "ArrowLeft") step(-fwd()) });
  addEventListener("resize", () => on() && size());
  if (FINE) vw.addEventListener("mousemove", e => { if (vm.classList.contains("wide") || vw.classList.contains("playing")) return;
    vm.style.transform = `perspective(1400px) rotateY(${(e.clientX / innerWidth - .5) * 8}deg) rotateX(${(.5 - e.clientY / innerHeight) * 6}deg)` });
  let tx = 0, ty = 0;
  vw.addEventListener("touchstart", e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY }, { passive: true });
  vw.addEventListener("touchend", e => { if (e.target.closest(".vvid,.vth,.wide")) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? fwd() : -fwd()) }, { passive: true });
  return { open };
})();

/* ---------- 7. Motion ---------- */
/* reveal on scroll + stat counters */
const reveal = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add("on"); reveal.unobserve(e.target);
  e.target.querySelectorAll?.("[data-n]").forEach(n => { let v = 0; const end = +n.dataset.n;
    const f = () => { v = Math.min(end, v + end/50); n.textContent = Math.round(v) + n.dataset.s; if (v < end) requestAnimationFrame(f) }; f() });
}), { threshold: .12 });

/* tracks whether an element is on screen (used to pause loops) */
const onScreen = (el, cb) => new IntersectionObserver(([e]) => cb(e.isIntersecting), { rootMargin: "100px" }).observe(el);

/* custom cursor (mouse only) */
const Cursor = (() => {
  const cd = $("#cd"), cr = $("#cr");
  if (!FINE){ cd.remove(); cr.remove(); return { set(){}, clear(){} } }
  let mx = -100, my = -100, rx = mx, ry = my, moving = false;
  addEventListener("mousemove", e => { mx = e.clientX; my = e.clientY; cd.style.transform = `translate(${mx-3}px,${my-3}px)`; if (!moving){ moving = true; requestAnimationFrame(loop) } }, { passive: true });
  function loop(){ rx += (mx-rx)*.18; ry += (my-ry)*.18; cr.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
    if (Math.abs(mx-rx) + Math.abs(my-ry) > .3) requestAnimationFrame(loop); else moving = false }
  return { set(cls, txt){ cr.className = "cr " + cls; cr.textContent = txt || "" }, clear(){ cr.className = "cr"; cr.textContent = "" } };
})();

function bindHovers(){
  if (!FINE) return;
  $$("a,button").forEach(el => { if (el._h) return; el._h = 1;
    el.addEventListener("mouseenter", () => Cursor.set("hv")); el.addEventListener("mouseleave", () => Cursor.clear()) });
  $$("#grid .it").forEach(it => {
    it.addEventListener("mouseenter", () => Cursor.set("lb2", WORKS[it.dataset.i].video ? (L === "ar" ? "شغّل" : "PLAY") : (L === "ar" ? "شوف" : "VIEW")));
    it.addEventListener("mouseleave", () => Cursor.clear()) });
  $$(".btn").forEach(b => { if (b._m) return; b._m = 1;
    b.addEventListener("mousemove", e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width/2)*.3}px,${(e.clientY - r.top - r.height/2)*.4}px)` });
    b.addEventListener("mouseleave", () => b.style.transform = "") });
}

/* infinite draggable poster wall (hero) — pauses when off screen */
function initWall(){
  const wall = $("#wall"), hero = $(".hero"), glow = $("#glowm");
  let tiles = [], cols, rows, cw, ch, running = false, visible = true;
  let ox = 0, oy = 0, vx = -.35, vy = -.2, down = false, lx = 0, ly = 0, sx = 0, sy = 0, pmx = .5, pmy = .5;
  const mod = (a, n) => ((a % n) + n) % n;

  function build(){
    const tw = innerWidth < 600 ? 168 : innerWidth < 1100 ? 230 : 290, gap = innerWidth < 600 ? 12 : 22;
    cw = tw + gap; ch = tw + gap;
    cols = Math.ceil(innerWidth/cw) + 1; rows = Math.ceil(innerHeight/ch) + 2;
    wall.style.setProperty("--tw", tw + "px");
    let h = "";
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++){ const k = (c*rows + r*3 + c) % WORKS.length;
      h += `<div class="tl" data-c="${c}" data-r="${r}" data-i="${k}">${media(WORKS[k], k)}</div>` }
    wall.innerHTML = h; tiles = $$("#wall .tl").map(el => ({ el, c: +el.dataset.c, r: +el.dataset.r }));
    draw();
  }
  function draw(){
    const W = cols*cw, H = rows*ch, px = (pmx-.5)*-40, py = (pmy-.5)*-40;
    for (const tl of tiles){ const stag = tl.c % 2 ? ch/2 : 0;
      tl.el.style.transform = `translate3d(${mod(tl.c*cw + ox + px, W) - cw}px,${mod(tl.r*ch + oy + stag + py, H) - ch}px,0)` }
  }
  function loop(){
    if (!visible || REDUCE && !down){ running = false; return }
    if (!down){ ox += vx; oy += vy; vx += (-.28 - vx)*.02; vy += (-.16 - vy)*.02 }
    draw(); requestAnimationFrame(loop);
  }
  const start = () => { if (!running){ running = true; requestAnimationFrame(loop) } };
  const P = e => e.touches ? e.touches[0] : e;

  hero.addEventListener("mousedown", e => { if (e.target.closest("a,button")) return; down = true; const p = P(e); lx = sx = p.clientX; ly = sy = p.clientY; vx = vy = 0; hero.classList.add("dragging"); start() });
  hero.addEventListener("touchstart", e => { if (e.target.closest("a,button")) return; down = true; const p = P(e); lx = sx = p.clientX; ly = sy = p.clientY; vx = vy = 0; start() }, { passive: true });
  const move = e => { const p = P(e);
    if (!e.touches && visible){ pmx = p.clientX/innerWidth; pmy = p.clientY/innerHeight; if (glow){ glow.style.left = p.clientX + "px"; glow.style.top = p.clientY + "px" } }
    if (!down) return; const dx = p.clientX - lx, dy = e.touches ? 0 : p.clientY - ly; lx = p.clientX; ly = p.clientY;
    ox += dx; oy += dy; vx = dx; vy = dy };
  addEventListener("mousemove", move, { passive: true }); hero.addEventListener("touchmove", move, { passive: true });
  const up = e => { if (!down) return; down = false; hero.classList.remove("dragging"); start();
    const p = e.changedTouches ? e.changedTouches[0] : e;
    if (Math.hypot(p.clientX - sx, p.clientY - sy) < 8){ const tl = document.elementFromPoint(p.clientX, p.clientY)?.closest(".tl");
      if (tl){ F = "all"; LIM = Math.max(LIM, WORKS.length); $$("#tabs button").forEach(x => x.classList.toggle("on", x.dataset.f === "all")); applyFilter(); Viewer.open(+tl.dataset.i, tl) } } };
  addEventListener("mouseup", up); hero.addEventListener("touchend", up);

  if (FINE){ const drag = () => Cursor.set("drg", L === "ar" ? "اسحب" : "DRAG");
    hero.addEventListener("mouseenter", drag); hero.addEventListener("mouseleave", () => Cursor.clear());
    $$(".hero .in a").forEach(a => { a.addEventListener("mouseleave", drag) }) }

  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(build, 250) });
  onScreen(hero, v => { visible = v; if (v) start() });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start() });
  build(); start();
}

/* big marquee — speeds up with scroll, pauses off screen */
function initMarquee(){
  const tr = $("#mqt"), words = MARQUEE.flatMap(w => [w, "✦"]);
  tr.innerHTML = [...words, ...words, ...words].map(w => `<span class="${w === "✦" ? "st" : ""}">${w}</span>`).join("");
  let x = 0, vel = 0, last = scrollY, on = false, running = false, third = 0;
  const loop = () => { if (!on){ running = false; return }
    vel *= .92; x -= 1 + Math.abs(vel)*.6; if (-x > third) x += third;
    tr.style.transform = `translate3d(${x}px,0,0)`; requestAnimationFrame(loop) };
  addEventListener("scroll", () => { vel += (scrollY - last)*.25; last = scrollY }, { passive: true });
  onScreen(tr, v => { on = v; third = tr.scrollWidth/3; if (v && !running){ running = true; requestAnimationFrame(loop) } });
}

/* scroll-driven: nav, progress bar, hero fade, touch card tilt (one rAF per scroll) */
function initScroll(){
  const nav = $("#nav"), pg = $("#prog"), heroIn = $(".hero .in");
  let ticking = false;
  const update = () => { ticking = false;
    const y = scrollY, vh = innerHeight;
    nav.classList.toggle("s", y > 30);
    pg.style.transform = `scaleX(${y / Math.max(1, document.documentElement.scrollHeight - vh)})`;
    if (y < vh){ heroIn.style.transform = `translateY(${y*.3}px)`; heroIn.style.opacity = 1 - y/(vh*.9) }
    if (!FINE && !REDUCE) $$("#grid .it.on:not(.hide) .fr").forEach(fr => { const r = fr.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
      const k = (r.top + r.height/2 - vh/2)/vh; fr.style.transform = `perspective(800px) rotateX(${k*-12}deg) scale(${1 - Math.abs(k)*.06})` });
  };
  addEventListener("scroll", () => { if (!ticking){ ticking = true; requestAnimationFrame(update) } }, { passive: true });
  update();
}

/* smooth scrolling (desktop only — native scroll feels better on phones) */
function initSmooth(){
  if (!window.Lenis || REDUCE || !FINE) return;
  lenis = new Lenis({ lerp: .09 });
  const raf = time => { lenis.raf(time); requestAnimationFrame(raf) }; requestAnimationFrame(raf);
  $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => { const tg = $(a.getAttribute("href")); if (tg){ e.preventDefault(); lenis.scrollTo(tg, { offset: -10 }) } }));
}

/* mobile menu */
function initMenu(){
  const set = v => { document.body.classList.toggle("mo", v); lenis && (v ? lenis.stop() : lenis.start()) };
  $("#burger").onclick = () => set(!document.body.classList.contains("mo"));
  $$("#mm a").forEach(a => a.addEventListener("click", () => set(false)));
}

/* ---------- 8. Boot ---------- */
async function boot(){
  const pnum = $("#pnum"), pbar = $("#pbar"); let p = 0;
  const tick = setInterval(() => { p = Math.min(90, p + Math.ceil(Math.random()*9)); pnum.textContent = p; pbar.style.width = p + "%" }, 40);
  const minTime = new Promise(r => setTimeout(r, MOBILE ? 400 : 700));

  await loadContent();
  const port = $("#port"), fan = WORKS.filter(w => w.img).slice(0, 3);
  if (PORTRAIT){ port.querySelector(".sil")?.remove(); port.insertAdjacentHTML("afterbegin", `<img src="${thumb(PORTRAIT, 960)}" data-full="${PORTRAIT}" alt="Mohamed Hegazy">`) }
  else if (fan.length === 3){ port.classList.add("fan"); port.setAttribute("aria-hidden", "true"); port.innerHTML = fan.map((w, i) => `<i style="aspect-ratio:${ratio(w).toFixed(4)}">${media(w, i, "grid")}</i>`).join("") }
  LIM = PAGE();
  render(); initPortfolio(); initMenu(); initSmooth(); initScroll(); initMarquee(); initWall();
  const want = (() => { try { return decodeURIComponent(location.hash.replace(/^#w=/, "")) } catch (e) { return "" } })();
  if (location.hash.startsWith("#w=")){ const i = WORKS.findIndex(w => w.slug === want); if (i >= 0) setTimeout(() => Viewer.open(i), 400) }
  $("#lang").onclick = () => { L = L === "ar" ? "en" : "ar"; store.set("lang", L); render() };
  $$(".rv").forEach(e => reveal.observe(e)); reveal.observe($("#port"));

  document.dispatchEvent(new Event("sync:ready"));
  await minTime; clearInterval(tick); pnum.textContent = 100; pbar.style.width = "100%";
  setTimeout(() => { $("#pre").classList.add("out"); document.body.classList.remove("loading"); setTimeout(() => $("#pre").remove(), 1200) }, 120);
}
window.SYNC = { thumb, cat: c => cat(c) };
boot();
})();
