# QuranGrammar — Shared Architecture & Data Contracts

> **Purpose:** An interactive web application built on the Holy Quran to teach learners how to read Arabic and master Quranic grammar (Harakat → Tajweed & Waqf → Sarf & Nahw), progressing from the simplest verses to the most grammatically complex.
>
> **Visual & Technical Foundation:** Rebuilt in the Liquid Glass light-mode design language of `QuranRecitation` (`React 19 + TypeScript 5.8 + Vite 6 + Tailwind CSS v4 + lucide-react`, `Amiri` Arabic calligraphy + `Plus Jakarta Sans` UI typography).

---

## 1. Authoritative Verse Numbering (Alislam.org Convention)

All datasets and UI views use **Alislam.org's verse numbering convention**:
- **Surah 1 (Al-Fatihah):** Bismillah is Verse 1 (7 verses total).
- **Surah 9 (At-Tawbah):** No Bismillah prefix (129 verses total).
- **Surahs 2–8 and 10–114:** Bismillah (`بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ`) is counted as **Verse 1**, shifting subsequent verses by `+1` relative to standard Tanzil/Kufic numbering.
- **Total verses indexed:** `6,348` (`6,236` base verses + `112` Bismillah prefix verses).
- Every verse object carries:
  - `alislamKey`: `"surah:alislamAyah"` (e.g. `"2:2"`)
  - `standardKey`: `"surah:standardAyah"` (e.g. `"2:1"`, or `"2:0"` for Bismillah prefix)
  - `alislamUrl`: `"https://www.alislam.org/quran/app/{surah}:{alislamAyah}"`
  - `audioUrl`: `"https://everyayah.com/data/Alafasy_128kbps/{surah:03d}{standardAyah:03d}.mp3"` (where Bismillah prefix uses `000`, e.g., `002000.mp3`)
  - `isBismillah`: `boolean` (true for the 112 Bismillah prefixes and `1:1`; in curriculum sorting, `1:1` is the canonical Bismillah entry while the 112 repeated prefixes are flagged with `isRepeatedBismillah: true` so the learner UI can toggle showing/hiding repeated Bismillahs without losing complete 6,348-verse coverage)

---

## 2. Six-Tier Progressive Curriculum

| Tier | Slug | Title | Arabic Title | Primary Focus | Target Score Range |
|---:|---|---|---|---|---|
| 1 | `foundations` | Reading & Harakat Foundations | الحروف والحركات | Very short verses, core letters, fathah/kasrah/dammah, sukun, basic tanwin | `0 – 18` |
| 2 | `fluency` | Word Decoding & Joining | القراءة والوصل | Short verses, shaddah, hamzat al-wasl, al-shamsiyyah/qamariyyah, simple long vowels | `18 – 32` |
| 3 | `tajweed` | Core Tajweed & Articulation | أحكام التجويد | Qalqalah, nun sakinah/tanwin (izhar, idgham, iqlab, ikhfa), mim sakinah, madd varieties | `32 – 48` |
| 4 | `waqf` | Punctuation, Waqf & Cadence | الوقف والابتداء | Quranic pause signs (`ۖ ۗ ۚ ۙ ۘ ۛ`), multi-clause phrasing, medium-length verses | `48 – 64` |
| 5 | `morphology` | Morphology (Sarf) & Structures | الصرف والتراكيب | Derived verb forms, broken/sound plurals, pronouns, prepositional & idafah chains | `64 – 80` |
| 6 | `syntax` | Advanced Syntax (Nahw) & Passages | النحو والآيات الطوال | Conditional/relative chains, nested clauses, long legal/narrative verses, rhetorical complexity | `80 – 100` |

---

## 3. Shared Canonical Rule IDs (Cross-Agent Contract)

Agent 1 (`public/data/arabic-rules.json`) defines full entries for these rule IDs (and may add additional granular rules). Agent 2 (`scripts/sort_quran_verses.py`) tags verses using these **exact** IDs in each verse's `detectedRuleIds: string[]`, and Agent 3 (`src/`) links verse chips directly to rule cards via these IDs!

### Category `harakat` (Diacritics & Reading Marks)
- `harakah_fathah` — Fathah (فَتْحَة)
- `harakah_kasrah` — Kasrah (كَسْرَة)
- `harakah_dammah` — Dammah (ضَمَّة)
- `harakah_sukun` — Sukun (سُكُون)
- `harakah_shaddah` — Shaddah / Tashdid (شَدَّة)
- `harakah_tanwin` — Tanwin (تَنْوِين — fathatan, kasratan, dammatan)
- `harakah_dagger_alif` — Alif Khanjariyyah / Dagger Alif (أَلِف خَنْجَرِيَّة `ٰ`)
- `harakah_hamzat_wasl` — Hamzat al-Wasl (هَمْزَة الوَصْل `ٱ`)
- `harakah_maddah` — Maddah Sign (مَدَّة `ٓ`)

### Category `tajweed` (Pronunciation & Recitation Rules)
- `tajweed_lam_shamsiyyah` — Sun Letters Assimilation (اللَّام الشَّمْسِيَّة)
- `tajweed_lam_qamariyyah` — Moon Letters Pronunciation (اللَّام القَمَرِيَّة)
- `tajweed_qalqalah` — Qalqalah Echoing Letters (قَلْقَلَة — ق ط ب ج د)
- `tajweed_ghunnah` — Ghunnah Nasalization (غُنَّة — نّ / مّ)
- `tajweed_idgham` — Idgham Merging (إِدْغَام)
- `tajweed_ikhfa` — Ikhfa Concealment (إِخْفَاء)
- `tajweed_iqlab` — Iqlab Conversion (إِقْلَاب `ۢ`)
- `tajweed_izhar` — Izhar Clear Pronunciation (إِظْهَار)
- `tajweed_madd_tabii` — Natural Elongation (مَدّ طَبِيعِي)
- `tajweed_madd_farai` — Extended / Secondary Madd (مَدّ فَرْعِي — متصل / منفصل / لازم)
- `tajweed_muqattaat` — Disjointed Opening Letters (الحُرُوف المُقَطَّعَات)

### Category `waqf` (Quranic Punctuation & Pause Signs)
- `waqf_lazim` — Mandatory Stop (وقف لازم `ۘ`)
- `waqf_mamnu` — Prohibited Stop (لا وقف `ۙ`)
- `waqf_jaiz` — Permissible Stop (وقف جائز `ۚ`)
- `waqf_wasl_awla` — Continuing Preferred (الوصل أولى `ۖ`)
- `waqf_waqf_awla` — Stopping Preferred (الوقف أولى `ۗ`)
- `waqf_muanaqah` — Paired/Embracing Stop (معانقة `ۛ`)
- `waqf_sajdah` — Prostration Sign (سجدة التلاوة `۩`)
- `waqf_rub_hizb` — Quarter-Hizb Marker (ربع الحزب `۞`)

### Category `sarf` (Morphology)
- `sarf_definite_al` — Definite Article `ال`
- `sarf_attached_pronouns` — Attached Possessive/Object Pronouns (`ـهُ، ـهَا، ـهُمْ، ـكَ، ـكُمْ، ـنَا`)
- `sarf_sound_plural` — Sound Masculine/Feminine Plurals (`ـُونَ / ـِينَ / ـَاتٌ`)
- `sarf_verb_prefix_imperfect` — Imperfect Verb Prefixes (`يَـ / تَـ / أَـ / نَـ`)
- `sarf_derived_forms` — Derived Verb Patterns (Forms II–X, e.g. `اسْتَـ`, `تَفَعَّلَ`, `أَفْعَلَ`)

### Category `nahw` (Grammar & Syntax)
- `nahw_prepositions` — Prepositional Phrases / Harf Jarr (`فِي، مِن، إِلَى، عَلَى، عَن، بِـ، لِـ`)
- `nahw_inna_sisters` — Emphatic Particles / Inna & Sisters (`إِنَّ، أَنَّ، كَأَنَّ، لَٰكِنَّ، لَيْتَ، لَعَلَّ`)
- `nahw_relative_pronouns` — Relative Pronouns (`ٱلَّذِي، ٱلَّتِي، ٱلَّذِينَ`)
- `nahw_demonstratives` — Demonstrative Pronouns (`هَٰذَا، ذَٰلِكَ، تِلْكَ، أُو۟لَٰٓئِكَ`)
- `nahw_conditional` — Conditional & Interrogative Particles (`إِذَا، إِن، لَوْ، مَن، كَيْفَ، هَلْ`)
- `nahw_negation` — Negation Particles (`لَا، مَا، لَمْ، لَن، لَيْسَ`)
- `nahw_vocative` — Vocative Address (`يَٰٓأَيُّهَا، يَٰقَوْمِ، رَبَّنَا`)
- `nahw_exception` — Exception Construction (`إِلَّا`)

---

## 4. JSON File Schemas

### A. `public/data/arabic-rules.json` (Owned by Agent 1)
```json
{
  "version": "1.0.0",
  "generatedAt": "ISO-8601",
  "categories": [
    {
      "id": "alphabet | harakat | tajweed | waqf | sarf | nahw",
      "title": "string",
      "arabicTitle": "string",
      "description": "string",
      "colorToken": "emerald | sky | amber | violet | rose | teal",
      "order": 1
    }
  ],
  "alphabet": [
    {
      "id": "letter_alif",
      "order": 1,
      "letter": "ا",
      "name": "Alif",
      "arabicName": "ألف",
      "transliteration": "ā / '",
      "forms": { "isolated": "ا", "initial": "ا", "medial": "ـا", "final": "ـا" },
      "connectsNext": false,
      "sunOrMoon": "moon",
      "makhraj": "Al-Jawf (oral cavity)",
      "pronunciationTip": "string",
      "exampleWord": "ٱللَّهُ",
      "exampleRef": "1:1"
    }
  ],
  "rules": [
    {
      "id": "tajweed_qalqalah",
      "category": "tajweed",
      "tier": 3,
      "title": "Qalqalah (Echoing Bounce)",
      "arabicTitle": "قَلْقَلَة",
      "symbol": "ق ط ب ج د",
      "shortSummary": "One-sentence learner summary",
      "explanation": "Detailed explanation of the rule and why it matters.",
      "howToSpot": "How to recognize this rule visually in Uthmani script",
      "pronunciationGuide": "How to pronounce or apply it when reading",
      "colorToken": "amber",
      "examples": [
        {
          "arabic": "قُلْ هُوَ ٱللَّهُ أَحَدٌ",
          "highlight": "أَحَدٌ",
          "transliteration": "Qul huwa Allāhu aḥad",
          "meaning": "Say, He is Allah, the One",
          "alislamKey": "112:2"
        }
      ],
      "relatedRuleIds": ["harakah_sukun"]
    }
  ]
}
```

### B. `public/data/curriculum-index.json` (Owned by Agent 2)
```json
{
  "version": "1.0.0",
  "source": "Alislam.org verse numbering + Uthmani Quranic script",
  "totalVerses": 6348,
  "uniqueCurriculumVerses": 6236,
  "repeatedBismillahCount": 112,
  "tiers": [
    {
      "tier": 1,
      "slug": "foundations",
      "title": "Reading & Harakat Foundations",
      "arabicTitle": "الحروف والحركات",
      "description": "string",
      "colorToken": "emerald",
      "minScore": 0,
      "maxScore": 18,
      "verseCount": 0,
      "uniqueVerseCount": 0,
      "rankStart": 1,
      "rankEnd": 0,
      "dataPath": "/data/tiers/tier-1.json",
      "sampleVerses": []
    }
  ],
  "surahs": [
    {
      "number": 1,
      "name": "Al-Fatihah",
      "arabicName": "الفاتحة",
      "englishTitle": "The Opening",
      "revelationType": "Meccan",
      "verseCount": 7,
      "avgComplexity": 24.5,
      "minComplexity": 12.0,
      "maxComplexity": 48.2,
      "easiestRank": 42
    }
  ],
  "topRuleCounts": { "harakah_fathah": 6348 }
}
```

### C. `public/data/tiers/tier-{1..6}.json` (Owned by Agent 2)
```json
{
  "tier": 1,
  "slug": "foundations",
  "title": "Reading & Harakat Foundations",
  "verses": [
    {
      "rank": 1,
      "uniqueRank": 1,
      "surah": 108,
      "surahName": "Al-Kawthar",
      "surahArabicName": "الكوثر",
      "alislamAyah": 2,
      "standardAyah": 1,
      "alislamKey": "108:2",
      "standardKey": "108:1",
      "alislamUrl": "https://www.alislam.org/quran/app/108:2",
      "audioUrl": "https://everyayah.com/data/Alafasy_128kbps/108001.mp3",
      "arabicText": "إِنَّآ أَعْطَيْنَٰكَ ٱلْكَوْثَرَ",
      "isBismillah": false,
      "isRepeatedBismillah": false,
      "tier": 1,
      "complexityScore": 11.4,
      "dimensions": {
        "reading": 10.2,
        "tajweed": 8.5,
        "waqf": 0.0,
        "morphology": 14.0,
        "syntax": 12.5
      },
      "metrics": {
        "wordCount": 3,
        "letterCount": 14,
        "diacriticCount": 15,
        "avgWordLength": 4.7,
        "pauseMarkCount": 0,
        "ruleCount": 5
      },
      "detectedRuleIds": ["harakah_fathah", "harakah_shaddah", "tajweed_madd_farai", "sarf_definite_al", "nahw_inna_sisters"]
    }
  ]
}
```

---

## 5. File Ownership Boundaries (Zero Conflict Policy)

- **Agent 1 (`arabic-linguist-researcher`):**
  - `research/arabic-rules-reference.md`
  - `public/data/arabic-rules.json`
- **Agent 2 (`quran-complexity-sorter`):**
  - `scripts/sort_quran_verses.py`
  - `data/sorted-verses-full.json`
  - `public/data/curriculum-index.json`
  - `public/data/tiers/tier-1.json` through `tier-6.json`
  - `research/complexity-methodology.md`
- **Agent 3 (`app-framework-architect`):**
  - `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `public/manifest.webmanifest`
  - All files under `src/`
