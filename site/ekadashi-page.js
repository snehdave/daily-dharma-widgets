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

  // Local observance: the India list only identifies which Ekadashi;
  // the date is the civil day whose local sunrise falls inside the
  // Ekadashi tithi at the user's location (Smarta rule, with kshaya /
  // vriddhi handling in panchang-core). e.g. Saphala 2027: India
  // Jan 3, Gilbert AZ Jan 2, parana Jan 3.
  let enrichedFor = null;
  function enrich(loc) {
    const key = loc.lat.toFixed(4) + "," + loc.lon.toFixed(4);
    if (enrichedFor === key) return;
    enrichedFor = key;
    const tzFn = instant => tzOffsetFor(instant);
    for (const e of ekadashis) {
      e.local = localEkadashi(e.date, loc.lat, loc.lon, tzFn);
      e.localDate = e.local.date;
      e.differs = e.localDate !== e.date;
    }
    ekadashis.sort((a, b) => a.localDate < b.localDate ? -1 : 1);
  }
  const indiaNote = e => e.differs ? " · India: " + fmtDay(noonOf(e.date)) : "";
  const kindNote = e => e.local.kind === "kshaya"
    ? "Kshaya Ekadashi here: the tithi touches no local sunrise, so the fast is kept on the day it begins."
    : e.local.kind === "vriddhi"
    ? "Vriddhi Ekadashi here: the tithi prevails at two local sunrises; Smarta observance is the first day."
    : "";

  function detailFor(eka, loc) {
    const local = eka.local;
    const noon = noonOf(local.date);
    const p = panchangDay(noon, loc.lat, loc.lon, tzOffsetFor(noon));
    return { p, local, start: local.tithiStart, end: local.tithiEnd,
             paranaStart: local.parana.start, paranaEnd: local.parana.end,
             localTithi: local.sunriseTithi, sunrise: local.sunrise };
  }

  function render() {
    if (!ekadashis.length) return;
    const loc = locCtl.get();
    enrich(loc);
    const today = ymdOf(new Date());
    const next = ekadashis.find(e => e.localDate >= today) || ekadashis[ekadashis.length - 1];
    if (!selected || !ekadashis.includes(selected)) selected = next;
    const days = Math.round((noonOf(next.localDate) - noonOf(today)) / 86400000);
    const nd = detailFor(next, loc);
    document.getElementById("nextCard").innerHTML = `
      <div class="ref-row"><span class="ref">Next Ekadashi</span>
        <span class="chapter-name">${days === 0 ? "Today — vrat day" : days === 1 ? "Tomorrow" : "in " + days + " days"}</span></div>
      <h2 class="big-tithi">${next.name}</h2>
      <p class="sub-line">${fmtDay(noonOf(next.localDate))}${indiaNote(next)} · ${nd.p.masaPurnimanta} masa · ${nd.local.paksha} paksha · for your location</p>
      <div class="kv"><span>Ekadashi tithi</span><strong class="plain">${nd.start ? fmtDay(nd.start) + " " + T(nd.start) : "—"} → ${nd.end ? fmtDay(nd.end) + " " + T(nd.end) : "—"}</strong></div>
      <div class="kv"><span>Parana (break fast)</span><strong>${fmtDay(nd.paranaStart)} ${T(nd.paranaStart)} – ${T(nd.paranaEnd)}</strong></div>
      <p class="hint">Date computed from the tithi at your local sunrise${next.differs ? " — it differs from India" : ""}.
         Parana: next morning after sunrise and after Hari Vasara (first quarter of Dwadashi),
         before Dwadashi ends (approx.). ${kindNote(next)}</p>`;
    const d = detailFor(selected, loc);
    const base = selected.name.replace(/ Ekadashi$/, "");
    document.getElementById("detailCard").innerHTML = `
      <h2>${selected.name} — ${fmtDay(noonOf(selected.localDate))}</h2>
      ${selected.differs ? `<div class="kv"><span>India date</span><strong class="plain">${fmtDay(noonOf(selected.date))} (your local sunrise observance differs)</strong></div>` : ""}
      <p>${STORY[base] || "Ekadashi vrat dedicated to Vishnu/Krishna."}</p>
      <div class="kv"><span>Dashami → Ekadashi begins</span><strong class="plain">${d.start ? fmtDay(d.start) + " " + T(d.start) : "—"}</strong></div>
      <div class="kv"><span>Ekadashi ends → Dwadashi</span><strong class="plain">${d.end ? fmtDay(d.end) + " " + T(d.end) : "—"}</strong></div>
      <div class="kv"><span>Sunrise tithi (your location)</span><strong class="plain">${d.localTithi.paksha} ${d.localTithi.name} at ${T(d.sunrise)}</strong></div>
      <div class="kv"><span>Parana</span><strong>${fmtDay(d.paranaStart)} ${T(d.paranaStart)} – ${T(d.paranaEnd)}</strong></div>
      <p class="hint">${VRAT}</p>
      ${d.local.vaishnavaDate !== selected.localDate ? `<div class="kv"><span>Vaishnava observance</span><strong class="plain">${fmtDay(noonOf(d.local.vaishnavaDate))}</strong></div>` : ""}
      <p class="hint">${kindNote(selected)} Smarta date above is computed from the tithi at
         your local sunrise. Vaishnava tradition moves the fast a day later when Dashami is
         still running at arunodaya (96 min before sunrise), or for kshaya/vriddhi Ekadashi;
         follow your family tradition.</p>`;
    document.getElementById("ekaList").innerHTML = ekadashis.map(e => {
      const past = e.localDate < today;
      return `<button type="button" class="eka-row${past ? " past" : ""}${e === selected ? " selected" : ""}" data-date="${e.date}">
        <span>${e.name}</span><span>${fmtDay(noonOf(e.localDate))}${e.differs ? " · India " + fmtDay(noonOf(e.date)) : ""}</span></button>`;
    }).join("");
    document.querySelectorAll(".eka-row").forEach(b => b.addEventListener("click", () => {
      selected = ekadashis.find(e => e.date === b.dataset.date);
      render();
      document.getElementById("detailCard").scrollIntoView({ behavior: "smooth" });
    }));
  }

  document.getElementById("icsBtn").addEventListener("click", () => {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    enrich(locCtl.get());
    const events = ekadashis.map(e => {
      const d = e.localDate.replace(/-/g, "");
      const next = ymdOf(new Date(noonOf(e.localDate).getTime() + 86400000)).replace(/-/g, "");
      const parana = e.local.parana;
      return ["BEGIN:VEVENT", "UID:ekadashi-" + e.date + "@daily-dharma-widgets",
        "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + next,
        "SUMMARY:🌙 " + e.name + " vrat",
        "DESCRIPTION:Ekadashi vrat (local sunrise date" +
          (e.differs ? "; India " + e.date : "") + "). Parana " +
          fmtDay(parana.start) + " " + T(parana.start) + " - " + T(parana.end) +
          " — see https://daily-dharma-widgets.pages.dev/ekadashi.html",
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
    enrich(locCtl.get());
    const today = ymdOf(new Date());
    const next = ekadashis.find(e => e.localDate >= today);
    if (next) shareText(next.name,
      `🌙 ${next.name} — ${fmtDay(noonOf(next.localDate))}${indiaNote(next)}\nParana ${fmtDay(next.local.parana.start)} ${T(next.local.parana.start)} – ${T(next.local.parana.end)}\nhttps://daily-dharma-widgets.pages.dev/ekadashi.html`);
  });

  fetch("festivals.json").then(r => r.json()).then(data => {
    ekadashis = data.ekadashis;
    const want = new URLSearchParams(location.search).get("date");
    if (want) {
      enrich(locCtl.get());
      selected = ekadashis.find(e => e.date === want || e.localDate === want) || null;
    }
    render();
  }).catch(() => {
    document.getElementById("nextCard").innerHTML = "<p class='loading'>Could not load Ekadashi data.</p>";
  });
})();
