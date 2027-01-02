# Setup (5 minutes, fully free)

You need the free **Scriptable** app (iOS). No account, no subscription,
no API keys. Everything works offline after install.

## 1. Install Scriptable
App Store → search **Scriptable** (by Simon B. Støvring) → Get.
https://apps.apple.com/app/scriptable/id1405459188

## 2. Add a widget script — pick ONE way

### Way A: One-click with ScriptDude (easiest, auto-updates)
Open the ScriptDude link for the widget you want (see README table) on your
iPhone. It opens Scriptable and installs the script. ScriptDude can also
check for updates later — that is the publishing/update automation for
Scriptable; there is no App Store-style publishing for scripts.

### Way B: Copy-paste (manual)
1. Open the widget file in this repo under `widgets/` (e.g. `GitaVerseOfTheDay.js`), tap **Raw**, select all, copy.
2. Open Scriptable → tap **+** (top right) → paste → tap the title at the top and name it exactly e.g. `Gita Verse of the Day` → Done.

## 3. Put it on your Lock Screen
1. Wake iPhone, long-press the Lock Screen → **Customize** → **Lock Screen**.
2. Tap the widget row under the clock (or the area above the clock for the inline widget).
3. Choose **Scriptable** → pick size (rectangular shows the most verse text).
4. Tap the added widget → **Script** → choose e.g. `Gita Verse of the Day`.
5. Optional: **Parameter** field — type e.g. `topic=peace` (see each widget below).
6. Done → tap the Lock Screen to apply.

Home Screen: long-press → **+** → Scriptable → choose size → long-press widget → **Edit Widget** → set Script + Parameter.

## Reading & sharing a verse
**Tap the verse widget → that verse opens in the web reader**
(daily-dharma-widgets.pages.dev, e.g. `?v=2.47`): Sanskrit,
transliteration, English and the short meaning, with prev/next, chapter/
verse picker, search, topic filter and **Share / Copy** buttons — you can
navigate to any of the 700 verses from there. Opening the script in
Scriptable and running it shows the same verse with Share / Copy.

## Parameters (type in the widget's Parameter field, separate with `;`)
| Widget | Example parameter |
|---|---|
| Gita Verse / Hourly | `lang=en` English (default) · `lang=hi` हिन्दी · `lang=gu` ગુજરાતી — Lock Screen short meaning + Home translation in that language; combine e.g. `lang=gu;topic=peace` |
| Gita Verse / Hourly / Sequential | `topic=peace` (peace, strength, duty, detachment, fearlessness, all) · `sanskrit=0` hide Sanskrit · `translit=1` show transliteration (large) · `theme=light` |
| Gita Sequential | `start=2027-01-01` |
| Panchang | *(none needed — fresh GPS 📍, source + coords shown)* · override: `lat=33.3528;lon=-111.7890;tz=-7;place=Gilbert, AZ` · `loc=refresh` clears cached fix · `auto=0` disables GPS · large size = full Drik-style panchang |
| Japa Counter | `mantra=Om Namah Shivaya` (tap widget → run script to count +1; `reset=1` when run in app resets) |
| Om / Ishta | `label=Om Namah Shivaya` · put `ishta.jpg` in Scriptable folder for your deity image |
| Baby Age | `name=Nishiv;dob=2026-05-31` |
| Countdown | `event=Diwali at home;date=2027-10-29` |
| Any | `update=1` checks GitHub for a newer version when the widget refreshes (logs in Scriptable console) |

## Updating
- ScriptDude installs: open ScriptDude / the link again, or let it prompt.
- Copy-paste installs: re-copy the file from `widgets/` and paste over the old script.
- Maintainer: edit `src/` or `data/`, run `node tools/build.mjs`, commit. Raw GitHub URLs serve the update; ScriptDude picks it up. Bump `VERSION` + `GW_VERSION` in `src/shared.js`.

## Troubleshooting
- **Blank widget:** open Scriptable, run the script once, check for errors; make sure the widget's Script name matches exactly.
- **Verse not changing:** iOS controls refresh timing (budget ~every 15–60 min). Hourly verse changes on the hour when iOS refreshes.
- **Lock Screen looks monochrome:** iOS tints Lock Screen widgets; colours show on Home Screen.
- **Ekadashi date differs from India:** that is correct local observance — the widget and ekadashi page compute the day Ekadashi tithi prevails at **your local sunrise** (e.g. Saphala 2027: Jan 2 in Arizona, Jan 3 in India; parana Jan 3 in Arizona). The India date is shown secondarily when it differs. Festival Countdown still uses India dates. See `data/FESTIVALS-SOURCE.md`.
- **Panchang shows Gilbert, AZ / wrong place even though location is allowed:** iOS has two different grants. Widgets need **Settings → Privacy & Security → Location Services → Scriptable → "While Using the App or Widgets"**. If it only says "While Using the App", the Scriptable app can locate but the widget cannot — run **Panchang** once inside Scriptable and allow, then check that setting. Precise Location may stay off (the widget requests kilometre accuracy). If permission is already "While Using the App or Widgets" but it says **Location timeout** (common indoors or on low battery — iOS throttles widget GPS), open **Panchang once inside the Scriptable app**: the in-app run takes a fresh fix and primes the cache the widget then reuses. The widget labels its source (GPS / last known / manual / fallback + coordinates) so you can see which case you are in; `loc=refresh` clears the cached fix.
- **Panchang slightly off:** computed on-device with low-precision astronomy; good to a few minutes / tithi boundary may differ near transitions. See `tools/panchang-core.mjs` header.
