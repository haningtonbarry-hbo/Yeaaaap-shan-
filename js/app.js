(() => {
"use strict";
const S = window.SITE;
const $ = (s, r = document) => r.querySelector(s);
const ICON = {
  play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pause:'<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
  heart:'<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>'
};
const byId = Object.fromEntries(S.covers.map(c => [c.id, c]));
const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const fmt = s => { s = Math.max(0, s|0); return (s/60|0) + ":" + String(s%60).padStart(2,"0"); };
function h(tag, cls, html){ const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function txt(tag, cls, text){ const e = h(tag, cls); e.textContent = text; return e; }  // exact wording, never parsed as HTML
function toast(m){ const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 3200); }

/* ======================= WALLPAPER ======================= */
const bgv = $("#bgvideo");
bgv.muted = true; bgv.src = S.background.video;
const kick = () => bgv.play().catch(() => {});
kick(); bgv.addEventListener("canplay", kick);
document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });

/* ======================= AUDIO MANAGER =======================
   One place that knows about every sound, so nothing overlaps.
   mode: "bg"  -> general soundtrack
         "song"-> a cover's song (soundtrack paused)
         "reel"-> special video has the floor (everything else paused)    */
const Audio_ = (() => {
  const bg = new Audio(S.background.soundtrack);
  bg.loop = true; bg.volume = S.background.volume; bg.preload = "auto";
  const song = new Audio(); song.preload = "none";
  let unlocked = false, bgWanted = true, mode = "bg", cur = null, reelEl = null, afterReel = null, stopTimer = null;
  const subs = new Set(); const emit = () => subs.forEach(f => f());

  const safePlay = a => { const p = a.play(); if (p && p.catch) p.catch(() => {}); };
  function unlock(){
    unlocked = true;
    if (bgWanted && mode === "bg") safePlay(bg);
    emit();
  }
  function playSong(coverId, songIdOverride, stopAfterSec){
    const c = byId[coverId]; if (!c) return;
    const sid = songIdOverride || c.song, sg = S.songs[sid];
    if (!sg) return toast("This cover's song is coming soon ♡");
    stopReel();
    song.pause(); clearTimeout(stopTimer);
    bg.pause();                      // soundtrack pauses immediately
    cur = { cover: c, song: sg };
    song.src = sg.file; song.currentTime = 0; safePlay(song);
    mode = "song";
    if (stopAfterSec) stopTimer = setTimeout(exitSong, stopAfterSec * 1000);
    Recents.add(c.id); mediaSession();
    emit();
  }
  function toggle(){
    if (mode === "song"){ song.paused ? safePlay(song) : song.pause(); }
    else if (mode === "bg"){ bgWanted = bg.paused; bgWanted ? safePlay(bg) : bg.pause(); }
    emit();
  }
  function exitSong(){
    clearTimeout(stopTimer);
    song.pause(); song.removeAttribute("src"); song.load();
    cur = null; mode = "bg";
    if (bgWanted && unlocked) safePlay(bg);   // resumes from where it paused
    emit(); Scheduler.flush();
  }
  /* special reel: pauses whatever is playing, restores it afterwards */
  function reelStart(el){
    if (reelEl && reelEl !== el) reelEl.pause();
    reelEl = el;
    if (mode !== "reel"){
      afterReel = { mode, songWasPlaying: mode === "song" && !song.paused };
      bg.pause(); song.pause(); mode = "reel";
    }
    emit();
  }
  function reelEnd(){
    if (mode !== "reel") return;
    reelEl = null; mode = afterReel ? afterReel.mode : "bg";
    if (mode === "song"){ if (afterReel.songWasPlaying) safePlay(song); }
    else if (bgWanted && unlocked) safePlay(bg);
    emit();
  }
  function stopReel(){ if (reelEl){ reelEl.pause(); } if (mode === "reel"){ reelEnd(); } }

  function step(dir){
    const ids = S.covers.map(c => c.id), i = cur ? ids.indexOf(cur.cover.id) : -1;
    playSong(ids[(i + dir + ids.length) % ids.length]);
  }
  function mediaSession(){
    if (!("mediaSession" in navigator) || !cur) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: cur.song.title, artist: cur.song.artist || S.title, artwork: [{ src: cur.cover.image }] });
      navigator.mediaSession.setActionHandler("play", () => { safePlay(song); });
      navigator.mediaSession.setActionHandler("pause", () => { song.pause(); });
      navigator.mediaSession.setActionHandler("previoustrack", () => step(-1));
      navigator.mediaSession.setActionHandler("nexttrack", () => step(1));
    } catch {}
  }
  ["play","pause","ended","timeupdate","loadedmetadata"].forEach(ev => { song.addEventListener(ev, emit); bg.addEventListener(ev, emit); });
  song.addEventListener("ended", exitSong);
  song.addEventListener("error", () => { if (cur) toast("Couldn't load that song"); });

  return {
    bg, song, unlock, playSong, toggle, exitSong, reelStart, reelEnd, step,
    get bgWanted(){ return bgWanted; },
    get mode(){ return mode; }, get cur(){ return cur; },
    get playing(){ return mode === "song" ? !song.paused : mode === "bg" ? !bg.paused : false; },
    get busyWithSong(){ return mode === "song" || mode === "reel"; },
    on: f => subs.add(f)
  };
})();

/* ======================= RECENTS ======================= */
const Recents = {
  list: store.get("shan.recents", null) || S.covers.slice(0, 4).map(c => c.id),
  add(id){ this.list = [id, ...this.list.filter(x => x !== id)].slice(0, 8); store.set("shan.recents", this.list); renderRecents(); }
};

/* ======================= RENDER ======================= */
document.title = S.title;
$("#brandName").textContent = S.title;
$("#hero").style.backgroundImage = `url("${S.opening.image}")`;
$("#hero").style.backgroundPosition = S.opening.imagePosition;
$("#opTag").textContent = S.title;
$("#enter").textContent = S.opening.button;

const hr = new Date(Date.now() + S.tzOffsetHours * 36e5).getUTCHours();
$("#greet").textContent = `${hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening"}, ${S.owner}`;

function artEl(c){ const a = h("div", "art"); const i = h("img"); i.src = c.image; i.alt = c.title; i.loading = "lazy"; i.style.objectPosition = c.pos || "50% 50%"; a.append(i); a.append(h("div", "eq", "<b></b><b></b><b></b>")); return a; }
const sub = c => { const sg = S.songs[c.song]; return sg ? (sg.artist ? sg.artist + " · " : "") + sg.title : c.desc; };

// pills
const PILLS = [["All","music"],["Music","jump"],["Comments","comments"],["Reel","reel"],["Letter","letter"]];
const pills = $("#pills");
PILLS.forEach(([label, id], i) => {
  const b = h("button", "pill" + (i === 0 ? " active" : "")); b.textContent = label; b.dataset.t = id;
  b.onclick = () => { if (i === 0) window.scrollTo({ top: 0, behavior: "smooth" }); else $("#" + id).scrollIntoView({ behavior: "smooth" }); };
  pills.append(b);
});
function syncPills(){
  let active = 0; const y = window.scrollY + 140;
  PILLS.forEach(([, id], i) => { if (i > 0 && $("#" + id).offsetTop <= y) active = i; });
  [...pills.children].forEach((b, i) => b.classList.toggle("active", i === active));
}
addEventListener("scroll", syncPills, { passive: true });

// shortcuts
S.shortcuts.forEach(id => { const c = byId[id]; if (!c) return;
  const b = h("button", "sc"); b.dataset.cover = id;
  const img = h("img"); img.src = c.image; img.alt = ""; img.style.objectPosition = c.pos;
  b.append(img, txt("span", "", c.title), h("div", "eq", "<b></b><b></b><b></b>"));
  b.querySelector(".eq").style.cssText = "right:6px;bottom:6px";
  b.onclick = () => Audio_.playSong(id); $("#shortcuts").append(b); });

// featured
(() => { const c = byId[S.featuredCover]; if (!c) return;
  const box = $("#featBox"); const f = h("div", "feat"); f.dataset.cover = c.id;
  const a = artEl(c);
  const meta = h("div", "meta"); const top = h("div");
  top.append(txt("div", "kicker", "Featured"), txt("h3", "", c.title), txt("p", "", sub(c)));
  const btn = h("button", "round", ICON.play); btn.setAttribute("aria-label", "Play " + c.title); btn.onclick = () => Audio_.playSong(c.id);
  meta.append(top, btn); f.append(a, meta); box.append(f);
})();

// jump back in
S.jumpBackIn.forEach(id => { const c = byId[id]; if (!c) return;
  const b = h("button", "card"); b.dataset.cover = id;
  b.append(artEl(c), txt("h4", "", c.title), txt("p", "", c.desc));
  b.onclick = () => Audio_.playSong(id); $("#jumpRow").append(b); });

// recents
function renderRecents(){
  const box = $("#recentRows"); box.innerHTML = "";
  Recents.list.forEach(id => { const c = byId[id]; if (!c) return;
    const r = h("button", "row"); r.dataset.cover = id;
    const t = h("div", "t"); t.append(txt("h4", "", c.title), txt("p", "", sub(c)));
    r.append(artEl(c), t, h("div", "go", ICON.play)); r.onclick = () => Audio_.playSong(id); box.append(r); });
  markPlaying();
}
renderRecents();

// comments
$("#cTitle").textContent = S.commentsTitle || "Comments";
S.comments.forEach(c => {
  const card = h("article", "cc" + (c.image && c.shape ? " shot" : "")); const inner = h("div", "float");
  const foot = h("div", "cc-foot"); const lb = h("button", "", ICON.heart); lb.setAttribute("aria-label", "Like");
  if (c.likes) lb.append(txt("span", "", c.likes));
  lb.onclick = e => { const on = lb.classList.toggle("liked"); if (on) burst(e.clientX, e.clientY, 9); };
  foot.append(lb);
  if (c.image && c.shape){            // screenshot shown exactly as sent
    const img = h("img", "bubble"); img.src = c.image; img.alt = c.alt || ""; img.loading = "lazy"; img.decoding = "async";
    card.style.width = c.w || "90%";
    card.style.alignSelf = c.align === "right" ? "flex-end" : c.align === "center" ? "center" : "flex-start";
    inner.append(img, foot);
  } else {                            // text comment card
    const head = h("div", "cc-head");
    const av = h("div", "av"); av.append(txt("span", "", (c.user || "♡")[0].toUpperCase()));
    const u = txt("div", "user", c.user || ""); u.append(txt("em", "", "now"));
    head.append(av, u); inner.append(head);
    if (c.image){ const im = h("img", "shot"); im.src = c.image; im.alt = c.alt || "Message screenshot"; im.loading = "lazy"; inner.append(im); }
    if (c.text) inner.append(txt("p", "msg", c.text));
    inner.append(foot);
  }
  card.append(inner); $("#cstack").append(card);
});

// reel
$("#reelTitle").textContent = S.reel.title;
(() => { const box = $("#reelBox"); const fr = h("div", "reel-frame"); fr.style.aspectRatio = S.reel.aspect;
  const v = h("video"); v.playsInline = true; v.preload = "none"; v.controls = false; v.setAttribute("playsinline", "");
  const p = h("div", "poster"); if (S.reel.poster) p.style.backgroundImage = `url("${S.reel.poster}")`;
  const b = h("button", "round", ICON.play); b.setAttribute("aria-label", "Play video"); p.append(b);
  p.append(txt("div", "soon", S.reel.src ? "tap to play" : "reel loading soon"));
  fr.append(v, p); box.append(fr);
  const start = () => { if (!S.reel.src) return; if (!v.src) v.src = S.reel.src; v.controls = true; v.play().catch(() => {}); };
  b.onclick = start;
  v.addEventListener("play", () => { fr.classList.add("playing"); Audio_.reelStart(v); });
  v.addEventListener("pause", () => Audio_.reelEnd());
  v.addEventListener("error", () => { fr.classList.remove("playing"); v.controls = false; v.removeAttribute("src"); Audio_.reelEnd(); toast("The reel isn't uploaded yet ♡"); });
  v.addEventListener("ended", () => { Audio_.reelEnd(); fr.classList.remove("playing"); v.controls = false; });
})();

// letter
(() => { const L = S.letter, p = $("#paper");
  p.append(txt("div", "eyebrow", "for " + S.owner)); if (L.greeting) p.append(txt("h3", "", L.greeting));
  L.paragraphs.forEach(t => { const e = txt("p", "", typeof t === "string" ? t : t.text); if (t.lang) e.lang = t.lang; p.append(e); });
  if (L.signoff && L.signoff.trim().length > 1) p.append(txt("div", "sign", L.signoff));
  p.append(txt("div", "end", "♡ ♡ ♡"));
})();

// reveal on scroll
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .15 });
document.querySelectorAll(".cc,.paper p").forEach(e => io.observe(e));

/* ======================= PLAYER UI ======================= */
const mini = $("#mini"), sheet = $("#sheet"), seek = $("#seek");

/* ---- decorative visualizer (animated, not tied to a WebAudio graph so it can never mute the music) ---- */
const viz = $("#viz"), vctx = viz.getContext("2d");
function vizLoop(){
  if (!sheet.classList.contains("on")) return;
  const W = viz.width, H = viz.height, n = 28, bw = W / n, t = performance.now() / 1000, live = Audio_.playing && Audio_.mode === "song";
  vctx.clearRect(0, 0, W, H);
  for (let i = 0; i < n; i++){
    const a = live ? .18 + .82 * Math.abs(Math.sin(t * (1.6 + (i % 5) * .45) + i * 1.3) * Math.sin(t * .9 + i * .55)) : .07;
    const hgt = Math.max(3, a * H), g = vctx.createLinearGradient(0, H, 0, H - hgt);
    g.addColorStop(0, "#7c3aed"); g.addColorStop(1, "#ff4fb8");
    vctx.fillStyle = g; vctx.fillRect(i * bw + 2, H - hgt, bw - 5, hgt);
  }
  requestAnimationFrame(vizLoop);
}
function markPlaying(){
  const id = Audio_.cur && Audio_.mode === "song" ? Audio_.cur.cover.id : null;
  const live = id && !Audio_.song.paused;
  document.querySelectorAll("[data-cover]").forEach(e => e.classList.toggle("playing", !!live && e.dataset.cover === id));
}
function render(){
  const m = Audio_.mode, cur = Audio_.cur;
  mini.dataset.mode = m === "song" ? "song" : "bg";
  const th = $("#miniThumb");
  if (m === "song" && cur){
    th.innerHTML = ""; const i = h("img"); i.src = cur.cover.image; i.style.objectPosition = cur.cover.pos; th.append(i);
    $("#miniTitle").textContent = cur.song.title; $("#miniSub").textContent = cur.song.artist || cur.cover.title;
  } else {
    th.textContent = "🎧"; $("#miniTitle").textContent = m === "reel" ? "Watching the reel" : "Background soundtrack";
    $("#miniSub").textContent = m === "reel" ? "Music paused" : S.title;
  }
  $("#miniPlay").innerHTML = Audio_.playing ? ICON.pause : ICON.play;
  $("#miniPlay").disabled = m === "reel"; $("#miniPlay").style.opacity = m === "reel" ? .4 : 1;
  $("#sheetPlay").innerHTML = Audio_.playing ? ICON.pause : ICON.play;
  sheet.classList.toggle("playing", Audio_.playing && m === "song");
  if (m === "song" && cur){
    $("#sheetBg").style.backgroundImage = `url("${cur.cover.image}")`;
    $("#sheetImg").src = cur.cover.image; $("#sheetTitle").textContent = cur.song.title; $("#sheetSub").textContent = (cur.song.artist ? cur.song.artist + " · " : "") + cur.cover.title;
    const d = Audio_.song.duration || 0, t = Audio_.song.currentTime || 0;
    $("#tCur").textContent = fmt(t); $("#tDur").textContent = fmt(d);
    if (!seeking) seek.value = d ? t / d * 1000 : 0;
    $("#miniProg").style.width = d ? (t / d * 100) + "%" : "0";
  } else { $("#miniProg").style.width = "0"; closeSheet(); }
  markPlaying();
}
let seeking = false;
seek.addEventListener("input", () => { seeking = true; const d = Audio_.song.duration; if (d) $("#tCur").textContent = fmt(seek.value / 1000 * d); });
seek.addEventListener("change", () => { const d = Audio_.song.duration; if (d) Audio_.song.currentTime = seek.value / 1000 * d; seeking = false; });
function openSheet(){ if (Audio_.mode !== "song") return; sheet.classList.add("on"); sheet.setAttribute("aria-hidden", "false"); vizLoop(); }
function closeSheet(){ sheet.classList.remove("on"); sheet.setAttribute("aria-hidden", "true"); }
$("#miniPlay").onclick = () => Audio_.toggle();
$("#sheetPlay").onclick = () => Audio_.toggle();
$("#miniExit").onclick = () => Audio_.exitSong();
$("#sheetExit").onclick = () => Audio_.exitSong();
$("#sheetClose").onclick = closeSheet;
$("#prevBtn").onclick = () => Audio_.step(-1);
$("#nextBtn").onclick = () => Audio_.step(1);
$("#miniThumb").onclick = $("#miniInfo").onclick = openSheet;
Audio_.on(render); render();

/* ======================= SCHEDULER (EAT) =======================
   Independent from cover taps. If Shan is mid-song, the scheduled one waits for her to exit. */
const Scheduler = (() => {
  const fired = new Set(store.get("shan.fired", []));
  let pending = null;
  const off = S.tzOffsetHours * 36e5;
  const eatNow = () => new Date(Date.now() + off);
  const pad = n => String(n).padStart(2, "0");
  function dueTime(item){
    if (item.at){ const m = item.at.match(/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)/); if (!m) return null; return Date.UTC(+m[1], m[2]-1, +m[3], +m[4], +m[5]) - off; }
    if (item.time){ const [H, M] = item.time.split(":").map(Number), n = eatNow(); return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), H, M) - off; }
    return null;
  }
  function key(item){ const n = eatNow(); return (item.at || (item.time + "@" + n.getUTCFullYear() + pad(n.getUTCMonth()+1) + pad(n.getUTCDate()))) + "|" + item.song; }
  function fire(item){ Audio_.playSong(item.cover, item.song, item.stopAfterSec); toast("♪ " + (S.songs[item.song]?.title || "Scheduled song")); }
  function tick(){
    if (!entered) return;
    const now = Date.now();
    for (const item of S.schedule){
      const t = dueTime(item); if (t == null) continue;
      const k = key(item); if (fired.has(k)) continue;
      if (now >= t && now - t < 120000){            // 2-minute grace window
        fired.add(k); store.set("shan.fired", [...fired].slice(-200));
        if (Audio_.busyWithSong){ pending = item; toast("A scheduled song is waiting for you ♡"); } else fire(item);
      }
    }
  }
  function flush(){ if (pending && !Audio_.busyWithSong){ const p = pending; pending = null; fire(p); } }
  setInterval(tick, 10000);
  return { tick, flush };
})();

/* ======================= OPENING ======================= */
let entered = false;
(() => {
  const fill = $("#barFill"), pct = $("#pct"), dur = (S.opening.barSeconds || 2.6) * 1000, t0 = performance.now();
  (function step(now){
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 2.2);
    fill.style.width = (e * 100) + "%"; pct.textContent = Math.round(e * 100) + "%";
    if (p < 1) requestAnimationFrame(step);
  })(t0);
})();
$("#enter").addEventListener("click", () => {
  if (entered) return; entered = true;
  Audio_.unlock(); kick();                       // first tap unlocks audio + video on mobile
  $("#opening").classList.add("gone");
  $("#app").classList.add("on"); mini.classList.add("on");
  window.scrollTo(0, 0); Scheduler.tick();
  setTimeout(() => $("#opening").remove(), 1200);
});
document.body.style.overflow = "hidden";
$("#enter").addEventListener("click", () => { document.body.style.overflow = ""; });

/* ======================= PRO EXTRAS ======================= */
// floating hearts / stars burst
function burst(x, y, n = 8){
  const chars = ["♥", "✦", "♡", "✧"];
  for (let i = 0; i < n; i++){
    const e = document.createElement("span"); e.className = "fl"; e.textContent = chars[i % chars.length];
    const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
    e.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 50}px;--r:${(Math.random() - .5) * 90}deg;font-size:${12 + Math.random() * 14}px`;
    document.body.append(e); setTimeout(() => e.remove(), 1200);
  }
}
document.addEventListener("click", e => {
  const t = e.target.closest && e.target.closest("[data-cover],.round,#enter");
  if (t) burst(e.clientX, e.clientY, 7);
  if (e.target.closest && e.target.closest("button") && navigator.vibrate) { try { navigator.vibrate(8); } catch {} }
});

// ambient pixel sparkles behind the content
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = $("#fx"), c = cv.getContext("2d"); let W, H, P = [];
  const COLORS = ["#ff4fb8", "#c9b6ff", "#ffffff", "#a78bfa", "#ffb86b"];
  const HEART = [".X.X.", "XXXXX", "XXXXX", ".XXX.", "..X.."];
  function mk(init){
    const heart = Math.random() < .18, s = heart ? 2 + Math.random() * 2 : 1.5 + Math.random() * 2.5;
    return { x: Math.random() * W, y: init ? Math.random() * H : H + 20, s, heart, vy: .12 + Math.random() * .45, ph: Math.random() * 6.28, sp: .01 + Math.random() * .03, col: COLORS[(Math.random() * COLORS.length) | 0] };
  }
  function size(){ const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    P = Array.from({ length: Math.min(60, Math.round(W * H / 11000)) }, () => mk(true)); }
  size(); addEventListener("resize", size);
  (function frame(){
    if (!document.hidden){
      c.clearRect(0, 0, W, H);
      for (const p of P){
        p.y -= p.vy; p.ph += p.sp; if (p.y < -20){ Object.assign(p, mk(false)); }
        c.globalAlpha = .25 + .55 * Math.abs(Math.sin(p.ph)); c.fillStyle = p.col; const s = p.s;
        if (p.heart){ HEART.forEach((row, ry) => [...row].forEach((ch, rx) => { if (ch === "X") c.fillRect((p.x + rx * s) | 0, (p.y + ry * s) | 0, s, s); })); }
        else { c.fillRect(p.x - s / 2, p.y - s * 1.5, s, s * 3); c.fillRect(p.x - s * 1.5, p.y - s / 2, s * 3, s); }
      }
      c.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  })();
})();

// 3D tilt on cards (mouse only)
(() => {
  let el = null;
  document.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const t = e.target.closest && e.target.closest(".card,.feat");
    if (el && el !== t) el.style.transform = "";
    el = t; if (!t) return;
    const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    t.style.transform = `perspective(700px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateY(-3px)`;
  });
  document.addEventListener("pointerleave", () => { if (el) el.style.transform = ""; });
})();

// scroll progress
const sb = $("#scrollbar");
addEventListener("scroll", () => { const m = document.documentElement.scrollHeight - innerHeight; sb.style.width = (m > 0 ? scrollY / m * 100 : 0) + "%"; }, { passive: true });

// keyboard: space = play/pause, N/P = next/previous, Esc = close player
addEventListener("keydown", e => {
  if (!entered || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.code === "Space" && e.target.tagName !== "BUTTON"){ e.preventDefault(); Audio_.toggle(); }
  else if (e.key === "Escape") closeSheet();
  else if (e.key.toLowerCase() === "n" && Audio_.mode === "song") Audio_.step(1);
  else if (e.key.toLowerCase() === "p" && Audio_.mode === "song") Audio_.step(-1);
});

// if the browser blocked the soundtrack, the next touch anywhere brings it back
addEventListener("pointerdown", () => {
  if (entered && Audio_.mode === "bg" && Audio_.bgWanted && Audio_.bg.paused) Audio_.bg.play().catch(() => {});
}, { passive: true });

// installable app + offline shell
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
