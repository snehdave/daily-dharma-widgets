async function main() {
  const params = gwParams();
  await gwMaybeUpdateCheck(params);
  const now = new Date();
  const upcoming = FESTIVALS
    .map(f => ({ name: f.name, date: gwParseDate(f.date), note: f.note || "" }))
    .filter(f => gwDaysBetween(now, f.date) >= 0)
    .sort((a, b) => a.date - b.date);
  const next = upcoming[0] || { name: "Update festival data", date: now, note: "See repo" };
  const days = gwDaysBetween(now, next.date);
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, 720);
  w.url = GW_REPO;
  const when = days === 0 ? "Today!" : days === 1 ? "Tomorrow" : "in " + days + " days";
  if (fam === "accessoryInline") {
    gwText(w, "🪔 " + next.name + " " + when, 12, pal.text, { lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryCircular") {
    gwText(w, String(days), 22, pal.accent, { center: true, bold: true });
    gwText(w, next.name.split(" ")[0], 9, pal.text, { center: true, lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryRectangular") {
    gwText(w, "🪔 " + next.name, 12, pal.text, { bold: true, lines: 1 });
    gwText(w, when + " · " + next.date.toDateString().slice(4), 11, pal.sub, { lines: 1 });
    return gwFinish(w);
  }
  gwText(w, "🪔  NEXT FESTIVAL", 11, pal.accent, { bold: true });
  w.addSpacer(6);
  gwText(w, next.name, fam === "small" ? 18 : 22, pal.text, { bold: true, lines: 2 });
  gwText(w, when + " · " + next.date.toDateString().slice(4), 13, pal.sub, { lines: 1 });
  if (fam !== "small" && upcoming[1]) {
    w.addSpacer(8);
    gwText(w, "Then: " + upcoming[1].name + " · " + upcoming[1].date.toDateString().slice(4), 12, pal.faint, { lines: 1 });
    if (upcoming[2]) gwText(w, "Then: " + upcoming[2].name + " · " + upcoming[2].date.toDateString().slice(4), 12, pal.faint, { lines: 1 });
  }
  w.addSpacer();
  gwText(w, "India dates · Arizona may observe ±1 day", 9, pal.faint, { lines: 1 });
  gwFinish(w);
}
main();
