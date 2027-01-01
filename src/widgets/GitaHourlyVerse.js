async function main() {
  const params = gwParams();
  await gwMaybeUpdateCheck(params);
  const pool = gwPickVerses(params);
  const now = new Date();
  const hourIndex = gwDayNumber(now) * 24 + now.getHours();
  const verse = pool[((hourIndex % pool.length) + pool.length) % pool.length];
  gwFinish(gwRenderVerse(verse, { params, refreshMinutes: 60 - now.getMinutes(), footer: "Hourly verse · new shloka each hour" }));
}
main();
