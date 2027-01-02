/* Ekadashi page: next vrat + parana, 2027–2028 list, detail, .ics. */
(function () {
  const { fmtTime: T, fmtDay, tzOffsetFor, noonOf, ymdOf, shareText } = window.DDW;
  // Original one-line significance summaries (traditional associations).
  const STORY = {
    "Saphala": "Fruitfulness — vrat for success in one's endeavours; associated with King Mahishmata's son Lumpaka's reform.",
    "Pausha Putrada": "For the blessing of children and their wellbeing (Pausha Shukla).",
    "Shattila": "Sesame (tila) Ekadashi — charity of sesame in six forms; freedom from poverty and sin.",
    "Jaya": "Victory over inner demons; liberation from ghostly affliction (pishacha yoni).",
    "Vijaya": "Victory — Rama is said to have observed it before crossing to Lanka.",
    "Amalaki": "Worship of Vishnu at the amla (amalaki) tree; merit equal to many sacrifices.",
    "Papamochani": "Destroyer of sins — release from past wrongdoing.",
    "Kamada": "Fulfiller of desires; release from curses (Gandharva Lalit’s story).",
    "Varuthini": "Protection and good fortune; merit of charity and pilgrimage.",
    "Mohini": "Freedom from delusion (moha); Rama’s grief and Dhrishtabuddhi’s reform.",
    "Apara": "Boundless merit; destroys sins including those of false witness.",
    "Nirjala": "Waterless fast (the strictest) — Bhima’s Ekadashi; merit of all 24 Ekadashis.",
    "Yogini": "Freedom from disease and curses; Kubera’s gardener Hemamali’s story.",
    "Devshayani": "Vishnu sleeps (Chaturmas begins); King Mandhata’s story; no weddings till Devutthana.",
    "Kamika": "Wish-fulfilling; worship with tulsi leaves is especially praised.",
    "Shravana Putrada": "For children’s wellbeing (Shravana Shukla); King Mahijita’s story.",
    "Aja": "Freedom from sins; King Harishchandra regained his kingdom.",
    "Parsva": "Vishnu turns on his side in cosmic sleep; Vamana avatar association.",
    "Indira": "For ancestors’ liberation (Pitru Paksha); King Indrasena’s story.",
    "Papankusha": "Hook that restrains sin; freedom from Yama’s punishments.",
    "Rama": "Rama Ekadashi before Diwali; King Muchukunda and Shobhana’s story.",
    "Devutthana": "Vishnu awakens (Prabodhini); Chaturmas ends, wedding season resumes; Tulsi Vivah.",
    "Utpanna": "Origin of Ekadashi devi, born from Vishnu to defeat demon Mura.",
    "Mokshada": "Liberation (moksha) for oneself and ancestors; Gita Jayanti — Krishna spoke the Gita to Arjuna.",
  };
  const VRAT = "Traditional vrat: avoid grains, rice, beans/lentils and onion-garlic; " +
    "one sattvic meal of fruit, milk, nuts, sabudana/singhara or sama rice if not fasting fully; " +
    "tulsi water, Vishnu/Krishna worship, Gita reading, charity. Nirjala is traditionally without water. " +
    "Follow your family tradition and health needs — fasting is not medical advice.";
  let ekadashis = [];
  let selected = null;
  const locCtl = window.DDW.wireLocation(() => render());

  // Tithi boundary search using core elongation (tithi index at instant).
  function tithiBoundary(from, targetIndex, direction) {
    // Scan in 30-min steps up to 3 days for index change into/out of target.
    let prev = from, prevIdx = tithi(new Date(prev)).index;
    for (let step = 1; step <= 144; step++) {
      const t = from + direction * step * 1800000;
      const idx = tithi(new Date(t)).index;
      const crossed = direction > 0 ? (prevIdx === targetIndex && idx !== targetIndex)
                                    : (prevIdx !== targetIndex && idx === targetIndex);
      if (crossed) {
        let lo = Math.min(prev, t), hi = Math.max(prev, t);
        for (let i = 0; i < 40; i++) {
          const mid = (lo + hi) / 2;
          const inTarget = tithi(new Date(mid)).index === targetIndex;
          if (direction > 0) { if (inTarget) lo = mid; else hi = mid; }
          else { if (inTarget) hi = mid; else lo = mid; }
        }
        return new Date((lo + hi) / 2);
      }
      prev = t; prevIdx = idx;
    }
    return null;
  }

  function detailFor(eka, loc) {
    const noon = noonOf(eka.date);
    const tz = tzOffsetFor(noon);
    const p = panchangDay(noon, loc.lat, loc.lon, tz);
    const target = p.tithi.paksha === "Shukla" ? 11 : 26;
    const anchor = (p.sunrise || noon).getTime();
    const start = tithiBoundary(anchor, target, -1);
    const end = tithiBoundary(anchor, target, 1);
    // Parana: next morning after sunrise, within Dwadashi, ideally before
    // one-quarter of daytime elapses; if Dwadashi ends sooner, before it ends.
    const nextNoon = new Date(noon.getTime() + 86400000);
    const np = panchangDay(nextNoon, loc.lat, loc.lon, tzOffsetFor(nextNoon));
    let paranaEnd = null;
    if (np.sunrise && np.sunset) {
      paranaEnd = new Date(np.sunrise.getTime() + (np.sunset - np.sunrise) / 4);
      const dwadashiEnd = tithiBoundary(np.sunrise.getTime(),
        target === 11 ? 12 : 27, 1);
      if (dwadashiEnd && dwadashiEnd < paranaEnd) paranaEnd = dwadashiEnd;
    }
    return { p, start, end, paranaStart: np.sunrise, paranaEnd,
             localTithi: p.tithi, sunrise: p.sunrise };
  }

  function render() {
    if (!ekadashis.length) return;
    const loc = locCtl.get();
    const today = ymdOf(new Date());
    const next = ekadashis.find(e => e.date >= today) || ekadashis[ekadashis.length - 1];
    if (!selected) selected = next;
    const days = Math.round((noonOf(next.date) - noonOf(today)) / 86400000);
    const nd = detailFor(next, loc);
    document.getElementById("nextCard").innerHTML = `
      <div class="ref-row"><span class="ref">Next Ekadashi</span>
        <span class="chapter-name">${days === 0 ? "Today — vrat day" : days === 1 ? "Tomorrow" : "in " + days + " days"}</span></div>
      <h2 class="big-tithi">${next.name}</h2>
      <p class="sub-line">${fmtDay(noonOf(next.date))} · ${nd.p.masaPurnimanta} masa · ${nd.p.paksha} paksha</p>
      <div class="kv"><span>Ekadashi tithi</span><strong class="plain">${nd.start ? fmtDay(nd.start) + " " + T(nd.start) : "—"} → ${nd.end ? fmtDay(nd.end) + " " + T(nd.end) : "—"}</strong></div>
      <div class="kv"><span>Parana (break fast)</span><strong>${fmtDay(nd.paranaStart)} ${T(nd.paranaStart)} – ${T(nd.paranaEnd)}</strong></div>
      <p class="hint">Parana window computed for your location: after sunrise on Dwadashi,
         within the first quarter of daytime and before Dwadashi ends (approx.).</p>`;
    const d = detailFor(selected, loc);
    const base = selected.name.replace(/ Ekadashi$/, "");
    document.getElementById("detailCard").innerHTML = `
      <h2>${selected.name} — ${fmtDay(noonOf(selected.date))}</h2>
      <p>${STORY[base] || "Ekadashi vrat dedicated to Vishnu/Krishna."}</p>
      <div class="kv"><span>Dashami → Ekadashi begins</span><strong class="plain">${d.start ? fmtDay(d.start) + " " + T(d.start) : "—"}</strong></div>
      <div class="kv"><span>Ekadashi ends → Dwadashi</span><strong class="plain">${d.end ? fmtDay(d.end) + " " + T(d.end) : "—"}</strong></div>
      <div class="kv"><span>Sunrise tithi (your location)</span><strong class="plain">${d.localTithi.paksha} ${d.localTithi.name} at ${T(d.sunrise)}</strong></div>
      <div class="kv"><span>Parana</span><strong>${fmtDay(d.paranaStart)} ${T(d.paranaStart)} – ${T(d.paranaEnd)}</strong></div>
      <p class="hint">${VRAT}</p>
      <p class="hint">Smarta vs Vaishnava: listed date is the India Smarta date. If Ekadashi is
         mixed with Dashami at your sunrise, Vaishnava tradition observes the next day;
         check the sunrise tithi above.</p>`;
    document.getElementById("ekaList").innerHTML = ekadashis.map(e => {
      const past = e.date < today;
      return `<button type="button" class="eka-row${past ? " past" : ""}${e === selected ? " selected" : ""}" data-date="${e.date}">
        <span>${e.name}</span><span>${fmtDay(noonOf(e.date))}</span></button>`;
    }).join("");
    document.querySelectorAll(".eka-row").forEach(b => b.addEventListener("click", () => {
      selected = ekadashis.find(e => e.date === b.dataset.date);
      render();
      document.getElementById("detailCard").scrollIntoView({ behavior: "smooth" });
    }));
  }

  document.getElementById("icsBtn").addEventListener("click", () => {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const events = ekadashis.map(e => {
      const d = e.date.replace(/-/g, "");
      const next = ymdOf(new Date(noonOf(e.date).getTime() + 86400000)).replace(/-/g, "");
      return ["BEGIN:VEVENT", "UID:ekadashi-" + e.date + "@daily-dharma-widgets",
        "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + next,
        "SUMMARY:🌙 " + e.name + " vrat",
        "DESCRIPTION:Ekadashi vrat. Parana next morning after sunrise — see https://daily-dharma-widgets.pages.dev/ekadashi.html",
        "END:VEVENT"].join("\r\n");
    }).join("\r\n");
    const ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Daily Dharma Widgets//Ekadashi//EN\r\n" +
      events + "\r\nEND:VCALENDAR\r\n";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "ekadashi-2027-2028.ics";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  document.getElementById("shareBtn").addEventListener("click", () => {
    const today = ymdOf(new Date());
    const next = ekadashis.find(e => e.date >= today);
    if (next) shareText(next.name,
      `🌙 ${next.name} — ${fmtDay(noonOf(next.date))}\nhttps://daily-dharma-widgets.pages.dev/ekadashi.html`);
  });

  fetch("festivals.json").then(r => r.json()).then(data => {
    ekadashis = data.ekadashis;
    const want = new URLSearchParams(location.search).get("date");
    if (want) selected = ekadashis.find(e => e.date === want) || null;
    render();
  }).catch(() => {
    document.getElementById("nextCard").innerHTML = "<p class='loading'>Could not load Ekadashi data.</p>";
  });
})();
