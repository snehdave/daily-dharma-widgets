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
  class Color { constructor(c) { this.c = c; } }
  class LinearGradient {}
  class Stack {
    layoutHorizontally() {} layoutVertically() {}
    addText(t) { texts.push(String(t)); return { set font(v) {}, set textColor(v) {}, set minimumScaleFactor(v) {}, set lineLimit(v) {}, centerAlignText() {}, rightAlignText() {} }; }
    addStack() { return new Stack(); }
    addSpacer() {}
    addImage() { return {}; }
  }
  class ListWidget extends Stack {
    setPadding() {}
    presentMedium() {}
  }
  const store = opts.store || {};
  const location = opts.location !== undefined ? opts.location : {
    setAccuracyToHundredMeters() {},
    current: async () => ({ latitude: 33.4484, longitude: -112.0740, altitude: 331, horizontalAccuracy: 65 }),
    reverseGeocode: async () => [{ locality: "Phoenix", administrativeArea: "AZ" }],
  };
  return {
    texts,
    sandbox: {
      console, Date, Math, JSON, Array, String, Number, parseInt, parseFloat, isNaN, Promise, setTimeout, clearTimeout,
      Location: location,
      args: { widgetParameter: param || "" },
      config: { widgetFamily: family, runsInWidget: true, runsInApp: false },
      Device: { isUsingDarkAppearance: () => true },
      Color, LinearGradient, ListWidget,
      Font: { systemFont: s => s, boldSystemFont: s => s, italicSystemFont: s => s },
      Script: { setWidget() {}, complete() {} },
      Keychain: { contains: k => k in store, get: k => store[k], set: (k, v) => { store[k] = v; } },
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
    const { sandbox, texts } = makeSandbox(family, paramsByWidget[file.replace(".js", "")]);
    try {
      const ctx = vm.createContext(sandbox);
      await vm.runInContext(code, ctx, { filename: file });
      await new Promise(r => setTimeout(r, 10));
      if (!texts.length || texts.join("").trim().length < 1) throw new Error("blank widget, texts=" + JSON.stringify(texts));
    } catch (e) {
      failures++;
      console.error("FAIL", file, family, e.message);
    }
  }
  console.log("ok", file);
}

// --- Panchang auto-location scenarios ---
const panchangCode = readFileSync(join(root, "widgets", "Panchang.js"), "utf8");
async function panchangScenario(name, opts, expectText, forbidText) {
  runs++;
  const { sandbox, texts } = makeSandbox("medium", opts.param || "", opts);
  try {
    const ctx = vm.createContext(sandbox);
    await vm.runInContext(panchangCode, ctx, { filename: "Panchang.js" });
    await new Promise(r => setTimeout(r, 30));
    const joined = texts.join(" | ");
    if (!joined.includes(expectText)) throw new Error("expected '" + expectText + "' in: " + joined);
    if (forbidText && joined.includes(forbidText)) throw new Error("forbidden '" + forbidText + "' in: " + joined);
    if (opts.assertStore) opts.assertStore(opts.store);
    console.log("ok Panchang scenario:", name);
  } catch (e) { failures++; console.error("FAIL Panchang scenario", name, e.message); }
}
const denied = { setAccuracyToHundredMeters() {}, current: async () => { throw new Error("denied"); }, reverseGeocode: async () => [] };
const mustNotCall = { setAccuracyToHundredMeters() {}, current: async () => { throw new Error("GPS must not be called"); }, reverseGeocode: async () => [] };
await panchangScenario("auto granted -> Phoenix + cached", {
  store: {},
  assertStore: st => { const c = JSON.parse(st["gw-location-cache-v1"] || "{}"); if (c.place !== "Phoenix, AZ" || !c.ts) throw new Error("cache not written: " + JSON.stringify(c)); },
}, "📍 PHOENIX, AZ");
await panchangScenario("denied, no cache -> Gilbert fallback", { location: denied, store: {} }, "Gilbert, AZ fallback");
await panchangScenario("denied, stale cache -> cached place", {
  location: denied,
  store: { "gw-location-cache-v1": JSON.stringify({ lat: 40.7128, lon: -74.006, place: "New York, NY", ts: Date.now() - 24 * 3600e3 }) },
}, "📍 NEW YORK, NY", "fallback");
await panchangScenario("fresh cache -> no GPS call", {
  location: mustNotCall,
  store: { "gw-location-cache-v1": JSON.stringify({ lat: 30.2672, lon: -97.7431, place: "Austin, TX", ts: Date.now() - 3600e3 }) },
}, "📍 AUSTIN, TX");
await panchangScenario("explicit params override auto", {
  location: mustNotCall, store: {},
  param: "lat=19.076;lon=72.8777;tz=5.5;place=Mumbai",
}, "📍 MUMBAI");
console.log(runs + " runs, " + failures + " failures");
process.exit(failures ? 1 : 0);
