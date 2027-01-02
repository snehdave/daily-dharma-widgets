// panchang-core.mjs — offline Panchang astronomy for Scriptable / Node.
//
// Pure functions only: no Scriptable globals, no network, no API.
// In Scriptable, copy the function bodies (drop the `export` keywords /
// import this file if your Scriptable setup supports modules).
//
// Methods & accuracy limits (read before trusting a boundary):
//  - Sun longitude: Meeus, "Astronomical Algorithms", low-precision
//    apparent longitude (ch. 25). ~0.01 deg for 1950-2050.
//  - Moon longitude: Paul Schlyter's low-precision lunar elements plus
//    the 12 largest perturbation terms in longitude (evection,
//    variation, yearly equation, ...). Typically a few arcminutes
//    (~0.05-0.1 deg); worst case ~0.3 deg. Good for tithi/nakshatra
//    display, NOT for muhurta-grade boundary times.
//  - Tithi: elongation (Moon - Sun, tropical; ayanamsa cancels) / 12 deg.
//    A 0.1 deg longitude error shifts a tithi boundary by ~12 min
//    (Moon gains ~0.51 deg/hour on the Sun), so near a boundary the
//    tithi can differ from a Swiss-Ephemeris panchang for ~30 min.
//  - Nakshatra: sidereal Moon = tropical Moon - Lahiri ayanamsa.
//    Lahiri here is linear: 23.857092 deg at J2000.0 + 50.291"/yr
//    (= 24.234 deg on 2027-01-01, matching published 24 deg 14' 03").
//    Omits nutation (<= 17"), negligible vs the Moon error above.
//    Nakshatra span 13 deg 20' = 360/27; Moon crosses one in ~1 day,
//    so boundary timing error is again tens of minutes worst case.
//  - Sunrise/sunset: NOAA solar algorithm (fractional year, equation
//    of time, declination, hour angle at zenith 90.833 deg, i.e.
//    upper limb + mean refraction), iterated once at the event hour.
//    Typically within ~1-2 min of published times at mid-latitudes.
//    Ignores elevation, local horizon and weather refraction.
//  - Rahu Kalam: daylight (sunset - sunrise) split in 8 equal parts;
//    segment by weekday: Mon 2, Tue 7, Wed 5, Thu 6, Fri 4, Sat 3,
//    Sun 8 (verified against standard panchang tables). Inherits the
//    sunrise/sunset error (~1-2 min).
//  - Time handling: `date` is an instant (Date / ms / ISO string) for
//    tithi/nakshatra/longitudes. For sunriseSunset/rahuKalam the
//    calendar day and weekday are taken in the fixed offset
//    `tzOffsetHours` (no DST rules), and returned Dates are the true
//    instants, so they display correctly on a device in that zone.
//    Default location: Gilbert, AZ (33.3528, -111.7890), UTC-7
//    (America/Phoenix, no DST).
//  - Convention note: tithi/nakshatra here are for the given instant.
//    A traditional panchang labels the civil day by the tithi /
//    nakshatra prevailing at local sunrise; pass the sunrise instant
//    if you want that convention.

export const GILBERT = { lat: 33.3528, lon: -111.7890, tzOffsetHours: -7 };

const DEG = Math.PI / 180;
const norm360 = (x) => ((x % 360) + 360) % 360;
const sinD = (x) => Math.sin(x * DEG);
const cosD = (x) => Math.cos(x * DEG);

function toDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) throw new TypeError(`Invalid date: ${date}`);
  return d;
}
const julianDay = (date) => toDate(date).getTime() / 86400000 + 2440587.5;

// --- Sun: Meeus low-precision apparent ecliptic longitude (tropical, deg)
export function sunLongitude(date) {
  const T = (julianDay(date) - 2451545.0) / 36525; // Julian centuries from J2000.0
  const L0 = norm360(280.46646 + T * (36000.76983 + 0.0003032 * T)); // mean longitude
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T); // mean anomaly
  const C = // equation of centre
    sinD(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    sinD(2 * M) * (0.019993 - 0.000101 * T) +
    sinD(3 * M) * 0.000289;
  const omega = 125.04 - 1934.136 * T; // Moon's ascending node (nutation/aberration corr.)
  return norm360(L0 + C - 0.00569 - 0.00478 * sinD(omega));
}

// --- Moon: Schlyter elements + major longitude perturbations (tropical, deg)
function moonPositionRaw(date) {
  const d = julianDay(date) - 2451543.5; // days since 2000 Jan 0.0
  // Sun mean elements (needed for perturbation arguments)
  const Ms = norm360(356.0470 + 0.9856002585 * d);
  const ws = 282.9404 + 4.70935e-5 * d;
  const Ls = norm360(Ms + ws); // Sun mean longitude
  // Moon elements
  const N = norm360(125.1228 - 0.0529538083 * d); // ascending node
  const incl = 5.1454;
  const w = 318.0634 + 0.1643573223 * d; // argument of perigee
  const a = 60.2666; // Earth radii
  const e = 0.054900;
  const Mm = norm360(115.3654 + 13.0649929509 * d); // mean anomaly
  const Lm = norm360(N + w + Mm); // mean longitude

  // Eccentric anomaly (degrees), iterated
  let E = Mm + (180 / Math.PI) * e * sinD(Mm) * (1 + e * cosD(Mm));
  for (let i = 0; i < 4; i++) {
    E = E - (E - (180 / Math.PI) * e * sinD(E) - Mm) / (1 - e * cosD(E));
  }
  const xv = a * (cosD(E) - e);
  const yv = a * Math.sqrt(1 - e * e) * sinD(E);
  const v = Math.atan2(yv, xv) / DEG; // true anomaly
  const r = Math.hypot(xv, yv);

  // Ecliptic rectangular coords, then longitude
  const u = v + w; // argument of latitude
  const xh = r * (cosD(N) * cosD(u) - sinD(N) * sinD(u) * cosD(incl));
  const yh = r * (sinD(N) * cosD(u) + cosD(N) * sinD(u) * cosD(incl));
  const zh = r * (sinD(u) * sinD(incl));
  let lon = norm360(Math.atan2(yh, xh) / DEG);
  const lat = Math.atan2(zh, Math.hypot(xh, yh)) / DEG;

  // Major perturbations in longitude
  const D = norm360(Lm - Ls); // mean elongation
  const F = norm360(Lm - N); // argument of latitude (mean)
  lon +=
    -1.274 * sinD(Mm - 2 * D) + // evection
     0.658 * sinD(2 * D) + // variation
    -0.186 * sinD(Ms) + // yearly equation
    -0.059 * sinD(2 * Mm - 2 * D) +
    -0.057 * sinD(Mm - 2 * D + Ms) +
     0.053 * sinD(Mm + 2 * D) +
     0.046 * sinD(2 * D - Ms) +
     0.041 * sinD(Mm - Ms) +
    -0.035 * sinD(D) + // parallactic equation
    -0.031 * sinD(Mm + Ms) +
    -0.015 * sinD(2 * F - 2 * D) +
     0.011 * sinD(Mm - 4 * D);
  return { longitude: norm360(lon), latitude: lat, distanceEarthRadii: r };
}
export function moonLongitude(date) { return moonPositionRaw(date).longitude; }
export function moonPosition(date) { return moonPositionRaw(date); }

// --- Lahiri (Chitrapaksha) ayanamsa, linear approximation (deg)
export function ayanamsa(date) {
  const years = (julianDay(date) - 2451545.0) / 365.25;
  return 23.857092 + years * (50.290966 / 3600);
}

// --- Tithi
const TITHI_NAMES = [
  'Pratipada', 'Dvitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dvadashi', 'Trayodashi', 'Chaturdashi',
];
export function tithi(date) {
  const elongation = norm360(moonLongitude(date) - sunLongitude(date));
  const index = Math.floor(elongation / 12) + 1; // 1..30
  const paksha = index <= 15 ? 'Shukla' : 'Krishna';
  const name =
    index === 15 ? 'Purnima' :
    index === 30 ? 'Amavasya' :
    TITHI_NAMES[(index - 1) % 15];
  return { index, name, paksha, elongation };
}

// --- Nakshatra (sidereal Moon, Lahiri)
const NAKSHATRA_NAMES = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni',
  'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha',
  'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha',
  'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada',
  'Uttara Bhadrapada', 'Revati',
];
export function nakshatra(date) {
  const sidereal = norm360(moonLongitude(date) - ayanamsa(date));
  const span = 360 / 27; // 13 deg 20'
  const index = Math.floor(sidereal / span) + 1; // 1..27
  const pada = Math.floor((sidereal % span) / (span / 4)) + 1; // 1..4
  return { index, name: NAKSHATRA_NAMES[index - 1], pada, siderealLongitude: sidereal };
}

// --- Sunrise / sunset: NOAA algorithm
function localParts(date, tzOffsetHours) {
  // Calendar fields of `date` in the fixed-offset zone.
  const shifted = new Date(toDate(date).getTime() + tzOffsetHours * 3600000);
  return {
    year: shifted.getUTCFullYear(), month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(), weekday: shifted.getUTCDay(), // 0=Sun
  };
}
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

function noaaEventMinutes(year, month, day, lat, lon, tzOffsetHours, isSunrise) {
  const start = Date.UTC(year, 0, 0);
  const doy = Math.round((Date.UTC(year, month, day) - start) / 86400000);
  const daysInYear = isLeap(year) ? 366 : 365;
  let minutes = isSunrise ? 360 : 1080; // first guess, local minutes
  for (let pass = 0; pass < 2; pass++) {
    const gamma = (2 * Math.PI / daysInYear) * (doy - 1 + (minutes / 60 - 12) / 24);
    const eqTime = 229.18 * ( // minutes
      0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
    const decl = // radians
      0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) -
      0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) -
      0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
    const cosHA =
      cosD(90.833) / (cosD(lat) * Math.cos(decl)) -
      Math.tan(lat * DEG) * Math.tan(decl);
    if (cosHA < -1 || cosHA > 1) return null; // polar day / night
    const ha = Math.acos(cosHA) / DEG; // degrees, positive
    minutes = 720 - 4 * (lon + (isSunrise ? ha : -ha)) - eqTime + tzOffsetHours * 60;
  }
  return minutes; // local minutes from midnight (may fall outside 0..1440 near poles/dateline)
}

export function sunriseSunset(date, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const { year, month, day } = localParts(date, tzOffsetHours);
  const riseMin = noaaEventMinutes(year, month, day, lat, lon, tzOffsetHours, true);
  const setMin = noaaEventMinutes(year, month, day, lat, lon, tzOffsetHours, false);
  const toInstant = (min) =>
    min === null ? null :
    new Date(Date.UTC(year, month, day) + (min - tzOffsetHours * 60) * 60000);
  return {
    sunrise: toInstant(riseMin), sunset: toInstant(setMin),
    sunriseMinutes: riseMin, sunsetMinutes: setMin, // local, from midnight
  };
}

// --- Rahu Kalam: weekday segment (1-based) of daylight/8.
// Sun 8, Mon 2, Tue 7, Wed 5, Thu 6, Fri 4, Sat 3.
const RAHU_SEGMENT = [8, 2, 7, 5, 6, 4, 3]; // index: JS weekday, 0=Sunday
export function rahuKalam(date, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const { weekday } = localParts(date, tzOffsetHours);
  const { sunrise, sunset } = sunriseSunset(date, lat, lon, tzOffsetHours);
  if (!sunrise || !sunset) return { start: null, end: null, segment: RAHU_SEGMENT[weekday], weekday };
  const segment = RAHU_SEGMENT[weekday];
  const segMs = (sunset.getTime() - sunrise.getTime()) / 8;
  const start = new Date(sunrise.getTime() + (segment - 1) * segMs);
  const end = new Date(start.getTime() + segMs);
  return { start, end, segment, weekday };
}

// --- Full Drik-style day panchang -------------------------------------
// Day limbs (tithi/nakshatra/yoga/karana) are those prevailing at local
// sunrise, each with its end instant and the following limb, matching
// Drik Panchang convention. Boundary times inherit the low-precision
// Moon error: typically within ~15-30 min near a transition.
const VARA = [
  ['Sunday', 'Ravivara'], ['Monday', 'Somavara'], ['Tuesday', 'Mangalavara'],
  ['Wednesday', 'Budhavara'], ['Thursday', 'Guruvara'], ['Friday', 'Shukravara'],
  ['Saturday', 'Shanivara'],
];
const YOGA_NAMES = ['Vishkambha','Priti','Ayushman','Saubhagya','Shobhana','Atiganda','Sukarma','Dhriti','Shula','Ganda','Vriddhi','Dhruva','Vyaghata','Harshana','Vajra','Siddhi','Vyatipata','Variyana','Parigha','Shiva','Siddha','Sadhya','Shubha','Shukla','Brahma','Indra','Vaidhriti'];
const KARANA_MOVABLE = ['Bava','Balava','Kaulava','Taitila','Gara','Vanija','Vishti'];
const RASHI = ['Mesha (Aries)','Vrishabha (Taurus)','Mithuna (Gemini)','Karka (Cancer)','Simha (Leo)','Kanya (Virgo)','Tula (Libra)','Vrishchika (Scorpio)','Dhanu (Sagittarius)','Makara (Capricorn)','Kumbha (Aquarius)','Meena (Pisces)'];
const MASA = ['Chaitra','Vaishakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashwin','Kartika','Margashirsha','Pausha','Magha','Phalguna'];
const RITU = ['Vasanta','Grishma','Grishma','Varsha','Varsha','Sharad','Sharad','Hemanta','Hemanta','Shishira','Shishira','Vasanta']; // by tropical Sun sign Aries..Pisces

const siderealSun = (date) => norm360(sunLongitude(date) - ayanamsa(date));
const siderealMoon = (date) => norm360(moonLongitude(date) - ayanamsa(date));
const elongationOf = (date) => norm360(moonLongitude(date) - sunLongitude(date));
const yogaAngle = (date) => norm360(siderealSun(date) + siderealMoon(date));

// Next instant angleFn crosses the next multiple of spanDeg after `date`.
function nextBoundary(date, angleFn, spanDeg) {
  const t0 = toDate(date).getTime();
  const a0 = angleFn(new Date(t0));
  const target = (Math.floor(a0 / spanDeg + 1e-9) + 1) * spanDeg;
  const diff = (t) => { // signed degrees still to go, in (-180, 180]
    let d = norm360(target - angleFn(new Date(t)));
    return d > 180 ? d - 360 : d;
  };
  let lo = t0, hi = t0 + 60 * 3600000; // every limb ends within ~2.5 days
  if (diff(hi) > 0) return null;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    if (diff(mid) > 0) lo = mid; else hi = mid;
  }
  return new Date((lo + hi) / 2);
}

export function yoga(date) {
  const angle = yogaAngle(date);
  const index = Math.floor(angle / (360 / 27)) + 1;
  return { index, name: YOGA_NAMES[index - 1], angle };
}
export function karana(date) {
  const half = Math.floor(elongationOf(date) / 6); // 0..59
  let name;
  if (half === 0) name = 'Kimstughna';
  else if (half === 57) name = 'Shakuni';
  else if (half === 58) name = 'Chatushpada';
  else if (half === 59) name = 'Naga';
  else name = KARANA_MOVABLE[(half - 1) % 7];
  return { index: half + 1, half, name, bhadra: name === 'Vishti' };
}

const SEGMENTS = { // 1-based eighth of daylight, by JS weekday (0=Sun)
  rahu: [8, 2, 7, 5, 6, 4, 3],
  yamaganda: [5, 4, 3, 2, 1, 7, 6],
  gulika: [7, 6, 5, 4, 3, 2, 1],
};
function daylightSegment(sunrise, sunset, segment) {
  if (!sunrise || !sunset) return { start: null, end: null, segment };
  const segMs = (sunset.getTime() - sunrise.getTime()) / 8;
  const start = new Date(sunrise.getTime() + (segment - 1) * segMs);
  return { start, end: new Date(start.getTime() + segMs), segment };
}

// Moonrise/moonset: scan Moon altitude (geocentric, no topocentric
// parallax) across the local day and bisect horizon crossings.
// Approximate: typically within ~10-20 min of published times.
function moonAltitudeDeg(date, lat, lon) {
  const { longitude, latitude } = moonPosition(date);
  const eps = 23.4393 * DEG;
  const lam = longitude * DEG, bet = latitude * DEG;
  const ra = Math.atan2(Math.sin(lam) * Math.cos(eps) - Math.tan(bet) * Math.sin(eps), Math.cos(lam)) / DEG;
  const dec = Math.asin(Math.sin(bet) * Math.cos(eps) + Math.cos(bet) * Math.sin(eps) * Math.sin(lam)) / DEG;
  const jd = julianDay(date);
  const gmst = norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0));
  const ha = norm360(gmst + lon - norm360(ra));
  const alt = Math.asin(sinD(lat) * sinD(dec) + cosD(lat) * cosD(dec) * cosD(ha > 180 ? ha - 360 : ha));
  return alt / DEG;
}
export function moonriseMoonset(date, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const { year, month, day } = localParts(date, tzOffsetHours);
  const dayStartUtc = Date.UTC(year, month, day) - tzOffsetHours * 3600000;
  const HORIZON = -0.3; // upper limb + refraction, parallax ignored
  let moonrise = null, moonset = null;
  let prevT = dayStartUtc - 2 * 3600000;
  let prevAlt = moonAltitudeDeg(new Date(prevT), lat, lon) - HORIZON;
  for (let t = prevT + 600000; t <= dayStartUtc + 26 * 3600000; t += 600000) {
    const alt = moonAltitudeDeg(new Date(t), lat, lon) - HORIZON;
    if ((prevAlt < 0 && alt >= 0) || (prevAlt >= 0 && alt < 0)) {
      let lo = prevT, hi = t;
      for (let i = 0; i < 32; i++) {
        const mid = (lo + hi) / 2;
        const a = moonAltitudeDeg(new Date(mid), lat, lon) - HORIZON;
        if ((a < 0) === (prevAlt < 0)) lo = mid; else hi = mid;
      }
      const at = new Date((lo + hi) / 2);
      const inDay = at.getTime() >= dayStartUtc && at.getTime() < dayStartUtc + 86400000;
      if (prevAlt < 0) { if (inDay && !moonrise) moonrise = at; }
      else if (inDay && !moonset) moonset = at;
    }
    prevT = t; prevAlt = alt;
  }
  return { moonrise, moonset };
}

export function panchangDay(date, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const { year, month, day, weekday } = localParts(date, tzOffsetHours);
  const sun = sunriseSunset(date, lat, lon, tzOffsetHours);
  const sunrise = sun.sunrise, sunset = sun.sunset;
  const at = sunrise || toDate(date); // limbs at sunrise (Drik convention)
  const t = tithi(at), n = nakshatra(at), y = yoga(at), k = karana(at);
  const tEnd = nextBoundary(at, elongationOf, 12);
  const nEnd = nextBoundary(at, siderealMoon, 360 / 27);
  const yEnd = nextBoundary(at, yogaAngle, 360 / 27);
  const kEnd = nextBoundary(at, elongationOf, 6);
  const after = (end, fn) => end ? fn(new Date(end.getTime() + 60000)) : null;
  const daylightMs = sunrise && sunset ? sunset.getTime() - sunrise.getTime() : null;
  const dayMuhurtaMs = daylightMs ? daylightMs / 15 : null;
  const abhijit = daylightMs ? {
    start: new Date(sunrise.getTime() + 7 * dayMuhurtaMs),
    end: new Date(sunrise.getTime() + 8 * dayMuhurtaMs),
  } : { start: null, end: null };
  // Brahma Muhurta: 14th of 15 night muhurtas (sunset -> next sunrise).
  const tomorrow = sunriseSunset(new Date(toDate(date).getTime() + 86400000), lat, lon, tzOffsetHours);
  let brahma = { start: null, end: null };
  if (sunset && tomorrow.sunrise) {
    const nightMuhurtaMs = (tomorrow.sunrise.getTime() - sunset.getTime()) / 15;
    brahma = {
      start: new Date(tomorrow.sunrise.getTime() - 2 * nightMuhurtaMs),
      end: new Date(tomorrow.sunrise.getTime() - nightMuhurtaMs),
    };
    // Report the Brahma Muhurta of THIS civil morning (night before sunrise).
    const yesterday = sunriseSunset(new Date(toDate(date).getTime() - 86400000), lat, lon, tzOffsetHours);
    if (yesterday.sunset && sunrise) {
      const nm = (sunrise.getTime() - yesterday.sunset.getTime()) / 15;
      brahma = { start: new Date(sunrise.getTime() - 2 * nm), end: new Date(sunrise.getTime() - nm) };
    }
  }
  const moon = moonriseMoonset(date, lat, lon, tzOffsetHours);
  const sunSid = siderealSun(at), moonSid = siderealMoon(at);
  const sunSign = Math.floor(sunSid / 30), moonSign = Math.floor(moonSid / 30);
  const amantaIndex = sunSign; // Dhanu Sun -> Margashirsha (Amanta)
  const purnimantaIndex = t.paksha === 'Krishna' ? (amantaIndex + 1) % 12 : amantaIndex;
  const vikramSamvat = year + (month <= 2 ? 56 : 57); // approx near Chaitra
  const shakaSamvat = year - (month <= 2 ? 79 : 78);
  const rahu = daylightSegment(sunrise, sunset, SEGMENTS.rahu[weekday]);
  const yamaganda = daylightSegment(sunrise, sunset, SEGMENTS.yamaganda[weekday]);
  const gulika = daylightSegment(sunrise, sunset, SEGMENTS.gulika[weekday]);
  return {
    year, month, day, weekday,
    vara: VARA[weekday][0], varaSanskrit: VARA[weekday][1],
    sunrise, sunset, moonrise: moon.moonrise, moonset: moon.moonset,
    dayDurationMs: daylightMs,
    tithi: { ...t, endsAt: tEnd, next: after(tEnd, tithi) },
    nakshatra: { ...n, endsAt: nEnd, next: after(nEnd, nakshatra) },
    yoga: { ...y, endsAt: yEnd, next: after(yEnd, yoga) },
    karana: { ...k, endsAt: kEnd, next: after(kEnd, karana) },
    paksha: t.paksha,
    masaAmanta: MASA[amantaIndex], masaPurnimanta: MASA[purnimantaIndex],
    vikramSamvat, shakaSamvat,
    ritu: RITU[Math.floor(sunLongitude(at) / 30)], // Drik ritu by tropical Sun sign
    ayana: (sunLongitude(at) >= 90 && sunLongitude(at) < 270) ? 'Dakshinayana' : 'Uttarayana',
    sunRashi: RASHI[sunSign], moonRashi: RASHI[moonSign],
    rahuKalam: rahu, yamaganda, gulika, abhijit, brahmaMuhurta: brahma,
    choghadiya: choghadiya(date, lat, lon, tzOffsetHours),
    auspicious: [
      'Abhijit Muhurta', 'Brahma Muhurta',
      ...(t.index === 26 ? ['Saphala Ekadashi (Krishna Ekadashi)'] : []),
      ...(t.name === 'Ekadashi' ? ['Ekadashi vrat'] : []),
    ],
    inauspicious: [
      'Rahu Kalam', 'Yamaganda', 'Gulika Kalam',
      ...(k.bhadra ? ['Vishti (Bhadra) karana'] : []),
    ],
  };
}

// --- Choghadiya: 8 day parts (sunrise->sunset) + 8 night parts
// (sunset->next sunrise). Day cycle Udveg,Chal,Labh,Amrit,Kaal,Shubh,Rog;
// first day part by weekday Sun..Sat: Udveg,Amrit,Rog,Labh,Shubh,Chal,Kaal.
// Night cycle Shubh,Amrit,Chal,Rog,Kaal,Labh,Udveg; first night part
// Sun..Sat: Shubh,Chal,Kaal,Udveg,Amrit,Rog,Labh. (Verified against
// standard choghadiya tables, e.g. Saturday day Kaal,Shubh,Rog,Udveg,
// Chal,Labh,Amrit,Kaal and Saturday night Labh,Udveg,Shubh,Amrit,Chal,
// Rog,Kaal,Labh.) Amrit/Shubh/Labh auspicious, Chal neutral-good for
// travel/movement, Rog/Kaal/Udveg inauspicious for new beginnings.
const CHOG_DAY_CYCLE = ['Udveg','Chal','Labh','Amrit','Kaal','Shubh','Rog'];
const CHOG_NIGHT_CYCLE = ['Shubh','Amrit','Chal','Rog','Kaal','Labh','Udveg'];
const CHOG_DAY_FIRST = ['Udveg','Amrit','Rog','Labh','Shubh','Chal','Kaal'];
const CHOG_NIGHT_FIRST = ['Shubh','Chal','Kaal','Udveg','Amrit','Rog','Labh'];
const CHOG_QUALITY = { Amrit:'auspicious', Shubh:'auspicious', Labh:'auspicious',
  Chal:'neutral', Rog:'inauspicious', Kaal:'inauspicious', Udveg:'inauspicious' };
const CHOG_MEANING = {
  Amrit:'Best — worship, new beginnings, travel, purchases, health',
  Shubh:'Good — ceremonies, worship, education, family functions, new work',
  Labh:'Good — business, trade, finance, study, gains',
  Chal:'Neutral — travel, movement, routine work; avoid permanent foundations',
  Rog:'Avoid new beginnings — associated with illness/conflict',
  Kaal:'Avoid new beginnings — associated with loss/delay',
  Udveg:'Avoid new beginnings — associated with anxiety/obstacles',
};
function chogParts(start, end, cycle, firstName, period) {
  if (!start || !end) return [];
  const startIdx = cycle.indexOf(firstName);
  const segMs = (end.getTime() - start.getTime()) / 8;
  return Array.from({ length: 8 }, (_, i) => {
    const name = cycle[(startIdx + i) % 7];
    return { name, period, index: i + 1,
      start: new Date(start.getTime() + i * segMs),
      end: new Date(start.getTime() + (i + 1) * segMs),
      quality: CHOG_QUALITY[name], meaning: CHOG_MEANING[name] };
  });
}
export function choghadiya(date, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const { weekday } = localParts(date, tzOffsetHours);
  const { sunrise, sunset } = sunriseSunset(date, lat, lon, tzOffsetHours);
  const next = sunriseSunset(new Date(toDate(date).getTime() + 86400000), lat, lon, tzOffsetHours);
  const day = chogParts(sunrise, sunset, CHOG_DAY_CYCLE, CHOG_DAY_FIRST[weekday], 'day');
  const night = chogParts(sunset, next.sunrise, CHOG_NIGHT_CYCLE, CHOG_NIGHT_FIRST[weekday], 'night');
  const now = Date.now();
  for (const part of [...day, ...night]) part.current = now >= part.start.getTime() && now < part.end.getTime();
  return { day, night, weekday };
}

// --- Local Ekadashi observance ---------------------------------------
// The India list date is only an anchor identifying WHICH Ekadashi
// (name/masa/paksha). The observance day is computed for the user's
// location: the civil day whose local sunrise falls inside the
// Ekadashi tithi (Smarta rule). This routinely differs by a day from
// India (e.g. Saphala 2027: India Jan 3, Gilbert AZ Jan 2, because
// Krishna Ekadashi began Jan 2 01:53 MST and prevails at Jan 2 sunrise).
// Edge cases, following standard Smarta householder practice:
//  - vriddhi: Ekadashi at two consecutive sunrises -> first day
//    (Vaishnava traditions take the second).
//  - kshaya: Ekadashi touches no sunrise (begins after one sunrise,
//    ends before the next) -> the day the tithi begins (Vaishnava
//    traditions take the next day).
//  - viddha: Dashami still running at arunodaya (96 min before
//    sunrise) -> Smarta keeps the sunrise day, Vaishnava moves +1.
// Parana is the morning after observance: after sunrise and after
// Hari Vasara (first quarter of Dwadashi tithi), before Dwadashi
// ends; the recommended window shown ends at the first fifth of
// daytime when that is still ahead, otherwise ~2h after it opens
// (capped at Dwadashi end). Boundary times inherit the Moon error.
// `tzOffsetHours` may be a number or a function(instant)->hours, so
// callers in DST zones can pass the offset for each candidate date.
function prevBoundary(date, angleFn, spanDeg) {
  const t0 = toDate(date).getTime();
  const a0 = angleFn(new Date(t0));
  const target = Math.floor(a0 / spanDeg + 1e-9) * spanDeg;
  const diff = (t) => {
    let d = norm360(target - angleFn(new Date(t)));
    return d > 180 ? d - 360 : d;
  };
  let lo = t0 - 60 * 3600000, hi = t0;
  if (diff(lo) < 0) return null;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    if (diff(mid) > 0) lo = mid; else hi = mid;
  }
  return new Date((lo + hi) / 2);
}
const ymdParts = (s) => { const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? [+m[1], +m[2] - 1, +m[3]] : null; };
const ymdString = (y, m, d) => {
  const dt = new Date(Date.UTC(y, m, d));
  return dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0') + '-' + String(dt.getUTCDate()).padStart(2, '0');
};
const ymdAdd = (s, days) => { const [y, m, d] = ymdParts(s); return ymdString(y, m, d + days); };
const ymdDiffDays = (a, b) => { // a - b in whole days
  const pa = ymdParts(a), pb = ymdParts(b);
  return Math.round((Date.UTC(pa[0], pa[1], pa[2]) - Date.UTC(pb[0], pb[1], pb[2])) / 86400000);
};

export function localEkadashi(indiaDate, lat = GILBERT.lat, lon = GILBERT.lon, tzOffsetHours = GILBERT.tzOffsetHours) {
  const parts = ymdParts(indiaDate);
  if (!parts) throw new TypeError(`Invalid Ekadashi date: ${indiaDate}`);
  const india = ymdString(parts[0], parts[1], parts[2]);
  const tzFor = (ymd) => {
    if (typeof tzOffsetHours !== 'function') return tzOffsetHours;
    const [y, m, d] = ymdParts(ymd);
    return tzOffsetHours(new Date(Date.UTC(y, m, d, 12)));
  };
  const dayInfo = (ymd) => {
    const [y, m, d] = ymdParts(ymd);
    const tz = tzFor(ymd);
    const noonApprox = new Date(Date.UTC(y, m, d, 12) - tz * 3600000);
    const { sunrise, sunset } = sunriseSunset(noonApprox, lat, lon, tz);
    return { date: ymd, tz, sunrise, sunset,
             sunriseTithi: sunrise ? tithi(sunrise) : null };
  };
  const candidates = [];
  for (let off = -3; off <= 3; off++) candidates.push(dayInfo(ymdAdd(india, off)));
  const isEkadashi = (t) => t && (t.index === 11 || t.index === 26);
  const sunriseMatches = candidates.filter(c => isEkadashi(c.sunriseTithi));
  let chosen = null, kind = 'sunrise', tithiStart = null, tithiEnd = null;
  if (sunriseMatches.length) {
    chosen = sunriseMatches[0];
    kind = sunriseMatches.length > 1 ? 'vriddhi' : 'sunrise';
    tithiStart = prevBoundary(chosen.sunrise, elongationOf, 12);
    tithiEnd = nextBoundary(chosen.sunrise, elongationOf, 12);
  } else {
    // Kshaya: Dashami at sunrise, Ekadashi begins that day and ends
    // before the next sunrise. Observe the day the tithi begins.
    for (let i = 0; i < candidates.length - 1 && !chosen; i++) {
      const c = candidates[i], next = candidates[i + 1];
      const st = c.sunriseTithi;
      if (!st || (st.index !== 10 && st.index !== 25) || !c.sunrise || !next.sunrise) continue;
      const start = nextBoundary(c.sunrise, elongationOf, 12); // Dashami -> Ekadashi
      if (!start || start >= next.sunrise) continue;
      const end = nextBoundary(new Date(start.getTime() + 60000), elongationOf, 12);
      if (end && end < next.sunrise) {
        chosen = c; kind = 'kshaya'; tithiStart = start; tithiEnd = end;
      }
    }
  }
  if (!chosen) { // polar / degenerate fallback: keep the India date, labelled
    chosen = dayInfo(india); kind = 'fallback';
    tithiStart = chosen.sunrise ? prevBoundary(chosen.sunrise, elongationOf, 12) : null;
    tithiEnd = chosen.sunrise ? nextBoundary(chosen.sunrise, elongationOf, 12) : null;
  }
  const paksha = isEkadashi(chosen.sunriseTithi) ? chosen.sunriseTithi.paksha
    : (chosen.sunriseTithi && chosen.sunriseTithi.index === 25 ? 'Krishna' : 'Shukla');
  const arunodayaTithi = chosen.sunrise
    ? tithi(new Date(chosen.sunrise.getTime() - 96 * 60000)) : null;
  const viddha = !!(arunodayaTithi && (arunodayaTithi.index === 10 || arunodayaTithi.index === 25));
  const vaishnavaDate = (kind !== 'sunrise' || viddha) ? ymdAdd(chosen.date, 1) : chosen.date;
  // Parana: next civil morning.
  const paranaDay = dayInfo(ymdAdd(chosen.date, 1));
  let parana = { date: paranaDay.date, start: paranaDay.sunrise, end: null,
                 sunrise: paranaDay.sunrise, sunset: paranaDay.sunset,
                 hariVasaraEnds: null, dwadashiEnds: null };
  if (tithiEnd) {
    const dwadashiEnd = nextBoundary(new Date(tithiEnd.getTime() + 60000), elongationOf, 12);
    parana.dwadashiEnds = dwadashiEnd;
    if (dwadashiEnd) {
      parana.hariVasaraEnds = new Date(tithiEnd.getTime() + (dwadashiEnd.getTime() - tithiEnd.getTime()) / 4);
    }
    if (paranaDay.sunrise) {
      const opens = parana.hariVasaraEnds && parana.hariVasaraEnds > paranaDay.sunrise
        ? parana.hariVasaraEnds : paranaDay.sunrise;
      const daylightMs = paranaDay.sunset ? paranaDay.sunset.getTime() - paranaDay.sunrise.getTime() : 10 * 3600000;
      let end = new Date(paranaDay.sunrise.getTime() + daylightMs / 5); // first fifth of daytime
      if (end <= opens) end = new Date(opens.getTime() + daylightMs / 5);
      if (dwadashiEnd && end > dwadashiEnd) end = dwadashiEnd;
      parana.start = dwadashiEnd && opens > dwadashiEnd ? dwadashiEnd : opens;
      parana.end = end > parana.start ? end : parana.start;
    }
  }
  return {
    indiaDate: india, date: chosen.date,
    offsetDays: ymdDiffDays(chosen.date, india),
    kind, paksha,
    tithiIndex: paksha === 'Shukla' ? 11 : 26,
    sunrise: chosen.sunrise, sunset: chosen.sunset,
    sunriseTithi: chosen.sunriseTithi,
    tithiStart, tithiEnd, viddha, vaishnavaDate, parana,
  };
}
