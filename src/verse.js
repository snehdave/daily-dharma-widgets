// ---- verse rendering (inlined into verse widgets) ----
// Lock Screen rectangular slot is only ~half the screen width (screenshot-
// verified): 3-4 short lines. Every verse carries an original plain-English
// `short` meaning (<=95 chars, complete standalone sentence) shown there for
// Daily/Hourly/Sequential alike — no clause truncation. Home Screen keeps
// Sanskrit + full Besant English.
const GW_LOCK_MAX_ENGLISH = 95;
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
// Lock Screen text: the verse's short plain-English meaning. Fallback for
// any future verse lacking `short`: complete sentence(s)/clause(s) within
// the cap, or "" if even the first complete clause exceeds it.
function gwLockText(verse) {
  if (verse.short) return String(verse.short).replace(/\s+/g, " ").trim();
  const t = String(verse.english).replace(/\s+/g, " ").trim();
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
function gwVerseShareText(verse) {
  const lines = ["ॐ Bhagavad Gita " + verse.ref, ""];
  if (verse.sanskrit) lines.push(verse.sanskrit);
  if (verse.transliteration) lines.push(verse.transliteration);
  if (verse.sanskrit || verse.transliteration) lines.push("");
  if (verse.english) lines.push(verse.english);
  if (verse.short) lines.push("", "In short: " + verse.short);
  lines.push("", "Read / share this verse: " + GW_SITE + "/?v=" + verse.ref);
  lines.push("Shared from Daily Dharma Widgets (free): " + GW_REPO);
  return lines.join("\n");
}
async function gwPresentVerseShare(verse) {
  if (typeof Alert === "undefined") return false;
  const text = gwVerseShareText(verse);
  const alert = new Alert();
  alert.title = "ॐ Bhagavad Gita " + verse.ref;
  alert.message = [verse.sanskrit, verse.transliteration, verse.english,
    verse.short ? "In short: " + verse.short : ""].filter(Boolean).join("\n\n");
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
  if (inApp && await gwPresentVerseShare(verse)) { Script.complete(); return; }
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
  const showSanskrit = params.sanskrit !== "0";
  const showTranslit = params.translit === "1";
  if (fam === "accessoryInline") {
    gwText(w, "ॐ Gita " + verse.ref + " · " + gwExcerpt(verse.short || verse.english, 42), 13, pal.text, { bold: true, lines: 1, scale: 0.85, opacity: 1 });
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
    const english = gwLockText(verse) || String(verse.english).replace(/\s+/g, " ").trim();
    gwText(w, english, gwLockFontSize(english.length), new Color("#111111"), { bold: true, lines: 4, scale: 0.65, opacity: 1 });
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
  gwText(w, verse.english, big ? 16 : 13, pal.text, { lines: big ? 6 : 4 });
  w.addSpacer();
  if (opts.footer) gwText(w, opts.footer, 10, pal.faint, { lines: 1 });
  return w;
}
// ---- end verse rendering ----
