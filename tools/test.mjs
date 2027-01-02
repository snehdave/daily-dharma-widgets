// Mock Scriptable globals and run every built widget for every family.
// Usage: node tools/build.mjs && node tools/test.mjs
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const families = ["small", "medium", "large", "accessoryCircular", "accessoryRectangular", "accessoryInline"];
let failures = 0, runs = 0;

function makeSandbox(family, param, opts = {}) {
  const texts = [];
  const textObjs = [];
  const widgets = [];
  const alerts = [];
  const shareCalls = [];
  const pasteboard = [];
  const alertChoices = (opts.alertChoices || []).slice();
  class Color { constructor(c) { this.c = c; } }
  class LinearGradient {}
  class Stack {
    layoutHorizontally() {} layoutVertically() {}
    addText(t) { texts.push(String(t)); const o = { text: String(t), centerAlignText() {}, rightAlignText() {}, leftAlignText() {} }; textObjs.push(o); return o; }
    addStack() { return new Stack(); }
    addSpacer() {}
    addImage() { return {}; }
  }
  class ListWidget extends Stack {
    constructor() {
      super();
      this.addAccessoryWidgetBackground = false; // Scriptable default
      widgets.push(this);
    }
    setPadding() {}
    presentMedium() {}
  }
  const store = opts.store || {};
  const timers = [];
  class Timer {
    static schedule(ms, repeats, cb) { const t = new Timer(); t.ms = ms; t.id = setTimeout(cb, ms); timers.push(t); return t; }
    invalidate() { clearTimeout(this.id); }
  }
  const location = opts.location !== undefined ? opts.location : {
    setAccuracyToKilometer() {}, setAccuracyToHundredMeters() {},
    current: async () => ({ latitude: 33.4484, longitude: -112.0740, altitude: 331, horizontalAccuracy: 65 }),
    reverseGeocode: async () => [{ locality: "Phoenix", administrativeArea: "AZ" }],
  };
  class Alert {
    constructor() { this.actions = []; this.cancelAction = null; alerts.push(this); }
    addAction(t) { this.actions.push(t); }
    addCancelAction(t) { this.cancelAction = t; }
    async presentAlert() { return alertChoices.length ? alertChoices.shift() : -1; }
    async present() { return this.presentAlert(); }
  }
  return {
    texts, textObjs, widgets, alerts, shareCalls, pasteboard, timers,
    sandbox: {
      console, Date, Math, JSON, Array, String, Number, parseInt, parseFloat, isNaN, Promise, setTimeout, clearTimeout,
      Location: location,
      Timer,
      args: { widgetParameter: param || "" },
      config: { widgetFamily: family, runsInWidget: !opts.runsInApp, runsInApp: !!opts.runsInApp },
      Alert,
      ShareSheet: { present: async items => { shareCalls.push(items); return true; } },
      Pasteboard: { copyString: t => { pasteboard.push(String(t)); }, copy: t => { pasteboard.push(String(t)); } },
      Device: { isUsingDarkAppearance: () => true, batteryLevel: () => (opts.battery !== undefined ? opts.battery : 0.9), isCharging: () => false },
      Color, LinearGradient, ListWidget,
      Font: { systemFont: s => ({ size: s, bold: false }), boldSystemFont: s => ({ size: s, bold: true }), italicSystemFont: s => ({ size: s, italic: true }) },
      Script: { setWidget() {}, complete() {} },
      Keychain: { contains: k => k in store, get: k => store[k], set: (k, v) => { store[k] = v; }, remove: k => { delete store[k]; } },
      FileManager: { local: () => ({ documentsDirectory: () => "/tmp", joinPath: (a, b) => a + "/" + b, fileExists: () => false, readImage: () => null }) },
      Request: class { async loadString() { throw new Error("offline"); } },
    }
  };
}

const paramsByWidget = {
  BabyAge: "name=Nishiv;dob=2026-05-31",
  Countdown: "event=Test Day;date=2027-12-31",
  GitaVerseOfTheDay: "topic=peace",
  Panchang: "", // no params: exercises auto-location (granted mock)
};

for (const file of readdirSync(join(root, "widgets")).filter(f => f.endsWith(".js")).sort()) {
  const code = readFileSync(join(root, "widgets", file), "utf8");
  new vm.Script(code, { filename: file }); // syntax check
  for (const family of families) {
    runs++;
    const { sandbox, texts, widgets } = makeSandbox(family, paramsByWidget[file.replace(".js", "")]);
    try {
      const ctx = vm.createContext(sandbox);
      await vm.runInContext(code, ctx, { filename: file });
      await new Promise(r => setTimeout(r, 10));
      if (!texts.length || texts.join("").trim().length < 1) throw new Error("blank widget, texts=" + JSON.stringify(texts));
      // Accessory (Lock Screen) families get the system translucent
      // background for contrast on light wallpapers; Home Screen does not.
      const expectAccessoryBg = false; // reverted v1.0.5: translucent background looked bad
      if (!widgets.length || widgets.some(w => w.addAccessoryWidgetBackground !== expectAccessoryBg)) {
        throw new Error("addAccessoryWidgetBackground=" + widgets.map(w => w.addAccessoryWidgetBackground) + ", expected " + expectAccessoryBg);
      }
    } catch (e) {
      failures++;
      console.error("FAIL", file, family, e.message);
    }
  }
  console.log("ok", file);
}

// --- Gita Lock Screen rectangular: English only, all bold, never cut off ---
const versesData = JSON.parse(readFileSync(join(root, "data", "verses.json"), "utf8"));
const englishSet = new Set(versesData.map(v => v.english.replace(/\s+/g, " ").trim()));
const shortSet = new Set(versesData.map(v => (v.short || "").trim()));
// Every verse: short plain-English meaning, complete, <=95 chars.
{
  const shorts = versesData.map(v => (v.short || "").trim());
  if (shorts.some(s => !s || s.length > 95)) throw new Error("short missing/too long");
  if (new Set(shorts).size < shorts.length * 0.95) throw new Error("excessive duplicate shorts");
  const expectCounts=[47,72,43,42,29,47,30,28,34,42,55,20,34,27,20,24,28,78];
  const counts=expectCounts.map((_,i)=>versesData.filter(v=>v.chapter===i+1).length);
  if (JSON.stringify(counts)!==JSON.stringify(expectCounts)) throw new Error("chapter counts "+counts);
  if (versesData.length!==700) throw new Error("verse count "+versesData.length);
  for (const v of versesData) {
    if (!v.hindi || !/[\u0900-\u097F]/.test(v.hindi)) throw new Error("hindi missing/not Devanagari: "+v.ref);
    if (!v.gujarati || !/[\u0A80-\u0AFF]/.test(v.gujarati)) throw new Error("gujarati missing/not Gujarati script: "+v.ref);
  }
  console.log("ok hindi+gujarati: 700/700");
  for (const [field, re] of [["short_hi", /[\u0900-\u097F]/], ["short_gu", /[\u0A80-\u0AFF]/]]) {
    const vals = versesData.map(v => (v[field] || "").trim());
    if (vals.some(x => !x || x.length > 95 || !re.test(x))) throw new Error(field + " missing/too long/wrong script");
    if (new Set(vals).size < vals.length * 0.95) throw new Error("excessive duplicate " + field);
    console.log("ok " + field + ":", vals.length, "max", Math.max(...vals.map(x => x.length)), "unique", new Set(vals).size);
  }
  console.log("ok shorts:", shorts.length, "max", Math.max(...shorts.map(s => s.length)), "unique", new Set(shorts).size);
}
function lockFontSize(len) { return len <= 70 ? 13.5 : len <= 95 ? 12.5 : 11; }
for (const name of ["GitaVerseOfTheDay", "GitaHourlyVerse", "GitaSequential"]) {
  runs++;
  const code = readFileSync(join(root, "widgets", name + ".js"), "utf8");
  const { sandbox, textObjs, widgets } = makeSandbox("accessoryRectangular", paramsByWidget[name] || "");
  try {
    await vm.runInContext(code, vm.createContext(sandbox), { filename: name + ".js" });
    await new Promise(r => setTimeout(r, 10));
    if (textObjs.length !== 1) throw new Error("expected verse only (no title), got " + textObjs.length + " texts: " + textObjs.map(o => o.text).join(" | "));
    if (/Gita|\b\d+\.\d+\b/.test(textObjs[0].text) && !englishSet.has(textObjs[0].text)) throw new Error("title/reference leaked: " + textObjs[0].text);
    for (const o of textObjs) if (!o.font || !o.font.bold) throw new Error("non-bold Lock Screen text: " + o.text);
    const verseText = textObjs[0].text;
    if (/[ऀ-ॿ]/.test(verseText.replace(/ॐ/g, ""))) throw new Error("Sanskrit leaked into Lock Screen verse");
    if (verseText.includes("…")) throw new Error("ellipsis truncation: " + verseText);
    if (!shortSet.has(verseText)) throw new Error("Lock text is not a short meaning: " + verseText);
    if (verseText.length > 95) throw new Error("Lock verse too long: " + verseText.length);
    if (textObjs[0].font.size !== lockFontSize(verseText.length)) throw new Error("font tier mismatch: " + textObjs[0].font.size + " for len " + verseText.length);
    if (textObjs[0].lineLimit !== 4 || textObjs[0].minimumScaleFactor !== 0.65) throw new Error("lines/scale mismatch");
    if (!textObjs[0].textColor || textObjs[0].textColor.c !== "#111111") throw new Error("Lock verse not dark: " + JSON.stringify(textObjs[0].textColor));
    if (!widgets.length || widgets.some(w => w.addAccessoryWidgetBackground !== false)) throw new Error("Lock accessory background should be off");
    if (widgets.some(w => !/^https:\/\/daily-dharma-widgets\.pages\.dev\/\?v=\d+\.\d+$/.test(w.url || "")))
      throw new Error("Lock tap must open reader verse URL, got: " + widgets.map(w => w.url));
    console.log("ok Lock rectangular:", name, verseText.length + " chars @" + textObjs[0].font.size + "pt bold dark, verse only, accessory background off");
  } catch (e) { failures++; console.error("FAIL Lock rectangular", name, e.message); }
}


// --- lang=hi|gu: Lock short + Home translation (Daily/Hourly) ---
for (const name of ["GitaVerseOfTheDay", "GitaHourlyVerse"]) {
  for (const [lang, field, full, re] of [["hi", "short_hi", "hindi", /[\u0900-\u097F]/], ["gu", "short_gu", "gujarati", /[\u0A80-\u0AFF]/]]) {
    runs++;
    const code = readFileSync(join(root, "widgets", name + ".js"), "utf8");
    const shortSetL = new Set(versesData.map(v => v[field].trim()));
    const fullSetL = new Set(versesData.map(v => v[full].trim()));
    try {
      const lock = makeSandbox("accessoryRectangular", "lang=" + lang);
      await vm.runInContext(code, vm.createContext(lock.sandbox), { filename: name + ".js" });
      await new Promise(r => setTimeout(r, 10));
      if (lock.textObjs.length !== 1) throw new Error("lock texts=" + lock.textObjs.length);
      const t = lock.textObjs[0];
      if (!shortSetL.has(t.text)) throw new Error("lock text not " + field + ": " + t.text);
      if (!re.test(t.text) || t.text.length > 95 || !t.font.bold) throw new Error("lock lang check failed: " + t.text);
      const home = makeSandbox("medium", "lang=" + lang);
      await vm.runInContext(code, vm.createContext(home.sandbox), { filename: name + ".js" });
      await new Promise(r => setTimeout(r, 10));
      if (!home.texts.some(x => fullSetL.has(x.trim()))) throw new Error("home missing " + full + " translation: " + home.texts.join(" | "));
      if (!home.texts.some(x => shortSetL.has(x.trim()))) throw new Error("home missing " + field);
      if (!home.texts.some(x => /[\u0900-\u097F]/.test(x))) throw new Error("home missing Sanskrit");
      console.log("ok lang=" + lang + ":", name, "lock " + t.text.length + " chars, home translation+short");
    } catch (e) { failures++; console.error("FAIL lang", name, lang, e.message); }
  }
}

// --- Verse sharing: run in app (widget tap) -> Share / Copy sheet ---
async function verseShareScenario(name, choice) {
  runs++;
  const code = readFileSync(join(root, "widgets", name + ".js"), "utf8");
  const { sandbox, alerts, shareCalls, pasteboard, widgets } =
    makeSandbox("medium", paramsByWidget[name] || "", { runsInApp: true, alertChoices: [choice, 0] });
  try {
    await vm.runInContext(code, vm.createContext(sandbox), { filename: name + ".js" });
    await new Promise(r => setTimeout(r, 30));
    const alert = alerts[0];
    if (!alert) throw new Error("no share alert presented in app");
    if (!/^ॐ Bhagavad Gita \d+\.\d+$/.test(alert.title)) throw new Error("bad alert title: " + alert.title);
    if (JSON.stringify(alert.actions) !== JSON.stringify(["Share", "Copy"]) || alert.cancelAction !== "Close")
      throw new Error("bad alert actions: " + alert.actions + " / " + alert.cancelAction);
    if (!/[\u0900-\u097F]/.test(alert.message)) throw new Error("alert message missing Sanskrit");
    if (!alert.message.includes("In short: ")) throw new Error("alert message missing short meaning");
    const expectUrl = "https://daily-dharma-widgets.pages.dev/?v=" + alert.title.replace("ॐ Bhagavad Gita ", "");
    if (!widgets.length || widgets.some(w => w.url !== expectUrl))
      throw new Error("widget tap must open reader verse URL " + expectUrl + ", got: " + widgets.map(w => w.url));
    const shared = choice === 0 ? (shareCalls[0] || [])[0] : pasteboard[0];
    if (choice === 0 && shareCalls.length !== 1) throw new Error("ShareSheet.present not called once");
    if (choice === 1 && pasteboard.length !== 1) throw new Error("Pasteboard copy not called once");
    if (!shared || !shared.startsWith(alert.title)) throw new Error("share text missing reference header: " + shared);
    if (!/[\u0900-\u097F]/.test(shared)) throw new Error("share text missing Sanskrit");
    if (!shared.includes("In short: ")) throw new Error("share text missing short meaning");
    if (!shared.includes(expectUrl)) throw new Error("share text missing reader verse link");
    if (!shared.includes("https://github.com/snehdave/daily-dharma-widgets")) throw new Error("share text missing repo link");
    console.log("ok verse share:", name, choice === 0 ? "ShareSheet" : "Copy", alert.title);
  } catch (e) { failures++; console.error("FAIL verse share", name, e.message); }
}
for (const name of ["GitaVerseOfTheDay", "GitaHourlyVerse", "GitaSequential"]) await verseShareScenario(name, 0);
await verseShareScenario("GitaVerseOfTheDay", 1);

// --- Panchang auto-location scenarios ---
const panchangCode = readFileSync(join(root, "widgets", "Panchang.js"), "utf8");
async function panchangScenario(name, opts, expectText, forbidText) {
  runs++;
  const { sandbox, texts, widgets } = makeSandbox("medium", opts.param || "", opts);
  try {
    const ctx = vm.createContext(sandbox);
    await vm.runInContext(panchangCode, ctx, { filename: "Panchang.js" });
    await new Promise(r => setTimeout(r, 30));
    const joined = texts.join(" | ");
    if (!joined.includes(expectText)) throw new Error("expected '" + expectText + "' in: " + joined);
    if (forbidText && joined.includes(forbidText)) throw new Error("forbidden '" + forbidText + "' in: " + joined);
    if (opts.assertStore) opts.assertStore(opts.store);
    if (!widgets.length || widgets.some(w => w.url !== "https://daily-dharma-widgets.pages.dev/panchang"))
      throw new Error("tap must open clean panchang page (no .html redirect): " + widgets.map(w => w.url));
    console.log("ok Panchang scenario:", name);
  } catch (e) { failures++; console.error("FAIL Panchang scenario", name, e.message); }
}
const denied = { setAccuracyToKilometer() {}, setAccuracyToHundredMeters() {}, current: async () => { throw new Error("denied"); }, reverseGeocode: async () => [] };
const mustNotCall = { setAccuracyToKilometer() {}, setAccuracyToHundredMeters() {}, current: async () => { throw new Error("GPS must not be called"); }, reverseGeocode: async () => [] };
await panchangScenario("auto granted -> Phoenix GPS + cached v2", {
  store: {},
  assertStore: st => { const c = JSON.parse(st["gw-location-cache-v2"] || "{}"); if (c.place !== "Phoenix, AZ" || !c.ts) throw new Error("cache not written: " + JSON.stringify(c)); },
}, "Phoenix, AZ · GPS");
await panchangScenario("denied, no cache -> labelled Gilbert fallback + hint", { location: denied, store: {} }, "While Using App or Widgets");
await panchangScenario("denied, stale cache -> last known labelled", {
  location: denied,
  store: { "gw-location-cache-v2": JSON.stringify({ lat: 40.7128, lon: -74.006, place: "New York, NY", ts: Date.now() - 24 * 3600e3 }) },
}, "New York, NY · last known", "fallback");
await panchangScenario("fresh fix wins over cache (travel)", {
  store: { "gw-location-cache-v2": JSON.stringify({ lat: 30.2672, lon: -97.7431, place: "Austin, TX", ts: Date.now() - 3600e3 }) },
}, "Phoenix, AZ · GPS", "Austin");
await panchangScenario("explicit params override auto", {
  location: mustNotCall, store: {},
  param: "lat=19.076;lon=72.8777;tz=5.5;place=Mumbai",
}, "Mumbai · manual");
await panchangScenario("loc=refresh clears cache, denied -> fallback not stale", {
  location: denied, param: "loc=refresh",
  store: { "gw-location-cache-v2": JSON.stringify({ lat: 40.7128, lon: -74.006, place: "New York, NY", ts: Date.now() }) },
}, "fallback", "New York");
await panchangScenario("geocode hangs -> coords shown, widget not hung", {
  location: { setAccuracyToKilometer() {}, current: async () => ({ latitude: 33.3528, longitude: -111.789 }), reverseGeocode: () => new Promise(() => {}) },
  store: {},
}, "33.353, -111.789 · GPS");

await panchangScenario("first attempt timeout, retry succeeds", {
  location: (() => { let n = 0; return { setAccuracyToKilometer() {}, setAccuracyToHundredMeters() {}, setAccuracyToBest() {},
    current: async () => { if (++n < 3) throw new Error("location timeout"); return { latitude: 33.4484, longitude: -112.074 }; },
    reverseGeocode: async () => [{ locality: "Phoenix", administrativeArea: "AZ" }] }; })(),
  store: {},
}, "Phoenix, AZ · GPS");
await panchangScenario("fresh cache reused, GPS not called", {
  location: mustNotCall,
  store: { "gw-location-cache-v2": JSON.stringify({ lat: 33.3528, lon: -111.789, place: "Gilbert, AZ", ts: Date.now() - 10 * 60000 }) },
}, "Gilbert, AZ · last known");
await panchangScenario("low battery reuses 6h cache, GPS not called", {
  location: mustNotCall, battery: 0.14,
  store: { "gw-location-cache-v2": JSON.stringify({ lat: 33.3528, lon: -111.789, place: "Gilbert, AZ", ts: Date.now() - 6 * 3600e3 }) },
}, "Gilbert, AZ · last known");
await panchangScenario("timeout no cache -> prime-in-app hint", {
  location: { setAccuracyToKilometer() {}, setAccuracyToHundredMeters() {}, setAccuracyToBest() {},
    current: async () => { throw new Error("location timeout"); }, reverseGeocode: async () => [] },
  store: {},
}, "open Panchang once inside Scriptable");
await panchangScenario("full panchang fields on medium", { store: {} }, "Abhijit Muhurta");
{
  runs++;
  const { sandbox, texts } = makeSandbox("large", "", { store: {} });
  try {
    await vm.runInContext(panchangCode, vm.createContext(sandbox), { filename: "Panchang.js" });
    await new Promise(r => setTimeout(r, 30));
    const joined = texts.join(" | ");
    for (const need of ["Vara","Tithi","Nakshatra","Yoga","Karana","Masa","Samvat","Brahma Muhurta","Yamaganda","Gulika Kalam","Moonrise","Avoid:"])
      if (!joined.includes(need)) throw new Error("large missing " + need + ": " + joined);
    console.log("ok Panchang large full Drik fields");
  } catch (e) { failures++; console.error("FAIL Panchang large", e.message); }
}
// --- Ekadashi widget: local-sunrise date, not India date ---
{
  runs++;
  const code = readFileSync(join(root, "widgets", "Ekadashi.js"), "utf8");
  const { sandbox, texts, widgets } = makeSandbox("medium", "", { store: {} });
  try {
    await vm.runInContext(code, vm.createContext(sandbox), { filename: "Ekadashi.js" });
    await new Promise(r => setTimeout(r, 30));
    const joined = texts.join(" | ");
    if (!joined.includes("local sunrise")) throw new Error("missing local sunrise label: " + joined);
    if (!joined.includes("Parana ")) throw new Error("missing parana day: " + joined);
    if (joined.includes("India dates, AZ may differ")) throw new Error("stale India-date disclaimer: " + joined);
    if (!widgets.length || widgets.some(w => w.url !== "https://daily-dharma-widgets.pages.dev/ekadashi"))
      throw new Error("tap must open ekadashi page: " + widgets.map(w => w.url));
    console.log("ok Ekadashi widget local date:", joined);
  } catch (e) { failures++; console.error("FAIL Ekadashi widget", e.message); }
}
// --- LocationTest diagnostic: runs standalone, Timer path, no setTimeout ---
{
  runs++;
  const code = readFileSync(join(root, "tools", "LocationTest.js"), "utf8");
  new vm.Script(code, { filename: "LocationTest.js" });
  const env = makeSandbox("medium", "", { runsInApp: true, store: {} });
  delete env.sandbox.setTimeout; // simulate Scriptable: no standard setTimeout
  try {
    await vm.runInContext(code, vm.createContext(env.sandbox), { filename: "LocationTest.js" });
    await new Promise(r => setTimeout(r, 1500)); // Timer self-test is 1000ms
    const msg = env.alerts[0] && env.alerts[0].message;
    if (!msg || !msg.includes("typeof Timer=function") || !msg.includes("setTimeout is undefined"))
      throw new Error("diagnostic env lines missing: " + msg);
    if (!msg.includes("kilometre: OK") || !msg.includes("geocode: OK") || !msg.includes("widget cache primed"))
      throw new Error("diagnostic attempts missing: " + msg);
    if (!env.pasteboard.length || !env.pasteboard[0].includes("LocationTest"))
      throw new Error("diagnostic report not copied to clipboard");
    if (!env.timers.length) throw new Error("native Timer.schedule never used");
    console.log("ok LocationTest diagnostic (Timer path, no setTimeout)");
  } catch (e) { failures++; console.error("FAIL LocationTest", e.message); }
}
console.log(runs + " runs, " + failures + " failures");
process.exit(failures ? 1 : 0);
