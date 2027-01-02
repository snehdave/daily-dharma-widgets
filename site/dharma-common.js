/* Shared helpers for Panchang / Ekadashi pages. */
(function () {
  const savedTheme = localStorage.getItem("ddw-theme");
  if (savedTheme) document.documentElement.dataset.theme = savedTheme;
  const themeBtn = document.getElementById("themeBtn");
  if (themeBtn) themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("ddw-theme", next);
  });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

  /* Selected place's timezone (IANA, from city search). null = device
     timezone (GPS / manual / fallback). Every formatter and offset below
     honours it, so a searched city shows its own local times — e.g.
     Mumbai sunrise in IST even when viewed from Arizona. */
  let activeTz = null;
  const deviceTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
  function validTz(tz) {
    if (!tz || typeof tz !== "string") return false;
    try { Intl.DateTimeFormat([], { timeZone: tz }); return true; } catch (e) { return false; }
  }
  function setTz(tz) { activeTz = validTz(tz) ? tz : null; }
  const tzOpt = () => activeTz ? { timeZone: activeTz } : {};

  const GILBERT = { lat: 33.3528, lon: -111.7890, place: "Gilbert, AZ (fallback)" };
  function loadLoc() {
    try {
      const raw = localStorage.getItem("ddw-location");
      if (raw) {
        const l = JSON.parse(raw);
        if (isFinite(l.lat) && isFinite(l.lon)) {
          if (!validTz(l.timezone)) delete l.timezone;
          return l;
        }
      }
    } catch (e) {}
    return { ...GILBERT, source: "fallback" };
  }
  function saveLoc(loc) { try { localStorage.setItem("ddw-location", JSON.stringify(loc)); } catch (e) {} }

  // Wire city search + GPS + manual lat/lon controls present on both
  // pages. onChange(loc) is called whenever location changes.
  function wireLocation(onChange) {
    let loc = loadLoc();
    setTz(loc.timezone);
    const label = document.getElementById("locLabel");
    const latIn = document.getElementById("latInput");
    const lonIn = document.getElementById("lonInput");
    const searchIn = document.getElementById("locSearch");
    function show() {
      if (label) label.textContent = "📍 " + (loc.place || "Custom") + " · " +
        loc.lat.toFixed(3) + ", " + loc.lon.toFixed(3) + " · " +
        (loc.timezone || deviceTz());
      if (latIn) latIn.value = loc.lat.toFixed(4);
      if (lonIn) lonIn.value = loc.lon.toFixed(4);
      if (searchIn) searchIn.value = loc.source === "search" ? (loc.place || "") : "";
    }
    function applyLoc(next) {
      loc = next;
      setTz(loc.timezone);
      saveLoc(loc); show(); onChange(loc);
    }
    show();

    /* City search autocomplete — Open-Meteo geocoding (free, no key,
       CORS-open). Debounced, in-flight requests aborted, keyboard
       (↑/↓/Enter/Esc) and touch (tap an option) both work. Selecting a
       place persists lat/lon/timezone/place and recomputes the page. */
    const resultsBox = document.getElementById("locResults");
    if (searchIn && resultsBox) {
      let debounce = null, aborter = null, seq = 0, options = [], activeIdx = -1;
      const placeLabel = r => [r.name, r.admin1, r.country]
        .filter((v, i, a) => v && a.indexOf(v) === i).join(", ");
      function close() {
        resultsBox.hidden = true;
        searchIn.setAttribute("aria-expanded", "false");
        searchIn.removeAttribute("aria-activedescendant");
        activeIdx = -1;
      }
      function open() {
        resultsBox.hidden = false;
        searchIn.setAttribute("aria-expanded", "true");
      }
      function message(text) {
        options = []; activeIdx = -1;
        resultsBox.textContent = "";
        const div = document.createElement("div");
        div.className = "loc-msg";
        div.textContent = text;
        resultsBox.appendChild(div);
        open();
      }
      function setActive(i) {
        activeIdx = i;
        [...resultsBox.children].forEach((el, j) => {
          el.classList.toggle("active", j === i);
          el.setAttribute("aria-selected", j === i ? "true" : "false");
        });
        if (i >= 0) {
          searchIn.setAttribute("aria-activedescendant", "loc-opt-" + i);
          resultsBox.children[i].scrollIntoView({ block: "nearest" });
        } else searchIn.removeAttribute("aria-activedescendant");
      }
      function select(r) {
        close();
        applyLoc({
          lat: r.latitude, lon: r.longitude, place: placeLabel(r),
          timezone: r.timezone, source: "search",
        });
      }
      function renderOptions(results) {
        options = results; activeIdx = -1;
        resultsBox.textContent = "";
        results.forEach((r, i) => {
          const div = document.createElement("div");
          div.className = "loc-opt";
          div.id = "loc-opt-" + i;
          div.setAttribute("role", "option");
          div.setAttribute("aria-selected", "false");
          const name = document.createElement("span");
          name.className = "loc-opt-name";
          name.textContent = placeLabel(r);
          const meta = document.createElement("span");
          meta.className = "loc-opt-meta";
          meta.textContent = r.latitude.toFixed(3) + ", " + r.longitude.toFixed(3) +
            (r.timezone ? " · " + r.timezone : "");
          div.append(name, meta);
          // pointerdown (not click) so selection lands before input blur.
          div.addEventListener("pointerdown", e => { e.preventDefault(); select(r); });
          div.addEventListener("pointerenter", () => setActive(i));
          resultsBox.appendChild(div);
        });
        open();
      }
      async function doSearch(q) {
        const mySeq = ++seq;
        if (aborter) aborter.abort();
        aborter = typeof AbortController !== "undefined" ? new AbortController() : null;
        message("Searching…");
        try {
          const res = await fetch(
            "https://geocoding-api.open-meteo.com/v1/search?name=" +
            encodeURIComponent(q) + "&count=8&language=en&format=json",
            aborter ? { signal: aborter.signal } : undefined);
          if (!res.ok) throw new Error("geocoding " + res.status);
          const data = await res.json();
          if (mySeq !== seq) return; // a newer search superseded this one
          const results = (data.results || [])
            .filter(r => isFinite(r.latitude) && isFinite(r.longitude));
          if (!results.length) message("No places found for “" + q + "” — try another spelling.");
          else renderOptions(results);
        } catch (e) {
          if (e && e.name === "AbortError") return;
          if (mySeq !== seq) return;
          message("Place search unavailable — check your connection, or use GPS / enter lat/lon below.");
        }
      }
      searchIn.addEventListener("input", () => {
        const q = searchIn.value.trim();
        clearTimeout(debounce);
        if (q.length < 2) { seq++; if (aborter) aborter.abort(); close(); return; }
        debounce = setTimeout(() => doSearch(q), 300);
      });
      searchIn.addEventListener("keydown", e => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          if (!options.length) return;
          e.preventDefault();
          const n = options.length;
          setActive(e.key === "ArrowDown"
            ? (activeIdx + 1) % n
            : (activeIdx - 1 + n) % n);
        } else if (e.key === "Enter") {
          if (activeIdx >= 0 && options[activeIdx]) {
            e.preventDefault();
            select(options[activeIdx]);
          }
        } else if (e.key === "Escape") {
          close();
        }
      });
      searchIn.addEventListener("focus", () => {
        if (resultsBox.children.length && searchIn.value.trim().length >= 2) open();
      });
      searchIn.addEventListener("blur", () => setTimeout(close, 150));
    }

    const gpsBtn = document.getElementById("gpsBtn");
    if (gpsBtn) gpsBtn.addEventListener("click", () => {
      gpsBtn.textContent = "Locating…";
      navigator.geolocation.getCurrentPosition(
        pos => {
          gpsBtn.textContent = "📍 Use my location";
          // GPS place is where the device is: device timezone applies.
          applyLoc({ lat: pos.coords.latitude, lon: pos.coords.longitude,
                     place: "GPS location", source: "gps" });
        },
        () => { gpsBtn.textContent = "📍 Location denied — enter manually"; },
        { timeout: 15000, maximumAge: 3600000 });
    });
    const manualBtn = document.getElementById("manualBtn");
    if (manualBtn) manualBtn.addEventListener("click", () => {
      const lat = parseFloat(latIn.value), lon = parseFloat(lonIn.value);
      if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
      // Bare coordinates carry no timezone: device timezone applies.
      applyLoc({ lat, lon, place: "Manual location", source: "manual" });
    });
    return { get: () => loc };
  }

  const fmtTime = d => d ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", ...tzOpt() }) : "—";
  const fmtDay = d => d ? d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: "numeric", ...tzOpt() }) : "—";
  const fmtMonth = d => d ? d.toLocaleDateString([], { month: "long", year: "numeric", ...tzOpt() }) : "—";
  // UTC offset (hours) of the active timezone at an instant, DST-aware.
  function tzOffsetFor(date) {
    if (!activeTz) return -date.getTimezoneOffset() / 60;
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: activeTz, hourCycle: "h23", year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(date);
    const p = {};
    for (const x of parts) p[x.type] = +x.value;
    const wallAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    return (wallAsUtc - Math.floor(date.getTime() / 1000) * 1000) / 3600000;
  }
  // Instant at noon of a yyyy-mm-dd date in the active timezone.
  function noonOf(ymd) {
    const [y, m, d] = ymd.split("-").map(Number);
    if (!activeTz) return new Date(y, m - 1, d, 12);
    const utcNoon = Date.UTC(y, m - 1, d, 12);
    return new Date(utcNoon - tzOffsetFor(new Date(utcNoon)) * 3600000);
  }
  function ymdOf(date) {
    if (!activeTz) {
      return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") +
        "-" + String(date.getDate()).padStart(2, "0");
    }
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: activeTz, year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(date);
    const p = {};
    for (const x of parts) p[x.type] = x.value;
    return p.year + "-" + p.month + "-" + p.day;
  }
  function toast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    setTimeout(() => { t.hidden = true; }, 2600);
  }
  async function shareText(title, text) {
    if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (e) {} }
    try { await navigator.clipboard.writeText(text); toast("Copied to clipboard"); }
    catch (e) { toast("Copy failed"); }
  }
  window.DDW = { wireLocation, fmtTime, fmtDay, fmtMonth, tzOffsetFor, noonOf, ymdOf, toast, shareText };
})();
