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

  const GILBERT = { lat: 33.3528, lon: -111.7890, place: "Gilbert, AZ (fallback)" };
  function loadLoc() {
    try {
      const raw = localStorage.getItem("ddw-location");
      if (raw) { const l = JSON.parse(raw); if (isFinite(l.lat) && isFinite(l.lon)) return l; }
    } catch (e) {}
    return { ...GILBERT, source: "fallback" };
  }
  function saveLoc(loc) { try { localStorage.setItem("ddw-location", JSON.stringify(loc)); } catch (e) {} }

  // Wire GPS + manual lat/lon controls present on both pages.
  // onChange(loc) is called whenever location changes.
  function wireLocation(onChange) {
    let loc = loadLoc();
    const label = document.getElementById("locLabel");
    const latIn = document.getElementById("latInput");
    const lonIn = document.getElementById("lonInput");
    function show() {
      if (label) label.textContent = "📍 " + (loc.place || "Custom") + " · " +
        loc.lat.toFixed(3) + ", " + loc.lon.toFixed(3) + " · " +
        Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (latIn) latIn.value = loc.lat.toFixed(4);
      if (lonIn) lonIn.value = loc.lon.toFixed(4);
    }
    show();
    const gpsBtn = document.getElementById("gpsBtn");
    if (gpsBtn) gpsBtn.addEventListener("click", () => {
      gpsBtn.textContent = "Locating…";
      navigator.geolocation.getCurrentPosition(
        pos => {
          loc = { lat: pos.coords.latitude, lon: pos.coords.longitude,
                  place: "GPS location", source: "gps" };
          saveLoc(loc); show(); gpsBtn.textContent = "📍 Use my location"; onChange(loc);
        },
        () => { gpsBtn.textContent = "📍 Location denied — enter manually"; },
        { timeout: 15000, maximumAge: 3600000 });
    });
    const manualBtn = document.getElementById("manualBtn");
    if (manualBtn) manualBtn.addEventListener("click", () => {
      const lat = parseFloat(latIn.value), lon = parseFloat(lonIn.value);
      if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
      loc = { lat, lon, place: "Manual location", source: "manual" };
      saveLoc(loc); show(); onChange(loc);
    });
    return { get: () => loc };
  }

  const fmtTime = d => d ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "—";
  const fmtDay = d => d ? d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "—";
  function tzOffsetFor(date) { return -date.getTimezoneOffset() / 60; }
  // Instant at local noon of a yyyy-mm-dd string (device timezone).
  function noonOf(ymd) { const [y, m, d] = ymd.split("-").map(Number); return new Date(y, m - 1, d, 12); }
  function ymdOf(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") +
      "-" + String(date.getDate()).padStart(2, "0");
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
  window.DDW = { wireLocation, fmtTime, fmtDay, tzOffsetFor, noonOf, ymdOf, toast, shareText };
})();
