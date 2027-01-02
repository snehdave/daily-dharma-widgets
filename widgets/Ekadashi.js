// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: teal; icon-glyph: moon;
//
// Ekadashi — Gita Widgets (free, offline, no API keys)
// Next Ekadashi for your location (tithi at local sunrise; India date shown when it differs) with parana day. Parameters: lat, lon, tz, place, auto=0, loc=refresh
// Install/update: https://scriptdu.de/?name=Ekadashi&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FEkadashi.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets
// Source: https://github.com/snehdave/daily-dharma-widgets (MIT)

// ---- shared helpers (inlined into every widget by tools/build.mjs) ----
const GW_VERSION = "1.6.1";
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

const EKADASHIS = [{"name":"Saphala Ekadashi","date":"2027-01-03"},{"name":"Pausha Putrada Ekadashi","date":"2027-01-18"},{"name":"Shattila Ekadashi","date":"2027-02-02"},{"name":"Jaya Ekadashi","date":"2027-02-17"},{"name":"Vijaya Ekadashi","date":"2027-03-04"},{"name":"Amalaki Ekadashi","date":"2027-03-18"},{"name":"Papamochani Ekadashi","date":"2027-04-02"},{"name":"Kamada Ekadashi","date":"2027-04-17"},{"name":"Varuthini Ekadashi","date":"2027-05-02"},{"name":"Mohini Ekadashi","date":"2027-05-16"},{"name":"Apara Ekadashi","date":"2027-06-01"},{"name":"Nirjala Ekadashi","date":"2027-06-14"},{"name":"Yogini Ekadashi","date":"2027-06-30"},{"name":"Devshayani Ekadashi","date":"2027-07-14"},{"name":"Kamika Ekadashi","date":"2027-07-29"},{"name":"Shravana Putrada Ekadashi","date":"2027-08-12"},{"name":"Aja Ekadashi","date":"2027-08-28"},{"name":"Parsva Ekadashi","date":"2027-09-11"},{"name":"Indira Ekadashi","date":"2027-09-26"},{"name":"Papankusha Ekadashi","date":"2027-10-11"},{"name":"Rama Ekadashi","date":"2027-10-25"},{"name":"Devutthana Ekadashi","date":"2027-11-10"},{"name":"Utpanna Ekadashi","date":"2027-11-24"},{"name":"Mokshada Ekadashi","date":"2027-12-09"},{"name":"Saphala Ekadashi","date":"2027-12-23"},{"name":"Pausha Putrada Ekadashi","date":"2028-01-08"},{"name":"Shattila Ekadashi","date":"2028-01-22"},{"name":"Jaya Ekadashi","date":"2028-02-06"},{"name":"Vijaya Ekadashi","date":"2028-02-20"},{"name":"Amalaki Ekadashi","date":"2028-03-07"},{"name":"Papamochani Ekadashi","date":"2028-03-21"},{"name":"Kamada Ekadashi","date":"2028-04-05"},{"name":"Varuthini Ekadashi","date":"2028-04-20"},{"name":"Mohini Ekadashi","date":"2028-05-05"},{"name":"Apara Ekadashi","date":"2028-05-20"},{"name":"Nirjala Ekadashi","date":"2028-06-03"},{"name":"Yogini Ekadashi","date":"2028-06-18"},{"name":"Devshayani Ekadashi","date":"2028-07-02"},{"name":"Kamika Ekadashi","date":"2028-07-18"},{"name":"Shravana Putrada Ekadashi","date":"2028-08-01"},{"name":"Aja Ekadashi","date":"2028-08-16"},{"name":"Parsva Ekadashi","date":"2028-08-30"},{"name":"Indira Ekadashi","date":"2028-09-15"},{"name":"Papankusha Ekadashi","date":"2028-09-29"},{"name":"Rama Ekadashi","date":"2028-10-14"},{"name":"Devutthana Ekadashi","date":"2028-10-28"},{"name":"Utpanna Ekadashi","date":"2028-11-12"},{"name":"Mokshada Ekadashi","date":"2028-11-27"},{"name":"Saphala Ekadashi","date":"2028-12-12"},{"name":"Pausha Putrada Ekadashi","date":"2028-12-27"}];
// panchang-core.mjs — offline Panchang astronomy for Scriptable / Node.
//
// Pure functions only: no Scriptable globals, no network, no API.
// In Scriptable, copy the function bodies (drop the `export` keywords /
// import this file if your Scriptable setup supports modules).
//
// Methods & accuracy limits (read before trusting a boundary):
//  - Sun longitude: Meeus, "Astronomical Algorithms", low-precision
//    apparent longitude (ch. 25). ~0.01 deg for 1950-2050.
//  - Moon longitude: Paul Schlyter's low-precision lunar elements plus
//    the 12 largest perturbation terms in longitude (evection,
//    variation, yearly equation, ...). Typically a few arcminutes
//    (~0.05-0.1 deg); worst case ~0.3 deg. Good for tithi/nakshatra
//    display, NOT for muhurta-grade boundary times.
//  - Tithi: elongation (Moon - Sun, tropical; ayanamsa cancels) / 12 deg.
//    A 0.1 deg longitude error shifts a tithi boundary by ~12 min
//    (Moon gains ~0.51 deg/hour on the Sun), so near a boundary the
//    tithi can differ from a Swiss-Ephemeris panchang for ~30 min.
//  - Nakshatra: sidereal Moon = tropical Moon - Lahiri ayanamsa.
//    Lahiri here is linear: 23.857092 deg at J2000.0 + 50.291"/yr
//    (= 24.234 deg on 2027-01-01, matching published 24 deg 14' 03").
//    Omits nutation (<= 17"), negligible vs the Moon error above.
//    Nakshatra span 13 deg 20' = 360/27; Moon crosses one in ~1 day,
//    so boundary timing error is again tens of minutes worst case.
//  - Sunrise/sunset: NOAA solar algorithm (fractional year, equation
//    of time, declination, hour angle at zenith 90.833 deg, i.e.
//    upper limb + mean refraction), iterated once at the event hour.
//    Typically within ~1-2 min of published times at mid-latitudes.
//    Ignores elevation, local horizon and weather refraction.
//  - Rahu Kalam: daylight (sunset - sunrise) split in 8 equal parts;
//    segment by weekday: Mon 2, Tue 7, Wed 5, Thu 6, Fri 4, Sat 3,
//    Sun 8 (verified against standard panchang tables). Inherits the
//    sunrise/sunset error (~1-2 min).
//  - Time handling: `date` is an instant (Date / ms / ISO string) for
//    tithi/nakshatra/longitudes. For sunriseSunset/rahuKalam the
//    calendar day and weekday are taken in the fixed offset
//    `tzOffsetHours` (no DST rules), and returned Dates are the true
//    instants, so they display correctly on a device in that zone.
//    Default location: Gilbert, AZ (33.3528, -111.7890), UTC-7
//    (America/Phoenix, no DST).
//  - Convention note: tithi/nakshatra here are for the given instant.
//    A traditional panchang labels the civil day by the tithi /
//    nakshatra prevailing at local sunrise; pass the sunrise instant
//    if you want that convention.

const GILBERT = { lat: 33.3528, lon: -111.7890, tzOffsetHours: -7 };

const DEG = Math.PI / 180;
const norm360 = (x) => ((x % 360) + 360) % 360;
const sinD = (x) => Math.sin(x * DEG);
const cosD = (x) => Math.cos(x * DEG);

function toDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) throw new TypeError(`Invalid date: ${date}`);
  return d;
}
const julianDay = (date) => toDate(date).getTime() / 86400000 + 2440587.5;

// --- Sun: Meeus low-precision apparent ecliptic longitude (tropical, deg)
function sunLongitude(date) {
  const T = (julianDay(date) - 2451545.0) / 36525; // Julian centuries from J2000.0
  const L0 = norm360(280.46646 + T * (36000.76983 + 0.0003032 * T)); // mean longitude
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T); // mean anomaly
  const C = // equation of centre
    sinD(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    sinD(2 * M) * (0.019993 - 0.000101 * T) +
    sinD(3 * M) * 0.000289;
  const omega = 125.04 - 1934.136 * T; // Moon's ascending node (nutation/aberration corr.)
  return norm360(L0 + C - 0.00569 - 0.00478 * sinD(omega));
}

// --- Moon: Schlyter elements + major longitude perturbations (tropical, deg)
function moonPositionRaw(date) {
  const d = julianDay(date) - 2451543.5; // days since 2000 Jan 0.0
  // Sun mean elements (needed for perturbation arguments)
  const Ms = norm360(356.0470 + 0.9856002585 * d);
  const ws = 282.9404 + 4.70935e-5 * d;
  const Ls = norm360(Ms + ws); // Sun mean longitude
  // Moon elements
  const N = norm360(125.1228 - 0.0529538083 * d); // ascending node
  const incl = 5.1454;
  const w = 318.0634 + 0.1643573223 * d; // argument of perigee
  const a = 60.2666; // Earth radii
  const e = 0.054900;
  const Mm = norm360(115.3654 + 13.0649929509 * d); // mean anomaly
  const Lm = norm360(N + w + Mm); // mean longitude

  // Eccentric anomaly (degrees), iterated
  let E = Mm + (180 / Math.PI) * e * sinD(Mm) * (1 + e * cosD(Mm));
  for (let i = 0; i < 4; i++) {
    E = E - (E - (180 / Math.PI) * e * sinD(E) - Mm) / (1 - e * cosD(E));
  }
  const xv = a * (cosD(E) - e);
  const yv = a * Math.sqrt(1 - e * e) * sinD(E);
  const v = Math.atan2(yv, xv) / DEG; // true anomaly
  const r = Math.hypot(xv, yv);

  // Ecliptic rectangular coords, then longitude
  const u = v + w; // argument of latitude
  const xh = r * (cosD(N) * cosD(u) - sinD(N) * sinD(u) * cosD(incl));
  const yh = r * (sinD(N) * cosD(u) + cosD(N) * sinD(u) * cosD(incl));
  const zh = r * (sinD(u) * sinD(incl));
  let lon = norm360(Math.atan2(yh, xh) / DEG);
  const lat = Math.atan2(zh, Math.hypot(xh, yh)) / DEG;

  // Major perturbations in longitude
  const D = norm360(Lm - Ls); // mean elongation
  const F = norm360(Lm - N); // argument of latitude (mean)
  lon +=
    -1.274 * sinD(Mm - 2 * D) + // evection
     0.658 * sinD(2 * D) + // variation
    -0.186 * sinD(Ms) + // yearly equation
    -0.059 * sinD(2 * Mm - 2 * D) +
    -0.057 * sinD(Mm - 2 * D + Ms) +
     0.053 * sinD(Mm + 2 * D) +
     0.046 * sinD(2 * D - Ms) +
     0.041 * sinD(Mm - Ms) +
    -0.035 * sinD(D) + // parallactic equation
    -0.031 * sinD(Mm + Ms) +
    -0.015 * sinD(2 * F - 2 * D) +
     0.011 * sinD(Mm - 4 * D);
  return { longitude: norm360(lon), latitude: lat, distanceEarthRadii: r };
}
function moonLongitude(date) { return moonPositionRaw(date).longitude; }
function moonPosition(date) { return moonPositionRaw(date); }

// --- Lahiri (Chitrapaksha) ayanamsa, linear approximation (deg)
function ayanamsa(date) {
  const years = (julianDay(date) - 2451545.0) / 365.25;
  return 23.857092 + years * (50.290966 / 3600);
}

// --- Tithi
const TITHI_NAMES = [
  'Pratipada', 'Dvitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dvadashi', 'Trayodashi', 'Chaturdashi',
];
function tithi(date) {
  const elongation = norm360(moonLongitude(date) - sunLongitude(date));
  const index = Math.floor(elongation / 12) + 1; // 1..30
  const paksha = index <= 15 ? 'Shukla' : 'Krishna';
  const name =
    index === 15 ? 'Purnima' :
    index === 30 ? 'Amavasya' :
    TITHI_NAMES[(index - 1) % 15];
  return { index, name, paksha, elongation };
}

// --- Nakshatra (sidereal Moon, Lahiri)
const NAKSHATRA_NAMES = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni',
  'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha',
  'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha',
  'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada',
  'Uttara Bhadrapada', 'Revati',
];
function nakshatra(date) {
  const sidereal = norm360(moonLongitude(date) - ayanamsa(date));
  const span = 360 / 27; // 13 deg 20'
  const index = Math.floor(sidereal / span) + 1; // 1..27
  const pada = Math.floor((sidereal % span) / (span / 4)) + 1; // 1..4
  return { index, name: NAKSHATRA_NAMES[index - 1], pada, siderealLongitude: sidereal };
}

// --- Sunrise / sunset: NOAA algorithm
function localParts(date, tzOffsetHours) {
  // Calendar fields of `date` in the fixed-offset zone.
  const shifted = new Date(toDate(date).getTime() + tzOffsetHours * 3600000);
  return {
    year: shifted.getUTCFullYear(), month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(), weekday: shifted.getUTCDay(), // 0=Sun
  };
}
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

function noaaEventMinutes(year, month, day, lat, lon, tzOffsetHours, isSunrise) {
  const start = Date.UTC(year, 0, 0);
  const doy = Math.round((Date.UTC(year, month, day) - start) / 86400000);
  const daysInYear = isLeap(year) ? 366 : 365;
  let minutes = isSunrise ? 360 : 1080; // first guess, local minutes
  for (let pass = 0; pass < 2; pass++) {
    const gamma = (2 * Math.PI / daysInYear) * (doy - 1 + (minutes / 60 - 12) / 24);
    const eqTime = 229.18 * ( // minutes
      0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
    const decl = // radians
      0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) -
      0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) -
      0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
    const cosHA =
      cosD(90.833) / (cosD(lat) * Math.cos(decl)) -
      Math.tan(lat * DEG) * Math.tan(decl);
    if (cosHA < -1 || cosHA > 1) return null; // polar day / night
    const ha = Math.acos(cosHA) / DEG; // degrees, positive
    minutes = 720 - 4 * (lon + (isSunrise ? ha : -ha)) - eqTime + tzOffsetHours * 60;
  }
  return minutes; // local minutes from midnight (may fall outside 0..1440 near poles/dateline)
}

function sunriseSunset(date, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const { year, month, day } = localParts(date, tzOffsetHours);
  const riseMin = noaaEventMinutes(year, month, day, lat, lon, tzOffsetHours, true);
  const setMin = noaaEventMinutes(year, month, day, lat, lon, tzOffsetHours, false);
  const toInstant = (min) =>
    min === null ? null :
    new Date(Date.UTC(year, month, day) + (min - tzOffsetHours * 60) * 60000);
  return {
    sunrise: toInstant(riseMin), sunset: toInstant(setMin),
    sunriseMinutes: riseMin, sunsetMinutes: setMin, // local, from midnight
  };
}

// --- Rahu Kalam: weekday segment (1-based) of daylight/8.
// Sun 8, Mon 2, Tue 7, Wed 5, Thu 6, Fri 4, Sat 3.
const RAHU_SEGMENT = [8, 2, 7, 5, 6, 4, 3]; // index: JS weekday, 0=Sunday
function rahuKalam(date, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const { weekday } = localParts(date, tzOffsetHours);
  const { sunrise, sunset } = sunriseSunset(date, lat, lon, tzOffsetHours);
  if (!sunrise || !sunset) return { start: null, end: null, segment: RAHU_SEGMENT[weekday], weekday };
  const segment = RAHU_SEGMENT[weekday];
  const segMs = (sunset.getTime() - sunrise.getTime()) / 8;
  const start = new Date(sunrise.getTime() + (segment - 1) * segMs);
  const end = new Date(start.getTime() + segMs);
  return { start, end, segment, weekday };
}

// --- Full Drik-style day panchang -------------------------------------
// Day limbs (tithi/nakshatra/yoga/karana) are those prevailing at local
// sunrise, each with its end instant and the following limb, matching
// Drik Panchang convention. Boundary times inherit the low-precision
// Moon error: typically within ~15-30 min near a transition.
const VARA = [
  ['Sunday', 'Ravivara'], ['Monday', 'Somavara'], ['Tuesday', 'Mangalavara'],
  ['Wednesday', 'Budhavara'], ['Thursday', 'Guruvara'], ['Friday', 'Shukravara'],
  ['Saturday', 'Shanivara'],
];
const YOGA_NAMES = ['Vishkambha','Priti','Ayushman','Saubhagya','Shobhana','Atiganda','Sukarma','Dhriti','Shula','Ganda','Vriddhi','Dhruva','Vyaghata','Harshana','Vajra','Siddhi','Vyatipata','Variyana','Parigha','Shiva','Siddha','Sadhya','Shubha','Shukla','Brahma','Indra','Vaidhriti'];
const KARANA_MOVABLE = ['Bava','Balava','Kaulava','Taitila','Gara','Vanija','Vishti'];
const RASHI = ['Mesha (Aries)','Vrishabha (Taurus)','Mithuna (Gemini)','Karka (Cancer)','Simha (Leo)','Kanya (Virgo)','Tula (Libra)','Vrishchika (Scorpio)','Dhanu (Sagittarius)','Makara (Capricorn)','Kumbha (Aquarius)','Meena (Pisces)'];
const MASA = ['Chaitra','Vaishakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashwin','Kartika','Margashirsha','Pausha','Magha','Phalguna'];
const RITU = ['Vasanta','Grishma','Grishma','Varsha','Varsha','Sharad','Sharad','Hemanta','Hemanta','Shishira','Shishira','Vasanta']; // by tropical Sun sign Aries..Pisces

const siderealSun = (date) => norm360(sunLongitude(date) - ayanamsa(date));
const siderealMoon = (date) => norm360(moonLongitude(date) - ayanamsa(date));
const elongationOf = (date) => norm360(moonLongitude(date) - sunLongitude(date));
const yogaAngle = (date) => norm360(siderealSun(date) + siderealMoon(date));

// Next instant angleFn crosses the next multiple of spanDeg after `date`.
function nextBoundary(date, angleFn, spanDeg) {
  const t0 = toDate(date).getTime();
  const a0 = angleFn(new Date(t0));
  const target = (Math.floor(a0 / spanDeg + 1e-9) + 1) * spanDeg;
  const diff = (t) => { // signed degrees still to go, in (-180, 180]
    let d = norm360(target - angleFn(new Date(t)));
    return d > 180 ? d - 360 : d;
  };
  let lo = t0, hi = t0 + 60 * 3600000; // every limb ends within ~2.5 days
  if (diff(hi) > 0) return null;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    if (diff(mid) > 0) lo = mid; else hi = mid;
  }
  return new Date((lo + hi) / 2);
}

function yoga(date) {
  const angle = yogaAngle(date);
  const index = Math.floor(angle / (360 / 27)) + 1;
  return { index, name: YOGA_NAMES[index - 1], angle };
}
function karana(date) {
  const half = Math.floor(elongationOf(date) / 6); // 0..59
  let name;
  if (half === 0) name = 'Kimstughna';
  else if (half === 57) name = 'Shakuni';
  else if (half === 58) name = 'Chatushpada';
  else if (half === 59) name = 'Naga';
  else name = KARANA_MOVABLE[(half - 1) % 7];
  return { index: half + 1, half, name, bhadra: name === 'Vishti' };
}

const SEGMENTS = { // 1-based eighth of daylight, by JS weekday (0=Sun)
  rahu: [8, 2, 7, 5, 6, 4, 3],
  yamaganda: [5, 4, 3, 2, 1, 7, 6],
  gulika: [7, 6, 5, 4, 3, 2, 1],
};
function daylightSegment(sunrise, sunset, segment) {
  if (!sunrise || !sunset) return { start: null, end: null, segment };
  const segMs = (sunset.getTime() - sunrise.getTime()) / 8;
  const start = new Date(sunrise.getTime() + (segment - 1) * segMs);
  return { start, end: new Date(start.getTime() + segMs), segment };
}

// Moonrise/moonset: scan Moon altitude (geocentric, no topocentric
// parallax) across the local day and bisect horizon crossings.
// Approximate: typically within ~10-20 min of published times.
function moonAltitudeDeg(date, lat, lon) {
  const { longitude, latitude } = moonPosition(date);
  const eps = 23.4393 * DEG;
  const lam = longitude * DEG, bet = latitude * DEG;
  const ra = Math.atan2(Math.sin(lam) * Math.cos(eps) - Math.tan(bet) * Math.sin(eps), Math.cos(lam)) / DEG;
  const dec = Math.asin(Math.sin(bet) * Math.cos(eps) + Math.cos(bet) * Math.sin(eps) * Math.sin(lam)) / DEG;
  const jd = julianDay(date);
  const gmst = norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0));
  const ha = norm360(gmst + lon - norm360(ra));
  const alt = Math.asin(sinD(lat) * sinD(dec) + cosD(lat) * cosD(dec) * cosD(ha > 180 ? ha - 360 : ha));
  return alt / DEG;
}
function moonriseMoonset(date, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const { year, month, day } = localParts(date, tzOffsetHours);
  const dayStartUtc = Date.UTC(year, month, day) - tzOffsetHours * 3600000;
  const HORIZON = -0.3; // upper limb + refraction, parallax ignored
  let moonrise = null, moonset = null;
  let prevT = dayStartUtc - 2 * 3600000;
  let prevAlt = moonAltitudeDeg(new Date(prevT), lat, lon) - HORIZON;
  for (let t = prevT + 600000; t <= dayStartUtc + 26 * 3600000; t += 600000) {
    const alt = moonAltitudeDeg(new Date(t), lat, lon) - HORIZON;
    if ((prevAlt < 0 && alt >= 0) || (prevAlt >= 0 && alt < 0)) {
      let lo = prevT, hi = t;
      for (let i = 0; i < 32; i++) {
        const mid = (lo + hi) / 2;
        const a = moonAltitudeDeg(new Date(mid), lat, lon) - HORIZON;
        if ((a < 0) === (prevAlt < 0)) lo = mid; else hi = mid;
      }
      const at = new Date((lo + hi) / 2);
      const inDay = at.getTime() >= dayStartUtc && at.getTime() < dayStartUtc + 86400000;
      if (prevAlt < 0) { if (inDay && !moonrise) moonrise = at; }
      else if (inDay && !moonset) moonset = at;
    }
    prevT = t; prevAlt = alt;
  }
  return { moonrise, moonset };
}

function panchangDay(date, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const { year, month, day, weekday } = localParts(date, tzOffsetHours);
  const sun = sunriseSunset(date, lat, lon, tzOffsetHours);
  const sunrise = sun.sunrise, sunset = sun.sunset;
  const at = sunrise || toDate(date); // limbs at sunrise (Drik convention)
  const t = tithi(at), n = nakshatra(at), y = yoga(at), k = karana(at);
  const tEnd = nextBoundary(at, elongationOf, 12);
  const nEnd = nextBoundary(at, siderealMoon, 360 / 27);
  const yEnd = nextBoundary(at, yogaAngle, 360 / 27);
  const kEnd = nextBoundary(at, elongationOf, 6);
  const after = (end, fn) => end ? fn(new Date(end.getTime() + 60000)) : null;
  const daylightMs = sunrise && sunset ? sunset.getTime() - sunrise.getTime() : null;
  const dayMuhurtaMs = daylightMs ? daylightMs / 15 : null;
  const abhijit = daylightMs ? {
    start: new Date(sunrise.getTime() + 7 * dayMuhurtaMs),
    end: new Date(sunrise.getTime() + 8 * dayMuhurtaMs),
  } : { start: null, end: null };
  // Brahma Muhurta: 14th of 15 night muhurtas (sunset -> next sunrise).
  const tomorrow = sunriseSunset(new Date(toDate(date).getTime() + 86400000), lat, lon, tzOffsetHours);
  let brahma = { start: null, end: null };
  if (sunset && tomorrow.sunrise) {
    const nightMuhurtaMs = (tomorrow.sunrise.getTime() - sunset.getTime()) / 15;
    brahma = {
      start: new Date(tomorrow.sunrise.getTime() - 2 * nightMuhurtaMs),
      end: new Date(tomorrow.sunrise.getTime() - nightMuhurtaMs),
    };
    // Report the Brahma Muhurta of THIS civil morning (night before sunrise).
    const yesterday = sunriseSunset(new Date(toDate(date).getTime() - 86400000), lat, lon, tzOffsetHours);
    if (yesterday.sunset && sunrise) {
      const nm = (sunrise.getTime() - yesterday.sunset.getTime()) / 15;
      brahma = { start: new Date(sunrise.getTime() - 2 * nm), end: new Date(sunrise.getTime() - nm) };
    }
  }
  const moon = moonriseMoonset(date, lat, lon, tzOffsetHours);
  const sunSid = siderealSun(at), moonSid = siderealMoon(at);
  const sunSign = Math.floor(sunSid / 30), moonSign = Math.floor(moonSid / 30);
  const amantaIndex = sunSign; // Dhanu Sun -> Margashirsha (Amanta)
  const purnimantaIndex = t.paksha === 'Krishna' ? (amantaIndex + 1) % 12 : amantaIndex;
  const vikramSamvat = year + (month <= 2 ? 56 : 57); // approx near Chaitra
  const shakaSamvat = year - (month <= 2 ? 79 : 78);
  const rahu = daylightSegment(sunrise, sunset, SEGMENTS.rahu[weekday]);
  const yamaganda = daylightSegment(sunrise, sunset, SEGMENTS.yamaganda[weekday]);
  const gulika = daylightSegment(sunrise, sunset, SEGMENTS.gulika[weekday]);
  return {
    year, month, day, weekday,
    vara: VARA[weekday][0], varaSanskrit: VARA[weekday][1],
    sunrise, sunset, moonrise: moon.moonrise, moonset: moon.moonset,
    dayDurationMs: daylightMs,
    tithi: { ...t, endsAt: tEnd, next: after(tEnd, tithi) },
    nakshatra: { ...n, endsAt: nEnd, next: after(nEnd, nakshatra) },
    yoga: { ...y, endsAt: yEnd, next: after(yEnd, yoga) },
    karana: { ...k, endsAt: kEnd, next: after(kEnd, karana) },
    paksha: t.paksha,
    masaAmanta: MASA[amantaIndex], masaPurnimanta: MASA[purnimantaIndex],
    vikramSamvat, shakaSamvat,
    ritu: RITU[Math.floor(sunLongitude(at) / 30)], // Drik ritu by tropical Sun sign
    ayana: (sunLongitude(at) >= 90 && sunLongitude(at) < 270) ? 'Dakshinayana' : 'Uttarayana',
    sunRashi: RASHI[sunSign], moonRashi: RASHI[moonSign],
    rahuKalam: rahu, yamaganda, gulika, abhijit, brahmaMuhurta: brahma,
    choghadiya: choghadiya(date, lat, lon, tzOffsetHours),
    auspicious: [
      'Abhijit Muhurta', 'Brahma Muhurta',
      ...(t.index === 26 ? ['Saphala Ekadashi (Krishna Ekadashi)'] : []),
      ...(t.name === 'Ekadashi' ? ['Ekadashi vrat'] : []),
    ],
    inauspicious: [
      'Rahu Kalam', 'Yamaganda', 'Gulika Kalam',
      ...(k.bhadra ? ['Vishti (Bhadra) karana'] : []),
    ],
  };
}

// --- Choghadiya: 8 day parts (sunrise->sunset) + 8 night parts
// (sunset->next sunrise). Day cycle Udveg,Chal,Labh,Amrit,Kaal,Shubh,Rog;
// first day part by weekday Sun..Sat: Udveg,Amrit,Rog,Labh,Shubh,Chal,Kaal.
// Night cycle Shubh,Amrit,Chal,Rog,Kaal,Labh,Udveg; first night part
// Sun..Sat: Shubh,Chal,Kaal,Udveg,Amrit,Rog,Labh. (Verified against
// standard choghadiya tables, e.g. Saturday day Kaal,Shubh,Rog,Udveg,
// Chal,Labh,Amrit,Kaal and Saturday night Labh,Udveg,Shubh,Amrit,Chal,
// Rog,Kaal,Labh.) Amrit/Shubh/Labh auspicious, Chal neutral-good for
// travel/movement, Rog/Kaal/Udveg inauspicious for new beginnings.
const CHOG_DAY_CYCLE = ['Udveg','Chal','Labh','Amrit','Kaal','Shubh','Rog'];
const CHOG_NIGHT_CYCLE = ['Shubh','Amrit','Chal','Rog','Kaal','Labh','Udveg'];
const CHOG_DAY_FIRST = ['Udveg','Amrit','Rog','Labh','Shubh','Chal','Kaal'];
const CHOG_NIGHT_FIRST = ['Shubh','Chal','Kaal','Udveg','Amrit','Rog','Labh'];
const CHOG_QUALITY = { Amrit:'auspicious', Shubh:'auspicious', Labh:'auspicious',
  Chal:'neutral', Rog:'inauspicious', Kaal:'inauspicious', Udveg:'inauspicious' };
const CHOG_MEANING = {
  Amrit:'Best — worship, new beginnings, travel, purchases, health',
  Shubh:'Good — ceremonies, worship, education, family functions, new work',
  Labh:'Good — business, trade, finance, study, gains',
  Chal:'Neutral — travel, movement, routine work; avoid permanent foundations',
  Rog:'Avoid new beginnings — associated with illness/conflict',
  Kaal:'Avoid new beginnings — associated with loss/delay',
  Udveg:'Avoid new beginnings — associated with anxiety/obstacles',
};
function chogParts(start, end, cycle, firstName, period) {
  if (!start || !end) return [];
  const startIdx = cycle.indexOf(firstName);
  const segMs = (end.getTime() - start.getTime()) / 8;
  return Array.from({ length: 8 }, (_, i) => {
    const name = cycle[(startIdx + i) % 7];
    return { name, period, index: i + 1,
      start: new Date(start.getTime() + i * segMs),
      end: new Date(start.getTime() + (i + 1) * segMs),
      quality: CHOG_QUALITY[name], meaning: CHOG_MEANING[name] };
  });
}
function choghadiya(date, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const { weekday } = localParts(date, tzOffsetHours);
  const { sunrise, sunset } = sunriseSunset(date, lat, lon, tzOffsetHours);
  const next = sunriseSunset(new Date(toDate(date).getTime() + 86400000), lat, lon, tzOffsetHours);
  const day = chogParts(sunrise, sunset, CHOG_DAY_CYCLE, CHOG_DAY_FIRST[weekday], 'day');
  const night = chogParts(sunset, next.sunrise, CHOG_NIGHT_CYCLE, CHOG_NIGHT_FIRST[weekday], 'night');
  const now = Date.now();
  for (const part of [...day, ...night]) part.current = now >= part.start.getTime() && now < part.end.getTime();
  return { day, night, weekday };
}

// --- Local Ekadashi observance ---------------------------------------
// The India list date is only an anchor identifying WHICH Ekadashi
// (name/masa/paksha). The observance day is computed for the user's
// location: the civil day whose local sunrise falls inside the
// Ekadashi tithi (Smarta rule). This routinely differs by a day from
// India (e.g. Saphala 2027: India Jan 3, Gilbert AZ Jan 2, because
// Krishna Ekadashi began Jan 2 01:53 MST and prevails at Jan 2 sunrise).
// Edge cases, following standard Smarta householder practice:
//  - vriddhi: Ekadashi at two consecutive sunrises -> first day
//    (Vaishnava traditions take the second).
//  - kshaya: Ekadashi touches no sunrise (begins after one sunrise,
//    ends before the next) -> the day the tithi begins (Vaishnava
//    traditions take the next day).
//  - viddha: Dashami still running at arunodaya (96 min before
//    sunrise) -> Smarta keeps the sunrise day, Vaishnava moves +1.
// Parana is the morning after observance: after sunrise and after
// Hari Vasara (first quarter of Dwadashi tithi), before Dwadashi
// ends; the recommended window shown ends at the first fifth of
// daytime when that is still ahead, otherwise ~2h after it opens
// (capped at Dwadashi end). Boundary times inherit the Moon error.
// `tzOffsetHours` may be a number or a function(instant)->hours, so
// callers in DST zones can pass the offset for each candidate date.
function prevBoundary(date, angleFn, spanDeg) {
  const t0 = toDate(date).getTime();
  const a0 = angleFn(new Date(t0));
  const target = Math.floor(a0 / spanDeg + 1e-9) * spanDeg;
  const diff = (t) => {
    let d = norm360(target - angleFn(new Date(t)));
    return d > 180 ? d - 360 : d;
  };
  let lo = t0 - 60 * 3600000, hi = t0;
  if (diff(lo) < 0) return null;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    if (diff(mid) > 0) lo = mid; else hi = mid;
  }
  return new Date((lo + hi) / 2);
}
const ymdParts = (s) => { const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? [+m[1], +m[2] - 1, +m[3]] : null; };
const ymdString = (y, m, d) => {
  const dt = new Date(Date.UTC(y, m, d));
  return dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0') + '-' + String(dt.getUTCDate()).padStart(2, '0');
};
const ymdAdd = (s, days) => { const [y, m, d] = ymdParts(s); return ymdString(y, m, d + days); };
const ymdDiffDays = (a, b) => { // a - b in whole days
  const pa = ymdParts(a), pb = ymdParts(b);
  return Math.round((Date.UTC(pa[0], pa[1], pa[2]) - Date.UTC(pb[0], pb[1], pb[2])) / 86400000);
};

function localEkadashi(indiaDate, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const parts = ymdParts(indiaDate);
  if (!parts) throw new TypeError(`Invalid Ekadashi date: ${indiaDate}`);
  const india = ymdString(parts[0], parts[1], parts[2]);
  const tzFor = (ymd) => {
    if (typeof tzOffsetHours !== 'function') return tzOffsetHours;
    const [y, m, d] = ymdParts(ymd);
    return tzOffsetHours(new Date(Date.UTC(y, m, d, 12)));
  };
  const dayInfo = (ymd) => {
    const [y, m, d] = ymdParts(ymd);
    const tz = tzFor(ymd);
    const noonApprox = new Date(Date.UTC(y, m, d, 12) - tz * 3600000);
    const { sunrise, sunset } = sunriseSunset(noonApprox, lat, lon, tz);
    return { date: ymd, tz, sunrise, sunset,
             sunriseTithi: sunrise ? tithi(sunrise) : null };
  };
  const candidates = [];
  for (let off = -3; off <= 3; off++) candidates.push(dayInfo(ymdAdd(india, off)));
  const isEkadashi = (t) => t && (t.index === 11 || t.index === 26);
  const sunriseMatches = candidates.filter(c => isEkadashi(c.sunriseTithi));
  let chosen = null, kind = 'sunrise', tithiStart = null, tithiEnd = null;
  if (sunriseMatches.length) {
    chosen = sunriseMatches[0];
    kind = sunriseMatches.length > 1 ? 'vriddhi' : 'sunrise';
    tithiStart = prevBoundary(chosen.sunrise, elongationOf, 12);
    tithiEnd = nextBoundary(chosen.sunrise, elongationOf, 12);
  } else {
    // Kshaya: Dashami at sunrise, Ekadashi begins that day and ends
    // before the next sunrise. Observe the day the tithi begins.
    for (let i = 0; i < candidates.length - 1 && !chosen; i++) {
      const c = candidates[i], next = candidates[i + 1];
      const st = c.sunriseTithi;
      if (!st || (st.index !== 10 && st.index !== 25) || !c.sunrise || !next.sunrise) continue;
      const start = nextBoundary(c.sunrise, elongationOf, 12); // Dashami -> Ekadashi
      if (!start || start >= next.sunrise) continue;
      const end = nextBoundary(new Date(start.getTime() + 60000), elongationOf, 12);
      if (end && end < next.sunrise) {
        chosen = c; kind = 'kshaya'; tithiStart = start; tithiEnd = end;
      }
    }
  }
  if (!chosen) { // polar / degenerate fallback: keep the India date, labelled
    chosen = dayInfo(india); kind = 'fallback';
    tithiStart = chosen.sunrise ? prevBoundary(chosen.sunrise, elongationOf, 12) : null;
    tithiEnd = chosen.sunrise ? nextBoundary(chosen.sunrise, elongationOf, 12) : null;
  }
  const paksha = isEkadashi(chosen.sunriseTithi) ? chosen.sunriseTithi.paksha
    : (chosen.sunriseTithi && chosen.sunriseTithi.index === 25 ? 'Krishna' : 'Shukla');
  const arunodayaTithi = chosen.sunrise
    ? tithi(new Date(chosen.sunrise.getTime() - 96 * 60000)) : null;
  const viddha = !!(arunodayaTithi && (arunodayaTithi.index === 10 || arunodayaTithi.index === 25));
  const vaishnavaDate = (kind !== 'sunrise' || viddha) ? ymdAdd(chosen.date, 1) : chosen.date;
  // Parana: next civil morning.
  const paranaDay = dayInfo(ymdAdd(chosen.date, 1));
  let parana = { date: paranaDay.date, start: paranaDay.sunrise, end: null,
                 sunrise: paranaDay.sunrise, sunset: paranaDay.sunset,
                 hariVasaraEnds: null, dwadashiEnds: null };
  if (tithiEnd) {
    const dwadashiEnd = nextBoundary(new Date(tithiEnd.getTime() + 60000), elongationOf, 12);
    parana.dwadashiEnds = dwadashiEnd;
    if (dwadashiEnd) {
      parana.hariVasaraEnds = new Date(tithiEnd.getTime() + (dwadashiEnd.getTime() - tithiEnd.getTime()) / 4);
    }
    if (paranaDay.sunrise) {
      const opens = parana.hariVasaraEnds && parana.hariVasaraEnds > paranaDay.sunrise
        ? parana.hariVasaraEnds : paranaDay.sunrise;
      const daylightMs = paranaDay.sunset ? paranaDay.sunset.getTime() - paranaDay.sunrise.getTime() : 10 * 3600000;
      let end = new Date(paranaDay.sunrise.getTime() + daylightMs / 5); // first fifth of daytime
      if (end <= opens) end = new Date(opens.getTime() + daylightMs / 5);
      if (dwadashiEnd && end > dwadashiEnd) end = dwadashiEnd;
      parana.start = dwadashiEnd && opens > dwadashiEnd ? dwadashiEnd : opens;
      parana.end = end > parana.start ? end : parana.start;
    }
  }
  return {
    indiaDate: india, date: chosen.date,
    offsetDays: ymdDiffDays(chosen.date, india),
    kind, paksha,
    tithiIndex: paksha === 'Shukla' ? 11 : 26,
    sunrise: chosen.sunrise, sunset: chosen.sunset,
    sunriseTithi: chosen.sunriseTithi,
    tithiStart, tithiEnd, viddha, vaishnavaDate, parana,
  };
}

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
