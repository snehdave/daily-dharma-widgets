// Run: node panchang-core.test.mjs
import { sunLongitude, moonLongitude, ayanamsa, tithi, nakshatra, sunriseSunset, rahuKalam, panchangDay, choghadiya, localEkadashi } from './panchang-core.mjs';
import { readFileSync } from 'node:fs';

const fmt = (d) => d.toLocaleTimeString('en-US', { timeZone: 'America/Phoenix', hour: '2-digit', minute: '2-digit', hour12: false });
let fail = 0;
const check = (label, ok, detail) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: ${detail}`); if (!ok) fail++; };
const mins = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

// 1. Gilbert 2027-01-01 (Friday): published sunrise 07:30, sunset 17:30 MST
//    (weather.com Gilbert daily summary for 2027-01-01; task estimate 07:31/17:29).
const jan1NoonMST = new Date('2027-01-01T12:00:00-07:00');
const { sunrise, sunset } = sunriseSunset(jan1NoonMST, 33.3528, -111.7890, -7);
check('sunrise 2027-01-01 Gilbert', Math.abs(mins(fmt(sunrise)) - mins('07:30')) <= 2, `${fmt(sunrise)} MST (expected ~07:30)`);
check('sunset  2027-01-01 Gilbert', Math.abs(mins(fmt(sunset)) - mins('17:30')) <= 2, `${fmt(sunset)} MST (expected ~17:30)`);

// 2. Rahu Kalam Friday = 4th of 8 daylight segments:
//    daylight ~10h00m, segment ~75m, start ~07:30+3*75m = 11:15, end ~12:30.
const rk = rahuKalam(jan1NoonMST);
check('rahuKalam Fri segment', rk.segment === 4, `segment=${rk.segment} (expected 4)`);
check('rahuKalam Fri times', Math.abs(mins(fmt(rk.start)) - mins('11:15')) <= 3 && Math.abs(mins(fmt(rk.end)) - mins('12:30')) <= 3,
  `${fmt(rk.start)}-${fmt(rk.end)} MST (expected ~11:15-12:30)`);
// Weekday mapping spot-checks (2027-01-03 Sun .. 2027-01-09 Sat)
const segs = [3, 4, 5, 6, 7, 8, 9].map((d) => rahuKalam(new Date(`2027-01-0${d}T12:00:00-07:00`)).segment);
check('rahu segments Sun..Sat', JSON.stringify(segs) === JSON.stringify([8, 2, 7, 5, 6, 4, 3]), `${segs} (expected 8,2,7,5,6,4,3)`);

// 3. Tithi vs known lunations Jan 2027:
//    New Moon 2027-01-07 20:24 UTC (=13:24 MST) -> elongation ~0, tithi 30/1 boundary.
//    Full Moon 2027-01-22 12:17 UTC (=05:17 MST) -> elongation ~180, Purnima (15) vicinity.
const nm = tithi(new Date('2027-01-07T20:24:00Z'));
check('new moon tithi', nm.elongation < 3 || nm.elongation > 357, `elong=${nm.elongation.toFixed(2)} tithi=${nm.index} ${nm.paksha} ${nm.name} (expected elong~0)`);
const fm = tithi(new Date('2027-01-22T12:17:00Z'));
check('full moon tithi', Math.abs(fm.elongation - 180) < 3 && fm.index === 15, `elong=${fm.elongation.toFixed(2)} tithi=${fm.index} ${fm.paksha} ${fm.name} (expected elong~180, 15 Purnima)`);
// 12h after full moon elongation ~186 deg -> Krishna Pratipada (16 spans 180-192).
const fmNext = tithi(new Date('2027-01-23T00:17:00Z'));
check('12h after full moon', fmNext.index === 16 && fmNext.paksha === 'Krishna', `elong=${fmNext.elongation.toFixed(1)} tithi=${fmNext.index} ${fmNext.paksha} ${fmNext.name} (expected 16 Krishna Pratipada)`);

// 4. Ayanamsa 2027-01-01: published Lahiri 24deg14'03" = 24.234 deg.
const ay = ayanamsa(new Date('2027-01-01T00:00:00Z'));
check('ayanamsa 2027-01-01', Math.abs(ay - 24.234) < 0.01, `${ay.toFixed(4)} deg (expected 24.234)`);

// 5. Longitudes sanity 2027-01-01 noon MST: Sun in Capricorn ~280-282 deg
//    (Jan 1 is ~11 days after solstice at 270 deg, ~1.02 deg/day -> ~281 deg).
const sl = sunLongitude(jan1NoonMST), ml = moonLongitude(jan1NoonMST);
check('sun longitude Jan 1', sl > 279 && sl < 283, `${sl.toFixed(2)} deg (expected ~281)`);
const t1 = tithi(jan1NoonMST), n1 = nakshatra(jan1NoonMST);
console.log(`INFO  2027-01-01 noon MST: moon=${ml.toFixed(2)} deg, tithi=${t1.index} ${t1.paksha} ${t1.name} (elong ${t1.elongation.toFixed(1)}), nakshatra=${n1.index} ${n1.name} pada ${n1.pada}`);
// Jan 1 is 6 days before Jan 7 new moon -> Krishna paksha, late tithi (~24-27).
check('tithi Jan 1 Krishna late', t1.paksha === 'Krishna' && t1.index >= 23 && t1.index <= 28, `${t1.index} ${t1.paksha} ${t1.name}`);

// 6. Full day Gilbert Sat 2027-01-02 vs published (Global Panchang /
//    Drik-style): Krishna Ekadashi till Jan 3 03:39, Vishakha, Rahu
//    10:01-11:16, sunrise ~07:31 sunset ~17:30, Pausha Purnimanta /
//    Margashirsha Amanta, Vikram Samvat 2083, Shaka 1948.
const jan2 = panchangDay(new Date('2027-01-02T12:00:00-07:00'));
check('Jan2 vara/tithi', jan2.vara === 'Saturday' && jan2.tithi.name === 'Ekadashi' && jan2.paksha === 'Krishna', `${jan2.vara} ${jan2.paksha} ${jan2.tithi.name}`);
check('Jan2 tithi end', Math.abs(mins(fmt(jan2.tithi.endsAt)) - mins('03:39')) <= 20, `${fmt(jan2.tithi.endsAt)} Jan3 (expected ~03:39)`);
check('Jan2 nakshatra/yoga/karana', jan2.nakshatra.name === 'Vishakha' && jan2.yoga.name === 'Dhriti' && jan2.karana.name === 'Bava', `${jan2.nakshatra.name}/${jan2.yoga.name}/${jan2.karana.name}`);
check('Jan2 sun/moon', Math.abs(mins(fmt(jan2.sunrise)) - mins('07:31')) <= 2 && Math.abs(mins(fmt(jan2.sunset)) - mins('17:30')) <= 2 && !!jan2.moonrise && !!jan2.moonset, `rise ${fmt(jan2.sunrise)} set ${fmt(jan2.sunset)} moonrise ${fmt(jan2.moonrise)} moonset ${fmt(jan2.moonset)}`);
check('Jan2 rahu/yama/gulika/abhijit/brahma', Math.abs(mins(fmt(jan2.rahuKalam.start)) - mins('10:01')) <= 3 && jan2.yamaganda.segment === 6 && jan2.gulika.segment === 1 && Math.abs(mins(fmt(jan2.abhijit.start)) - mins('12:10')) <= 5 && Math.abs(mins(fmt(jan2.brahmaMuhurta.start)) - mins('05:38')) <= 5, `rahu ${fmt(jan2.rahuKalam.start)}-${fmt(jan2.rahuKalam.end)} abhijit ${fmt(jan2.abhijit.start)} brahma ${fmt(jan2.brahmaMuhurta.start)}`);
check('Jan2 masa/samvat', jan2.masaPurnimanta === 'Pausha' && jan2.masaAmanta === 'Margashirsha' && jan2.vikramSamvat === 2083 && jan2.shakaSamvat === 1948, `${jan2.masaPurnimanta}/${jan2.masaAmanta} VS${jan2.vikramSamvat} Shaka${jan2.shakaSamvat}`);

// 7. Choghadiya Sat Jan 2 Gilbert: day Kaal..Kaal, night Labh..Labh,
//    each day part ~75m (10h daylight/8), night ~105m (14h/8).
const chog = choghadiya(new Date('2027-01-02T12:00:00-07:00'));
check('choghadiya Sat day sequence', chog.day.map(x=>x.name).join(',')==='Kaal,Shubh,Rog,Udveg,Chal,Labh,Amrit,Kaal', chog.day.map(x=>x.name).join(','));
check('choghadiya Sat night sequence', chog.night.map(x=>x.name).join(',')==='Labh,Udveg,Shubh,Amrit,Chal,Rog,Kaal,Labh', chog.night.map(x=>x.name).join(','));
check('choghadiya Sat times', Math.abs(mins(fmt(chog.day[0].start))-mins('07:30'))<=2 && Math.abs(mins(fmt(chog.day[2].start))-mins('10:00'))<=3 && Math.abs(mins(fmt(chog.night[0].start))-mins('17:30'))<=2, `day ${fmt(chog.day[0].start)} rog ${fmt(chog.day[2].start)} night ${fmt(chog.night[0].start)}`);
const allFirst = [3,4,5,6,7,8,9].map(d=>choghadiya(new Date(`2027-01-0${d}T12:00:00-07:00`)).day[0].name+'/'+choghadiya(new Date(`2027-01-0${d}T12:00:00-07:00`)).night[0].name);
check('choghadiya firsts Sun..Sat', allFirst.join(' ')==='Udveg/Shubh Amrit/Chal Rog/Kaal Labh/Udveg Shubh/Amrit Chal/Rog Kaal/Labh', allFirst.join(' '));
// 8. Local Ekadashi observance (Gilbert): Saphala India Jan 3 -> local
//    Jan 2 (Krishna Ekadashi from Jan 2 01:53 MST, at Jan 2 sunrise),
//    parana Jan 3 after Hari Vasara (~10:11). Jaya India Feb 17 ->
//    local Feb 16 kshaya (tithi touches no Gilbert sunrise), Vaishnava
//    Feb 17. Parsva India Sep 11 -> local Sep 10 vriddhi (two sunrises).
const saphala = localEkadashi('2027-01-03');
check('Saphala Gilbert local date', saphala.date === '2027-01-02' && saphala.kind === 'sunrise' && saphala.paksha === 'Krishna' && saphala.offsetDays === -1,
  `India 2027-01-03 -> local ${saphala.date} ${saphala.kind} ${saphala.paksha}`);
check('Saphala tithi span', Math.abs(mins(fmt(saphala.tithiStart)) - mins('01:53')) <= 20 && Math.abs(mins(fmt(saphala.tithiEnd)) - mins('03:39')) <= 20,
  `${fmt(saphala.tithiStart)} Jan2 -> ${fmt(saphala.tithiEnd)} Jan3 (expected ~01:53 -> ~03:39)`);
check('Saphala parana Jan 3', saphala.parana.date === '2027-01-03' && Math.abs(mins(fmt(saphala.parana.start)) - mins('10:11')) <= 20 && saphala.parana.end > saphala.parana.start,
  `parana ${saphala.parana.date} ${fmt(saphala.parana.start)}-${fmt(saphala.parana.end)} MST (expected Jan 3 ~10:11-)`);
const jaya = localEkadashi('2027-02-17');
check('Jaya Gilbert kshaya', jaya.date === '2027-02-16' && jaya.kind === 'kshaya' && jaya.vaishnavaDate === '2027-02-17' && jaya.parana.date === '2027-02-17',
  `India 2027-02-17 -> local ${jaya.date} ${jaya.kind} vaishnava ${jaya.vaishnavaDate} parana ${jaya.parana.date}`);
const parsva = localEkadashi('2027-09-11');
check('Parsva Gilbert vriddhi', parsva.date === '2027-09-10' && parsva.kind === 'vriddhi' && parsva.vaishnavaDate === '2027-09-11',
  `India 2027-09-11 -> local ${parsva.date} ${parsva.kind} vaishnava ${parsva.vaishnavaDate}`);
// Whole 2027-2028 list at Gilbert: monotonic local dates, sane offsets,
// parana always the next civil day, sunrise tithi Ekadashi unless kshaya.
const fest = JSON.parse(readFileSync(new URL('../data/festivals.json', import.meta.url), 'utf8'));
let prev = '', listOk = true, diffCount = 0;
for (const e of fest.ekadashis) {
  const r = localEkadashi(e.date);
  if (r.date <= prev || Math.abs(r.offsetDays) > 2) listOk = false;
  if (r.kind !== 'kshaya' && !(r.sunriseTithi.index === 11 || r.sunriseTithi.index === 26)) listOk = false;
  const paranaExpect = new Date(Date.parse(r.date + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10);
  if (r.parana.date !== paranaExpect || !r.parana.start || !r.parana.end || r.parana.end < r.parana.start) listOk = false;
  if (r.date !== e.date) diffCount++;
  prev = r.date;
}
check('all 50 Ekadashis Gilbert local', listOk && diffCount > 0, `50 entries monotonic, ${diffCount} differ from India at Gilbert`);
console.log(fail ? `\n${fail} FAILURES` : '\nAll checks passed');
process.exit(fail ? 1 : 0);
