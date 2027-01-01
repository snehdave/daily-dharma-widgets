# Festivals & Ekadashis 2027–2028 — sources and confidence

Data file: `festivals.json` — 36 festivals (18 per year × 2027, 2028) and
50 Ekadashis (25 in 2027, 25 in 2028; Smarta fasting day, India / New Delhi).
Checked 2027-01-01.

## Basis / timezone caveat (India vs Arizona)

- All dates are **as observed in India (New Delhi, IST)**, following
  Drik Panchang reckoning as republished/cross-checked by the sources below.
- A tithi is judged at local sunrise (or pradosh/midnight/moonrise for some
  festivals), **not** by converting IST to local time. Arizona
  (America/Phoenix, UTC−7, no DST; ~12.5 h behind IST) therefore often keeps
  a festival or Ekadashi **the day before** the India date, occasionally the
  same day — never assume a fixed offset. Example from Drik Panchang's own
  2027 Ekadashi pages: Saphala is 3 Jan in New Delhi but 2 Jan in Los
  Angeles; Vijaya 4 Mar Delhi vs 3 Mar Los Angeles. A widget shown in
  Arizona should ideally recompute per-city, or at minimum label dates
  "India" and warn US observance may differ by a day.
- Makar Sankranti is solar: the Sun's ingress time decides the civil day.
  In 2027 ingress is late on 14 Jan IST, so India observes **15 Jan**
  (not the commonly quoted 14 Jan); US observance may be 14 Jan. In 2028
  ingress is in the small hours of 15 Jan IST, observed 15 Jan in India.
- Ekadashi tradition split: dates listed are the **Smarta** day. Vaishnava /
  ISKCON observance is sometimes one day later (arunodaya rule) — see
  uncertain/split dates below. The widget should not present Smarta dates as
  ISKCON dates.

## Sources (URLs as returned by search, verbatim)

Primary, opened and read in full:

1. Vrat Festivals — Hindu Festival Calendar 2027 (states: India dates
   following Drik Panchang; flags Holi/Janmashtami/Kartik Purnima splits and
   Vaishnava Ekadashi differences):
   https://vratfestivals.com/post/hindu-festival-calendar-2027
2. Free Panchang — Hindu Calendar 2028 (New Delhi IST; states sources are
   Drik Panchang 2028 festival/Ekadashi/Purnima/Amavasya lists for New Delhi,
   cross-checked with its own Lahiri-ayanamsa calculation and AstroSage /
   HinduPad):
   https://freepanchang.org/festivals/2028/
3. Sanatan24 — Ekadashi 2027 complete list (states: Drik Panchang, New
   Delhi; lists Vaishnava alternatives):
   https://sanatan24.com/en/info/ekadashi-list-2027
4. VedicSense — Ekadashi 2028, all 25 dates (New Delhi IST, tithi and parana
   times; explains Smarta vs Vaishnava/ISKCON):
   https://vedicsense.in/ekadashi/2028

Corroborating search results (snippets cross-checked against the above;
agreement noted in confidence section):

5. Drik Panchang 2027 Ekadashi dates (New Delhi):
   http://www.drikpanchang.com/vrats/ekadashidates.html
   and Los Angeles page showing US day-shifts:
   https://www.drikpanchang.com/vrats/ekadashidates.html?geoname-id=5368361&year=2027
6. Drik Panchang 2027 Marathi/Hindu calendars (Maha Shivaratri 6 Mar 2027,
   Lakshmi Puja/Diwali 29 Oct 2027, Govardhan 30 Oct 2027):
   https://www.drikpanchang.com/marathi/calendar/marathi-calendar.html?year=2027
7. 2028 corroboration: https://drrpsharma.com/guides/festivals-2028.html
   (Raksha Bandhan 5 Aug, Janmashtami 13 Aug, Ganesh Chaturthi 23 Aug,
   Navratri from 19 Sep, Dussehra 27 Sep, Diwali 17 Oct, Bhai Dooj 19 Oct,
   Holi 11 Mar, Makar Sankranti 15 Jan);
   https://vidhata.app/hindu-festivals-2028-calendar (Makar Sankranti 15 Jan,
   Holi 11 Mar, Diwali 17 Oct, Govardhan 18 Oct, Bhai Dooj 19 Oct — but
   Vasant Panchami listed 1 Feb, see below);
   https://www.infoplease.com/calendars/holidays/hindu-festival-dates-2015-2030
   (2028: Makar Sankranti 15 Jan, Vasant Panchami 31 Jan, Maha Shivaratri
   23 Feb, Ram Navami 3 Apr, Navaratri 19 Sep, Diwali 17 Oct; its "Holi
   10 Mar" is Holika Dahan day);
   https://taradisha.in/festivals/2028 and
   https://jaapmitra.codivolabs.com/festivals-2028 (Vasant Panchami 31 Jan,
   Maha Shivaratri 23 Feb, Holi 11 Mar, Diwali 17 Oct 2028).
8. 2028 Ekadashi corroboration (same 25 dates/names as VedicSense and Free
   Panchang): https://purohit.io/festivals/ekadashi/2028 ,
   https://navagraha.app/ekadashi/2028/ ,
   https://Jyotish.info/calendar/ekadashi/2028/ ,
   https://www.saavirajyotish.in/ekadashi/2028?city=pune
9. 2027 Ekadashi corroboration (same 25 dates/names; also gives US shifts):
   https://jyomance.com/learn/ekadashi-2027 ,
   https://www.bhaktimantra.in/gyan/ekadashi-2027/english/ ,
   https://astronath.com/blog/ekadashi-2027-dates-list
   Note: https://itcmangaldeep.in/guides/ekadashi-2027-dates-fasting-rules/
   differs on two days (Pausha Putrada 19 Jan, Vijaya 3 Mar) and itself
   notes Drik Panchang lists 18 Jan / 4 Mar — we follow Drik Panchang.
10. 2027 festival corroboration: https://ritsin.com/blog/hindu-festivals-2027-calendar-dates/
    and https://deva.bloomsynth.com/blog/hindu-festival-calendar/
    (Makar Sankranti 15 Jan, Vasant Panchami 11 Feb, Maha Shivaratri 6 Mar,
    Holi 22 Mar, Ram Navami 15 Apr, Janmashtami 25 Aug, Ganesh Chaturthi
    4 Sep, Navratri 30 Sep, Dussehra 9 Oct, Diwali 29 Oct 2027).

## Confidence per date

High = two or more independent listings agree, no known split.
Medium = genuine panchang split exists; chosen date is the Drik Panchang /
majority India date, alternative noted in the JSON `note` where relevant.

### Festivals 2027 — high, except:
- Holi 2027-03-22 — **medium**. Drik Panchang/most calendars: Holika Dahan
  21 Mar evening, Rangwali Holi 22 Mar. Government of India holiday list and
  some panchangs print 23 Mar; one computed calendar (Vidhata) also gives
  Holika Dahan 22 Mar / Holi 23 Mar.
- Janmashtami 2027-08-25 — high-medium. Drik Panchang and ISKCON both
  25 Aug per source 1; a few computed calendars print 24 Aug.
- Kartik Purnima 2027-11-14 — high-medium. Festival day 14 Nov; Purnima
  vrat / Dev Diwali kept 13 Nov evening. Some calendars print both on one day.
- Makar Sankranti 2027-01-15 — high for India; expect 14 Jan in many US
  listings (solar ingress timing, see caveat).
- All other 2027 festivals (Vasant Panchami 11 Feb, Maha Shivaratri 6 Mar,
  Ram Navami 15 Apr, Hanuman Jayanti 20 Apr, Akshaya Tritiya 9 May,
  Guru Purnima 18 Jul, Raksha Bandhan 17 Aug, Ganesh Chaturthi 4 Sep,
  Navratri start 30 Sep, Dussehra 9 Oct, Diwali 29 Oct, Govardhan 30 Oct,
  Bhai Dooj 31 Oct, Gita Jayanti 9 Dec) — **high**.

### Festivals 2028 — high, except:
- Vasant Panchami 2028-01-31 — **medium**. Majority (Free Panchang with
  Panchami from 07:14 on 31 Jan Delhi, InfoPlease, TaraDisha, JaapMitra):
  31 Jan. Vidhata and AstraVani print 1 Feb. Chosen: 31 Jan.
- Dussehra 2028-09-27 — high for Delhi/North India; Bengal Vijayadashami
  and Durga visarjan 28 Sep (Dashami timing).
- Kartik Purnima 2028-11-02 — high-medium; Dev Deepawali 1 Nov evening.
- Diwali 2028-10-17 — high; note Narak Chaturdashi falls the same day,
  Dhanteras listings vary 15 vs 16 Oct (not in JSON).
- Ram Navami 2028-04-03 — high-medium (Navami begins late morning 3 Apr
  Delhi; Ashtami that morning).
- All other 2028 festivals (Makar Sankranti 15 Jan, Maha Shivaratri 23 Feb,
  Holi 11 Mar, Hanuman Jayanti 9 Apr, Akshaya Tritiya 27 Apr,
  Guru Purnima 6 Jul, Raksha Bandhan 5 Aug, Janmashtami 13 Aug,
  Ganesh Chaturthi 23 Aug, Navratri start 19 Sep, Govardhan 18 Oct,
  Bhai Dooj 19 Oct, Gita Jayanti 27 Nov) — **high**.

### Ekadashis
- 2027: 25 dates/names — **high** (Smarta, Delhi). Saphala occurs twice
  (3 Jan and 23 Dec) because there is no Adhik Maas in 2027.
  Vaishnava/ISKCON day is one day later for at least Pausha Putrada
  (19 Jan), Kamika (30 Jul) and Rama (26 Oct) per source 3; source 1
  additionally lists Vijaya, Nirjala and Parsva as Vaishnava-next-day —
  sources disagree on the full Vaishnava subset, so treat Vaishnava dates
  as unverified here and check an ISKCON calendar before labelling.
- 2028: 25 dates/names — **high** (Smarta, Delhi; verified across sources
  2, 4 and 8 — exact names for 2028 were verifiable, no best-effort needed).
  Pausha Putrada occurs twice (8 Jan and 27 Dec).
  Vaishnava day one day later for Jaya (7 Feb), Vijaya (21 Feb),
  Kamada (6 Apr), Aja (17 Aug), Devutthana (29 Oct) and Utpanna (13 Nov)
  per sources 2/8.
- Spelling variants normalised: Shattila (not Shatatila), Papamochani
  (Papmochani), Parsva/Parivartini, Devutthana/Devuthani/Prabodhini.

## Validation

JSON parses; all dates valid ISO `YYYY-MM-DD`; festivals and Ekadashis each
sorted ascending; counts 36 festivals + 50 Ekadashis. Gita Jayanti coincides
with Mokshada Ekadashi in both years (2027-12-09, 2028-11-27), as expected.
