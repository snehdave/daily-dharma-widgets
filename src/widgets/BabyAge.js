// Baby age widget. Parameters: name=Nishiv ; dob=2026-05-31
async function main() {
  const params = gwParams();
  const name = params.name || "Baby";
  const dob = gwParseDate(params.dob, new Date(2026, 4, 31));
  const now = new Date();
  let months = (now.getFullYear() - dob.getFullYear()) * 12 + (now.getMonth() - dob.getMonth());
  let anchor = new Date(dob.getFullYear(), dob.getMonth() + months, dob.getDate());
  if (anchor > now) { months -= 1; anchor = new Date(dob.getFullYear(), dob.getMonth() + months, dob.getDate()); }
  const days = gwDaysBetween(anchor, now);
  const totalDays = gwDaysBetween(dob, now);
  const nextMonth = new Date(dob.getFullYear(), dob.getMonth() + months + 1, dob.getDate());
  const toNext = gwDaysBetween(now, nextMonth);
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  const ageStr = years > 0
    ? years + "y " + remMonths + "m " + days + "d"
    : months + " months, " + days + " days";
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, 720);
  w.url = GW_REPO;
  if (fam === "accessoryInline") {
    gwText(w, "👶 " + name + ": " + ageStr, 12, pal.text, { lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryCircular") {
    gwText(w, String(months), 22, pal.accent, { center: true, bold: true });
    gwText(w, "months", 9, pal.sub, { center: true });
    return gwFinish(w);
  }
  if (fam === "accessoryRectangular") {
    gwText(w, "👶 " + name + " is " + ageStr, 12, pal.text, { bold: true, lines: 1 });
    gwText(w, totalDays + " days · " + (months + 1) + " months in " + toNext + "d", 11, pal.sub, { lines: 1 });
    return gwFinish(w);
  }
  gwText(w, "👶  " + name.toUpperCase(), 11, pal.accent, { bold: true, lines: 1 });
  w.addSpacer(6);
  gwText(w, ageStr, fam === "small" ? 18 : 22, pal.text, { bold: true, lines: 2 });
  gwText(w, totalDays + " days of joy", 13, pal.sub, { lines: 1 });
  gwText(w, (months + 1) + "-month milestone in " + toNext + " day(s)", 12, pal.faint, { lines: 1 });
  w.addSpacer();
  gwText(w, "Set name=… ; dob=YYYY-MM-DD", 9, pal.faint, { lines: 1 });
  gwFinish(w);
}
main();
