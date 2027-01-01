// ---- verse rendering (inlined into verse widgets) ----
// Lock Screen rectangular slot is only ~half the screen width (screenshot-
// verified): 3-4 short lines. Only verses whose complete English (or a
// complete sentence/clause of it) is <= 95 chars fit fully at ~12-13pt bold.
// Daily/Hourly select from those on Lock Screen; Home Screen keeps the full
// pool. Sequential cannot skip verses, so it uses the same cap and falls
// back to the full text (never an ellipsis) when no complete clause fits.
const GW_LOCK_MAX_ENGLISH = 95;
function gwPickVerses(params) {
  const topic = (params.topic || "all").toLowerCase();
  let pool = VERSES;
  if (topic !== "all") {
    const f = VERSES.filter(v => (v.topics || []).indexOf(topic) >= 0);
    if (f.length) pool = f;
  }
  if (gwFamily() === "accessoryRectangular") {
    const fits = pool.filter(v => gwLockText(v).length > 0);
    // Topic pool with no fitting verse: fall back to all fitting verses
    // rather than showing a verse that will be cut off.
    pool = fits.length ? fits : VERSES.filter(v => gwLockText(v).length > 0);
  }
  return pool;
}
// Dynamic fit for the half-width Lock Screen slot: shorter verse, larger type.
function gwLockFontSize(len) {
  if (len <= 70) return 13.5;
  if (len <= GW_LOCK_MAX_ENGLISH) return 12.5;
  return 11; // Sequential full-text fallback only
}
// Lock Screen text for a verse: complete sentence(s)/clause(s) within the
// cap, or "" if even the first complete clause exceeds it. Semicolons count
// as clause boundaries (Besant's sentences are long; her clauses are whole).
function gwLockText(verse) {
  const t = String(verse.english).replace(/\s+/g, " ").trim();
  if (t.length <= GW_LOCK_MAX_ENGLISH) return t;
  const clauses = t.match(/[^.!?;]+[.!?;]+["'\u201d\u2019)]?|[^.!?;]+$/g) || [t];
  let out = "";
  for (const c of clauses) {
    const next = out ? out + " " + c.trim() : c.trim();
    if (next.length > GW_LOCK_MAX_ENGLISH) break;
    out = next;
  }
  return out;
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
    // Half-width Lock Screen slot, per user: JUST the verse — no title, no
    // reference, no Sanskrit — ALL BOLD, complete, never cut off, no
    // ellipsis. Daily/Hourly selection is pre-filtered to <=95-char complete
    // text; Sequential uses the same cap, else the full text. Dark text for
    // light wallpapers (iOS accessory tint may override the color; README
    // tells users to set a dark Lock Screen widget tint). minimumScaleFactor
    // 0.65 lets iOS shrink-to-fit within 4 lines instead of truncating.
    const english = gwLockText(verse) || String(verse.english).replace(/\s+/g, " ").trim();
    gwText(w, english, gwLockFontSize(english.length), new Color("#111111"), { bold: true, lines: 4, scale: 0.65, opacity: 1 });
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
