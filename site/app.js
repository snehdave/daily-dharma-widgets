/* Daily Dharma Widgets — static Gita reader.
   Opens at ?v=2.47 or #2.47 (widget tap target), navigates all 700 verses.
   No build step; verses.json is copied from ../data by tools/build.mjs. */
"use strict";

const CHAPTER_NAMES = [
  "Arjuna Vishada Yoga — Arjuna's Despondency",
  "Sankhya Yoga — Knowledge",
  "Karma Yoga — Action",
  "Jnana Karma Sannyasa Yoga — Knowledge and Renunciation of Action",
  "Karma Sannyasa Yoga — Renunciation",
  "Dhyana Yoga — Meditation",
  "Jnana Vijnana Yoga — Knowledge and Realisation",
  "Akshara Brahma Yoga — The Imperishable Absolute",
  "Raja Vidya Raja Guhya Yoga — Royal Knowledge, Royal Secret",
  "Vibhuti Yoga — Divine Glories",
  "Vishvarupa Darshana Yoga — The Universal Form",
  "Bhakti Yoga — Devotion",
  "Kshetra Kshetrajna Vibhaga Yoga — Field and Knower",
  "Gunatraya Vibhaga Yoga — The Three Gunas",
  "Purushottama Yoga — The Supreme Person",
  "Daivasura Sampad Vibhaga Yoga — Divine and Demoniac Natures",
  "Shraddhatraya Vibhaga Yoga — The Threefold Faith",
  "Moksha Sannyasa Yoga — Liberation through Renunciation",
];
const DEFAULT_REF = "2.47";
const $ = id => document.getElementById(id);

let verses = [];
let byRef = new Map();
let currentIdx = 0;

/* ---------- theme ---------- */
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem("ddw-theme", t); } catch (e) { /* private mode */ }
  document.querySelector('meta[name="theme-color"]')
    .setAttribute("content", t === "light" ? "#fdf6e3" : "#14102e");
}
(function initTheme() {
  let t = new URLSearchParams(location.search).get("theme");
  if (t !== "dark" && t !== "light") t = null;
  if (!t) try { t = localStorage.getItem("ddw-theme"); } catch (e) { /* ignore */ }
  if (!t) t = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  applyTheme(t);
})();
$("themeBtn").addEventListener("click", () =>
  applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light"));

/* ---------- helpers ---------- */
const esc = s => String(s == null ? "" : s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");
let toastTimer = 0;
function toast(msg) {
  const el = $("toast");
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}
function verseUrl(ref) {
  return location.origin + location.pathname + "?v=" + ref;
}
function shareText(v) {
  return [
    "ॐ Bhagavad Gita " + v.ref, "",
    v.sanskrit, v.transliteration, "",
    v.english, "",
    "हिन्दी: " + (v.hindi || ""), "",
    "ગુજરાતી: " + (v.gujarati || ""), "",
    "In short: " + v.short, "",
    verseUrl(v.ref),
  ].join("\n");
}
function refFromUrl() {
  const q = new URLSearchParams(location.search).get("v");
  const h = location.hash.replace(/^#\/?/, "");
  const raw = (q || h || "").trim();
  return /^\d{1,2}\.\d{1,2}$/.test(raw) ? raw : null;
}

/* ---------- audio recitation (self-hosted chant files) ----------
   Sanskrit chant MP3 per verse at audio/sa/<chapter>-<verse>.mp3,
   lazy-loaded only on tap (never preloaded/precached). Generated
   offline with the chant-synth v1 model; see audio/LICENSE.md. */
let chantAudio = null;      // current Audio element or null
let chantRef = null;        // ref currently playing/loading
function setAudioButton() {
  const btn = $("playSanskritBtn");
  if (!btn) return;
  const playing = !!chantAudio;
  btn.innerHTML = playing ? "⏹ Stop Sanskrit" : "🔊 Play Sanskrit";
  btn.setAttribute("aria-pressed", String(playing));
  btn.classList.toggle("playing", playing);
}
function stopChant() {
  if (chantAudio) { chantAudio.pause(); chantAudio.removeAttribute("src"); chantAudio.load(); }
  chantAudio = null; chantRef = null;
  setAudioButton();
}
function toggleChant(v) {
  if (chantAudio && chantRef === v.ref) { stopChant(); return; } // toggle off
  stopChant();
  const a = new Audio("audio/sa/" + v.chapter + "-" + v.verse + ".mp3");
  a.preload = "auto";
  chantAudio = a; chantRef = v.ref;
  setAudioButton();
  const reset = () => { if (chantAudio === a) { chantAudio = null; chantRef = null; setAudioButton(); } };
  a.addEventListener("ended", reset);
  a.addEventListener("error", () => { reset(); toast("Chant audio unavailable for " + v.ref + " — check connection"); });
  a.play().catch(() => { reset(); toast("Could not play chant — check volume / silent switch"); });
}

/* ---------- rendering ---------- */
function render(idx, push) {
  stopChant(); // never carry recitation across verses
  currentIdx = ((idx % verses.length) + verses.length) % verses.length;
  const v = verses[currentIdx];
  const prev = verses[(currentIdx - 1 + verses.length) % verses.length];
  const next = verses[(currentIdx + 1) % verses.length];

  document.title = "ॐ Gita " + v.ref + " — " + v.short;
  $("verseCard").innerHTML =
    '<div class="ref-row"><span class="ref">ॐ Bhagavad Gita ' + esc(v.ref) + "</span>" +
    '<span class="chapter-name">Chapter ' + v.chapter + " · " +
      esc(CHAPTER_NAMES[v.chapter - 1] || "") + "</span></div>" +
    '<p class="sanskrit" lang="sa">' + esc(v.sanskrit) + "</p>" +
    '<p class="translit">' + esc(v.transliteration) + "</p>" +
    '<section class="translation" lang="en"><h3>English</h3><p class="english">' + esc(v.english) + "</p></section>" +
    '<section class="translation" lang="hi"><h3>हिन्दी · Hindi</h3><p class="hindi">' + esc(v.hindi || "") + "</p></section>" +
    '<section class="translation" lang="gu"><h3>ગુજરાતી · Gujarati</h3><p class="gujarati">' + esc(v.gujarati || "") + "</p></section>" +
    '<div class="short-box"><span class="label">In short</span><p>' + esc(v.short) + "</p></div>" +
    ((v.topics && v.topics.length)
      ? '<div class="topics">' + v.topics.map(t => "<span>" + esc(t) + "</span>").join("") + "</div>" : "") +
    '<div class="actions audio-actions">' +
      '<button class="btn audio" id="playSanskritBtn" type="button" aria-pressed="false" ' +
        'aria-label="Play Sanskrit recitation">🔊 Play Sanskrit</button>' +
    "</div>" +
    '<div class="actions">' +
      '<button class="btn primary" id="shareBtn" type="button">Share verse</button>' +
      '<button class="btn" id="copyBtn" type="button">Copy verse</button>' +
      '<button class="btn" id="copyLinkBtn" type="button">Copy link</button>' +
    "</div>";

  $("playSanskritBtn").addEventListener("click", () => toggleChant(v));
  $("shareBtn").addEventListener("click", async () => {
    const text = shareText(v);
    if (navigator.share) {
      try { await navigator.share({ title: "ॐ Bhagavad Gita " + v.ref, text, url: verseUrl(v.ref) }); }
      catch (e) { /* user cancelled */ }
    } else if (await copyText(text)) toast("Verse copied — paste it anywhere to share");
  });
  $("copyBtn").addEventListener("click", async () => {
    if (await copyText(shareText(v))) toast("Verse " + v.ref + " copied");
  });
  $("copyLinkBtn").addEventListener("click", async () => {
    if (await copyText(verseUrl(v.ref))) toast("Link copied: ?v=" + v.ref);
  });

  $("prevRef").textContent = prev.ref;
  $("nextRef").textContent = next.ref;
  $("position").textContent = (currentIdx + 1) + " of " + verses.length;

  // Sync pickers + chapter chips.
  $("chapterSel").value = String(v.chapter);
  fillVersePicker(v.chapter);
  $("verseSel").value = String(v.verse);
  $("chapterTitle").textContent =
    "Chapter " + v.chapter + " — " + (CHAPTER_NAMES[v.chapter - 1] || "");
  $("chapterVerses").innerHTML = verses
    .filter(x => x.chapter === v.chapter)
    .map(x => '<button type="button" data-ref="' + x.ref + '"' +
      (x.ref === v.ref ? ' class="current" aria-current="true"' : "") +
      ' aria-label="Verse ' + x.ref + '">' + x.verse + "</button>").join("");

  const url = "?v=" + v.ref;
  if (push) history.pushState({ ref: v.ref }, "", url);
  else history.replaceState({ ref: v.ref }, "", url);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    ta.remove();
    if (!ok) toast("Copy failed — long-press the verse to copy");
    return ok;
  }
}
function goToRef(ref, push) {
  const v = byRef.get(ref);
  if (v) render(verses.indexOf(v), push !== false);
  else toast("Verse " + ref + " not found");
}

/* ---------- pickers / search / topic ---------- */
function fillVersePicker(chapter) {
  $("verseSel").innerHTML = verses
    .filter(v => v.chapter === Number(chapter))
    .map(v => '<option value="' + v.verse + '">' + v.chapter + "." + v.verse + "</option>")
    .join("");
}
function showResults(list, heading) {
  const box = $("results");
  if (!list.length) {
    box.innerHTML = '<div class="r-none">No verses match. Try another word or topic.</div>';
    box.hidden = false;
    return;
  }
  const shown = list.slice(0, 60);
  box.innerHTML =
    (heading ? '<div class="r-none">' + esc(heading) + "</div>" : "") +
    shown.map(v =>
      '<button type="button" data-ref="' + v.ref + '">' +
      '<span class="r-ref">' + v.ref + "</span>" + esc(v.short) +
      '<span class="r-meta">' + esc(v.english.slice(0, 110)) + "…</span></button>").join("") +
    (list.length > shown.length
      ? '<div class="r-none">Showing ' + shown.length + " of " + list.length + " — keep typing to narrow down.</div>"
      : "");
  box.hidden = false;
}
function runSearch() {
  const q = $("searchInput").value.trim().toLowerCase();
  const topic = $("topicSel").value;
  let pool = topic ? verses.filter(v => (v.topics || []).includes(topic)) : verses;
  if (/^\d{1,2}\.\d{1,2}$/.test(q)) { goToRef(q); $("results").hidden = true; return; }
  if (!q && !topic) { $("results").hidden = true; return; }
  if (q) {
    pool = pool.filter(v =>
      (v.ref + " " + v.sanskrit + " " + v.transliteration + " " +
       v.english + " " + (v.hindi || "") + " " + (v.gujarati || "") + " " +
       v.short + " " + (v.topics || []).join(" "))
        .toLowerCase().includes(q));
  }
  showResults(pool, topic && !q
    ? pool.length + " verses on “" + topic + "” — tap one to read"
    : pool.length + " match" + (pool.length === 1 ? "" : "es"));
}

/* ---------- events ---------- */
$("prevBtn").addEventListener("click", () => render(currentIdx - 1, true));
$("nextBtn").addEventListener("click", () => render(currentIdx + 1, true));
$("randomBtn").addEventListener("click", () => {
  const topic = $("topicSel").value;
  const pool = topic ? verses.filter(v => (v.topics || []).includes(topic)) : verses;
  const v = pool[Math.floor(Math.random() * pool.length)];
  render(verses.indexOf(v), true);
  window.scrollTo({ top: 0, behavior: "smooth" });
});
$("chapterSel").addEventListener("change", e => {
  const first = verses.find(v => v.chapter === Number(e.target.value));
  if (first) render(verses.indexOf(first), true);
});
$("verseSel").addEventListener("change", e =>
  goToRef($("chapterSel").value + "." + e.target.value));
$("topicSel").addEventListener("change", runSearch);
let searchTimer = 0;
$("searchInput").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(runSearch, 160);
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-ref]");
  if (!b) return;
  goToRef(b.dataset.ref);
  $("results").hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
});
document.addEventListener("keydown", e => {
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.key === "ArrowLeft") render(currentIdx - 1, true);
  if (e.key === "ArrowRight") render(currentIdx + 1, true);
});
let touchX = null;
document.addEventListener("touchstart", e => { touchX = e.changedTouches[0].clientX; }, { passive: true });
document.addEventListener("touchend", e => {
  if (touchX == null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  touchX = null;
  if (Math.abs(dx) > 70 && !$("results").contains(e.target)) {
    render(currentIdx + (dx < 0 ? 1 : -1), true);
  }
}, { passive: true });
window.addEventListener("popstate", () => {
  const ref = refFromUrl();
  if (ref) goToRef(ref, false);
});
window.addEventListener("hashchange", () => {
  const ref = refFromUrl();
  if (ref && verses[currentIdx] && verses[currentIdx].ref !== ref) goToRef(ref, false);
});

/* ---------- boot ---------- */
fetch("verses.json")
  .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
  .then(data => {
    verses = data.slice().sort((a, b) => a.chapter - b.chapter || a.verse - b.verse);
    byRef = new Map(verses.map(v => [v.ref, v]));
    $("chapterSel").innerHTML = CHAPTER_NAMES
      .map((name, i) => '<option value="' + (i + 1) + '">' + (i + 1) + " · " +
        esc(name.split(" — ")[0].replace(/ Yoga$/, "")) + "</option>").join("");
    const start = refFromUrl() || DEFAULT_REF;
    render(verses.indexOf(byRef.get(start) || byRef.get(DEFAULT_REF)), false);
  })
  .catch(err => {
    $("verseCard").innerHTML =
      '<p class="loading">Could not load verses (' + esc(err.message) +
      '). Check your connection and reload.</p>';
  });

/* Offline-ish: cache the page + verse data after first visit. */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("sw.js").catch(() => { /* optional */ }));
}
