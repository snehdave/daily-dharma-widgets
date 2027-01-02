// Build standalone Scriptable widgets from src/ + data/.
// Usage: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = p => readFileSync(join(root, p), "utf8");

const shared = read("src/shared.js");
const verseRender = read("src/verse.js");
let panchang = "";
try {
  panchang = read("tools/panchang-core.mjs")
    .replace(/^export\s+/gm, "")
    .replace(/^import[\s\S]*?;\s*$/gm, "");
} catch (e) { console.warn("panchang-core.mjs missing"); }

const verses = JSON.parse(read("data/verses.json"));
const fest = JSON.parse(read("data/festivals.json"));

const WIDGETS = [
  { file: "GitaVerseOfTheDay", name: "Gita Verse of the Day", color: "deep-purple", glyph: "book", data: ["versesFull"], extra: verseRender, desc: "Daily Bhagavad Gita verse. Parameters: lang=en|hi|gu; topic=peace|strength|duty|detachment|fearlessness|all" },
  { file: "GitaHourlyVerse", name: "Gita Hourly Verse", color: "purple", glyph: "clock", data: ["versesFull"], extra: verseRender, desc: "New Gita shloka every hour. Parameters: lang=en|hi|gu; topic=..." },
  { file: "GitaSequential", name: "Gita Sequential", color: "indigo", glyph: "list.number", data: ["verses"], extra: verseRender, desc: "One verse a day in order with progress. Parameter: start=YYYY-MM-DD" },
  { file: "Panchang", name: "Panchang", color: "orange", glyph: "sun.max", data: [], extra: panchang, desc: "Full Drik-style Panchang on-device: vara, tithi/nakshatra/yoga/karana with end times, sunrise/sunset, moonrise/moonset, Rahu/Yamaganda/Gulika, Abhijit/Brahma Muhurta, masa/samvat. Fresh GPS location each run; parameters: lat, lon, tz, place, auto=0, loc=refresh" },
  { file: "FestivalCountdown", name: "Festival Countdown", color: "pink", glyph: "flame", data: ["festivals"], extra: "", desc: "Next Hindu festival countdown (2027-2028, India dates)." },
  { file: "Ekadashi", name: "Ekadashi", color: "teal", glyph: "moon", data: ["ekadashis"], extra: "", desc: "Next Ekadashi date and name." },
  { file: "JapaCounter", name: "Japa Counter", color: "brown", glyph: "circle.grid.cross", data: [], extra: "", desc: "Mala counter 108 with streak. Parameter: mantra=..." },
  { file: "Sankalpa", name: "Sankalpa of the Day", color: "green", glyph: "leaf", data: [], extra: "", desc: "Daily affirmation / sankalpa." },
  { file: "OmIshta", name: "Om Ishta", color: "yellow", glyph: "sun.min", data: [], extra: "", desc: "Om glyph or your ishta.jpg image from Scriptable folder." },
  { file: "BabyAge", name: "Baby Age", color: "blue", glyph: "heart", data: [], extra: "", desc: "Baby age in months/days. Parameters: name=...; dob=YYYY-MM-DD" },
  { file: "Countdown", name: "Countdown", color: "gray", glyph: "hourglass", data: [], extra: "", desc: "Generic countdown. Parameters: event=...; date=YYYY-MM-DD" },
];

mkdirSync(join(root, "widgets"), { recursive: true });
// Static reader (site/) loads its own copy of the verse data.
mkdirSync(join(root, "site"), { recursive: true });
copyFileSync(join(root, "data", "verses.json"), join(root, "site", "verses.json"));
for (const wgt of WIDGETS) {
  const dataCode = wgt.data.map(d => {
    if (d === "verses") {
      // Compact rows [chapter,verse,sanskrit,translit,english,short,topics]
      // keep Sequential practical (~400KB) and fully offline.
      const rows = verses.map(v => [v.chapter, v.verse, v.sanskrit, v.transliteration, v.english, v.short, v.topics]);
      return "const VERSES = " + JSON.stringify(rows) + ".map(r=>({chapter:r[0],verse:r[1],ref:r[0]+'.'+r[1],sanskrit:r[2],transliteration:r[3],english:r[4],short:r[5],topics:r[6]}));";
    }
    if (d === "versesFull") {
      // Daily/Hourly also inline Hindi+Gujarati full translations and
      // short plain meanings for lang=hi|gu (Lock Screen + Home Screen).
      // Compact positional rows, no keys repeated 700x.
      const rows = verses.map(v => [v.chapter, v.verse, v.sanskrit, v.transliteration, v.english, v.short, v.topics, v.hindi, v.gujarati, v.short_hi, v.short_gu]);
      return "const VERSES = " + JSON.stringify(rows) + ".map(r=>({chapter:r[0],verse:r[1],ref:r[0]+'.'+r[1],sanskrit:r[2],transliteration:r[3],english:r[4],short:r[5],topics:r[6],hindi:r[7],gujarati:r[8],short_hi:r[9],short_gu:r[10]}));";
    }
    if (d === "festivals") return "const FESTIVALS = " + JSON.stringify(fest.festivals) + ";";
    if (d === "ekadashis") return "const EKADASHIS = " + JSON.stringify(fest.ekadashis) + ";";
    return "";
  }).join("\n");
  const header = [
    "// Variables used by Scriptable.",
    "// These must be at the very top of the file. Do not edit.",
    "// icon-color: " + wgt.color + "; icon-glyph: " + wgt.glyph + ";",
    "//",
    "// " + wgt.name + " — Gita Widgets (free, offline, no API keys)",
    "// " + wgt.desc,
    "// Install/update: https://scriptdu.de/?name=" + encodeURIComponent(wgt.name) +
      "&source=" + encodeURIComponent("https://raw.githubusercontent.com/snehdave/daily-dharma-widgets/main/widgets/" + wgt.file + ".js") +
      "&docs=" + encodeURIComponent("https://github.com/snehdave/daily-dharma-widgets"),
    "// Source: https://github.com/snehdave/daily-dharma-widgets (MIT)",
    ""
  ].join("\n");
  const body = [header, shared, dataCode, wgt.extra, read("src/widgets/" + wgt.file + ".js")].join("\n");
  writeFileSync(join(root, "widgets", wgt.file + ".js"), body);
  console.log("built widgets/" + wgt.file + ".js", body.length, "bytes");
}
console.log("verses:", verses.length, "festivals:", fest.festivals.length, "ekadashis:", fest.ekadashis.length);
