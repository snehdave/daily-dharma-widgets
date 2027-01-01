// Extend data/verses.json toward all 700 verses.
// 1. Download data/verses.json from https://github.com/anki38/gita-verses-dataset
//    (public-domain fields only: sanskrit, iast, translation_besant_1922)
// 2. Save it as data/verses-full-source.json
// 3. Run: node tools/generate-verses.mjs
// Existing curated verses (with topics) are kept; new verses get topics=[]
// for human review. See data/VERSES-SOURCE.md for licensing.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcPath = join(root, "data/verses-full-source.json");
if (!existsSync(srcPath)) {
  console.error("Missing data/verses-full-source.json — see header of this file.");
  process.exit(1);
}
const full = JSON.parse(readFileSync(srcPath, "utf8"));
const curated = JSON.parse(readFileSync(join(root, "data/verses.json"), "utf8"));
const byRef = new Map(curated.map(v => [v.ref, v]));
for (const r of full) {
  const ref = r.id || (r.chapter + "." + r.verse);
  if (byRef.has(ref)) continue;
  byRef.set(ref, {
    ref, chapter: r.chapter, verse: r.verse,
    sanskrit: Array.isArray(r.sanskrit) ? r.sanskrit.join(" ") : r.sanskrit,
    transliteration: Array.isArray(r.iast) ? r.iast.join(" ") : r.iast,
    english: String(r.translation_besant_1922 || "").replace(/\s+/g, " ").trim(),
    short: "", // TODO: write <=95-char plain-English meaning before shipping
    topics: []
  });
}
const out = [...byRef.values()].sort((a, b) => a.chapter - b.chapter || a.verse - b.verse);
writeFileSync(join(root, "data/verses.json"), JSON.stringify(out, null, 1));
console.log("verses.json now has", out.length, "verses;", out.filter(v => !v.topics.length).length, "need topic review");
