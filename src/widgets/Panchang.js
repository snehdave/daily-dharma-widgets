async function main() {
  const params = gwParams();
  await gwMaybeUpdateCheck(params);
  const loc = await gwResolveLocation(params); // fresh GPS unless lat/lon params
  const now = new Date();
  const p = panchangDay(now, loc.lat, loc.lon, loc.tz);
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, 30);
  w.url = "https://www.drikpanchang.com/";
  const T = gwFmtTime;
  const range = (a, b) => T(a) + "–" + T(b);
  const till = (d) => d ? " till " + T(d) + (d.getDate() !== now.getDate() ? " " + ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()] + " " + d.getDate() : "") : "";
  const locLine = gwLocSourceLabel(loc);
  const errHint = loc.source === "fallback"
    ? (loc.error === "timeout"
      ? "Location timed out: open Panchang once inside Scriptable app to prime it (charge phone if battery low)"
      : "Allow: Settings › Privacy › Location › Scriptable › While Using App or Widgets")
    : null;

  if (fam === "accessoryInline") {
    gwText(w, "ॐ " + p.paksha + " " + p.tithi.name + " · " + p.nakshatra.name, 12, pal.text, { lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryCircular") {
    gwText(w, "ॐ", 18, pal.accent, { center: true, bold: true });
    gwText(w, p.tithi.name.slice(0, 9), 10, pal.text, { center: true, bold: true, lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryRectangular") {
    gwText(w, "ॐ " + p.paksha + " " + p.tithi.name + till(p.tithi.endsAt), 12, pal.text, { bold: true, lines: 1 });
    gwText(w, p.nakshatra.name + " · ↑" + T(p.sunrise) + " ↓" + T(p.sunset), 11, pal.sub, { lines: 1 });
    gwText(w, "Rahu " + range(p.rahuKalam.start, p.rahuKalam.end) + " · " + loc.place, 11, pal.sub, { lines: 1 });
    return gwFinish(w);
  }

  const row = (label, value, bold) => {
    const s = w.addStack();
    s.layoutHorizontally();
    gwText(s, label, 11, pal.sub, { lines: 1 });
    s.addSpacer();
    gwText(s, value, 11, pal.text, { bold: !!bold, lines: 1, right: true });
  };

  gwText(w, "ॐ PANCHANG · " + p.varaSanskrit.toUpperCase(), 11, pal.accent, { bold: true, lines: 1 });
  gwText(w, locLine, 9, loc.source === "fallback" ? pal.accent : pal.faint, { lines: 1 });
  w.addSpacer(4);
  gwText(w, p.paksha + " " + p.tithi.name, fam === "small" ? 16 : 19, pal.text, { bold: true, lines: 1 });
  gwText(w, p.masaPurnimanta + " masa · " + p.vara + " · VS " + p.vikramSamvat, 11, pal.sub, { lines: 1 });
  w.addSpacer(4);

  if (fam === "small") {
    row("Nakshatra", p.nakshatra.name);
    row("Sunrise", T(p.sunrise));
    row("Sunset", T(p.sunset));
    row("Rahu Kalam", range(p.rahuKalam.start, p.rahuKalam.end));
    row("Abhijit", range(p.abhijit.start, p.abhijit.end));
  } else if (fam === "medium") {
    row("Tithi", p.tithi.name + till(p.tithi.endsAt), true);
    row("Nakshatra", p.nakshatra.name + " Pada " + p.nakshatra.pada + till(p.nakshatra.endsAt));
    row("Yoga · Karana", p.yoga.name + " · " + p.karana.name);
    row("Sunrise · Sunset", T(p.sunrise) + " · " + T(p.sunset));
    row("Moonrise · Moonset", T(p.moonrise) + " · " + T(p.moonset));
    row("Rahu Kalam", range(p.rahuKalam.start, p.rahuKalam.end));
    row("Abhijit Muhurta", range(p.abhijit.start, p.abhijit.end));
  } else { // large: full Drik-style
    row("Vara", p.vara + " (" + p.varaSanskrit + ")", true);
    row("Tithi", p.paksha + " " + p.tithi.name + till(p.tithi.endsAt), true);
    if (p.tithi.next) row("  then", p.tithi.next.paksha + " " + p.tithi.next.name);
    row("Nakshatra", p.nakshatra.name + " Pada " + p.nakshatra.pada + till(p.nakshatra.endsAt), true);
    if (p.nakshatra.next) row("  then", p.nakshatra.next.name);
    row("Yoga", p.yoga.name + till(p.yoga.endsAt));
    row("Karana", p.karana.name + (p.karana.bhadra ? " (Bhadra)" : "") + till(p.karana.endsAt));
    row("Masa", p.masaPurnimanta + " (Purnimanta) · " + p.masaAmanta + " (Amanta)");
    row("Samvat", "Vikram " + p.vikramSamvat + " · Shaka " + p.shakaSamvat);
    row("Ritu · Ayana", p.ritu + " · " + p.ayana);
    row("Sun · Moon Rashi", p.sunRashi.split(" ")[0] + " · " + p.moonRashi.split(" ")[0]);
    w.addSpacer(4);
    row("Sunrise · Sunset", T(p.sunrise) + " · " + T(p.sunset), true);
    row("Moonrise · Moonset", T(p.moonrise) + " · " + T(p.moonset));
    row("Brahma Muhurta", range(p.brahmaMuhurta.start, p.brahmaMuhurta.end));
    row("Abhijit Muhurta", range(p.abhijit.start, p.abhijit.end));
    row("Rahu Kalam", range(p.rahuKalam.start, p.rahuKalam.end));
    row("Yamaganda", range(p.yamaganda.start, p.yamaganda.end));
    row("Gulika Kalam", range(p.gulika.start, p.gulika.end));
    w.addSpacer(4);
    gwText(w, "✓ " + p.auspicious.join(" · "), 10, pal.text, { lines: 2 });
    gwText(w, "✕ Avoid: " + p.inauspicious.join(" · "), 10, pal.sub, { lines: 2 });
  }
  w.addSpacer();
  if (errHint) gwText(w, errHint, 9, pal.accent, { lines: 2 });
  else gwText(w, "Computed on-device · approx. ±15 min at boundaries", 9, pal.faint, { lines: 1 });
  gwFinish(w);
}
main();
