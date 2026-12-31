/* Badr Lights the Sea — v2.0 action engine */
(function () {
"use strict";

var VERSION = "2.9";
var TRIAL = false;
var NOLINKS = window.BADR_NOLINKS === true;

/* ---------- art ---------- */
var SPR = {};
var SPRITE_FILES = {
  swim: "sprites/badr-swim.png", dash: "sprites/badr-dash.png",
  sad: "sprites/badr-sad.png", cheer: "sprites/badr-cheer.png",
  pearl: "sprites/pearl.png", star: "sprites/starfish.png", shell: "sprites/shell.png",
  blob: "sprites/blob.png", urchin: "sprites/urchin.png", rock: "sprites/rock.png"
};
function loadSprites() {
  for (var k in SPRITE_FILES) {
    var img = new Image();
    img.src = asset(SPRITE_FILES[k]);
    SPR[k] = img;
  }
}
function sprite(k) {
  var i = SPR[k];
  return (i && i.complete && i.width) ? i : null;
}
var DEV = window.BADR_DEV === true;
function asset(p) { return (window.BADR_ASSETS && window.BADR_ASSETS[p]) || p; }

/* stage table: dur seconds, speed units/s, obsGap seconds between obstacles (0 = none) */
var STAGES = [
  { scene:  1, dur: 24, speed: 215, obsGap: 0.00, pearlGap: 1.55 },
  { scene:  2, dur: 26, speed: 225, obsGap: 0.00, pearlGap: 1.50 },
  { scene:  3, dur: 28, speed: 235, obsGap: 3.20, pearlGap: 1.45 },
  { scene:  4, dur: 30, speed: 245, obsGap: 2.90, pearlGap: 1.40 },
  { scene:  5, dur: 31, speed: 245, obsGap: 2.88, pearlGap: 1.32 },
  { scene:  6, dur: 32, speed: 254, obsGap: 2.53, pearlGap: 1.26 },
  { scene:  7, dur: 33, speed: 264, obsGap: 2.30, pearlGap: 1.20 },
  { scene:  8, dur: 34, speed: 270, obsGap: 2.13, pearlGap: 1.15 },
  { scene:  9, dur: 35, speed: 277, obsGap: 2.09, pearlGap: 1.10 },
  { scene: 10, dur: 36, speed: 282, obsGap: 2.06, pearlGap: 1.05 },
  { scene: 11, dur: 37, speed: 288, obsGap: 2.02, pearlGap: 1.00 },
  { scene: 12, dur: 38, speed: 293, obsGap: 1.99, pearlGap: 0.96 },
  { scene: 13, dur: 38, speed: 299, obsGap: 2.34, pearlGap: 0.92 },
  { scene: 14, dur: 39, speed: 303, obsGap: 2.30, pearlGap: 0.90 },
  { scene: 15, dur: 40, speed: 309, obsGap: 2.27, pearlGap: 0.88 },
  { scene: 16, dur: 40, speed: 314, obsGap: 2.22, pearlGap: 0.86 },
  { scene: 17, dur: 41, speed: 320, obsGap: 2.18, pearlGap: 0.84 },
  { scene: 18, dur: 42, speed: 324, obsGap: 2.14, pearlGap: 0.82 }
];

var STR = {
  ar: {
    dir: "rtl", langBtn: "English",
    badge: "لعبة للأطفال من ٤ إلى ٧ سنوات",
    tagline: "اسبح واجمع اللؤلؤ، وخُد بالك من الظلام",
    play: "العب", stages: "المراحل", next: "المرحلة التالية", retry: "جرّب تاني",
    mapBtn: "المراحل", stageWord: "المرحلة", locked: "مقفولة",
    bookTitle: "الحكاية كاملة في كتاب", bookSub: "بدر في البحر العميق · بأربع لغات",
    packTitle: "حزمة الأنشطة والتلوين", packSub: "١٢ نشاطًا للطباعة",
    bookShort: "الكتاب الكامل", packShort: "حزمة الأنشطة",
    win: "أحسنت!", winSub: "فتحت المرحلة الجديدة",
    unlockNote: "المرحلة {n} اتفتحت",
    winScore: "نقاطك: {n}",
    bestWord: "أفضل نتيجة", replayTag: "إعادة ×{n}",
    fail: "الظلام غلبنا!", failSub: "جرّب تاني، إنت تقدر",
    finishTitle: "خلصت الحكاية!", finishSub: "عدّيت الـ١٨ مرحلة وفتحت النور في البحر",
    payTitle: "كمّل الحكاية", paySub: "باقي {n} مرحلة في اللعبة الكاملة",
    buyGame: "اللعبة الكاملة", getBook: "الكتاب الكامل", getPack: "حزمة الأنشطة",
    offersHead: "من نفس الحكاية",
    chatNote: "بقية الحكاية متاحة — اطلبها في المحادثة",
    hint: "اسحب لتحريك بدر · اضغط عشان ينطلق",
    hint2: "اجمع اللؤلؤ وابعد عن الظلام",
    soundOn: "الصوت شغال", soundOff: "الصوت مقفول"
  },
  en: {
    dir: "ltr", langBtn: "العربية",
    badge: "A game for ages 4 to 7",
    tagline: "Swim, collect the pearls, keep clear of the dark",
    play: "Play", stages: "Stages", next: "Next stage", retry: "Try again",
    mapBtn: "Stages", stageWord: "Stage", locked: "Locked",
    bookTitle: "The whole story in a book", bookSub: "Badr in the Deep Sea · four languages",
    packTitle: "Activity and colouring pack", packSub: "12 printable activities",
    bookShort: "The full book", packShort: "Activity pack",
    win: "Well done!", winSub: "A new stage is open",
    unlockNote: "Stage {n} is open",
    winScore: "Your score: {n}",
    bestWord: "Best", replayTag: "Replay ×{n}",
    fail: "The dark got us!", failSub: "Try again, you can do it",
    finishTitle: "You finished the story!", finishSub: "All 18 stages, the whole sea is bright",
    payTitle: "Keep the story going", paySub: "{n} more stages in the full game",
    buyGame: "The full game", getBook: "The storybook", getPack: "Activity pack",
    offersHead: "From the same story",
    chatNote: "The rest of the story is available — ask in the chat",
    hint: "Drag to steer Badr · tap to dash",
    hint2: "Collect the pearls, dodge the dark",
    soundOn: "Sound on", soundOff: "Sound off"
  }
};

/* ---------- tiny helpers ---------- */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function t(k, vars) {
  var s = (STR[lang] && STR[lang][k]) || STR.en[k] || k;
  if (vars) { for (var p in vars) s = s.replace("{" + p + "}", vars[p]); }
  return s;
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function store(key, val) {
  try {
    if (val === undefined) { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) { return null; }
}

var SVG_HEART = '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="#ff5d8f" d="M12 21C8 18 2 14 2 8.8 2 5.6 4.4 3.6 7 3.6c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 2.6 0 5 2 5 5.2C22 14 16 18 12 21z"/><path fill="#ffa8c4" d="M7.6 6.2c1 0 1.9.5 2.6 1.4-.9 1.6-1.4 3-1.4 4.2 0 2.2 1.4 4 3.2 5.3C9.6 15.6 5 12.4 5 9c0-1.8 1.1-2.8 2.6-2.8z"/></svg>';
var SVG_STAR = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="#ffd54a" stroke="#ff9d3d" stroke-width="1.2" d="M12 2.4l2.9 6.1 6.7.9-4.9 4.6 1.2 6.6L12 17.4 6.1 20.6l1.2-6.6L2.4 9.4l6.7-.9z"/></svg>';
var SVG_LOCK = '<svg viewBox="0 0 24 24" width="26" height="26"><rect x="4.5" y="10" width="15" height="11" rx="3" fill="#ffe98a"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" fill="none" stroke="#ffe98a" stroke-width="2.4"/><circle cx="12" cy="15" r="1.6" fill="#7a4a00"/></svg>';
var SVG_SOUND = '<svg viewBox="0 0 24 24" width="19" height="19"><path fill="#0a4f86" d="M4 9h4l5-4v14l-5-4H4z"/><path fill="none" stroke="#0a4f86" stroke-width="2" stroke-linecap="round" d="M17 8.5a5 5 0 0 1 0 7"/></svg>';
var SVG_MUTED = '<svg viewBox="0 0 24 24" width="19" height="19"><path fill="#0a4f86" d="M4 9h4l5-4v14l-5-4H4z"/><path fill="none" stroke="#d81b60" stroke-width="2.2" stroke-linecap="round" d="M16.5 9.5l5 5m0-5l-5 5"/></svg>';

/* ---------- state ---------- */
var lang = (function(){ var l = (navigator.language || navigator.userLanguage || "en").toLowerCase(); return l.indexOf("ar") === 0 ? "ar" : "en"; })();
var muted = false;
var progress = { unlocked: 1, stars: {}, best: {}, plays: {} };
var settings = store("badr2.settings") || {};
if (settings.lang) lang = settings.lang;
if (settings.muted) muted = settings.muted;
var saved = store("badr2.progress");
if (saved) { progress.unlocked = saved.unlocked || 1; progress.stars = saved.stars || {}; progress.best = saved.best || {}; progress.plays = saved.plays || {}; }

var cv, ctx, W = 960, H = 540, scale = 1, offX = 0, offY = 0, dpr = 1;
var audioCtx = null, musicTimer = null, musicStep = 0;
var G = null, raf = null, lastTs = 0;

/* ---------- sound ---------- */
function ac() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === "suspended") { audioCtx.resume(); }
  return audioCtx;
}
function tone(freq, dur, type, gain, delay) {
  var c = ac(); if (!c || muted) return;
  var o = c.createOscillator(), g = c.createGain();
  o.type = type || "sine"; o.frequency.value = freq;
  var t0 = c.currentTime + (delay || 0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain || 0.1, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function sweep(f1, f2, dur, type, gain) {
  var c = ac(); if (!c || muted) return;
  var o = c.createOscillator(), g = c.createGain();
  o.type = type || "sine";
  var t0 = c.currentTime;
  o.frequency.setValueAtTime(f1, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
var PENT = [0, 2, 4, 7, 9, 12, 14, 16];
function sfx(kind, n) {
  if (muted) return;
  if (kind === "collect") {
    var k = PENT[clamp(n || 0, 0, PENT.length - 1)];
    tone(523.25 * Math.pow(2, k / 12), 0.16, "triangle", 0.09, 0);
    tone(1046.5 * Math.pow(2, k / 12), 0.10, "sine", 0.04, 0.01);
  } else if (kind === "star") {
    [0, 4, 7, 12].forEach(function (k, i) { tone(659.25 * Math.pow(2, k / 12), 0.22, "triangle", 0.09, i * 0.055); });
  } else if (kind === "bubble") {
    sweep(700, 1200, 0.12, "sine", 0.05);
  } else if (kind === "hit") {
    sweep(220, 70, 0.32, "sawtooth", 0.14);
    tone(90, 0.3, "sine", 0.12, 0);
  } else if (kind === "dash") {
    sweep(380, 1000, 0.22, "sine", 0.09);
  } else if (kind === "win") {
    [0, 4, 7, 12, 16].forEach(function (k, i) { tone(523.25 * Math.pow(2, k / 12), 0.30, "triangle", 0.11, i * 0.10); });
  } else if (kind === "lose") {
    [0, -3, -7].forEach(function (d, i) { tone(330 * Math.pow(2, d / 12), 0.34, "sine", 0.11, i * 0.14); });
  } else if (kind === "hurt") {
    tone(392, 0.18, "square", 0.06, 0);
    tone(311, 0.22, "square", 0.06, 0.10);
  } else if (kind === "applause") {
    for (var ai = 0; ai < 7; ai++) {
      var at = ai * 0.055 + Math.random() * 0.02;
      tone(1200 + Math.random() * 900, 0.05, "triangle", 0.035, at);
    }
  } else if (kind === "unlock") {
    [0, 7, 12, 19].forEach(function (k, i) { tone(440 * Math.pow(2, k / 12), 0.26, "sine", 0.08, i * 0.07); });
  } else if (kind === "tap") {
    tone(880, 0.07, "sine", 0.05, 0);
  }
}
function musicTrackFor(n) { return n <= 6 ? 0 : (n <= 12 ? 1 : 2); }
var MUSIC = [
  { lead: [0, 4, 7, 9, 7, 4],  bass: [0, -5, -7, -5], wave: "triangle", bassWave: "sine",     tick: false, leadGain: 0.032, bassGain: 0.055 },
  { lead: [0, 7, 5, 9, 7, 4, 2, 7], bass: [0, 0, -3, -5], wave: "triangle", bassWave: "triangle", tick: false, leadGain: 0.034, bassGain: 0.05 },
  { lead: [0, 3, 7, 10, 7, 3, 5, 8], bass: [0, -2, -4, -7], wave: "square", bassWave: "sine",   tick: true,  leadGain: 0.026, bassGain: 0.055 }
];
function musicStart(tempo, track) {
  musicStop();
  if (muted) return;
  var m = MUSIC[track || 0] || MUSIC[0];
  var period = tempo || 190;
  musicStep = 0;
  musicTimer = setInterval(function () {
    if (muted || !G || !G.running) return;
    var s = musicStep++;
    var base = 196;
    if (s % 4 === 0) {
      var b = m.bass[((s / 4) | 0) % m.bass.length];
      tone(base * Math.pow(2, b / 12) / 2, 0.55, m.bassWave, m.bassGain, 0);
    }
    var k = m.lead[s % m.lead.length];
    tone(base * Math.pow(2, k / 12) * 2, 0.17, m.wave, m.leadGain, 0);
    if (s % 8 === 3) tone(base * Math.pow(2, m.lead[(s + 3) % m.lead.length] / 12), 0.22, "sine", 0.028, 0);
    if (m.tick && s % 2 === 1) tone(1400, 0.05, "square", 0.012, 0);
    if (m.tick && s % 8 === 6) tone(90, 0.12, "sine", 0.05, 0);
  }, period);
}
function musicStop() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }

/* ---------- i18n / screens ---------- */
function applyLang(l) {
  lang = l;
  settings.lang = l; store("badr2.settings", settings);
  var d = document.documentElement;
  d.setAttribute("lang", l);
  d.setAttribute("dir", l === "ar" ? "rtl" : "ltr");
  $$("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
  $$(".t-ar").forEach(function (e) { e.style.display = l === "ar" ? "inline" : "none"; });
  $$(".t-en").forEach(function (e) { e.style.display = l === "en" ? "inline" : "none"; });
  var bl = $("#btn-lang"), bl2 = $("#btn-lang2");
  if (bl) bl.textContent = t("langBtn");
  if (bl2) bl2.textContent = t("langBtn");
  drawSoundBtn();
  buildMap();
}
function drawSoundBtn() {
  var a = $("#btn-mute"), b = $("#btn-mute-stage");
  if (a) a.innerHTML = muted ? SVG_MUTED : SVG_SOUND;
  if (b) b.innerHTML = muted ? SVG_MUTED : SVG_SOUND;
}
function show(id) {
  $$(".screen").forEach(function (s) { s.classList.toggle("active", s.id === id); });
}
function overlay(html, cls) {
  var o = $("#overlay"), c = $("#card");
  c.className = "card" + (cls ? " " + cls : "");
  c.innerHTML = html;
  o.classList.remove("hidden");
}
function closeOverlay() { $("#overlay").classList.add("hidden"); $("#card").innerHTML = ""; }

/* ---------- map ---------- */
function maxUnlocked() { return Math.max(1, Math.min(STAGES.length, progress.unlocked || 1)); }
function buildMap() {
  var grid = $("#stage-grid");
  if (!grid) return;
  grid.innerHTML = "";
  for (var i = 1; i <= STAGES.length; i++) {
    var st = STAGES[i - 1];
    var open = i <= maxUnlocked();
    var b = document.createElement("button");
    b.className = "tile" + (open ? " open" : " locked");
    b.style.backgroundImage = "url('" + asset("bg/" + String(st.scene).padStart(2, "0") + ".jpg") + "')";
    var stars = progress.stars[i] || 0;
    var starHtml = "";
    for (var s = 0; s < 3; s++) {
      starHtml += '<span style="display:inline-block;width:14px;height:14px;opacity:' + (s < stars ? 1 : 0.22) + '">' + SVG_STAR + "</span>";
    }
    var best = progress.best[i] || 0;
    b.innerHTML = '<span class="num">' + i + "</span>" +
      (open ? '<span class="stars">' + starHtml + "</span>" : '<span class="lock">' + SVG_LOCK + "</span>") +
      (open && best > 0 ? '<span class="best" style="display:block;font-size:12px;font-weight:900;color:#ffe27a;text-shadow:0 2px 0 #0a3d66">' + best + "</span>" : "");
    (function (n) {
      b.addEventListener("click", function () {
        if (n <= maxUnlocked()) { closeOverlay(); startStage(n); }
        else { sfx("tap"); paywall(n); }
      });
    })(i);
    grid.appendChild(b);
  }
}

/* ---------- overlay cards ---------- */
function promoBlock() {
  return "";
}
function paywall(n) {
  musicStop();
  if (G) G.running = false;
  var left = STAGES.length - (n ? n - 1 : 1);
  var body = NOLINKS
    ? '<div class="btns"><button class="btn" id="pw-back">' + t("mapBtn") + "</button></div>" +
      '<p class="chatnote">' + t("chatNote") + "</p>"
    : '<div class="btns">' +
      '<button class="btn btn-ghost" id="pw-back">' + t("mapBtn") + "</button></div>" +
      promoBlock();
  overlay(
    "<h2>" + t("payTitle") + "</h2>" +
    "<p>" + t("paySub", { n: left }) + "</p>" + body);
  var b = $("#pw-back");
  if (b) b.addEventListener("click", function () { closeOverlay(); show("screen-map"); buildMap(); });
}
function winStage() {
  var n = G.stage;
  G.running = false;
  musicStop();
  sfx("win");
  sfx("applause");
  var stars = clamp(G.hearts, 1, 3);
  progress.stars[n] = Math.max(progress.stars[n] || 0, stars);
  progress.best[n] = Math.max(progress.best[n] || 0, G.score);
  if (n + 1 > progress.unlocked && n < STAGES.length) progress.unlocked = n + 1;
  store("badr2.progress", progress);

  var starHtml = "";
  for (var s = 0; s < 3; s++) {
    starHtml += '<span class="s' + (s < stars ? " on" : "") + '" style="animation-delay:' + (s * 0.14) + 's">' + SVG_STAR + "</span>";
  }
  var last = (n >= STAGES.length);
  var html = '<div class="card-badr" style="background-image:url(' + "'" + asset("sprites/badr-cheer.png") + "'" + ')"></div>' +
    "<h2>" + (last ? t("finishTitle") : t("win")) + "</h2>" +
    '<div class="star-row">' + starHtml + "</div>" +
    "<p>" + (last ? t("finishSub") : t("winSub")) + "<br><b>" + t("winScore", { n: G.score }) + "</b></p>" +
    (last ? "" : '<p class="unlock-note">' + t("unlockNote", { n: n + 1 }) + "</p>") +
    (NOLINKS ? '<p class="chatnote">' + t("chatNote") + "</p>" : "") +
    '<div class="btns">';
  if (TRIAL && NOLINKS) {
    html += '<button class="btn btn-ghost" id="w-map">' + t("mapBtn") + "</button>";
  } else if (TRIAL) {
    html += '<button class="btn btn-ghost" id="w-map">' + t("mapBtn") + "</button>";
  } else if (!last) {
    html += '<button class="btn" id="w-next">' + t("next") + "</button>" +
      '<button class="btn btn-ghost" id="w-map">' + t("mapBtn") + "</button>";
  } else {
    html += '<button class="btn btn-ghost" id="w-map">' + t("mapBtn") + "</button>";
  }
  html += "</div>";
  if (TRIAL || last || n % 3 === 0) html += promoBlock();
  overlay(html);

  var nx = $("#w-next"), mp = $("#w-map");
  if (nx) nx.addEventListener("click", function () { closeOverlay(); startStage(n + 1); });
  if (mp) mp.addEventListener("click", function () { closeOverlay(); show("screen-map"); buildMap(); });
}
function failStage() {
  G.running = false;
  musicStop();
  sfx("lose");
  overlay('<div class="card-badr" style="background-image:url(' + "'" + asset("sprites/badr-sad.png") + "'" + ')"></div>' +
    "<h2>" + t("fail") + "</h2><p>" + t("failSub") + "</p>" +
    '<div class="btns"><button class="btn" id="f-retry">' + t("retry") + "</button>" +
    '<button class="btn btn-ghost" id="f-map">' + t("mapBtn") + "</button></div>");
  var r = $("#f-retry"), m = $("#f-map");
  if (r) r.addEventListener("click", function () { closeOverlay(); startStage(G.stage); });
  if (m) m.addEventListener("click", function () { closeOverlay(); show("screen-map"); buildMap(); });
}

/* ---------- hearts / hud ---------- */
function drawHearts() {
  var h = $("#hearts");
  if (!h) return;
  h.innerHTML = "";
  for (var i = 0; i < 3; i++) {
    var s = document.createElement("span");
    s.className = "heart" + (i < G.hearts ? "" : " gone");
    s.innerHTML = SVG_HEART;
    h.appendChild(s);
  }
}
function setScore(v) {
  var el = $("#score");
  if (!el) return;
  if (el.textContent !== String(v)) {
    el.textContent = v;
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
  }
}
function setCombo(c) {
  var el = $("#combo");
  if (!el) return;
  var m = 1 + Math.min(6, Math.floor(c / 3));
  if (c >= 3 && m >= 2) {
    el.textContent = "×" + m;
    el.classList.remove("hidden");
    el.classList.toggle("big", m >= 3);
    el.classList.toggle("huge", m >= 5);
  } else { el.classList.add("hidden"); el.classList.remove("big"); el.classList.remove("huge"); }
}
function hint(txt) {
  var h = $("#hint");
  if (!h) return;
  h.textContent = txt;
  h.classList.add("on");
  setTimeout(function () { h.classList.remove("on"); }, 3600);
}

/* ---------- canvas ---------- */
function layout() {
  if (!cv) return;
  var cw = cv.clientWidth || window.innerWidth;
  var ch = cv.clientHeight || window.innerHeight;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.max(1, Math.round(cw * dpr));
  cv.height = Math.max(1, Math.round(ch * dpr));
  var aspect = cw / ch;
  if (aspect >= 1) { H = 540; W = 540 * aspect; }
  else { W = 540; H = 540 / aspect; }
  scale = Math.min(cw / W, ch / H);
  offX = (cw - W * scale) / 2;
  offY = (ch - H * scale) / 2;
  if (G && G.player) {
    G.player.x = W * 0.26;
    G.player.y = clamp(G.player.y, 40, H - 40);
  }
}
function toWorld(clientX, clientY) {
  var r = cv.getBoundingClientRect();
  var x = (clientX - r.left - offX) / scale;
  var y = (clientY - r.top - offY) / scale;
  return { x: x, y: y };
}

/* ---------- stage ---------- */
function makeMasked(img) {
  try {
    var sc = Math.max(W / img.width, 1);
    var w = Math.min(2400, Math.round(img.width * sc)), h = Math.round(img.height * sc);
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var cx = c.getContext("2d");
    cx.drawImage(img, 0, 0, w, h);
    var g = cx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.42, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,1)");
    cx.globalCompositeOperation = "destination-in";
    cx.fillStyle = g;
    cx.fillRect(0, 0, w, h);
    return c;
  } catch (e) { return img; }
}
function startStage(n) {
  closeOverlay();
  enterFull();
  n = clamp(n || 1, 1, STAGES.length);
  if (TRIAL && n > 1) { paywall(n); return; }
  progress.plays[n] = (progress.plays[n] || 0) + 1;
  store("badr2.progress", progress);
  var rep_n = Math.min(3, progress.plays[n] - 1);
  var st = STAGES[n - 1];
  G = {
    running: true, paused: false, stage: n, t: 0, dist: 0,
    hearts: 3, score: 0, combo: 0, comboT: 0,
    speed: st.speed * (1 + 0.1 * rep_n), dur: st.dur, rep: rep_n, scroll: 0, shake: 0,
    invuln: 0, dashT: 0, dashCd: 0,
    items: [], obs: [], parts: [], pops: [], amb: [],
    spawn: { pearl: 0.5, obs: 1.6, star: 6 },
    player: { x: W * 0.26, y: H * 0.5, r: 21, hit: 13, tilt: 0, vy: 0 },
    pointer: { active: false, y: H * 0.5 },
    keys: { up: false, down: false },
    far: null, mid: null
  };
  for (var q = 0; q < 26; q++) {
    G.amb.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(2, 7), sp: rnd(0.25, 0.6) });
  }
  var a = new Image(), b = new Image();
  a.onload = function () { if (G) G.far = a; };
  b.onload = function () { if (G) G.mid = makeMasked(b); };
  a.src = asset("bg/" + String(st.scene).padStart(2, "0") + ".jpg");
  var midScene = st.scene + 1 > STAGES.length ? 2 : st.scene + 1;
  b.src = asset("bg/" + String(midScene).padStart(2, "0") + ".jpg");
  G.far = a.complete ? a : null;
  G.mid = b.complete ? makeMasked(b) : null;

  show("screen-stage");
  layout();
  drawHearts();
  setScore(0);
  setCombo(0);
  $("#prog-fill").style.width = "0%";
  hint(t("hint") + " · " + t("hint2"));
  var tagEl = $("#stage-tag");
  if (tagEl) tagEl.textContent = (lang === "ar" ? "المرحلة " + n + " من " + STAGES.length : "Stage " + n + " of " + STAGES.length) +
    (rep_n > 0 ? " · " + t("replayTag", { n: rep_n + 1 }) : "");
  musicStart(Math.max(150, 215 - n * 3), musicTrackFor(n));
  lastTs = 0;
  if (raf) cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
}

/* ---------- spawning ---------- */
function playTop() { return 235; }
function playBot() { return H - 130; }
function spawnPearls() {
  var pat = Math.random();
  var baseY = rnd(playTop(), playBot());
  if (pat < 0.45) {
    var n = 5, gap = 46;
    for (var i = 0; i < n; i++) G.items.push({ kind: "pearl", x: W + 40 + i * gap, y: baseY, r: 13, ph: i * 0.4 });
  } else if (pat < 0.8) {
    var n2 = 7, amp = rnd(30, 70), f = rnd(0.6, 1.1);
    for (var j = 0; j < n2; j++) {
      G.items.push({ kind: "pearl", x: W + 40 + j * 44, y: clamp(baseY + Math.sin(j * f) * amp, playTop(), playBot()), r: 13, ph: j * 0.3 });
    }
  } else {
    var cx = W + 50, cy = baseY;
    for (var k = 0; k < 5; k++) {
      var ang = (k / 5) * Math.PI * 2;
      G.items.push({ kind: "pearl", x: cx + Math.cos(ang) * 34, y: clamp(cy + Math.sin(ang) * 34, playTop(), playBot()), r: 13, ph: k });
    }
  }
  if (Math.random() < 0.35) {
    var by = rnd(playTop(), playBot());
    for (var q = 0; q < 3; q++) G.items.push({ kind: "bubble", x: W + 30 + q * 30, y: by + q * 26, r: 10, ph: q });
  }
}
function spawnStar() {
  G.items.push({ kind: "star", x: W + 50, y: rnd(playTop(), playBot()), r: 16, ph: 0 });
}
function obstaclePool() {
  var n = (G && G.stage) || 1;
  if (n <= 4) return ["blob", "rock"];
  if (n <= 8) return ["blob", "rock", "urchin"];
  if (n <= 12) return ["blob", "rock", "urchin", "diver", "slider"];
  return ["blob", "urchin", "diver", "slider", "ghost"];
}
function spawnObstacle() {
  var kinds = obstaclePool();
  var kind = kinds[(Math.random() * kinds.length) | 0];
  var o = { kind: kind, x: W + 60, y: rnd(playTop() + 70, playBot() - 70), r: 22, ph: rnd(0, 6.28), amp: 0, freq: 1, baseY: 0, vy: 0, vx: 0, alpha: 1 };
  if (kind === "blob") { o.r = 30; o.amp = rnd(22, 40); o.freq = rnd(0.9, 1.5); o.baseY = o.y; }
  else if (kind === "rock") { o.r = 30; o.amp = 0; o.y = clamp(o.y, playTop() + 40, playBot() - 40); }
  else if (kind === "urchin") { o.r = 27; o.amp = rnd(28, 48); o.freq = rnd(0.7, 1.2); o.baseY = o.y; }
  else if (kind === "diver") { o.r = 26; o.y = playTop() - 40; o.vy = rnd(100, 150); o.amp = 0; }
  else if (kind === "slider") { o.r = 28; o.vx = rnd(35, 90); o.amp = rnd(10, 26); o.freq = rnd(1.2, 2.0); o.baseY = o.y; }
  else { o.r = 29; o.amp = rnd(18, 34); o.freq = rnd(0.8, 1.1); o.baseY = o.y; }
  G.obs.push(o);
}

/* ---------- effects ---------- */
function burst(x, y, color, n, spd) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2, v = rnd(spd * 0.4, spd);
    G.parts.push({
      kind: "spark", x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: rnd(0.3, 0.7), max: 0.7, r: rnd(1.6, 3.6), color: color
    });
  }
}
function popup(x, y, text, color) {
  if (G.pops.length >= 3) G.pops.shift();
  var pidx = G.pops.length;
  var side = pidx % 2 ? 1 : -1;
  G.pops.push({ x: x + side * (18 + pidx * 16), y: y - pidx * 30, text: text, life: 0.45, max: 0.45, color: color || "#fff6c4" });
}
function trailPuff() {
  var p = G.player;
  G.parts.push({
    kind: "trail", x: p.x - 26, y: p.y + rnd(-8, 8), vx: -rnd(20, 70), vy: rnd(-18, 18),
    life: rnd(0.45, 0.85), max: 0.85, r: rnd(3, 7), color: "#aef6ff"
  });
}

/* ---------- input ---------- */
function bindInput() {
  cv = $("#game");
  ctx = cv.getContext("2d");
  var down = false;
  cv.addEventListener("pointerdown", function (e) {
    if (!G || !G.running) return;
    e.preventDefault();
    down = true;
    var w = toWorld(e.clientX, e.clientY);
    G.pointer.active = true;
    G.pointer.y = clamp(w.y, 40, H - 40);
    dash();
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cv.addEventListener("pointermove", function (e) {
    if (!G || !G.running) return;
    if (!down && e.pointerType === "mouse") { /* mouse steers without pressing */ }
    var w = toWorld(e.clientX, e.clientY);
    G.pointer.active = true;
    G.pointer.y = clamp(w.y, 40, H - 40);
  });
  cv.addEventListener("pointerup", function (e) { down = false; });
  cv.addEventListener("pointercancel", function () { down = false; });
  cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  window.addEventListener("keydown", function (e) {
    if (!G) return;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") { G.keys.up = true; G.pointer.active = false; e.preventDefault(); }
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") { G.keys.down = true; G.pointer.active = false; e.preventDefault(); }
    if (e.code === "Space") { dash(); e.preventDefault(); }
  });
  window.addEventListener("keyup", function (e) {
    if (!G) return;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") G.keys.up = false;
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") G.keys.down = false;
  });
  window.addEventListener("resize", layout);
  window.addEventListener("orientationchange", function () { setTimeout(layout, 200); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && G && G.running) G.paused = true;
    else if (G) G.paused = false;
  });
}
function dash() {
  if (!G || !G.running) return;
  if (G.dashCd > 0) return;
  G.dashT = 0.34;
  G.dashCd = 0.95;
  G.invuln = Math.max(G.invuln, 0.34);
  sfx("dash");
  burst(G.player.x - 10, G.player.y, "#9ff6ff", 10, 180);
}

/* ---------- update ---------- */
function update(dt) {
  var p = G.player;
  G.t += dt;
  if (G.dashT > 0) G.dashT -= dt;
  if (G.dashCd > 0) G.dashCd -= dt;
  if (G.invuln > 0) G.invuln -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.2);

  var speed = G.speed * (G.dashT > 0 ? 1.75 : 1);
  G.scroll += speed * dt;
  G.dist += speed * dt;

  /* steering */
  if (G.keys.up || G.keys.down) {
    p.vy = (G.keys.up ? -1 : 1) * 330;
    p.y = clamp(p.y + p.vy * dt, 40, H - 40);
    p.tilt = clamp(p.vy / 700, -0.45, 0.45);
  } else if (G.pointer.active) {
    var target = clamp(G.pointer.y, 40, H - 40);
    var dy = target - p.y;
    p.vy = dy * 8;
    p.y = clamp(p.y + dy * Math.min(1, dt * 11), 40, H - 40);
    p.tilt = clamp(dy / 220, -0.4, 0.4);
  } else {
    p.tilt *= 0.9;
  }
  if (G.t % 0.05 < dt) trailPuff();

  /* spawns */
  G.spawn.pearl -= dt;
  if (G.spawn.pearl <= 0) { spawnPearls(); G.spawn.pearl = STAGES[G.stage - 1].pearlGap * rnd(0.7, 0.95); }
  G.spawn.star -= dt;
  if (G.spawn.star <= 0) { spawnStar(); G.spawn.star = rnd(7, 12); }
  var og = STAGES[G.stage - 1].obsGap;
  if (og > 0 && G.t > 0.8) {
    G.spawn.obs -= dt;
    if (G.spawn.obs <= 0) { spawnObstacle(); G.spawn.obs = og * rnd(0.85, 1.25); }
  }

  /* items */
  for (var i = G.items.length - 1; i >= 0; i--) {
    var it = G.items[i];
    it.x -= speed * dt;
    it.ph += dt * 3;
    if (it.kind === "bubble") it.y += Math.sin(it.ph) * 12 * dt;
    if (it.x < -60) { G.items.splice(i, 1); continue; }
    var dx = it.x - p.x, dyy = it.y - p.y;
    if (dx * dx + dyy * dyy < (p.r + it.r) * (p.r + it.r)) {
      var val = it.kind === "star" ? 25 : it.kind === "bubble" ? 5 : 10;
      G.combo++;
      G.comboT = 2.6;
      var mult = 1 + Math.min(4, Math.floor(G.combo / 4));
      var gain = val * mult;
      G.score += gain;
      setScore(G.score);
      setCombo(G.combo);
      popup(it.x, it.y, "+" + gain, it.kind === "star" ? "#ffd54a" : "#eafcff");
      if (it.kind === "star") { sfx("star"); burst(it.x, it.y, "#ffd54a", 16, 220); }
      else if (it.kind === "bubble") { sfx("bubble"); burst(it.x, it.y, "#bfe9ff", 5, 120); }
      else { sfx("collect", Math.min(PENT.length - 1, Math.floor(G.combo / 2))); burst(it.x, it.y, "#9ff6ff", 8, 160); }
      G.items.splice(i, 1);
    }
  }

  /* obstacles */
  for (var j = G.obs.length - 1; j >= 0; j--) {
    var o = G.obs[j];
    o.x -= speed * dt;
    o.ph += dt * o.freq * 2;
    if (o.kind === "slider") o.x -= o.vx * dt;
    if (o.kind === "diver") { o.y += o.vy * dt; if (o.y > playBot() + 80) { G.obs.splice(j, 1); continue; } }
    if (o.kind === "ghost") {
      var gv = Math.sin(o.ph * 0.55);
      o.alpha = gv > 0.15 ? 1 : (gv < -0.35 ? 0.3 : 0.45);
    }
    if (o.amp) o.y = clamp(o.baseY + Math.sin(o.ph) * o.amp, 60, H - 60);
    if (o.x < -80) { G.obs.splice(j, 1); continue; }
    var ddx = o.x - p.x, ddy = o.y - p.y;
    var rr = p.hit + o.r * 0.78;
    if (o.kind === "ghost" && o.alpha < 0.5) continue;
    if (ddx * ddx + ddy * ddy < rr * rr && G.invuln <= 0) {
      G.hearts--;
      G.invuln = 1.7;
      G.combo = 0;
      setCombo(0);
      G.shake = 1.4;
      sfx("hit");
      sfx("hurt");
      burst(o.x, o.y, "#ff5d8f", 18, 260);
      burst(p.x, p.y, "#ffffff", 10, 200);
      drawHearts();
      var f = $("#flash");
      f.classList.add("on");
      setTimeout(function () { f.classList.remove("on"); }, 110);
      if (G.hearts <= 0) { failStage(); return; }
    }
  }

  /* combo decay */
  if (G.comboT > 0) {
    G.comboT -= dt;
    if (G.comboT <= 0) { G.combo = 0; setCombo(0); }
  }

  /* ambient bubbles */
  for (var ai = 0; ai < G.amb.length; ai++) {
    var A = G.amb[ai];
    A.x -= speed * A.sp * 0.45 * dt;
    A.y -= Math.sin(G.t * 1.4 + ai) * 6 * dt;
    if (A.x < -12) { A.x = W + rnd(10, 90); A.y = rnd(0, H); }
  }

  /* particles */
  for (var k = G.parts.length - 1; k >= 0; k--) {
    var pa = G.parts[k];
    pa.x += pa.vx * dt; pa.y += pa.vy * dt;
    pa.vy += (pa.kind === "spark" ? 220 : -30) * dt;
    pa.vx *= 0.98;
    pa.life -= dt;
    if (pa.life <= 0) G.parts.splice(k, 1);
  }
  for (var m = G.pops.length - 1; m >= 0; m--) {
    var po = G.pops[m];
    po.y -= 42 * dt; po.life -= dt;
    if (po.life <= 0) G.pops.splice(m, 1);
  }

  /* progress + win */
  var prog = clamp(G.t / G.dur, 0, 1);
  var fill = $("#prog-fill");
  if (fill) fill.style.width = (prog * 100).toFixed(1) + "%";
  if (G.t >= G.dur) { winStage(); }
}

/* ---------- render ---------- */
function drawTiled(img, factor, alpha, y0, y1) {
  if (!img || !img.width) return;
  if (img.complete === false) return;
  var dh = y1 - y0;
  var sc = Math.max(W / img.width, dh / img.height);
  var dw = img.width * sc, dh2 = img.height * sc;
  var y = y0 + (dh - dh2) / 2;
  var shift = G.scroll * factor;
  var i0 = Math.floor(shift / dw) - 1;
  ctx.globalAlpha = alpha;
  for (var i = i0; i * dw - shift < W; i++) {
    var x = i * dw - shift;
    if (i % 2) {
      ctx.save(); ctx.translate(x + dw, 0); ctx.scale(-1, 1);
      ctx.drawImage(img, 0, y, dw, dh2); ctx.restore();
    } else {
      ctx.drawImage(img, x, y, dw, dh2);
    }
  }
  ctx.globalAlpha = 1;
}
function drawNear() {
  var d = ctx.createLinearGradient(0, H - 190, 0, H);
  d.addColorStop(0, "rgba(9,84,130,0)");
  d.addColorStop(1, "rgba(9,84,130,.55)");
  ctx.fillStyle = d;
  ctx.fillRect(0, H - 190, W, 190);
}
function drawPearl(it) {
  var pulse = 0.85 + Math.sin(it.ph * 2) * 0.15;
  var g = ctx.createRadialGradient(it.x, it.y, 1, it.x, it.y, it.r * 3.1 * pulse);
  g.addColorStop(0, "rgba(255,252,220,.95)");
  g.addColorStop(0.38, "rgba(255,214,110,.55)");
  g.addColorStop(1, "rgba(255,190,70,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(it.x, it.y, it.r * 3.1 * pulse, 0, 6.284); ctx.fill();
  var img = sprite("pearl");
  var s = it.r * 3.0 * (0.96 + Math.sin(it.ph * 2) * 0.04);
  if (img) {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(Math.sin(it.ph) * 0.12);
    ctx.drawImage(img, -s / 2, -s / 2, s, s);
    ctx.restore();
  }
}
function drawStar(it) {
  var g = ctx.createRadialGradient(it.x, it.y, 2, it.x, it.y, it.r * 2.6);
  g.addColorStop(0, "rgba(255,225,120,.75)");
  g.addColorStop(1, "rgba(255,190,60,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(it.x, it.y, it.r * 2.6, 0, 6.284); ctx.fill();
  var img = sprite("star");
  var s = it.r * 3.1;
  if (img) {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(Math.sin(it.ph) * 0.28);
    ctx.drawImage(img, -s / 2, -s / 2, s, s);
    ctx.restore();
  }
}
function drawBubble(it) {
  ctx.strokeStyle = "rgba(200,245,255,.85)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, 6.284); ctx.stroke();
  ctx.fillStyle = "rgba(200,245,255,.18)";
  ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, 6.284); ctx.fill();
}
function drawObstacle(o) {
  var pulse = 0.85 + Math.sin(o.ph) * 0.15;
  var glowRgb = o.kind === "diver" ? "120,255,140" : o.kind === "slider" ? "255,170,60" : o.kind === "ghost" ? "150,200,255" : "255,70,60";
  var halo = ctx.createRadialGradient(o.x, o.y, o.r * 0.6, o.x, o.y, o.r * 2.3);
  halo.addColorStop(0, "rgba(" + glowRgb + "," + (0.30 * pulse).toFixed(3) + ")");
  halo.addColorStop(1, "rgba(255,70,60,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 2.3, 0, 6.284); ctx.fill();
  var LOOK = {
    blob:   { spr: "blob",   filter: "none",                                  glow: "255,70,60" },
    rock:   { spr: "rock",   filter: "none",                                  glow: "255,70,60" },
    urchin: { spr: "urchin", filter: "none",                                  glow: "255,70,60" },
    diver:  { spr: "blob",   filter: "hue-rotate(115deg) saturate(1.25)",     glow: "120,255,140" },
    slider: { spr: "urchin", filter: "hue-rotate(-55deg) saturate(1.3)",      glow: "255,170,60" },
    ghost:  { spr: "rock",   filter: "hue-rotate(205deg) brightness(1.2)",    glow: "150,200,255" }
  };
  var look = LOOK[o.kind] || LOOK.blob;
  var img = sprite(look.spr);
  var s = o.r * 2.75;
  if (img) {
    ctx.save();
    ctx.globalAlpha = (o.alpha === undefined ? 1 : o.alpha);
    ctx.translate(o.x, o.y);
    if (look.filter !== "none" && ctx.filter !== undefined) ctx.filter = look.filter;
    if (o.kind !== "rock" && o.kind !== "ghost") ctx.rotate(Math.sin(o.ph) * 0.1);
    ctx.drawImage(img, -s / 2, -s / 2, s, s);
    ctx.restore();
  }
}
function drawBadr() {
  var p = G.player;
  var blink = G.invuln > 0 && Math.floor(G.invuln * 12) % 2 === 0;
  var pose = G.dashT > 0 ? "dash" : (G.invuln > 0.3 ? "sad" : "swim");
  var img = sprite(pose) || sprite("swim");
  var bob = Math.sin(G.t * 5.2) * 3.2;
  var glow = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, 96);
  glow.addColorStop(0, "rgba(190,250,255,.35)");
  glow.addColorStop(1, "rgba(190,250,255,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(p.x, p.y, 96, 0, 6.284); ctx.fill();
  if (!img) return;
  var h = 150, w = h * img.width / img.height;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.rotate(clamp(p.tilt * 0.5, -0.34, 0.34) + Math.sin(G.t * 5.2) * 0.045);
  if (blink) ctx.globalAlpha = 0.45;
  ctx.drawImage(img, -w * 0.44, -h * 0.5, w, h);
  if (G.dashT > 0) {
    ctx.strokeStyle = "rgba(255,250,210,.85)";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.5 - i * 12, -12 + i * 11);
      ctx.lineTo(-w * 0.5 - 34 - i * 14, -12 + i * 11);
      ctx.stroke();
    }
  }
  ctx.restore();
}
function render() {
  if (!G || !ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.save();
  ctx.translate(offX * dpr, offY * dpr);
  ctx.scale(scale, scale);
  if (G.shake > 0) {
    ctx.translate(rnd(-6, 6) * G.shake, rnd(-6, 6) * G.shake);
  }

  var g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#5fe6ff");
  g.addColorStop(0.4, "#17a6e0");
  g.addColorStop(1, "#0a5e97");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  drawTiled(G.far, 0.06, 1, 0, H);

  /* soft light from the surface */
  var surf = ctx.createRadialGradient(W * 0.5, -H * 0.25, 10, W * 0.5, -H * 0.25, H * 0.95);
  surf.addColorStop(0, "rgba(255,236,170,.50)");
  surf.addColorStop(0.42, "rgba(180,238,255,.16)");
  surf.addColorStop(1, "rgba(150,225,255,0)");
  ctx.fillStyle = surf;
  ctx.fillRect(0, 0, W, H);

  var warm = ctx.createLinearGradient(0, 0, 0, H * 0.42);
  warm.addColorStop(0, "rgba(255,205,120,.30)");
  warm.addColorStop(0.55, "rgba(255,190,110,.10)");
  warm.addColorStop(1, "rgba(255,190,110,0)");
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, W, H * 0.42);

  ctx.save();
  ctx.strokeStyle = "rgba(215,245,255,.24)";
  ctx.lineWidth = 1.4;
  for (var ab = 0; ab < G.amb.length; ab++) {
    var A = G.amb[ab];
    ctx.beginPath(); ctx.arc(A.x, A.y, A.r, 0, 6.284); ctx.stroke();
  }
  ctx.restore();

  drawNear();

  var wash = ctx.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, "rgba(10,90,150,0)");
  wash.addColorStop(0.5, "rgba(8,70,120,.06)");
  wash.addColorStop(1, "rgba(6,60,105,.26)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);

  var vig = ctx.createRadialGradient(W * 0.5, H * 0.46, Math.min(W, H) * 0.28, W * 0.5, H * 0.46, Math.max(W, H) * 0.72);
  vig.addColorStop(0, "rgba(2,40,70,0)");
  vig.addColorStop(1, "rgba(2,40,70,.20)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  for (var i = 0; i < G.items.length; i++) {
    var it = G.items[i];
    if (it.kind === "pearl") drawPearl(it);
    else if (it.kind === "star") drawStar(it);
    else drawBubble(it);
  }
  for (var j = 0; j < G.obs.length; j++) drawObstacle(G.obs[j]);

  for (var k = 0; k < G.parts.length; k++) {
    var pa = G.parts[k];
    var a = clamp(pa.life / pa.max, 0, 1);
    ctx.globalAlpha = a * (pa.kind === "trail" ? 0.5 : 0.9);
    ctx.fillStyle = pa.color;
    ctx.beginPath(); ctx.arc(pa.x, pa.y, pa.r, 0, 6.284); ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawBadr();

  for (var m = 0; m < G.pops.length; m++) {
    var po = G.pops[m];
    var al = clamp(po.life / po.max, 0, 1);
    ctx.globalAlpha = al;
    ctx.fillStyle = po.color;
    ctx.font = "900 16px system-ui, sans-serif";
    ctx.direction = "ltr";
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(4,20,40,.8)";
    ctx.lineWidth = 4;
    ctx.strokeText(po.text, po.x, po.y);
    ctx.fillText(po.text, po.x, po.y);
  }
  ctx.globalAlpha = 1;

  var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(4,45,80,.22)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  ctx.restore();
}
function loop(ts) {
  if (!G) return;
  if (!lastTs) lastTs = ts;
  var dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (G.running && !G.paused) update(dt);
  render();
  if (G.running) raf = requestAnimationFrame(loop);
}

/* ---------- boot ---------- */
function paintBackdrops() {
  $$(".bg[data-bg]").forEach(function (el) {
    var p = el.getAttribute("data-bg");
    if (p) el.style.backgroundImage = "url('" + asset(p) + "')";
  });
}
/* ---------- fullscreen ---------- */
function enterFull() {
  try {
    var el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      var p = el.requestFullscreen({ navigationUI: "hide" });
      if (p && p.catch) p.catch(function () {});
    }
  } catch (e) {}
  try {
    if (screen.orientation && screen.orientation.lock) {
      var q = screen.orientation.lock("portrait");
      if (q && q.catch) q.catch(function () {});
    }
  } catch (e) {}
}
function exitFull() {
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      var p = document.exitFullscreen();
      if (p && p.catch) p.catch(function () {});
    }
  } catch (e) {}
  try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
}
function syncFsBtn() {
  var b = $("#btn-exit-fs");
  if (b) { if (document.fullscreenElement) b.classList.remove("hidden"); else b.classList.add("hidden"); }
  setTimeout(layout, 80);
}
function initTitleArt() {
  var hero = $("#hero");
  if (hero) hero.style.backgroundImage = "url('" + asset("sprites/badr-swim.png") + "')";
  var box = $("#bubbles");
  if (box && !box.childNodes.length) {
    for (var i = 0; i < 14; i++) {
      var b = document.createElement("span");
      b.className = "bubble";
      var d = Math.round(rnd(10, 34));
      b.style.width = d + "px";
      b.style.height = d + "px";
      b.style.left = rnd(2, 95).toFixed(1) + "%";
      b.style.animationDuration = rnd(9, 18).toFixed(1) + "s";
      b.style.animationDelay = (-rnd(0, 16)).toFixed(1) + "s";
      box.appendChild(b);
    }
  }
}
function boot() {
  cv = $("#game");
  ctx = cv.getContext("2d");
  bindInput();
  applyLang(lang);
  paintBackdrops();
  loadSprites();
  initTitleArt();

  $("#btn-play").addEventListener("click", function () {
    ac(); sfx("tap");
    var n = maxUnlocked();
    startStage(n);
  });
  $("#btn-map-from-title").addEventListener("click", function () { sfx("tap"); show("screen-map"); buildMap(); });
  $("#btn-back-title").addEventListener("click", function () { sfx("tap"); exitFull(); show("screen-title"); });
  $("#btn-lang").addEventListener("click", function () { applyLang(lang === "ar" ? "en" : "ar"); });
  $("#btn-lang2").addEventListener("click", function () { applyLang(lang === "ar" ? "en" : "ar"); });
  function toggleMute() {
    muted = !muted;
    settings.muted = muted; store("badr2.settings", settings);
    drawSoundBtn();
    if (muted) musicStop(); else if (G && G.running) musicStart(Math.max(150, 215 - G.stage * 3), musicTrackFor(G.stage));
  }
  $("#btn-mute").addEventListener("click", toggleMute);
  $("#btn-mute-stage").addEventListener("click", toggleMute);
  $("#btn-quit").addEventListener("click", function () {
    if (G) { G.running = false; G.paused = true; }
    musicStop();
    exitFull();
    show("screen-title");
  });
  var fsBtn = $("#btn-exit-fs");
  if (fsBtn) fsBtn.addEventListener("click", function () { exitFull(); });
  document.addEventListener("fullscreenchange", syncFsBtn);
  document.addEventListener("webkitfullscreenchange", syncFsBtn);

  window.addEventListener("pagehide", function () { if (G) G.running = false; musicStop(); });

  if (DEV) {
    window.__badr = {
      start: function (n) { startStage(n || 1); },
      state: function () {
        if (!G) return null;
        return {
          stage: G.stage, t: +G.t.toFixed(2), score: G.score, hearts: G.hearts,
          combo: G.combo, items: G.items.length, obs: G.obs.length,
          y: +G.player.y.toFixed(1), x: +G.player.x.toFixed(1),
          w: W, h: H, running: G.running, parts: G.parts.length, far: !!G.far, mid: !!G.mid
        };
      },
      tap: dash,
      setY: function (y) { if (G) { G.pointer.active = true; G.pointer.y = y; } },
      snapshot: function () {
        if (!G) return null;
        return {
          items: G.items.map(function (i) { return { k: i.kind, x: i.x, y: i.y }; }),
          obs: G.obs.map(function (o) { return { k: o.kind, x: o.x, y: o.y, r: o.r, a: o.alpha }; }),
          y: G.player.y, hearts: G.hearts, score: G.score, t: G.t, dur: G.dur
        };
      },
      win: function () { if (G) { G.t = G.dur; } },
      hearts: function (n) { if (G) { G.hearts = n; drawHearts(); } },
      layout: function () { return { cw: cv.clientWidth, ch: cv.clientHeight, dpr: dpr, scale: scale, offX: offX, offY: offY, W: W, H: H }; },
      stage: function (n) { startStage(n); },
      lang: applyLang,
      version: VERSION
    };
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
})();
