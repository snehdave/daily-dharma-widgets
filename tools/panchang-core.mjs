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
export function moonLongitude(date) {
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
  let lon = norm360(Math.atan2(yh, xh) / DEG);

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
  return norm360(lon);
}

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
