// Generic countdown. Parameters: event=Diwali at home ; date=2027-10-29
async function main() {
  const params = gwParams();
  const event = params.event || "Big Day";
  const date = gwParseDate(params.date, new Date(new Date().getFullYear(), 11, 31));
  const now = new Date();
  const days = gwDaysBetween(now, date);
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, 720);
  w.url = GW_REPO;
  const when = days === 0 ? "Today!" : days === 1 ? "Tomorrow" : days > 1 ? "in " + days + " days" : Math.abs(days) + " days ago";
  if (fam === "accessoryInline") {
    gwText(w, "⏳ " + event + " " + when, 12, pal.text, { lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryCircular") {
    gwText(w, String(Math.abs(days)), 22, pal.accent, { center: true, bold: true });
    gwText(w, days >= 0 ? "days to go" : "days ago", 9, pal.sub, { center: true, lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryRectangular") {
    gwText(w, "⏳ " + event, 12, pal.text, { bold: true, lines: 1 });
    gwText(w, when + " · " + date.toDateString().slice(4), 11, pal.sub, { lines: 1 });
    return gwFinish(w);
  }
  gwText(w, "⏳  COUNTDOWN", 11, pal.accent, { bold: true });
  w.addSpacer(6);
  gwText(w, event, fam === "small" ? 18 : 22, pal.text, { bold: true, lines: 2 });
  gwText(w, when, 16, pal.sub, { lines: 1 });
  gwText(w, date.toDateString().slice(4), 12, pal.faint, { lines: 1 });
  w.addSpacer();
  gwText(w, "Set event=… ; date=YYYY-MM-DD", 9, pal.faint, { lines: 1 });
  gwFinish(w);
}
main();
