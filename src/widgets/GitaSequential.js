async function main() {
  const params = gwParams();
  await gwMaybeUpdateCheck(params);
  const sorted = VERSES.slice().sort((a, b) => a.chapter - b.chapter || a.verse - b.verse);
  const start = gwParseDate(params.start, new Date(new Date().getFullYear(), 0, 1));
  const elapsed = Math.max(0, gwDaysBetween(start, new Date()));
  const idx = elapsed % sorted.length;
  const verse = sorted[idx];
  const pct = Math.round(((idx + 1) / sorted.length) * 100);
  gwFinish(gwRenderVerse(verse, {
    params,
    refreshMinutes: 720,
    footer: "Day " + (idx + 1) + " of " + sorted.length + " · " + pct + "% · set start=YYYY-MM-DD"
  }));
}
main();
