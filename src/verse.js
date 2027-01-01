// ---- verse rendering (inlined into verse widgets) ----
function gwPickVerses(params) {
  const topic = (params.topic || "all").toLowerCase();
  if (topic === "all") return VERSES;
  const f = VERSES.filter(v => (v.topics || []).indexOf(topic) >= 0);
  return f.length ? f : VERSES;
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
    gwText(w, "ॐ Gita " + verse.ref + " · " + gwExcerpt(verse.english, 42), 13, pal.text, { lines: 1, scale: 0.85, opacity: 1 });
    return w;
  }
  if (fam === "accessoryCircular") {
    gwText(w, "ॐ", 22, pal.accent, { center: true, bold: true, scale: 0.9, opacity: 1 });
    gwText(w, verse.ref, 13, pal.text, { center: true, bold: true, scale: 0.9, opacity: 1 });
    return w;
  }
  if (fam === "accessoryRectangular") {
    // Accessory text is tinted by iOS over the wallpaper; full-opacity
    // primary text + larger type + short excerpt keeps it readable even
    // on light photos. Reference slightly dimmer for hierarchy.
    gwText(w, "ॐ Bhagavad Gita " + verse.ref, 14, pal.text, { bold: true, lines: 1, scale: 0.85, opacity: 0.85 });
    gwText(w, gwExcerpt(verse.english, 105), 13, pal.text, { lines: 3, scale: 0.85, opacity: 1 });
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
