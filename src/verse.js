// ---- verse rendering (inlined into verse widgets) ----
// Lock Screen rectangular slot is only ~half the screen width (screenshot-
// verified): 3-4 short lines. Every verse carries original short plain
// meanings (<=95 chars, complete standalone sentence) in English (`short`),
// Hindi (`short_hi`) and Gujarati (`short_gu`) shown there — no clause
// truncation. Parameter lang=en|hi|gu (default en; Daily/Hourly inline
// Hindi+Gujarati, Sequential falls back to English). Home Screen keeps
// Sanskrit + the full translation in the chosen language.
const GW_LOCK_MAX_ENGLISH = 95;
function gwLang(params) {
  const l = String((params && params.lang) || "en").toLowerCase();
  return (l === "hi" || l === "gu") ? l : "en";
}
function gwTranslation(verse, lang) {
  if (lang === "hi" && verse.hindi) return verse.hindi;
  if (lang === "gu" && verse.gujarati) return verse.gujarati;
  return verse.english;
}
function gwShort(verse, lang) {
  if (lang === "hi" && verse.short_hi) return verse.short_hi;
  if (lang === "gu" && verse.short_gu) return verse.short_gu;
  return verse.short;
}
function gwPickVerses(params) {
  const topic = (params.topic || "all").toLowerCase();
  let pool = VERSES;
  if (topic !== "all") {
    const f = VERSES.filter(v => (v.topics || []).indexOf(topic) >= 0);
    if (f.length) pool = f;
  }
  return pool;
}
// Dynamic fit for the half-width Lock Screen slot: shorter verse, larger type.
function gwLockFontSize(len) {
  if (len <= 70) return 13.5;
  if (len <= GW_LOCK_MAX_ENGLISH) return 12.5;
  return 11; // Sequential full-text fallback only
}
// Lock Screen text: the verse's short plain meaning in the chosen
// language. Fallback for any future verse lacking it: complete
// sentence(s)/clause(s) of the translation within the cap, or "".
function gwLockText(verse, lang) {
  const short = gwShort(verse, lang || "en");
  if (short) return String(short).replace(/\s+/g, " ").trim();
  const t = String(gwTranslation(verse, lang || "en")).replace(/\s+/g, " ").trim();
  if (t.length <= GW_LOCK_MAX_ENGLISH) return t;
  const clauses = t.match(/[^.!?;]+[.!?;]+["'\u201d\u2019)]?|[^.!?;]+$/g) || [t];
  let out = "";
  for (const c of clauses) {
    const next = out ? out + " " + c.trim() : c.trim();
    if (next.length > GW_LOCK_MAX_ENGLISH) break;
    out = next;
  }
  return out;
}
// Complete sentence(s) only, never a mid-word/ellipsis cut. If even the
// first sentence exceeds the cap, return the full text untouched and let
// dynamic sizing + minimumScaleFactor fit it rather than truncating meaning.
function gwCompleteSentences(text, max) {
  const t = String(text).replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const sentences = t.match(/[^.!?]+[.!?]+["'”’)]?|[^.!?]+$/g) || [t];
  let out = "";
  for (const s of sentences) {
    const next = out ? out + " " + s.trim() : s.trim();
    if (next.length > max) break;
    out = next;
  }
  return out || t;
}
// Short excerpt for Lock Screen slots: cut at a clause/word boundary so
// larger type fits without mid-word truncation by iOS.
function gwExcerpt(text, max) {
  const t = String(text).replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  let cut = t.slice(0, max);
  const clause = Math.max(cut.lastIndexOf(";"), cut.lastIndexOf(","), cut.lastIndexOf("—"), cut.lastIndexOf("."));
  if (clause > max * 0.55) cut = cut.slice(0, clause);
  else cut = cut.slice(0, cut.lastIndexOf(" "));
  return cut.replace(/[\s,;:—-]+$/, "") + "…";
}

// Tapping a verse widget (Lock or Home Screen) opens that verse in the
// static reader: GW_SITE + "/?v=<chapter>.<verse>" (see site/). Running
// the script inside Scriptable still presents the Share / Copy sheet.
function gwVerseShareText(verse, lang) {
  const lines = ["ॐ Bhagavad Gita " + verse.ref, ""];
  if (verse.sanskrit) lines.push(verse.sanskrit);
  if (verse.transliteration) lines.push(verse.transliteration);
  if (verse.sanskrit || verse.transliteration) lines.push("");
  const translation = gwTranslation(verse, lang || "en");
  const short = gwShort(verse, lang || "en");
  if (translation) lines.push(translation);
  if (short) lines.push("", "In short: " + short);
  lines.push("", "Read / share this verse: " + GW_SITE + "/?v=" + verse.ref);
  lines.push("Shared from Daily Dharma Widgets (free): " + GW_REPO);
  return lines.join("\n");
}
async function gwPresentVerseShare(verse, lang) {
  if (typeof Alert === "undefined") return false;
  const text = gwVerseShareText(verse, lang);
  const alert = new Alert();
  alert.title = "ॐ Bhagavad Gita " + verse.ref;
  const short = gwShort(verse, lang || "en");
  alert.message = [verse.sanskrit, verse.transliteration, gwTranslation(verse, lang || "en"),
    short ? "In short: " + short : ""].filter(Boolean).join("\n\n");
  alert.addAction("Share");
  alert.addAction("Copy");
  alert.addCancelAction("Close");
  const choice = alert.presentAlert ? await alert.presentAlert() : await alert.present();
  if (choice === 0 && typeof ShareSheet !== "undefined" && ShareSheet.present) {
    await ShareSheet.present([text]);
  } else if (choice === 1 && typeof Pasteboard !== "undefined") {
    if (Pasteboard.copyString) Pasteboard.copyString(text);
    else if (Pasteboard.copy) Pasteboard.copy(text);
    const done = new Alert();
    done.title = "Copied";
    done.message = "Verse " + verse.ref + " copied — paste it anywhere to share.";
    done.addAction("OK");
    if (done.presentAlert) await done.presentAlert(); else await done.present();
  }
  return true;
}
async function gwFinishVerse(verse, opts) {
  const w = gwRenderVerse(verse, opts);
  const inApp = typeof config !== "undefined" && config.runsInApp && !config.runsInWidget;
  if (inApp && await gwPresentVerseShare(verse, gwLang(opts.params || {}))) { Script.complete(); return; }
  gwFinish(w);
}

function gwRenderVerse(verse, opts) {
  const params = opts.params || {};
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, opts.refreshMinutes || 60);
  // Tap (Lock + Home Screen) opens this verse in the web reader,
  // where the user can navigate to any of the 700 verses.
  w.url = GW_SITE + "/?v=" + verse.ref;
  const lang = gwLang(params);
  const showSanskrit = params.sanskrit !== "0";
  const showTranslit = params.translit === "1";
  if (fam === "accessoryInline") {
    gwText(w, "ॐ Gita " + verse.ref + " · " + gwExcerpt(gwShort(verse, lang) || gwTranslation(verse, lang), 42), 13, pal.text, { bold: true, lines: 1, scale: 0.85, opacity: 1 });
    return w;
  }
  if (fam === "accessoryCircular") {
    gwText(w, "ॐ", 22, pal.accent, { center: true, bold: true, scale: 0.9, opacity: 1 });
    gwText(w, verse.ref, 13, pal.text, { center: true, bold: true, scale: 0.9, opacity: 1 });
    return w;
  }
  if (fam === "accessoryRectangular") {
    // Half-width Lock Screen slot, per user: JUST the verse — no title, no
    // reference, no Sanskrit — ALL BOLD, complete, never cut off, no
    // ellipsis. Text is the <=95-char short meaning. Dark text for
    // light wallpapers (iOS accessory tint may override the color; README
    // tells users to set a dark Lock Screen widget tint). minimumScaleFactor
    // 0.65 lets iOS shrink-to-fit within 4 lines instead of truncating.
    const lockText = gwLockText(verse, lang) || String(gwTranslation(verse, lang)).replace(/\s+/g, " ").trim();
    gwText(w, lockText, gwLockFontSize(lockText.length), new Color("#111111"), { bold: true, lines: 4, scale: 0.65, opacity: 1 });
    return w;
  }
  const big = fam === "large";
  const head = w.addStack(); head.layoutHorizontally();
  gwText(head, "ॐ  BHAGAVAD GITA", 11, pal.accent, { bold: true });
  head.addSpacer();
  gwText(head, verse.ref, 11, pal.sub, { bold: true });
  w.addSpacer(big ? 10 : 6);
  if (showSanskrit && (big || fam === "medium")) {
    gwText(w, verse.sanskrit, big ? 17 : 14, pal.text, { lines: big ? 4 : 3 });
    w.addSpacer(6);
  }
  if (showTranslit && big) {
    gwText(w, verse.transliteration, 12, pal.faint, { italic: true, lines: 3 });
    w.addSpacer(6);
  }
  gwText(w, gwTranslation(verse, lang), big ? 16 : 13, pal.text, { lines: big ? 6 : 4 });
  const short = gwShort(verse, lang);
  if (short && (big || fam === "medium")) {
    w.addSpacer(6);
    gwText(w, short, big ? 13 : 11, pal.sub, { italic: lang === "en", lines: 3 });
  }
  w.addSpacer();
  if (opts.footer) gwText(w, opts.footer, 10, pal.faint, { lines: 1 });
  return w;
}
// ---- end verse rendering ----
