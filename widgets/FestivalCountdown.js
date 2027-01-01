// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: pink; icon-glyph: flame;
//
// Festival Countdown — Gita Widgets (free, offline, no API keys)
// Next Hindu festival countdown (2027-2028, India dates).
// Install/update: https://scriptdu.de/?name=Festival%20Countdown&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FFestivalCountdown.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets
// Source: https://github.com/snehdave/daily-dharma-widgets (MIT)

// ---- shared helpers (inlined into every widget by tools/build.mjs) ----
const GW_VERSION = "1.3.0";
const GW_REPO = "https://github.com/snehdave/daily-dharma-widgets";
const GW_SITE = "https://daily-dharma-widgets.pages.dev";

function gwParams() {
  const raw = (typeof args !== "undefined" && args.widgetParameter) || "";
  const out = {};
  for (const part of String(raw).split(/[;,\n]/)) {
    const p = part.trim();
    if (!p) continue;
    const i = p.indexOf("=");
    if (i > 0) out[p.slice(0, i).trim().toLowerCase()] = p.slice(i + 1).trim();
    else out[p.toLowerCase()] = "1";
  }
  return out;
}
function gwDark(params) {
  if (params && params.theme === "dark") return true;
  if (params && params.theme === "light") return false;
  try { return Device.isUsingDarkAppearance(); } catch (e) { return true; }
}
function gwPalette(dark) {
  return dark
    ? { bg1: new Color("#14102e"), bg2: new Color("#241a4d"), text: new Color("#f5ecd7"), sub: new Color("#c9b98a"), accent: new Color("#e8b64c"), faint: new Color("#8f86ad") }
    : { bg1: new Color("#fdf6e3"), bg2: new Color("#f7e8c3"), text: new Color("#2d2150"), sub: new Color("#7a5c1e"), accent: new Color("#b97f10"), faint: new Color("#8a7f63") };
}
function gwWidget(dark, refreshMinutes) {
  const w = new ListWidget();
  const pal = gwPalette(dark);
  const g = new LinearGradient();
  g.colors = [pal.bg1, pal.bg2];
  g.locations = [0, 1];
  // Lock Screen accessory widgets are system-tinted: iOS ignores the
  // gradient and tints text over the wallpaper photo, which looked very
  // pale on light wallpapers. Ask the system for its translucent accessory
  // background behind the text for contrast, and keep minimal padding
  // (12-14pt padding was shrinking verse text to unreadable on
  // accessoryRectangular). No explicit backgroundColor here: that could
  // fight the system accessory background.
  if (gwIsAccessory(gwFamily())) {
    w.addAccessoryWidgetBackground = false;
    w.setPadding(2, 4, 2, 4);
  } else {
    w.backgroundGradient = g;
    w.setPadding(12, 14, 12, 14);
  }
  if (refreshMinutes) w.refreshAfterDate = new Date(Date.now() + refreshMinutes * 60000);
  return { w, pal };
}
function gwText(stack, str, size, color, opts) {
  const t = stack.addText(String(str));
  t.font = opts && opts.bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  if (opts && opts.italic) t.font = Font.italicSystemFont(size);
  t.textColor = color;
  t.minimumScaleFactor = (opts && opts.scale) || 0.6;
  if (opts && opts.opacity !== undefined) t.textOpacity = opts.opacity;
  if (opts && opts.center) t.centerAlignText();
  if (opts && opts.right) t.rightAlignText();
  if (opts && opts.lines) t.lineLimit = opts.lines;
  return t;
}
function gwFamily() {
  try { return config.widgetFamily || "medium"; } catch (e) { return "medium"; }
}
function gwIsAccessory(f) { return f && f.indexOf("accessory") === 0; }
function gwDayNumber(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.floor(x.getTime() / 86400000);
}
// deterministic shuffle index: same verse all day, cycles through all before repeating
function gwDailyIndex(count, date, salt) {
  const day = gwDayNumber(date || new Date());
  const cycle = Math.floor(day / count);
  let seed = (cycle * 2654435761 + (salt || 0) * 40503) >>> 0;
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const t = order[i]; order[i] = order[j]; order[j] = t;
  }
  return order[((day % count) + count) % count];
}
function gwFmtTime(d) {
  if (!d) return "--:--";
  let h = d.getHours(); const m = d.getMinutes();
  const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
  return h + ":" + String(m).padStart(2, "0") + " " + ap;
}
function gwParseDate(s, fallback) {
  if (!s) return fallback;
  const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return fallback;
  return new Date(+m[1], +m[2] - 1, +m[3]);
}
function gwDaysBetween(a, b) {
  return Math.round((gwDayNumber(b) - gwDayNumber(a)));
}
async function gwMaybeUpdateCheck(params) {
  if (!params || params.update !== "1") return;
  try {
    const req = new Request(GW_REPO.replace("github.com", "raw.githubusercontent.com") + "/main/VERSION");
    req.timeoutInterval = 5;
    const latest = (await req.loadString()).trim();
    if (latest && latest !== GW_VERSION) console.log("Gita Widgets update available: " + latest + " (installed " + GW_VERSION + ") " + GW_REPO);
  } catch (e) { /* offline: stay silent, never blank */ }
}
// Location resolution: explicit lat/lon params win; otherwise auto-detect via
// Scriptable Location (100 m accuracy is plenty for sunrise/panchang), cached
// in Keychain for 6 h so widgets render instantly/offline and GPS is not hit
// on every refresh. Permission denied/unavailable -> stale cache, else
// Gilbert, AZ fallback. tz defaults to the device timezone. auto=0 opts out.
const GW_LOC_CACHE_KEY = "gw-location-cache-v1";
const GW_LOC_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const GW_LOC_FALLBACK = { lat: 33.3528, lon: -111.7890, place: "Gilbert, AZ" };
function gwDeviceTz() { return -new Date().getTimezoneOffset() / 60; }
function gwReadLocCache() {
  try {
    if (typeof Keychain === "undefined" || !Keychain.contains(GW_LOC_CACHE_KEY)) return null;
    const c = JSON.parse(Keychain.get(GW_LOC_CACHE_KEY));
    if (isFinite(c.lat) && isFinite(c.lon) && isFinite(c.ts)) return c;
  } catch (e) { /* corrupted cache: ignore */ }
  return null;
}
function gwWriteLocCache(loc) {
  try { Keychain.set(GW_LOC_CACHE_KEY, JSON.stringify(loc)); } catch (e) { /* non-fatal */ }
}
async function gwResolveLocation(params) {
  params = params || {};
  const tz = params.tz !== undefined && isFinite(parseFloat(params.tz)) ? parseFloat(params.tz) : gwDeviceTz();
  const pLat = parseFloat(params.lat), pLon = parseFloat(params.lon);
  if (isFinite(pLat) && isFinite(pLon)) {
    return { lat: pLat, lon: pLon, tz: tz, place: params.place || (pLat.toFixed(2) + ", " + pLon.toFixed(2)), source: "param" };
  }
  const cache = gwReadLocCache();
  if (params.auto !== "0" && params.loc !== "refresh" && cache && Date.now() - cache.ts < GW_LOC_MAX_AGE_MS) {
    return { lat: cache.lat, lon: cache.lon, tz: tz, place: params.place || cache.place || "Current location", source: "cache" };
  }
  if (params.auto !== "0" && typeof Location !== "undefined" && Location.current) {
    try {
      if (Location.setAccuracyToHundredMeters) Location.setAccuracyToHundredMeters();
      const fix = await Promise.race([
        Location.current(),
        new Promise((_, reject) => setTimeout(() => reject(new Error("location timeout")), 8000)),
      ]);
      if (fix && isFinite(fix.latitude) && isFinite(fix.longitude)) {
        let place = params.place || null;
        if (!place && Location.reverseGeocode) {
          try {
            const marks = await Location.reverseGeocode(fix.latitude, fix.longitude);
            const m = marks && marks[0];
            if (m) place = [m.locality || m.subLocality || m.name, m.administrativeArea].filter(Boolean).join(", ");
          } catch (e) { /* geocode is cosmetic only */ }
        }
        const loc = { lat: fix.latitude, lon: fix.longitude, place: place || "Current location", ts: Date.now() };
        gwWriteLocCache(loc);
        return { lat: loc.lat, lon: loc.lon, tz: tz, place: loc.place, source: "auto" };
      }
    } catch (e) { /* denied/unavailable/timeout: fall through */ }
  }
  if (cache) return { lat: cache.lat, lon: cache.lon, tz: tz, place: params.place || cache.place || "Current location", source: "stale-cache" };
  return { lat: GW_LOC_FALLBACK.lat, lon: GW_LOC_FALLBACK.lon, tz: tz, place: params.place || GW_LOC_FALLBACK.place, source: "fallback" };
}
function gwFinish(w) {
  if (typeof config !== "undefined" && config.runsInWidget) Script.setWidget(w);
  else w.presentMedium();
  Script.complete();
}
// ---- end shared helpers ----

const FESTIVALS = [{"name":"Makar Sankranti","date":"2027-01-15","note":"Sun enters Makara late 14 Jan IST; observed 15 Jan in India (Pongal). US may observe 14 Jan."},{"name":"Vasant Panchami","date":"2027-02-11","note":"Magha Shukla Panchami; Saraswati Puja."},{"name":"Maha Shivaratri","date":"2027-03-06","note":"Magha/Phalguna Krishna Chaturdashi; night vigil for Shiva."},{"name":"Holi","date":"2027-03-22","note":"Rangwali Holi; Holika Dahan 21 Mar evening. Some calendars/govt holiday list print 23 Mar - see source notes."},{"name":"Ram Navami","date":"2027-04-15","note":"Chaitra Shukla Navami; birth of Rama, end of Chaitra Navratri."},{"name":"Hanuman Jayanti","date":"2027-04-20","note":"Chaitra Purnima."},{"name":"Akshaya Tritiya","date":"2027-05-09","note":"Vaishakha Shukla Tritiya."},{"name":"Guru Purnima","date":"2027-07-18","note":"Ashadha Purnima."},{"name":"Raksha Bandhan","date":"2027-08-17","note":"Shravana Purnima."},{"name":"Janmashtami","date":"2027-08-25","note":"Krishna Janmashtami; Bhadrapada Krishna Ashtami. Some computed calendars print 24 Aug."},{"name":"Ganesh Chaturthi","date":"2027-09-04","note":"Bhadrapada Shukla Chaturthi."},{"name":"Navratri start","date":"2027-09-30","note":"Sharad Navratri begins; Ghatasthapana, Ashwin Shukla Pratipada."},{"name":"Dussehra","date":"2027-10-09","note":"Vijayadashami; Ashwin Shukla Dashami."},{"name":"Diwali (Lakshmi Puja)","date":"2027-10-29","note":"Kartik Krishna Amavasya; Lakshmi Puja in pradosh."},{"name":"Govardhan Puja","date":"2027-10-30","note":"Kartik Shukla Pratipada; Annakut."},{"name":"Bhai Dooj","date":"2027-10-31","note":"Kartik Shukla Dwitiya."},{"name":"Kartik Purnima","date":"2027-11-14","note":"Kartik Shukla Purnima festival day; Dev Diwali/Purnima vrat 13 Nov evening."},{"name":"Gita Jayanti","date":"2027-12-09","note":"Margashirsha Shukla Ekadashi (Mokshada Ekadashi)."},{"name":"Makar Sankranti","date":"2028-01-15","note":"Sun enters Makara early 15 Jan IST; Pongal."},{"name":"Vasant Panchami","date":"2028-01-31","note":"Magha Shukla Panchami from morning 31 Jan (Delhi). Some calendars print 1 Feb - see source notes."},{"name":"Maha Shivaratri","date":"2028-02-23","note":"Phalguna Krishna Chaturdashi."},{"name":"Holi","date":"2028-03-11","note":"Rangwali Holi; Holika Dahan 10 Mar evening."},{"name":"Ram Navami","date":"2028-04-03","note":"Chaitra Shukla Navami from late morning 3 Apr (Delhi)."},{"name":"Hanuman Jayanti","date":"2028-04-09","note":"Chaitra Purnima."},{"name":"Akshaya Tritiya","date":"2028-04-27","note":"Vaishakha Shukla Tritiya."},{"name":"Guru Purnima","date":"2028-07-06","note":"Ashadha Purnima."},{"name":"Raksha Bandhan","date":"2028-08-05","note":"Shravana Purnima."},{"name":"Janmashtami","date":"2028-08-13","note":"Krishna Janmashtami; Bhadrapada Krishna Ashtami."},{"name":"Ganesh Chaturthi","date":"2028-08-23","note":"Bhadrapada Shukla Chaturthi."},{"name":"Navratri start","date":"2028-09-19","note":"Sharad Navratri begins; Ghatasthapana, Ashwin Shukla Pratipada."},{"name":"Dussehra","date":"2028-09-27","note":"Vijayadashami (Delhi); Bengal Vijayadashami/visarjan 28 Sep."},{"name":"Diwali (Lakshmi Puja)","date":"2028-10-17","note":"Kartik Krishna Amavasya from midday; Narak Chaturdashi same day."},{"name":"Govardhan Puja","date":"2028-10-18","note":"Kartik Shukla Pratipada; Annakut."},{"name":"Bhai Dooj","date":"2028-10-19","note":"Kartik Shukla Dwitiya."},{"name":"Kartik Purnima","date":"2028-11-02","note":"Kartik Shukla Purnima; Dev Deepawali 1 Nov evening."},{"name":"Gita Jayanti","date":"2028-11-27","note":"Margashirsha Shukla Ekadashi (Mokshada Ekadashi)."}];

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
