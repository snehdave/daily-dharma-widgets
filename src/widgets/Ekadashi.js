async function main() {
  const params = gwParams();
  await gwMaybeUpdateCheck(params);
  const now = new Date();
  const upcoming = EKADASHIS
    .map(f => ({ name: f.name, date: gwParseDate(f.date) }))
    .filter(f => gwDaysBetween(now, f.date) >= 0)
    .sort((a, b) => a.date - b.date);
  const next = upcoming[0] || { name: "Update data", date: now };
  const days = gwDaysBetween(now, next.date);
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, 720);
  w.url = GW_SITE + "/ekadashi.html";
  const when = days === 0 ? "Today — Ekadashi vrat" : days === 1 ? "Tomorrow" : "in " + days + " days";
  if (fam === "accessoryInline") {
    gwText(w, "ॐ " + next.name + " Ekadashi " + when, 12, pal.text, { lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryCircular") {
    gwText(w, String(days), 22, pal.accent, { center: true, bold: true });
    gwText(w, "Ekadashi", 9, pal.text, { center: true, lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryRectangular") {
    gwText(w, "ॐ " + next.name + " Ekadashi", 12, pal.text, { bold: true, lines: 1 });
    gwText(w, when + " · " + next.date.toDateString().slice(4), 11, pal.sub, { lines: 1 });
    return gwFinish(w);
  }
  gwText(w, "ॐ  NEXT EKADASHI", 11, pal.accent, { bold: true });
  w.addSpacer(6);
  gwText(w, next.name, fam === "small" ? 18 : 22, pal.text, { bold: true, lines: 2 });
  gwText(w, when, 14, pal.sub, { lines: 1 });
  gwText(w, next.date.toDateString().slice(4), 12, pal.faint, { lines: 1 });
  w.addSpacer();
  gwText(w, "Smarta · India dates, AZ may differ ±1 day", 9, pal.faint, { lines: 2 });
  gwFinish(w);
}
main();
