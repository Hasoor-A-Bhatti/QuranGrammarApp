# QuranGrammar — Computational Complexity Scoring Methodology

> **Pipeline:** [`scripts/sort_quran_verses.py`](../scripts/sort_quran_verses.py) (Python 3 standard library only, fully deterministic)  
> **Source Corpus:** [`data/source/quran-uthmani.json`](../data/source/quran-uthmani.json) + [`scripts/surah_metadata.py`](../scripts/surah_metadata.py)  
> **Verse Numbering Convention:** Alislam.org (`6,348` total verses = `6,236` unique base verses + `112` Bismillah prefix verses)

---

## 1. Corpus & Alislam.org Numbering Invariants

All exported datasets strictly implement **Alislam.org's authoritative verse numbering convention**:

| Surah Group | Rule | Verse Count |
|---|---|---:|
| **Surah 1 (Al-Fatihah)** | Bismillah is Verse 1 (`standardAyah=1`, `alislamAyah=1`, `isBismillah=true`, `isRepeatedBismillah=false`) | 7 |
| **Surah 9 (At-Tawbah)** | No Bismillah prefix (`alislamAyah = standardAyah`) | 129 |
| **Surahs 2–8 & 10–114** (112 Surahs) | Bismillah prefix is Verse 1 (`standardAyah=0`, `alislamAyah=1`, `isBismillah=true`, `isRepeatedBismillah=true`); all subsequent verses shift by `+1` (`alislamAyah = standardAyah + 1`) | 6,212 |
| **Total Indexed** | **`6,236` unique curriculum verses + `112` repeated Bismillah prefixes** | **6,348** |

Every verse carries:
- `rank` (`1..6348`): global monotonic ordering across all 6,348 verses
- `uniqueRank` (`1..6236` for non-repeated-Bismillah verses; `null` for the 112 repeated Bismillahs)
- `alislamKey` (`"surah:alislamAyah"`), `standardKey` (`"surah:standardAyah"`), `alislamUrl`, and `audioUrl` (using `000` for Bismillah prefix audio, e.g. `002000.mp3`).

---

## 2. Exact Uthmani Unicode Findings in `quran-uthmani.json`

Direct inspection of `data/source/quran-uthmani.json` revealed **69 distinct Unicode codepoints** across the 6,236 base verses, with several crucial Medina Mushaf encoding behaviors that directly shaped the rule detectors:

| Codepoint | Glyph | Unicode Name | Corpus Count | Computational Linguistic Significance |
|---|---|---|---|---|
| `U+0671` | `ٱ` | Arabic Letter Alef Wasla | 13,483 | Explicitly marks Hamzat al-Wasl (e.g., `ٱلْحَمْدُ`, `ٱلرَّحِيمِ`). |
| `U+0670` | `ٰ` | Superscript Alef (Dagger Alif) | 9,726 | Marks unwritten long ā (`ٱلرَّحْمَٰنِ`, `ذَٰلِكَ`, `مَٰلِكِ`); counts as Madd Tabi'i unless paired with `U+0653`. |
| `U+0653` | `ٓ` | Arabic Maddah Above | 5,376 | Explicitly marks **Madd Far'i** (Muttasil `جَآءَ`, Munfasil `إِنَّآ أَعْطَيْنَٰكَ`, Lazim Kalimi `ٱلضَّآلِّينَ`, Lazim Harfi `الٓمٓ`, Silah Kubra `بِهِۦٓ`). |
| `U+0651` | `ّ` | Arabic Shaddah | 22,678 | Marks gemination; `نّ`/`مّ` marks obligatory 2-count Ghunnah; after bare `ٱل` + sun letter marks Lam Shamsiyyah. |
| `U+0652` | `ْ` | Arabic Sukun | 37,148 | Marks pronounced sukun (`ٱلْ` Qamariyyah, `قْ طْ بْ جْ دْ` Qalqalah Sughra, `نْ` Izhar Halqi & Izhar Mutlaq, `مْ` Izhar Shafawi). |
| `U+06DF` | `۟` | Small High Rounded Zero | 3,988 | Marks **silent** orthographic letters (e.g. `كَفَرُوا۟`, `أُو۟لَٰٓئِكَ`) — **not** a pronounced sukun. |
| `U+06E0` | `۠` | Small High Upright Rect. Zero | 66 | Marks alif pronounced only on pause (`أَنَا۠`) — **not** a pronounced sukun. |
| `U+06E2` | `ۢ` | Small High Meem Isolated | 2,445 | **Critical finding:** Used for Iqlab on bare nun (`مِنۢ بَعْدِ`, `لَيُنۢبَذَنَّ`) and on dammatan/fathatan before `ب`, **but also** used in this Uthmani encoding for staggered kasratan (`ٍۢ`) before non-`ب` letters (e.g. `ظُلُمَٰتٍۢ لَّا`, `كَصَيِّبٍۢ مِّنَ`, `شَىْءٍۢ قَدِيرٌۭ`). Therefore `tajweed_iqlab` is detected **phonologically** (Nun Sakinah/Tanwin followed by `ب`, not blindly by `U+06E2`!). |
| `U+06ED` | `ۭ` | Small Low Meem | 4,807 | Marks staggered fathatan/dammatan (`ًۭ` / `ٌۭ`) in Idgham/Ikhfa contexts (e.g., `هُدًۭى لِّلْمُتَّقِينَ`, `عُمْىٌۭ فَهُمْ`). |
| `U+0649` | `ى` | Arabic Letter Alef Maksura | 6,605 | Used in Uthmani for both word-final alif maksura (`يَخْشَىٰ`) and dotless word-final ya (`فِى`, `أَخِى`, `إِنِّى`) — critical for accurate Madd Tabi'i detection (`ِ + ى`). |
| `U+06E5` / `U+06E6` | `ۥ` / `ۦ` | Small Waw / Small Yeh | 1,257 / 995 | Marks Madd Silah Sughra on 3rd-person singular attached pronoun `هُۥ` / `هِۦ` (100% unambiguous `sarf_attached_pronouns` indicator). |
| `U+06D6–U+06DB` | `ۖ ۗ ۘ ۙ ۚ ۛ` | Quranic Waqf Signs | 4,359 | Standalone space-delimited tokens in `quran-uthmani.json`; excluded from `wordCount` so word metrics reflect pure Arabic lexical tokens. |
| `U+06DE` / `U+06E9` | `۞` / `۩` | Rub el Hizb / Sajdah | 199 / 15 | Standalone structural/prostration tokens; excluded from `wordCount`. |
| `U+06DC`, `U+06E3`, `U+06E8`, `U+06EA–U+06EC` | `ۜ ۣ ۨ ۪ ۫ ۬` | Rare Uthmani Marks | 12 total | Saktah (`ۜ`), Sad/Sin (`ۣ`), small noon (`نُۨجِى` 21:88), Imalah (`مَجْر۪ىٰهَا` 11:41), Ishmam (`تَأْمَ۫نَّا` 12:11), Tas-hil (`ءَا۬عْجَمِىٌّۭ` 41:44). |

---

## 3. Feature Extraction, v2.0.0 Five-Dimension Scoring & Pedagogical Staircase

Every verse is evaluated across **41 canonical rule IDs** (matching `docs/ARCHITECTURE.md` Section 3: 9 Harakat, 11 Tajweed, 8 Waqf, 5 Sarf, 8 Nahw) and scored on **five transparent `0–100` dimensions** using a strictly monotonic two-regime saturation curve (`sat_tail`):

- Below the 97th–98th percentile benchmark `ref`, each dimension climbs smoothly via power-root scaling (`p ≈ 0.49–0.52`) to `main_max`.
- Above `ref` up to `tail_ref` (Ayat al-Dayn), a smooth `log1p` tail covers the remaining headroom so Ayat al-Dayn stands uniquely at `100.00` without compressing 40–80 word Tier 6 passages.

### Key v2.0.0 Linguistic & Pedagogical Improvements

1. **Fixed Alif/Hamza Normalization & Grammar Detectors:**
   - `normalize_skeleton` folds `ٱ / أ / إ / آ → ا`, fixing lookup matching for `إِلَىٰ` (430+ occurrences), `أُو۟لَٰٓئِكَ` (200+ occurrences), and noun exclusion sets.
   - Fixed `sarf_derived_forms` false positives on broken plurals (`أَفْعَال` like `أَتْرَابًۭا`, `أَبْصَٰرُهَا`), definite sun-letter `ٱل + ت/ط/د` (`ٱلدِّينِ`, `ٱلتِّينِ`), and doubled-root Form I nouns (`رَبَّكَ`), while properly catching 3-letter Form II past/imperative verbs (`كَذَّبَ`, `عَلَّمَ`, `فَحَدِّثْ`).
   - Fixed `sarf_verb_prefix_imperfect` false positives on nouns/tanwin words (`لِيَوْمِ`, `وَنَمَارِقُ`, `نُذْرًا`, `نَظَرَ`) and Form IV past verbs (`أَتْبَعَ`), and excluded proper nouns (`هَٰرُونَ`, `سِينِينَ`) from `sarf_sound_plural`.
   - Improved prefixed preposition detection (`بِـ` / `لِـ` governing genitive nouns like `لِإِيلَٰفِ`, `بِرَبِّ`, `لِيَوْمِ`) and `إِنِّى / أَنِّى` Inna detection.
   - Separated structural quarter-hizb bookmarks (`۞`, `waqf_rub_hizb`) from true recitation pause/sajdah marks (`ۖ ۗ ۘ ۙ ۚ ۛ ۩` + Saktah `ۜ`) so `۞` no longer inflates Waqf scores.
   - Added Quran-wide corpus word frequency (lexical familiarity/rarity), maximum single-word length (agglutination), tricky medial/final Hamza seats, broken plural patterns, and passive verb patterns.

2. **Pedagogical Prerequisite Staircase (Strict Child-Level Tier 1 → Mastery Tier 6):**
   - A flat weighted average previously allowed very short 2-word verses with **Iqlab** (`كِرَامٍۭ بَرَرَةٍۢ`), **Ikhfa** (`قُمْ فَأَنذِرْ`), **Idgham** (`خَافِضَةٌۭ رَّافِعَةٌ`), **6-count Madd Lazim** (`ٱلْحَآقَّةُ`), **Saktah** (`وَقِيلَ مَنْ ۜ رَاقٍۢ`), **Form X derived verbs** (`أَفَبِعَذَابِنَا يَسْتَعْجِلُونَ`), or **Exception clauses** (`قُمِ ٱلَّيْلَ إِلَّا قَلِيلًۭا`) to leak into Tier 1.
   - v2.0.0 enforces smooth prerequisite floors (`lift_above_floor`, preventing flat boundary ties) so:
     - **Tier 1 (`0–18`)** is strictly child/beginner-level (`≤5` words, `≤7` letters/word): **0%** Idgham/Ikhfa/Iqlab/Madd Far'i/Muqatta'at/rare Uthmani marks, **0%** Waqf pause signs, **0%** derived verb forms II–X, and **0%** complex syntax (`conditional`, `relative`, `exception`, `inna`). Within Tier 1, purest zero-shaddah / zero-wasl harakat verses (`هَٰرُونَ أَخِى`, `وَهُوَ يَخْشَىٰ`, `وَطُورِ سِينِينَ`, `فَحَشَرَ فَنَادَىٰ`) appear first, gradually introducing basic definite `ٱلْ`, simple shaddah, and foundational short Surahs (`1:1–1:4`, `112:2–4`, `113:2`, `114:2–4`, `103:2`).
     - **Tier 2 (`18–32`)** has **0%** Waqf pause signs, **0%** Madd Lazim, **0%** Muqatta'at, and **0%** rare recitation marks.
     - **Tier 3 (`32–48`)** houses Core Tajweed & Articulation (including all Huruf Muqatta'at, Madd Lazim Kalimi, Saktah, and multi-rule Nun/Tanwin/Mim/Madd Far'i verses).
     - **Tiers 4–6 (`48–100`)** build smoothly through Quranic Waqf cadence (`T4`), dense Sarf morphology & multi-clause architecture (`T5`), and the longest, most syntactically complex legal/theological passages (`T6`, culminating uniquely in Ayat al-Dayn `2:283` at `100.00`).

### Composite Formula

$$\text{rawComposite} = 0.2262 \cdot R + 0.2088 \cdot T + 0.1300 \cdot W + 0.2088 \cdot M + 0.2262 \cdot S$$

$$\text{complexityScore} = \text{clamp}\!\left(1.036 \cdot \text{rawComposite},\; 0,\; 100\right) \quad \text{(with Tier 1 micro-progression \& smooth prerequisite floors)}$$

---

## 4. Six-Tier Curriculum Distribution (v2.0.0)

Using the exact score boundaries defined in `docs/ARCHITECTURE.md` Section 2:

| Tier | Slug | Title | Score Band | Total Verses | Unique Verses | Global Rank Range | Avg Words (Unique) |
|---:|---|---|---|---:|---:|---|---:|
| **1** | `foundations` | Reading & Harakat Foundations | `0 – 18` | 340 | 228 | `1 – 340` | 2.9 |
| **2** | `fluency` | Word Decoding & Joining | `18 – 32` | 1,472 | 1,472 | `341 – 1,812` | 4.8 |
| **3** | `tajweed` | Core Tajweed & Articulation | `32 – 48` | 1,948 | 1,948 | `1,813 – 3,760` | 9.2 |
| **4** | `waqf` | Punctuation, Waqf & Cadence | `48 – 64` | 2,109 | 2,109 | `3,761 – 5,869` | 16.5 |
| **5** | `morphology` | Morphology (Sarf) & Structures | `64 – 80` | 394 | 394 | `5,870 – 6,263` | 31.2 |
| **6** | `syntax` | Advanced Syntax (Nahw) & Passages | `80 – 100` | 85 | 85 | `6,264 – 6,348` | 53.6 |
| **All** | — | **Complete Holy Quran** | **`0 – 100`** | **6,348** | **6,236** | **`1 – 6,348`** | **12.4** |

> **Note on Bismillah (`1:1` and 112 prefixes):** Canonical `1:1` (`بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ`) scores `17.61` (Tier 1, `uniqueRank=225`), immediately followed by the 112 repeated Bismillah prefixes (`uniqueRank=null`), keeping all 113 Bismillahs cleanly grouped in Tier 1.

### Iconic Benchmark Verses

| Benchmark Verse | Alislam Key (Std) | Unique Rank | Score | Tier | Words | Rules |
|---|---|---:|---:|---:|---:|---:|
| `هَٰرُونَ أَخِى` (Easiest Verse) | `20:31` (`20:30`) | 1 | 4.00 | 1 | 2 | 5 |
| Al-Fatihah v.4 (`مَٰلِكِ يَوْمِ ٱلدِّينِ`) | `1:4` (`1:4`) | 63 | 10.61 | 1 | 3 | 9 |
| Al-Ikhlas v.1 (`قُلْ هُوَ ٱللَّهُ أَحَدٌ`) | `112:2` (`112:1`) | 92 | 12.21 | 1 | 4 | 9 |
| Al-Fatihah Opening (`ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ`) | `1:2` (`1:2`) | 208 | 16.99 | 1 | 4 | 12 |
| Bismillah (`بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ`) | `1:1` (`1:1`) | 225 | 17.61 | 1 | 4 | 10 |
| Al-Kawthar v.1 (`إِنَّآ أَعْطَيْنَٰكَ ٱلْكَوْثَرَ`) | `108:2` (`108:1`) | 1,429 | 28.17 | 2 | 3 | 16 |
| Madd Lazim (`ٱلْحَآقَّةُ`) | `69:2` (`69:1`) | 2,629 | 37.31 | 3 | 1 | 9 |
| Al-Fatihah Closing (`صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ…`) | `1:7` (`1:7`) | 2,960 | 40.15 | 3 | 9 | 20 |
| Muqatta'at (`الٓمٓ`) | `2:2` (`2:1`) | 3,072 | 41.29 | 3 | 1 | 3 |
| Ayat an-Nur / Light Verse | `24:36` (`24:35`) | 6,173 | 82.59 | 6 | 48 | 29 |
| Ayat al-Kursi / Throne Verse | `2:256` (`2:255`) | 6,177 | 83.34 | 6 | 50 | 29 |
| **Ayat al-Dayn / Verse of Debt** | **`2:283` (`2:282`)** | **6,236** | **100.00** | **6** | **128** | **35** |

---

## 5. Top 15 Easiest Unique Verses (v2.0.0)

| Unique Rank | Alislam Key (Std) | Score | Arabic Text (Uthmani) |
|---:|---|---:|---|
| 1 | `20:31` (`20:30`) | 4.00 | هَٰرُونَ أَخِى |
| 2 | `80:10` (`80:9`) | 5.00 | وَهُوَ يَخْشَىٰ |
| 3 | `95:3` (`95:2`) | 5.84 | وَطُورِ سِينِينَ |
| 4 | `79:24` (`79:23`) | 6.07 | فَحَشَرَ فَنَادَىٰ |
| 5 | `90:14` (`90:13`) | 6.30 | فَكُّ رَقَبَةٍ |
| 6 | `56:23` (`56:22`) | 6.41 | وَحُورٌ عِينٌۭ |
| 7 | `74:22` (`74:21`) | 6.50 | ثُمَّ نَظَرَ |
| 8 | `85:19` (`85:18`) | 6.57 | فِرْعَوْنَ وَثَمُودَ |
| 9 | `86:17` (`86:16`) | 6.66 | وَأَكِيدُ كَيْدًۭا |
| 10 | `101:12` (`101:11`) | 7.08 | نَارٌ حَامِيَةٌۢ |
| 11 | `83:6` (`83:5`) | 7.27 | لِيَوْمٍ عَظِيمٍۢ |
| 12 | `74:14` (`74:13`) | 7.48 | وَبَنِينَ شُهُودًۭا |
| 13 | `92:22` (`92:21`) | 7.55 | وَلَسَوْفَ يَرْضَىٰ |
| 14 | `56:95` (`56:94`) | 7.66 | وَتَصْلِيَةُ جَحِيمٍ |
| 15 | `75:9` (`75:8`) | 7.78 | وَخَسَفَ ٱلْقَمَرُ |

---

## 6. Top 10 Most Complex Unique Verses (v2.0.0)

| Unique Rank | Alislam Key (Std) | Score | Words | Pause Marks | Rules | Arabic Snippet |
|---:|---|---:|---:|---:|---:|---|
| **6,236** | **`2:283`** (`2:282`) | **100.00** | 128 | 16 | 35 | يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوٓا۟ إِذَا تَدَايَنتُم بِدَيْنٍ إِلَىٰٓ أَجَلٍۢ مُّسَمًّى… |
| 6,235 | `2:234` (`2:233`) | 94.37 | 64 | 8 | 33 | ۞ وَٱلْوَٰلِدَٰتُ يُرْضِعْنَ أَوْلَٰدَهُنَّ حَوْلَيْنِ كَامِلَيْنِ… |
| 6,234 | `33:54` (`33:53`) | 94.11 | 69 | 6 | 34 | يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ لَا تَدْخُلُوا۟ بُيُوتَ ٱلنَّبِىِّ… |
| 6,233 | `5:42` (`5:41`) | 94.06 | 67 | 7 | 33 | ۞ يَٰٓأَيُّهَا ٱلرَّسُولُ لَا يَحْزُنكَ ٱلَّذِينَ يُسَٰرِعُونَ… |
| 6,232 | `60:11` (`60:10`) | 92.72 | 55 | 9 | 31 | يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوٓا۟ إِذَا جَآءَكُمُ ٱلْمُؤْمِنَٰتُ… |
| 6,231 | `2:197` (`2:196`) | 92.65 | 73 | 8 | 31 | وَأَتِمُّوا۟ ٱلْحَجَّ وَٱلْعُمْرَةَ لِلَّهِ ۚ فَإِنْ أُحْصِرْتُمْ… |
| 6,230 | `4:12` (`4:11`) | 92.54 | 71 | 10 | 30 | يُوصِيكُمُ ٱللَّهُ فِىٓ أَوْلَٰدِكُمْ ۖ لِلذَّكَرِ مِثْلُ حَظِّ ٱلْأُنثَيَيْنِ… |
| 6,229 | `3:155` (`3:154`) | 92.41 | 75 | 8 | 30 | ثُمَّ أَنزَلَ عَلَيْكُم مِّنۢ بَعْدِ ٱلْغَمِّ أَمَنَةًۭ نُّعَاسًۭا… |
| 6,228 | `2:62` (`2:61`) | 92.23 | 59 | 5 | 33 | وَإِذْ قُلْتُمْ يَٰمُوسَىٰ لَن نَّصْبِرَ عَلَىٰ طَعَامٍۢ وَٰحِدٍۢ… |
| 6,227 | `2:103` (`2:102`) | 91.94 | 74 | 8 | 30 | وَٱتَّبَعُوا۟ مَا تَتْلُوا۟ ٱلشَّيَٰطِينُ عَلَىٰ مُلْكِ سُلَيْمَٰنَ… |

---

## 7. Easiest vs. Hardest Surahs by Average Complexity (v2.0.0)

### 10 Easiest Surahs

| # | Surah | Arabic | Period | Alislam Verses | Avg Score | Min | Max |
|---:|---|---|---|---:|---:|---:|---:|
| 112 | Al-Ikhlas | الإخلاص | Meccan | 5 | **14.99** | 11.45 | 22.17 |
| 114 | An-Nas | الناس | Meccan | 7 | **16.61** | 9.97 | 24.06 |
| 102 | At-Takathur | التكاثر | Meccan | 9 | **17.35** | 11.32 | 23.61 |
| 101 | Al-Qari'ah | القارعة | Meccan | 12 | **18.93** | 7.08 | 27.88 |
| 1 | Al-Fatihah | الفاتحة | Meccan | 7 | **20.31** | 10.61 | 40.15 |
| 100 | Al-'Adiyat | العاديات | Meccan | 12 | **21.03** | 10.71 | 35.17 |
| 94 | Ash-Sharh | الشرح | Meccan | 9 | **21.14** | 11.53 | 34.97 |
| 88 | Al-Ghashiyah | الغاشية | Meccan | 27 | **21.55** | 8.71 | 35.33 |
| 107 | Al-Ma'un | الماعون | Meccan | 8 | **21.92** | 14.38 | 27.59 |
| 113 | Al-Falaq | الفلق | Meccan | 6 | **22.35** | 15.17 | 25.53 |

### 10 Most Complex Surahs

| # | Surah | Arabic | Period | Alislam Verses | Avg Score | Min | Max |
|---:|---|---|---|---:|---:|---:|---:|
| 60 | Al-Mumtahanah | الممتحنة | Medinan | 14 | **64.29** | 46.06 | 92.72 |
| 5 | Al-Ma'idah | المائدة | Medinan | 121 | **59.62** | 29.56 | 94.06 |
| 58 | Al-Mujadila | المجادلة | Medinan | 23 | **59.15** | 37.95 | 86.92 |
| 65 | At-Talaq | الطلاق | Medinan | 13 | **58.53** | 22.20 | 82.08 |
| 49 | Al-Hujurat | الحجرات | Medinan | 19 | **57.36** | 40.67 | 78.49 |
| 57 | Al-Hadid | الحديد | Medinan | 30 | **56.83** | 40.72 | 76.56 |
| 66 | At-Tahrim | التحريم | Medinan | 13 | **56.54** | 45.77 | 82.02 |
| 2 | Al-Baqarah | البقرة | Medinan | 287 | **56.50** | 24.61 | 100.00 |
| 4 | An-Nisa | النساء | Medinan | 177 | **56.35** | 22.43 | 92.54 |
| 59 | Al-Hashr | الحشر | Medinan | 25 | **56.25** | 42.34 | 80.85 |

---

## 8. Exported Artifacts & Verification

| File | Purpose | Size |
|---|---|---:|
| `data/sorted-verses-full.json` | Complete 6,348-verse sorted dataset with full metadata & dimension breakdown | ~10.2 MB |
| `public/data/curriculum-index.json` | Lightweight web index (6 tier summaries with 5 sample unique verses each, 114 Surah summaries, 41 rule counts) | ~95 KB |
| `public/data/tiers/tier-1.json` | Compact JSON chunk for Tier 1 (`446` verses) | ~369 KB |
| `public/data/tiers/tier-2.json` | Compact JSON chunk for Tier 2 (`1,828` verses) | ~1.72 MB |
| `public/data/tiers/tier-3.json` | Compact JSON chunk for Tier 3 (`2,080` verses) | ~2.38 MB |
| `public/data/tiers/tier-4.json` | Compact JSON chunk for Tier 4 (`1,453` verses) | ~1.99 MB |
| `public/data/tiers/tier-5.json` | Compact JSON chunk for Tier 5 (`455` verses) | ~746 KB |
| `public/data/tiers/tier-6.json` | Compact JSON chunk for Tier 6 (`86` verses) | ~180 KB |

All outputs were verified programmatically for:
- Exact verse totals (`6,348` total, `6,236` unique, `112` repeated Bismillahs) and Surah sums (`sum(verseCount) == 6,348`).
- Strict monotonicity of `rank` (`1..6348`), `uniqueRank` (`1..6236`), and `complexityScore`.
- Exact Alislam.org key/URL/audio mapping across Surah 1, Surah 9, and shifted Surahs 2–8 & 10–114.
- Complete coverage of all 41 canonical rule IDs from `docs/ARCHITECTURE.md` Section 3.
