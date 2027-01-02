// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: pink; icon-glyph: flame;
//
// Festival Countdown — Gita Widgets (free, offline, no API keys)
// Next Hindu festival countdown (2027-2028, India dates).
// Install/update: https://scriptdu.de/?name=Festival%20Countdown&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FFestivalCountdown.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets
// Source: https://github.com/snehdave/daily-dharma-widgets (MIT)

// ---- shared helpers (inlined into every widget by tools/build.mjs) ----
const GW_VERSION = "1.6.0";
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
// Location resolution: explicit lat/lon params win; otherwise GPS via
// an accuracy ladder (kilometre -> hundred metres -> best, ~20s widget /
// 30s in-app budget; a single 5s attempt timed out on real phones even
// with permission granted, esp. indoors / low battery). Successful
// fixes are cached aggressively: widget reuses a fix <45m old (<12h on
// low battery) instead of re-locating; running Panchang inside the
// Scriptable app primes the cache. Reverse-geocode is time-boxed.
// Fallback chain: fresh fix -> last cached fix (any age, labelled) ->
// Gilbert, AZ (labelled, with the actual error). Nothing is silently
// masked: source + coords + error are returned for display.
// NOTE iOS: widgets need Settings > Privacy & Security > Location
// Services > Scriptable = "While Using the App or Widgets". Plain
// "While Using the App" lets the app locate but Location.current()
// fails/times out inside the widget extension -- the classic
// "allowed but not working" case. loc=refresh clears the cache first.
const GW_LOC_CACHE_KEY = "gw-location-cache-v2";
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
function gwClearLocCache() {
  try { if (typeof Keychain !== "undefined" && Keychain.remove) Keychain.remove(GW_LOC_CACHE_KEY); } catch (e) { /* non-fatal */ }
}
// Scriptable has NO standard setTimeout/setInterval globals (its native
// timer is Timer.schedule(ms, repeats, callback) -> Timer, stopped with
// timer.invalidate()). The old setTimeout-based race could therefore
// reject instantly / behave unpredictably on-device, surfacing as a
// bogus "location timeout" even with permission granted and GPS fine.
// Use native Timer on-device; fall back to setTimeout only under Node
// tests. If neither exists, await the promise with no timeout rather
// than failing it. The timer is invalidated as soon as the promise
// settles so it cannot fire late into a later attempt.
function gwWithTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      try { if (timer && timer.invalidate) timer.invalidate(); } catch (e) {}
      fn(value);
    };
    try {
      if (typeof Timer !== "undefined" && Timer.schedule) {
        timer = Timer.schedule(ms, false, () => finish(reject, new Error(label + " timeout")));
      } else if (typeof setTimeout !== "undefined") {
        const id = setTimeout(() => finish(reject, new Error(label + " timeout")), ms);
        timer = { invalidate: () => { try { clearTimeout(id); } catch (e) {} } };
      }
    } catch (e) { timer = null; /* no timer available: no timeout */ }
    Promise.resolve(promise).then(
      v => finish(resolve, v),
      e => finish(reject, e)
    );
  });
}
function gwLocErrorKind(e) {
  const msg = String((e && e.message) || e || "");
  if (/timeout/i.test(msg)) return "timeout";
  if (/denied|kCLErrorDomain error 1|not authorized|permission/i.test(msg)) return "denied";
  return "unavailable";
}
function gwLowBattery() {
  try {
    if (typeof Device === "undefined") return false;
    if (Device.isInLowPowerMode && Device.isInLowPowerMode()) return true;
    if (Device.isLowPowerMode && Device.isLowPowerMode()) return true;
    const lvl = Device.batteryLevel ? Device.batteryLevel() : null;
    const charging = Device.isCharging ? Device.isCharging() : false;
    return lvl !== null && lvl !== undefined && lvl >= 0 && lvl <= 0.2 && !charging;
  } catch (e) { return false; }
}
async function gwTryFix(setter, ms) {
  try { if (setter && Location[setter]) Location[setter](); } catch (e) {}
  const pending = Location.current();
  // A fix that arrives after its attempt timed out is not wasted: cache
  // it so the next widget run reuses it instead of timing out again.
  Promise.resolve(pending).then(fix => {
    if (fix && isFinite(fix.latitude) && isFinite(fix.longitude)) {
      const old = gwReadLocCache();
      const place = old && old.place && Math.abs(old.lat - fix.latitude) < 0.05 && Math.abs(old.lon - fix.longitude) < 0.05
        ? old.place : fix.latitude.toFixed(3) + ", " + fix.longitude.toFixed(3);
      gwWriteLocCache({ lat: fix.latitude, lon: fix.longitude, place: place, ts: Date.now() });
    }
  }).catch(() => {});
  const fix = await gwWithTimeout(pending, ms, "location");
  if (fix && isFinite(fix.latitude) && isFinite(fix.longitude)) return fix;
  throw new Error("location unavailable");
}
async function gwResolveLocation(params) {
  params = params || {};
  const tz = params.tz !== undefined && isFinite(parseFloat(params.tz)) ? parseFloat(params.tz) : gwDeviceTz();
  const pLat = parseFloat(params.lat), pLon = parseFloat(params.lon);
  if (isFinite(pLat) && isFinite(pLon)) {
    return { lat: pLat, lon: pLon, tz: tz, place: params.place || (pLat.toFixed(2) + ", " + pLon.toFixed(2)), source: "param", error: null };
  }
  const refresh = params.loc === "refresh";
  if (refresh) gwClearLocCache();
  const cache = refresh ? null : gwReadLocCache();
  const inWidget = typeof config !== "undefined" && config.runsInWidget;
  const lowBatt = gwLowBattery();
  const cacheAgeMs = cache && cache.ts ? Date.now() - cache.ts : Infinity;
  // Aggressive cache reuse in widget: a fix <45m old (or <12h on low
  // battery, when iOS throttles widget GPS) is plenty for panchang and
  // avoids timeout banners. In-app runs always take a fresh fix, which
  // primes this cache for the widget.
  if (cache && inWidget && !refresh && params.auto !== "0" &&
      (cacheAgeMs < 45 * 60000 || (lowBatt && cacheAgeMs < 12 * 3600000))) {
    return { lat: cache.lat, lon: cache.lon, tz: tz, place: params.place || cache.place || "Last known location", source: "cache", error: null, ts: cache.ts };
  }
  let error = null;
  if (params.auto !== "0" && typeof Location !== "undefined" && Location.current) {
    // Sequential accuracy ladder with a longer total budget: kilometre
    // (fast, works Precise-off) -> hundred metres -> best. A single 5s
    // attempt timed out on real phones even with permission granted
    // (cold GPS / indoors / low battery). Denied breaks immediately.
    const attempts = lowBatt && inWidget
      ? [["setAccuracyToKilometer", 7000]]
      : inWidget
        ? [["setAccuracyToKilometer", 7000], ["setAccuracyToHundredMeters", 7000], ["setAccuracyToBest", 6000]]
        : [["setAccuracyToKilometer", 12000], ["setAccuracyToHundredMeters", 10000], ["setAccuracyToBest", 8000]];
    let fix = null;
    for (const [setter, ms] of attempts) {
      try { fix = await gwTryFix(setter, ms); break; }
      catch (e) {
        error = gwLocErrorKind(e);
        if (error === "denied") break;
      }
    }
    if (fix) {
      let place = params.place || null;
      if (!place && cache && Math.abs(cache.lat - fix.latitude) < 0.05 && Math.abs(cache.lon - fix.longitude) < 0.05 && cache.place) place = cache.place;
      if (!place && Location.reverseGeocode) {
        try {
          const marks = await gwWithTimeout(Location.reverseGeocode(fix.latitude, fix.longitude), 2000, "geocode");
          const m = marks && marks[0];
          if (m) place = [m.locality || m.subLocality || m.name, m.administrativeArea].filter(Boolean).join(", ");
        } catch (e) { /* geocode is cosmetic only; coords shown instead */ }
      }
      const loc = { lat: fix.latitude, lon: fix.longitude, place: place || (fix.latitude.toFixed(3) + ", " + fix.longitude.toFixed(3)), ts: Date.now() };
      gwWriteLocCache(loc);
      return { lat: loc.lat, lon: loc.lon, tz: tz, place: loc.place, source: "gps", error: null, ts: loc.ts };
    }
    if (!error) error = "unavailable";
  } else if (params.auto === "0") {
    error = "auto-off";
  } else {
    error = "unavailable";
  }
  if (cache) return { lat: cache.lat, lon: cache.lon, tz: tz, place: params.place || cache.place || "Last known location", source: "cache", error: error, ts: cache.ts };
  return { lat: GW_LOC_FALLBACK.lat, lon: GW_LOC_FALLBACK.lon, tz: tz, place: params.place || GW_LOC_FALLBACK.place, source: "fallback", error: error };
}
function gwLocSourceLabel(loc) {
  const coords = loc.lat.toFixed(3) + ", " + loc.lon.toFixed(3);
  if (loc.source === "gps") return "📍 " + loc.place + " · GPS · " + coords;
  if (loc.source === "param") return "📍 " + loc.place + " · manual · " + coords;
  if (loc.source === "cache") {
    const ageH = loc.ts ? Math.max(0, (Date.now() - loc.ts) / 3600000) : null;
    const age = ageH === null ? "" : ageH < 1 ? " · " + Math.round(ageH * 60) + "m old" : " · " + ageH.toFixed(1) + "h old";
    return "📍 " + loc.place + " · last known" + age + " · " + coords;
  }
  return "⚠️ Location " + (loc.error || "unavailable") + " — showing " + loc.place + " fallback · " + coords;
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
