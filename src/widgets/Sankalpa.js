const SANKALPAS = [
  "Today I act without attachment to results.",
  "I am steady in success and failure alike.",
  "My mind is my friend; I train it gently.",
  "I offer this day's work as seva.",
  "Fear has no place where dharma is clear.",
  "I breathe, I remember, I return to the Self.",
  "Anger dissolves when I pause before speaking.",
  "I do my duty with a calm and cheerful heart.",
  "What is mine will come; what is not, I release.",
  "I see the Divine in every being I meet today.",
  "Discipline is freedom practised daily.",
  "I choose truth, even when it is inconvenient.",
  "My senses serve me; I am not their servant.",
  "Gratitude first, then action.",
  "I forgive quickly and hold nothing heavy.",
  "Small sincere effort never goes to waste.",
  "I am not the body, not the mind — I am awareness.",
  "Patience is my strength today.",
  "I speak words that are true, kind and necessary.",
  "Let my work be worship.",
  "I release comparison; my path is my own.",
  "Equanimity is my armour.",
  "Today I remember: this too shall pass.",
  "I act, and leave the fruit to Ishvara.",
  "Compassion begins at home.",
  "I keep my promises, especially to myself.",
  "Silence before speech, thought before action.",
  "I am content with what is, while working for what can be.",
  "Courage is dharma in motion.",
  "Om Tat Sat — I begin again, now."
];
async function main() {
  const params = gwParams();
  await gwMaybeUpdateCheck(params);
  const text = SANKALPAS[gwDailyIndex(SANKALPAS.length, new Date(), 7)];
  const dark = gwDark(params);
  const fam = gwFamily();
  const { w, pal } = gwWidget(dark, 720);
  w.url = GW_REPO;
  if (fam === "accessoryInline") {
    gwText(w, "ॐ " + text, 12, pal.text, { lines: 1 });
    return gwFinish(w);
  }
  if (fam === "accessoryCircular") {
    gwText(w, "ॐ", 24, pal.accent, { center: true, bold: true });
    gwText(w, "sankalpa", 9, pal.sub, { center: true });
    return gwFinish(w);
  }
  if (fam === "accessoryRectangular") {
    gwText(w, "ॐ Sankalpa", 11, pal.accent, { bold: true, lines: 1 });
    gwText(w, text, 12, pal.text, { lines: 3 });
    return gwFinish(w);
  }
  gwText(w, "ॐ  SANKALPA OF THE DAY", 11, pal.accent, { bold: true, lines: 1 });
  w.addSpacer(8);
  gwText(w, text, fam === "large" ? 20 : 16, pal.text, { lines: 5 });
  w.addSpacer();
  gwText(w, "Repeat it morning, noon and night.", 10, pal.faint, { lines: 1 });
  gwFinish(w);
}
main();
