// ---- verse rendering (inlined into verse widgets) ----
function gwPickVerses(params) {
  const topic = (params.topic || "all").toLowerCase();
  if (topic === "all") return VERSES;
  const f = VERSES.filter(v => (v.topics || []).indexOf(topic) >= 0);
  return f.length ? f : VERSES;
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
    gwText(w, "ॐ Gita " + verse.ref + " · " + verse.english, 12, pal.text, { lines: 1 });
    return w;
  }
  if (fam === "accessoryCircular") {
    gwText(w, "ॐ", 20, pal.accent, { center: true, bold: true });
    gwText(w, verse.ref, 12, pal.text, { center: true, bold: true });
    return w;
  }
  if (fam === "accessoryRectangular") {
    gwText(w, "ॐ Bhagavad Gita " + verse.ref, 11, pal.accent, { bold: true, lines: 1 });
    gwText(w, verse.english, 12, pal.text, { lines: 3 });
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
