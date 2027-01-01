async function main() {
  const params = gwParams();
  await gwMaybeUpdateCheck(params);
  const pool = gwPickVerses(params);
  const verse = pool[gwDailyIndex(pool.length, new Date(), 1)];
  const minsToMidnight = Math.max(15, Math.ceil((new Date().setHours(24, 0, 5, 0) - Date.now()) / 60000));
  gwFinish(gwRenderVerse(verse, { params, refreshMinutes: minsToMidnight, footer: "Verse of the day · tap for repo" }));
}
main();
