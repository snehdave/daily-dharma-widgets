# ॐ Gita Widgets — free Scriptable widget pack

Bhagavad Gita verses, Panchang, festivals, Ekadashi, japa counter and more
for your iPhone **Lock Screen and Home Screen** — like the Diya app, but
**fully free, offline, no subscription, no account, no API keys**.

Built for the free [Scriptable](https://apps.apple.com/app/scriptable/id1405459188)
app. iOS does not allow web apps/PWAs to place Lock Screen widgets, so
Scriptable is the free route: it renders native widgets from JavaScript.

![Screenshots coming soon — add yours in docs/screenshots/](docs/screenshots/README.md)

## Widgets

| Widget | What it shows | One-click install (ScriptDude) |
|---|---|---|
| Gita Verse of the Day | Daily verse, Sanskrit + English/Hindi/Gujarati (`lang=en\|hi\|gu`), topic filter | [Install](https://scriptdu.de/?name=Gita%20Verse%20of%20the%20Day&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FGitaVerseOfTheDay.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets) |
| Gita Hourly Verse | New shloka every hour, English/Hindi/Gujarati (`lang=en\|hi\|gu`) | [Install](https://scriptdu.de/?name=Gita%20Hourly%20Verse&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FGitaHourlyVerse.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets) |
| Gita Sequential | One verse a day in order + progress | [Install](https://scriptdu.de/?name=Gita%20Sequential&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FGitaSequential.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets) |
| Panchang | Full Drik-style: vara, tithi/nakshatra/yoga/karana + end times, sunrise/sunset, moonrise/moonset, Rahu/Yamaganda/Gulika, Abhijit/Brahma Muhurta, masa/samvat — **fresh GPS location** 📍 (large = full, medium = summary, Lock = concise) | [Install](https://scriptdu.de/?name=Panchang&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FPanchang.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets) |
| Festival Countdown | Next festival + days (2027–2028) | [Install](https://scriptdu.de/?name=Festival%20Countdown&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FFestivalCountdown.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets) |
| Ekadashi | Next Ekadashi for **your location** (tithi at local sunrise 📍, India date shown when it differs) + parana day | [Install](https://scriptdu.de/?name=Ekadashi&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FEkadashi.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets) |
| Japa Counter | Mala 108 counter + streak | [Install](https://scriptdu.de/?name=Japa%20Counter&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FJapaCounter.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets) |
| Sankalpa of the Day | Daily affirmation | [Install](https://scriptdu.de/?name=Sankalpa%20of%20the%20Day&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FSankalpa.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets) |
| Om Ishta | Om glyph or your deity image | [Install](https://scriptdu.de/?name=Om%20Ishta&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FOmIshta.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets) |
| Baby Age | Baby age months/days + milestone | [Install](https://scriptdu.de/?name=Baby%20Age&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FBabyAge.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets) |
| Countdown | Any event countdown | [Install](https://scriptdu.de/?name=Countdown&source=https%3A%2F%2Fraw.githubusercontent.com%2Fsnehdave%2Fdaily-dharma-widgets%2Fmain%2Fwidgets%2FCountdown.js&docs=https%3A%2F%2Fgithub.com%2Fsnehdave%2Fdaily-dharma-widgets) |

All widgets support Lock Screen (circular / rectangular / inline) and Home
Screen (small / medium / large), dark/light aware, and never go blank offline.
On the Lock Screen rectangular slot, Gita widgets show just the verse's
short plain meaning — no title — all bold, complete and never cut
off (every verse has original ≤95-character meanings in English, Hindi
and Gujarati written for the half-width slot). Set the widget parameter
`lang=hi` or `lang=gu` on Gita Verse of the Day / Gita Hourly Verse for
plain Hindi / Gujarati on the Lock Screen (default `lang=en`); combine
with other parameters like `lang=gu;topic=peace`. Sanskrit, the full
translation in the chosen language and its short meaning appear on Home
Screen sizes. The verse text is dark and bold. iOS may still
override widget colors with the Lock Screen tint, so if the verse still
looks pale, long-press the Lock Screen → Customize → tap the clock/widgets →
set the widget tint to a dark color.

**Setup guide:** [docs/SETUP.md](docs/SETUP.md) — 5 minutes, non-technical.

## Read any verse — tap the widget

**Tap a Gita verse widget** (Lock Screen or Home Screen) and that exact
verse opens in the free web reader:
**[daily-dharma-widgets.pages.dev](https://daily-dharma-widgets.pages.dev/?v=2.47)**
(e.g. `?v=2.47` — every verse has its own link, `#2.47` works too).
There you can read Sanskrit, transliteration, English, Hindi and
Gujarati translations and the short meaning, step prev/next through all 700 verses, jump by chapter/verse
picker, search, filter by topic, and **Share / Copy** the verse or its
link. **🔊 Play Sanskrit** plays a self-hosted chant recording of the
verse (`site/audio/sa/<chapter>-<verse>.mp3`, one per verse, all 700;
lazy-loaded on tap, never preloaded — tap again to stop, and playback
stops when you change verse). Same chant on every device; no device
voice pack needed. See [site/audio/LICENSE.md](site/audio/LICENSE.md)
for audio attribution/licence. Dark navy/gold
and light themes, mobile-first, works offline after
the first visit (add it to your Home Screen if you like). No account.

**Panchang & Ekadashi pages:** tap the Panchang widget →
[daily-dharma-widgets.pages.dev/panchang](https://daily-dharma-widgets.pages.dev/panchang)
(full Drik-style day for any date/location, **Choghadiya** day + night
periods — Amrit/Shubh/Labh/Chal auspicious, Rog/Kaal/Udveg avoid, current
period highlighted — month tithi calendar, share/copy). Tap the Ekadashi
widget → [/ekadashi](https://daily-dharma-widgets.pages.dev/ekadashi)
(next vrat + parana window for your location, 2027–2028 list, story/vrat
rules/tithi timings, Smarta vs Vaishnava note, .ics calendar export).
Ekadashi dates are computed from the tithi at **your local sunrise**, not
copied from India — e.g. Saphala 2027 is Jan 3 in India but **Jan 2 in
Arizona** (parana Jan 3); the India date is shown secondarily when it differs.
Tabs on the site switch Gita | Panchang | Ekadashi. Both pages have a
city search box (Open-Meteo geocoding, free, no key): pick a place and its
latitude, longitude and timezone are saved on-device and used for every
computation and time shown, so e.g. Mumbai times are IST even from Arizona.
GPS and manual lat/lon remain available and use the device timezone.

Running a verse script inside Scriptable still shows the full verse with
**Share** / **Copy** buttons; the shared text includes the reader link
for that verse.

## Publishing / update automation

There is no App Store publishing for Scriptable scripts. The automation is:

1. **ScriptDude one-click links** (table above) install from the raw GitHub
   URL and can check for updates — users tap the link, Scriptable installs.
2. **Push to `main`** → raw URLs serve the new version immediately.
3. Optional in-script check: widget parameter `update=1` compares `VERSION`
   on GitHub and logs if an update exists.
4. Manual fallback: copy-paste any file from `widgets/` into Scriptable.

Maintainer flow: edit `src/` or `data/` → `node tools/build.mjs` →
`node tools/test.mjs` → bump `VERSION` → commit & push. Done — ScriptDude
users get the update, no other publishing step exists or is needed.

### Reader site deployment (Cloudflare Pages)

The static reader lives in [`site/`](site/) (`index.html` + `app.js` +
`style.css` + `verses.json`, no build step; `tools/build.mjs` copies
`data/verses.json` into `site/` so they stay in sync).
[`.github/workflows/deploy-site.yml`](.github/workflows/deploy-site.yml)
deploys it to the Cloudflare Pages project **`daily-dharma-widgets`**
(→ https://daily-dharma-widgets.pages.dev) on every push to `main`
touching `site/**`.

One-time setup needed from the repo owner:

1. Create the Pages project `daily-dharma-widgets` in Cloudflare
   (dashboard → Workers & Pages → Create → Pages, or
   `npx wrangler pages project create daily-dharma-widgets`).
2. Add GitHub repo secrets (Settings → Secrets and variables → Actions):
   - `CLOUDFLARE_API_TOKEN` — API token with **Cloudflare Pages: Edit**
   - `CLOUDFLARE_ACCOUNT_ID` — your Cloudflare account ID

Until those exist the workflow will fail at the deploy step; the widgets
themselves are unaffected (they only link to the site).

## Data & attribution

- **All 700 verses** (standard 700-verse numbering; chapter 13 = 34) with
  Sanskrit, IAST transliteration, English, Hindi and Gujarati, topic tags
  and original ≤95-character plain meanings (English/Hindi/Gujarati) for the Lock Screen.
  English translation: Annie Besant, *The Bhagavad-Gita* (1922), public
  domain. Hindi meanings from [readgita.com](https://readgita.com), CC BY 4.0.
  Gujarati translations written for this project, plus original short
  plain Hindi (`short_hi`) and Gujarati (`short_gu`) meanings (≤95 chars)
  for the Lock Screen. Gita Verse of the Day and Gita Hourly Verse inline
  Hindi+Gujarati too (for `lang=hi|gu`); Gita Sequential inlines only
  Sanskrit/transliteration/English/short to stay lean. Hindi/Gujarati are
  also in the reader site and `data/verses.json`. Details:
  [data/VERSES-SOURCE.md](data/VERSES-SOURCE.md). Verse data is inlined
  compactly into each verse widget, so they work fully offline.
- **36 festivals + 50 Ekadashis (2027–2028)**: the list identifies each
  Ekadashi (name/masa) with its India date, verified against Drik Panchang
  and corroborating calendars: [data/FESTIVALS-SOURCE.md](data/FESTIVALS-SOURCE.md).
  The **observance date is computed locally** from the tithi at your sunrise
  (kshaya/vriddhi handled), so Arizona correctly observes Saphala on Jan 2,
  2027 while India observes Jan 3.
- **Panchang** computed on-device (low-precision astronomy, Lahiri ayanamsa,
  NOAA sunrise): [tools/panchang-core.mjs](tools/panchang-core.mjs). Day limbs
  (tithi/nakshatra/yoga/karana) are those at local sunrise with end times,
  Drik Panchang style; boundary times are approximate (±15–30 min).
  Location: a fresh GPS fix is attempted on every run (kilometre accuracy —
  fast and works with iOS Precise Location off), reverse-geocode is
  time-boxed, and the widget always labels its source (GPS / last known /
  manual / fallback) with coordinates. Explicit `lat/lon/tz/place`
  parameters override it, `auto=0` opts out, `loc=refresh` clears the
  cached fix. It retries at kilometre → hundred-metre → best accuracy (~20s) and reuses a cached fix under 45 minutes old (12h on low battery); if it ever shows a timeout fallback, **run Panchang once inside the Scriptable app** to prime the cache. Timeouts use Scriptable's native `Timer.schedule` (Scriptable has no standard `setTimeout` — v1.5.2 fix); a fix arriving after its attempt timed out still primes the cache. Still stuck? Run the standalone diagnostic [`tools/LocationTest.js`](tools/LocationTest.js) inside the Scriptable app — it logs each accuracy attempt with timings and copies a report to the clipboard. **iOS permission must be "While Using the App or Widgets"**
  (Settings → Privacy & Security → Location Services → Scriptable) —
  plain "While Using the App" lets the app locate but widgets fail, which
  previously showed as a silent Gilbert, AZ fallback.

## Develop

```sh
node tools/build.mjs   # src/ + data/ -> widgets/*.js (standalone)
node tools/test.mjs    # mock Scriptable, run all widgets x all families
node tools/panchang-core.test.mjs
```

## License

MIT — see [LICENSE](LICENSE). Verse/festival data attribution above.
