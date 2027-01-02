/* Panchang page: full Drik-style day + Choghadiya + month calendar. */
(function () {
  const { fmtTime: T, fmtDay, tzOffsetFor, noonOf, ymdOf, shareText } = window.DDW;
  const params = new URLSearchParams(location.search);
  let dateYmd = params.get("date") || ymdOf(new Date());
  let calYmd = dateYmd.slice(0, 7); // yyyy-mm shown in calendar
  let summaryText = "";

  const locCtl = window.DDW.wireLocation(() => render());
  const dateInput = document.getElementById("dateInput");
  dateInput.value = dateYmd;
  dateInput.addEventListener("change", () => { if (dateInput.value) setDate(dateInput.value); });
  const shift = days => {
    const d = noonOf(dateYmd); d.setDate(d.getDate() + days); setDate(ymdOf(d));
  };
  document.getElementById("prevDay").addEventListener("click", () => shift(-1));
  document.getElementById("nextDay").addEventListener("click", () => shift(1));
  document.getElementById("todayBtn").addEventListener("click", () => setDate(ymdOf(new Date())));
  document.getElementById("shareBtn").addEventListener("click", () =>
    shareText("Panchang " + dateYmd, summaryText));
  document.getElementById("prevMonth").addEventListener("click", () => shiftMonth(-1));
  document.getElementById("nextMonth").addEventListener("click", () => shiftMonth(1));

  function setDate(ymd) {
    dateYmd = ymd; dateInput.value = ymd; calYmd = ymd.slice(0, 7);
    history.replaceState(null, "", "panchang?date=" + ymd);
    render();
  }
  function shiftMonth(n) {
    const [y, m] = calYmd.split("-").map(Number);
    const d = new Date(y, m - 1 + n, 1);
    calYmd = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    renderCalendar();
  }
  const range = r => T(r.start) + " – " + T(r.end);
  const till = d => d ? " till " + T(d) +
    (ymdOf(d) !== dateYmd ? " (" + fmtDay(d) + ")" : "") : "";
  const row = (label, value, bold) =>
    `<div class="kv"><span>${label}</span><strong class="${bold ? "" : "plain"}">${value}</strong></div>`;

  function chogTable(title, parts) {
    const rows = parts.map(p =>
      `<div class="chog ${p.quality}${p.current ? " current" : ""}" title="${p.meaning}">
         <span class="chog-name">${p.name}${p.current ? " ● now" : ""}</span>
         <span class="chog-time">${T(p.start)} – ${T(p.end)}</span>
         <span class="chog-meaning">${p.meaning}</span>
       </div>`).join("");
    return `<h3>${title}</h3><div class="chog-list">${rows}</div>`;
  }

  function render() {
    const loc = locCtl.get();
    const noon = noonOf(dateYmd);
    const p = panchangDay(noon, loc.lat, loc.lon, tzOffsetFor(noon));
    const dayLen = p.dayDurationMs
      ? Math.floor(p.dayDurationMs / 3600000) + "h " +
        Math.round((p.dayDurationMs % 3600000) / 60000) + "m" : "—";
    document.getElementById("panCard").innerHTML = `
      <div class="ref-row"><span class="ref">${p.vara} · ${p.varaSanskrit}</span>
        <span class="chapter-name">${fmtDay(noon)}</span></div>
      <h2 class="big-tithi">${p.paksha} ${p.tithi.name}</h2>
      <p class="sub-line">${p.masaPurnimanta} masa (Purnimanta) · ${p.masaAmanta} (Amanta) ·
        Vikram Samvat ${p.vikramSamvat} · Shaka ${p.shakaSamvat}</p>
      ${row("Tithi", p.paksha + " " + p.tithi.name + till(p.tithi.endsAt) +
        (p.tithi.next ? ", then " + p.tithi.next.paksha + " " + p.tithi.next.name : ""), true)}
      ${row("Nakshatra", p.nakshatra.name + " Pada " + p.nakshatra.pada + till(p.nakshatra.endsAt) +
        (p.nakshatra.next ? ", then " + p.nakshatra.next.name : ""), true)}
      ${row("Yoga", p.yoga.name + till(p.yoga.endsAt) +
        (p.yoga.next ? ", then " + p.yoga.next.name : ""))}
      ${row("Karana", p.karana.name + (p.karana.bhadra ? " (Bhadra)" : "") + till(p.karana.endsAt) +
        (p.karana.next ? ", then " + p.karana.next.name : ""))}
      ${row("Paksha · Masa", p.paksha + " · " + p.masaPurnimanta + " / " + p.masaAmanta)}
      ${row("Ritu · Ayana", p.ritu + " · " + p.ayana)}
      ${row("Sun Rashi", p.sunRashi)}
      ${row("Moon Rashi", p.moonRashi)}
      <hr class="sep">
      ${row("Sunrise · Sunset", T(p.sunrise) + " · " + T(p.sunset), true)}
      ${row("Day length", dayLen)}
      ${row("Moonrise · Moonset", T(p.moonrise) + " · " + T(p.moonset))}
      ${row("Brahma Muhurta", range(p.brahmaMuhurta))}
      ${row("Abhijit Muhurta", range(p.abhijit))}
      ${row("Rahu Kalam", range(p.rahuKalam))}
      ${row("Yamaganda", range(p.yamaganda))}
      ${row("Gulika Kalam", range(p.gulika))}
      <p class="good-line">✓ Auspicious: ${p.auspicious.join(" · ")}</p>
      <p class="avoid-line">✕ Avoid: ${p.inauspicious.join(" · ")}</p>`;
    document.getElementById("chogDay").innerHTML =
      chogTable("☀️ Day Choghadiya (sunrise → sunset)", p.choghadiya.day);
    document.getElementById("chogNight").innerHTML =
      chogTable("🌙 Night Choghadiya (sunset → next sunrise)", p.choghadiya.night);
    summaryText =
      `ॐ Panchang ${fmtDay(noon)} — ${loc.place || ""}\n` +
      `${p.paksha} ${p.tithi.name}${till(p.tithi.endsAt)} · ${p.nakshatra.name} nakshatra\n` +
      `Sunrise ${T(p.sunrise)} · Sunset ${T(p.sunset)} · Rahu ${range(p.rahuKalam)} · Abhijit ${range(p.abhijit)}\n` +
      `Day Choghadiya: ${p.choghadiya.day.map(c => c.name + " " + T(c.start)).join(", ")}\n` +
      `https://daily-dharma-widgets.pages.dev/panchang?date=${dateYmd}`;
    renderCalendar();
  }

  function renderCalendar() {
    const loc = locCtl.get();
    const [y, m] = calYmd.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    document.getElementById("calTitle").textContent =
      window.DDW.fmtMonth(noonOf(calYmd + "-01"));
    let html = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
      .map(d => `<div class="cal-dow">${d}</div>`).join("");
    for (let i = 0; i < first.getDay(); i++) html += `<div class="cal-cell empty"></div>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const ymd = calYmd + "-" + String(d).padStart(2, "0");
      const noon = noonOf(ymd); // noon in the selected place's timezone
      const sun = sunriseSunset(noon, loc.lat, loc.lon, tzOffsetFor(noon));
      const t = tithi(sun.sunrise || noon);
      const mark = t.name === "Ekadashi" ? "🌙" : t.name === "Purnima" ? "○" :
        t.name === "Amavasya" ? "●" : "";
      html += `<button type="button" class="cal-cell${ymd === dateYmd ? " selected" : ""}" data-date="${ymd}">
        <span class="cal-num">${d} ${mark}</span>
        <span class="cal-tithi">${t.paksha === "Shukla" ? "S" : "K"} ${t.name}</span></button>`;
    }
    const cal = document.getElementById("calendar");
    cal.innerHTML = html;
    cal.querySelectorAll("[data-date]").forEach(b =>
      b.addEventListener("click", () => { setDate(b.dataset.date); window.scrollTo({ top: 0, behavior: "smooth" }); }));
  }

  render();
  // Keep "current" Choghadiya highlight fresh while page stays open.
  setInterval(() => { if (dateYmd === ymdOf(new Date())) render(); }, 60000);
})();
