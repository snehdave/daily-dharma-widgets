async function main() {
  const params = gwParams();
  await gwMaybeUpdateCheck(params);
  const loc = await gwResolveLocation(params); // auto GPS unless lat/lon params given
  const lat = loc.lat, lon = loc.lon, tz = loc.tz, place = loc.place;
  const now = new Date();
  const t = tithi(now);
  const n = nakshatra(now);
  const sun = sunriseSunset(now, lat, lon, tz);
  const rahu = rahuKalam(now, lat, lon, tz);
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, 60);
  w.url = GW_REPO;
  if (fam === "accessoryInline") {
    gwText(w, "ॐ " + t.paksha + " " + t.name + " · " + n.name, 12, pal.text, { lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryCircular") {
    gwText(w, "ॐ", 18, pal.accent, { center: true, bold: true });
    gwText(w, t.name.slice(0, 9), 10, pal.text, { center: true, bold: true, lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryRectangular") {
    gwText(w, "ॐ " + t.paksha + " " + t.name, 12, pal.text, { bold: true, lines: 1 });
    gwText(w, n.name + " · ↑" + gwFmtTime(sun.sunrise) + " ↓" + gwFmtTime(sun.sunset), 11, pal.sub, { lines: 1 });
    gwText(w, "Rahu Kalam " + gwFmtTime(rahu.start) + "–" + gwFmtTime(rahu.end) + " · 📍 " + place, 11, pal.sub, { lines: 1 });
    return gwFinish(w);
  }
  gwText(w, "ॐ  PANCHANG · 📍 " + place.toUpperCase(), 11, pal.accent, { bold: true, lines: 1 });
  w.addSpacer(6);
  gwText(w, t.paksha + " " + t.name, fam === "small" ? 16 : 20, pal.text, { bold: true, lines: 1 });
  gwText(w, "Nakshatra: " + n.name, 13, pal.sub, { lines: 1 });
  w.addSpacer(4);
  gwText(w, "Sunrise " + gwFmtTime(sun.sunrise) + " · Sunset " + gwFmtTime(sun.sunset), 12, pal.text, { lines: 1 });
  gwText(w, "Rahu Kalam " + gwFmtTime(rahu.start) + " – " + gwFmtTime(rahu.end), 12, pal.text, { lines: 1 });
  w.addSpacer();
  gwText(w, loc.source === "fallback" ? "📍 Location unavailable — Gilbert, AZ fallback · run Panchang in Scriptable to allow location" : "Approx. computed on-device · 📍 " + place, 9, pal.faint, { lines: 1 });
  gwFinish(w);
}
main();
