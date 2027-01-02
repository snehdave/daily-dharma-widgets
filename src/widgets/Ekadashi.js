async function main() {
  const params = gwParams();
  await gwMaybeUpdateCheck(params);
  const now = new Date();
  // Local observance: the India list only identifies which Ekadashi;
  // the date is computed from the tithi at the user's own sunrise
  // (GPS/cache/fallback location, same resolution as Panchang).
  // e.g. Saphala 2027 is Jan 3 in India but Jan 2 in Gilbert, AZ.
  const loc = await gwResolveLocation(params);
  const tzFn = (instant) => -new Date(instant).getTimezoneOffset() / 60;
  const today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") +
    "-" + String(now.getDate()).padStart(2, "0");
  const upcoming = EKADASHIS
    // An India date a few days past can still be upcoming locally
    // (east of India), and vice versa, so widen before filtering.
    .filter(f => gwDaysBetween(now, gwParseDate(f.date)) >= -4)
    .map(f => {
      let local = null;
      try { local = localEkadashi(f.date, loc.lat, loc.lon, tzFn); } catch (e) { /* fall through */ }
      return {
        name: f.name,
        indiaDate: f.date,
        date: local ? gwParseDate(local.date) : gwParseDate(f.date),
        localDate: local ? local.date : f.date,
        paranaDate: local ? gwParseDate(local.parana.date) : null,
        differs: local ? local.date !== f.date : false,
      };
    })
    .filter(f => f.localDate >= today)
    .sort((a, b) => a.date - b.date);
  const next = upcoming[0] || { name: "Update data", date: now, indiaDate: today, differs: false };
  const days = gwDaysBetween(now, next.date);
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, 720);
  w.url = GW_SITE + "/ekadashi.html";
  const when = days === 0 ? "Today — Ekadashi vrat" : days === 1 ? "Tomorrow" : "in " + days + " days";
  const indiaNote = next.differs
    ? "India: " + gwParseDate(next.indiaDate).toDateString().slice(4)
    : null;
  if (fam === "accessoryInline") {
    gwText(w, "ॐ " + next.name + " " + when, 12, pal.text, { lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryCircular") {
    gwText(w, String(days), 22, pal.accent, { center: true, bold: true });
    gwText(w, "Ekadashi", 9, pal.text, { center: true, lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryRectangular") {
    gwText(w, "ॐ " + next.name, 12, pal.text, { bold: true, lines: 1 });
    gwText(w, when + " · " + next.date.toDateString().slice(4) +
      (indiaNote ? " (" + indiaNote + ")" : ""), 11, pal.sub, { lines: 1 });
    return gwFinish(w);
  }
  gwText(w, "ॐ  NEXT EKADASHI", 11, pal.accent, { bold: true });
  w.addSpacer(6);
  gwText(w, next.name, fam === "small" ? 18 : 22, pal.text, { bold: true, lines: 2 });
  gwText(w, when, 14, pal.sub, { lines: 1 });
  gwText(w, next.date.toDateString().slice(4), 12, pal.faint, { lines: 1 });
  if (next.paranaDate) {
    gwText(w, "Parana " + next.paranaDate.toDateString().slice(4), 11, pal.faint, { lines: 1 });
  }
  w.addSpacer();
  gwText(w, "📍 " + loc.place + " · local sunrise" +
    (indiaNote ? " · " + indiaNote : ""), 9, pal.faint, { lines: 2 });
  gwFinish(w);
}
main();
