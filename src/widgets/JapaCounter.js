// Japa counter: tap widget (opens Scriptable) or run script to count.
// Parameter: mantra=Om Namah Shivaya ; add=1 (default) ; reset=1
function japaLoad() {
  try {
    if (Keychain.contains("gita-japa")) return JSON.parse(Keychain.get("gita-japa"));
  } catch (e) {}
  return { count: 0, malas: 0, streak: 0, lastDay: "" };
}
function japaSave(s) { try { Keychain.set("gita-japa", JSON.stringify(s)); } catch (e) {} }
async function main() {
  const params = gwParams();
  const state = japaLoad();
  const today = new Date().toDateString();
  const inWidget = typeof config !== "undefined" && config.runsInWidget;
  if (params.reset === "1" && !inWidget) {
    state.count = 0; state.malas = 0;
  } else if (!inWidget) {
    // Running in app = one tap of the mala. Widget render never increments.
    const add = parseInt(params.add || "1", 10) || 1;
    if (state.lastDay !== today) {
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      state.streak = state.lastDay === yesterday ? state.streak + 1 : 1;
      state.lastDay = today;
    }
    state.count += add;
    while (state.count >= 108) { state.count -= 108; state.malas += 1; }
    japaSave(state);
  }
  const mantra = params.mantra || "Om Namah Shivaya";
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, 240);
  if (fam === "accessoryInline") {
    gwText(w, "📿 " + state.count + "/108 · " + state.malas + " malas", 12, pal.text, { lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryCircular") {
    gwText(w, String(state.count), 22, pal.accent, { center: true, bold: true });
    gwText(w, "/108", 10, pal.sub, { center: true });
    return gwFinish(w);
  }
  if (fam === "accessoryRectangular") {
    gwText(w, "📿 " + mantra, 12, pal.text, { bold: true, lines: 1 });
    gwText(w, state.count + "/108 · " + state.malas + " malas · 🔥" + state.streak + "d", 11, pal.sub, { lines: 1 });
    return gwFinish(w);
  }
  gwText(w, "📿  JAPA", 11, pal.accent, { bold: true });
  w.addSpacer(4);
  gwText(w, mantra, 14, pal.sub, { italic: true, lines: 1 });
  gwText(w, state.count + " / 108", fam === "small" ? 26 : 32, pal.text, { bold: true });
  // progress dots bar (text based, no image needed)
  const filled = Math.round((state.count / 108) * 18);
  gwText(w, "●".repeat(filled) + "○".repeat(18 - filled), 10, pal.accent, { lines: 1 });
  gwText(w, state.malas + " malas today · streak " + state.streak + " day(s)", 12, pal.sub, { lines: 1 });
  w.addSpacer();
  gwText(w, "Tap widget, then run script to count +1", 9, pal.faint, { lines: 2 });
  gwFinish(w);
}
main();
