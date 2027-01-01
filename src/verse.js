// ---- verse rendering (inlined into verse widgets) ----
// Lock Screen rectangular slot: only verses whose full English fits fully
// readable (bold, >= ~11.5pt effective over 4 lines) are selected for
// Daily/Hourly there. Home Screen keeps the full pool. Sequential cannot
// skip verses, so it relies on dynamic sizing + complete sentences below.
const GW_LOCK_MAX_ENGLISH = 150;
function gwPickVerses(params) {
  const topic = (params.topic || "all").toLowerCase();
  let pool = VERSES;
  if (topic !== "all") {
    const f = VERSES.filter(v => (v.topics || []).indexOf(topic) >= 0);
    if (f.length) pool = f;
  }
  if (gwFamily() === "accessoryRectangular") {
    const fits = pool.filter(v => v.english.length <= GW_LOCK_MAX_ENGLISH);
    if (fits.length) pool = fits;
  }
  return pool;
}
// Dynamic fit for the widest Lock Screen slot: shorter verse, larger type.
function gwLockFontSize(len) {
  if (len <= 90) return 15;
  if (len <= 140) return 13.5;
  if (len <= 200) return 12;
  return 11;
}
// Complete sentence(s) only, never a mid-word/ellipsis cut. If even the
// first sentence exceeds the cap, return the full text untouched and let
// dynamic sizing + minimumScaleFactor fit it rather than truncating meaning.
function gwCompleteSentences(text, max) {
  const t = String(text).replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const sentences = t.match(/[^.!?]+[.!?]+["'”’)]?|[^.!?]+$/g) || [t];
  let out = "";
  for (const s of sentences) {
    const next = out ? out + " " + s.trim() : s.trim();
    if (next.length > max) break;
    out = next;
  }
  return out || t;
}
// Short excerpt for Lock Screen slots: cut at a clause/word boundary so
// larger type fits without mid-word truncation by iOS.
function gwExcerpt(text, max) {
  const t = String(text).replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  let cut = t.slice(0, max);
  const clause = Math.max(cut.lastIndexOf(";"), cut.lastIndexOf(","), cut.lastIndexOf("—"), cut.lastIndexOf("."));
  if (clause > max * 0.55) cut = cut.slice(0, clause);
  else cut = cut.slice(0, cut.lastIndexOf(" "));
  return cut.replace(/[\s,;:—-]+$/, "") + "…";
}
function gwRenderVerse(verse, opts) {
  const params = opts.params || {};
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, opts.refreshMinutes || 60);
  w.url = GW_REPO;
  const showSanskrit = params.sanskrit !== "0";
  const showTranslit = params.translit === "1";
  if (fam === "accessoryInline") {
    gwText(w, "ॐ Gita " + verse.ref + " · " + gwExcerpt(verse.english, 42), 13, pal.text, { bold: true, lines: 1, scale: 0.85, opacity: 1 });
    return w;
  }
  if (fam === "accessoryCircular") {
    gwText(w, "ॐ", 22, pal.accent, { center: true, bold: true, scale: 0.9, opacity: 1 });
    gwText(w, verse.ref, 13, pal.text, { center: true, bold: true, scale: 0.9, opacity: 1 });
    return w;
  }
  if (fam === "accessoryRectangular") {
    // Widest Lock Screen slot, per user: ONLY the English verse, ALL BOLD,
    // fully readable, never cut off. No Sanskrit/transliteration here.
    // Daily/Hourly selection is pre-filtered to verses that fit; Sequential
    // long verses keep complete sentence(s) or the full text. Font size is
    // chosen by length and minimumScaleFactor 0.7 lets iOS shrink-to-fit
    // within 4 lines instead of truncating.
    const english = gwCompleteSentences(verse.english, GW_LOCK_MAX_ENGLISH);
    gwText(w, "ॐ Gita " + verse.ref, 10.5, pal.text, { bold: true, lines: 1, scale: 0.85, opacity: 0.9 });
    gwText(w, english, gwLockFontSize(english.length), pal.text, { bold: true, lines: 4, scale: 0.7, opacity: 1 });
    return w;
  }
  const big = fam === "large";
  const head = w.addStack(); head.layoutHorizontally();
  gwText(head, "ॐ  BHAGAVAD GITA", 11, pal.accent, { bold: true });
  head.addSpacer();
  gwText(head, verse.ref, 11, pal.sub, { bold: true });
  w.addSpacer(big ? 10 : 6);
  if (showSanskrit && (big || fam === "medium")) {
    gwText(w, verse.sanskrit, big ? 17 : 14, pal.text, { lines: big ? 4 : 3 });
    w.addSpacer(6);
  }
  if (showTranslit && big) {
    gwText(w, verse.transliteration, 12, pal.faint, { italic: true, lines: 3 });
    w.addSpacer(6);
  }
  gwText(w, verse.english, big ? 16 : 13, pal.text, { lines: big ? 6 : 4 });
  w.addSpacer();
  if (opts.footer) gwText(w, opts.footer, 10, pal.faint, { lines: 1 });
  return w;
}
// ---- end verse rendering ----
