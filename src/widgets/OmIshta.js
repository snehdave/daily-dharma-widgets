// Om / Ishta Devata image widget.
// Put an image named "ishta.jpg" (or param file=name.jpg) in Scriptable's
// documents folder (iCloud Drive > Scriptable, or On My iPhone > Scriptable).
// Falls back to a large Om glyph so it is never blank.
async function main() {
  const params = gwParams();
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, 1440);
  w.url = GW_REPO;
  let img = null;
  try {
    const fm = FileManager.local();
    const path = fm.joinPath(fm.documentsDirectory(), params.file || "ishta.jpg");
    if (fm.fileExists(path)) img = fm.readImage(path);
  } catch (e) { img = null; }
  if (img && fam !== "accessoryInline") {
    w.backgroundImage = img;
    if (params.label) {
      w.addSpacer();
      gwText(w, params.label, 12, new Color("#ffffff"), { bold: true, center: true, lines: 1 });
    }
    return gwFinish(w);
  }
  if (fam === "accessoryInline") {
    gwText(w, "ॐ " + (params.label || "Om Tat Sat"), 12, pal.text, { lines: 1 });
    return gwFinish(w);
  }
  w.addSpacer();
  gwText(w, "ॐ", fam === "accessoryCircular" ? 30 : 64, pal.accent, { center: true, bold: true });
  if (fam !== "accessoryCircular") {
    gwText(w, params.label || "Om Tat Sat", 13, pal.sub, { center: true, italic: true, lines: 1 });
    w.addSpacer(4);
    gwText(w, "Add ishta.jpg to Scriptable folder for your Ishta image", 9, pal.faint, { center: true, lines: 2 });
  }
  w.addSpacer();
  gwFinish(w);
}
main();
