# Bhagavad Gita verses — source, licence and attribution

`verses.json` contains **all 700 verses** (standard 700-verse numbering;
chapter counts 47,72,43,42,29,47,30,28,34,42,55,20,34,27,20,24,28,78;
the 701 count includes Arjuna's chapter-13 opening question as an extra
verse, merged into 13.1 here), each with Devanagari Sanskrit, IAST
transliteration, an English translation, a Hindi meaning (`hindi`),
an original Gujarati translation (`gujarati`), editorial topic tags
(`peace` / `strength` / `duty` / `detachment` / `fearlessness`; narrative
verses may have none), and short plain meanings (≤95 chars, complete
sentences) for the Lock Screen: `short` (English, from Besant's text),
`short_hi` (plain Hindi) and `short_gu` (plain Gujarati), all written for
this pack, not copied from any modern translation.

## Attribution to ship with the widget pack

> Bhagavad Gita, translated by Annie Besant, *The Bhagavad-Gita* (4th edition,
> Madras: G. A. Natesan & Co., 1922). Public domain. Sanskrit text: public domain.
> Hindi meanings: Bhagavad Gita verse data from readgita.com
> (https://readgita.com), CC BY 4.0. Gujarati translations written for this project.

## Source actually used

- **Translation:** Annie Besant, *The Bhagavad-Gita, or The Lord's Song, with the
  text in Devanagari and an English translation*, 4th edition, Oct 1922
  (1st ed. 1907). Transcription on Wikisource:
  https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)
- **Machine-readable dataset:** `anki38/gita-verses-dataset` —
  https://github.com/anki38/gita-verses-dataset — all 700 verses as
  `data/verses.json`, sourced by its authors from the Wikisource transcription of
  Besant 1922 ("with its printing errors corrected; Besant's own spelling is kept").
  Citeable via DOI 10.5281/zenodo.25177259.
- **Fields taken:** `id`, `chapter`, `verse`, `sanskrit`, `iast`,
  `translation_besant_1922`, and `meaning_hindi` (stored as `hindi`).
  The dataset's `meaning_english`, summaries and word glosses were **not**
  used (see licence split below).
- **Short Hindi/Gujarati (`short_hi`/`short_gu`):** original plain-language
  shortenings of the verse meaning, written for this project (≤95 chars).
- **Gujarati (`gujarati`):** original plain-Gujarati translation written for
  this project verse by verse from Besant's English and the Hindi meaning
  (no open Gujarati dataset used); Gujarati script, 1–2 sentences per verse.
- **Transformations (only these):** the Sanskrit and IAST half-line arrays were
  joined with a single space; runs of whitespace in the English were collapsed.
  Wording, Besant's spellings (e.g. "Pârtha", "Kuntî") and punctuation are
  otherwise verbatim — including 14 verses whose translation ends in a comma or
  semicolon because Besant's sentence continues into the next verse (e.g. 4.7,
  6.5, 12.13, 16.1). Topic tags are original editorial additions for this pack.

## Why this is public domain / freely usable

- **Sanskrit text:** the Bhagavad Gita is roughly two thousand years old;
  public domain everywhere.
- **IAST transliteration:** generated letter-for-letter from the Devanagari in
  the dataset and declared public domain in its `LICENSE.md`.
- **Besant's English:** published 1922 (first edition 1907), so public domain in
  the United States (published before 1 January 1932, per the Wikisource
  copyright notice). Besant died in 1933, so it is also public domain in
  life-plus-93-years-or-less jurisdictions (including India and the UK/EU
  life-plus-70 term). Caveat: in the rare life-plus-100 jurisdiction, check the
  local term before commercial distribution there.
- **Dataset licence split** (its `LICENSE.md`, verified 2027-01-01): Sanskrit,
  IAST and Besant 1922 are public domain ("Use them freely"); the plain-English /
  Hindi meanings, summaries and word glosses are CC BY 4.0 with credit to
  readgita.com. Since this pack uses only the public-domain fields, no CC BY
  obligation attaches, but the courtesy credit above is included anyway.

## Options considered and rejected

- **Swami Sivananda (Divine Life Society):** *not* public domain. The WWW
  edition (2000) at https://www.dlshq.org/download2/bgita.htm is marked
  "© The Divine Life Trust Society" and "This WWW reprint is for free
  distribution" — free distribution of that reprint is not a licence to extract
  and repackage the translation in another product. IIT Kanpur's Gita Supersite
  likewise lists it as reproduced "by permission". Rejected on licensing grounds.
- **Edwin Arnold, *The Song Celestial* (1885):** public domain, but a verse-form
  paraphrase that does not map cleanly verse-by-verse. Rejected on accuracy grounds.
- **Besant & Bhagavan Das (1905; 2nd rev. ed. 1926):** also public domain in the
  US and India, and a good alternative, but the solo Besant 1922 edition already
  had a clean, per-verse, Devanagari-parallel transcription and dataset.
- **vedicscriptures/bhagavad-gita (GPL-3.0 repo):** its translations are credited
  per-author (Sivananda, Gambhirananda, Tejomayananda, etc.) with a note to check
  each original edition's terms — mixed rights, so not used as the source.

## Numbering

Refs use the usual 700-verse numbering (chapter 13 = 34 verses), matching the
dataset's `id` field, and every ref was checked against the record's own
`chapter`/`verse` fields. Note: in Besant's printed edition, chapter 13 counts
Arjuna's opening question as 13.1, so her printed chapter-13 numbers run one
ahead of the refs used here (the dataset records this as `besant_number`).
Chapter 1 is narrative (Arjuna's despair), so it contributes a single verse
(1.32); chapter 2 contributes the most (32).

## Spot checks performed

Famous verses were cross-checked ref ↔ Sanskrit ↔ English, including 2.20
(*na jāyate mriyate vā*), 2.47 (*karmaṇyevādhikāraste*), 3.35
(*śreyān svadharmo viguṇaḥ*), 4.7 (*yadā yadā hi dharmasya*), 6.5
(*uddharedātmanātmānaṃ*), 6.35 (*abhyāsena tu kaunteya*), 9.22
(*yogakṣemaṃ vahāmyaham*), 11.32 (*kālo'smi* — Besant renders chapter 11 in
verse; verified against independent reproductions of the 1922 text), 18.66
(*sarvadharmān parityajya … mā śucaḥ*) and 18.78 (*yatra yogeśvaraḥ kṛṣṇo*).

## Validation (2027-01-01)

- JSON parses; 700 records; chapter counts as above; no duplicate refs;
  every field non-empty, including `hindi` (Devanagari) and `gujarati`
  (Gujarati script) for all 700; every `short` ≤95 chars (validated in tools/test.mjs).
- Topic counts (a verse may carry several): peace 91, detachment 71,
  strength 55, fearlessness 51, duty 45 — every topic ≥15 as required.
- Chapters represented: 1:1, 2:32, 3:14, 4:11, 5:11, 6:16, 7:3, 8:4, 9:8,
  10:4, 11:4, 12:8, 13:7, 14:5, 15:4, 16:4, 17:4, 18:19.
