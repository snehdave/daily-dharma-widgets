// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: red; icon-glyph: location;
//
// LocationTest — standalone diagnostic for Panchang location timeouts.
// Save this file into the Scriptable folder (iCloud Drive > Scriptable),
// then run it INSIDE the Scriptable app (tap ▶). It takes up to ~1 minute
// if every attempt times out. Results are shown in an alert, logged to
// the console as they happen, and copied to the clipboard so they can be
// pasted into a message. No widget, no shared code, nothing uploaded.

const lines = [];
function log(s) {
  const line = String(s);
  lines.push(line);
  console.log(line);
}
function errText(e) {
  if (!e) return "unknown error";
  return (e.name ? e.name + ": " : "") + (e.message || String(e));
}
// Native Scriptable timer timeout (Scriptable has no standard setTimeout).
function withTimerTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;
    const finish = (fn, v) => {
      if (settled) return;
      settled = true;
      try { if (timer && timer.invalidate) timer.invalidate(); } catch (e) {}
      fn(v);
    };
    try {
      timer = Timer.schedule(ms, false, () => finish(reject, new Error(label + " timeout after " + ms + "ms")));
    } catch (e) { log("Timer.schedule threw: " + errText(e)); }
    Promise.resolve(promise).then(v => finish(resolve, v), e => finish(reject, e));
  });
}

async function main() {
  log("=== LocationTest " + new Date().toISOString() + " ===");
  try { log("runsInApp=" + config.runsInApp + " runsInWidget=" + config.runsInWidget + " family=" + config.widgetFamily); } catch (e) { log("config: " + errText(e)); }
  try {
    const lvl = Device.batteryLevel ? Math.round(Device.batteryLevel() * 100) : "?";
    log("battery=" + lvl + "% charging=" + (Device.isCharging ? Device.isCharging() : "?") +
        " lowPower=" + (Device.isInLowPowerMode ? Device.isInLowPowerMode() : "?"));
  } catch (e) { log("Device: " + errText(e)); }
  log("typeof Timer=" + typeof Timer + " typeof setTimeout=" + typeof setTimeout +
      " typeof Location=" + typeof Location);

  // 1) Does native Timer fire on time? (expect ~1000ms)
  try {
    const t0 = Date.now();
    await new Promise(resolve => { Timer.schedule(1000, false, resolve); });
    log("Timer.schedule(1000) fired after " + (Date.now() - t0) + "ms");
  } catch (e) { log("Timer test FAILED: " + errText(e)); }

  // 2) Smoking-gun check for the old code: if setTimeout exists, does it
  //    honour the delay? Firing in ~0ms (or throwing) means every old
  //    gwWithTimeout race rejected instantly as a bogus "timeout".
  if (typeof setTimeout !== "undefined") {
    try {
      const t0 = Date.now();
      await new Promise(resolve => { setTimeout(resolve, 2000); });
      log("setTimeout(2000) fired after " + (Date.now() - t0) + "ms" +
          (Date.now() - t0 < 500 ? "  <-- BROKEN: fired almost instantly" : ""));
    } catch (e) { log("setTimeout test threw: " + errText(e)); }
  } else {
    log("setTimeout is undefined in Scriptable (old timeout race could not work)");
  }

  // 3) Cached fix from the widgets, if any.
  try {
    if (Keychain.contains("gw-location-cache-v2")) log("widget cache: " + Keychain.get("gw-location-cache-v2"));
    else log("widget cache: empty");
  } catch (e) { log("Keychain: " + errText(e)); }

  // 4) Each accuracy level, raw Location.current() under a 15s Timer
  //    timeout, with elapsed time per attempt.
  const attempts = [
    ["setAccuracyToKilometer", "kilometre"],
    ["setAccuracyToHundredMeters", "hundred-metres"],
    ["setAccuracyToBest", "best"],
  ];
  let fix = null;
  for (const [setter, name] of attempts) {
    const t0 = Date.now();
    try {
      if (Location[setter]) Location[setter]();
      else log(name + ": " + setter + " missing");
      log(name + ": requesting…");
      fix = await withTimerTimeout(Location.current(), 15000, name);
      log(name + ": OK in " + (Date.now() - t0) + "ms lat=" + fix.latitude +
          " lon=" + fix.longitude + " horizAcc=" + fix.horizontalAccuracy +
          " altitude=" + fix.altitude);
      break;
    } catch (e) {
      log(name + ": FAILED in " + (Date.now() - t0) + "ms — " + errText(e));
      fix = null;
    }
  }

  // 5) Reverse geocode the fix, if we got one.
  if (fix) {
    const t0 = Date.now();
    try {
      const marks = await withTimerTimeout(
        Location.reverseGeocode(fix.latitude, fix.longitude), 5000, "geocode");
      log("geocode: OK in " + (Date.now() - t0) + "ms " + JSON.stringify(marks && marks[0]));
      // Prime the widget cache with this fix, like Panchang in-app does.
      try {
        const m = marks && marks[0];
        const place = m ? [m.locality || m.subLocality || m.name, m.administrativeArea].filter(Boolean).join(", ") : null;
        Keychain.set("gw-location-cache-v2", JSON.stringify({
          lat: fix.latitude, lon: fix.longitude,
          place: place || (fix.latitude.toFixed(3) + ", " + fix.longitude.toFixed(3)),
          ts: Date.now(),
        }));
        log("widget cache primed with this fix");
      } catch (e) { log("cache prime failed: " + errText(e)); }
    } catch (e) {
      log("geocode: FAILED in " + (Date.now() - t0) + "ms — " + errText(e));
    }
  } else {
    log("No fix from any accuracy level. Check: Settings > Privacy & Security >" +
        " Location Services ON, Scriptable = While Using the App or Widgets," +
        " Precise Location ON; try near a window / charge above 20%.");
  }

  const report = lines.join("\n");
  try { Pasteboard.copyString(report); } catch (e) {}
  const alert = new Alert();
  alert.title = fix ? "Location OK" : "Location FAILED";
  alert.message = report + "\n\n(Copied to clipboard — paste it to Muse.)";
  alert.addAction("Done");
  await alert.presentAlert();
  Script.complete();
}
main();
