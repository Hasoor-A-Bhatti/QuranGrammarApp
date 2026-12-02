# Quranic Arabic Rules & Grammar Reference Handbook

> **Scope:** Authoritative curriculum handbook backing `public/data/arabic-rules.json` for the **QuranGrammar** application.
> **Script Standard:** Uthmani Quranic Script (Hafs ʿan ʿĀṣim, verified directly against `data/source/quran-uthmani.json`).
> **Verse Numbering:** **Alislam.org convention** — Surah 1 (`Al-Fatihah`) has Bismillah as Verse 1; Surah 9 (`At-Tawbah`) has no Bismillah; Surahs 2–8 and 10–114 count Bismillah as Verse 1, shifting subsequent verses by `+1` relative to standard Kufic numbering.

---

## Table of Contents

1. [Arabic Script & The 28 Letters](#1-arabic-script--the-28-letters)
2. [Harakat, Diacritics & Uthmani Orthographic Marks](#2-harakat-diacritics--uthmani-orthographic-marks)
3. [Core Tajweed Rules](#3-core-tajweed-rules)
4. [Quranic Punctuation & Waqf Symbols](#4-quranic-punctuation--waqf-symbols)
5. [Core Sarf (Morphology)](#5-core-sarf-morphology)
6. [Core Nahw (Grammar & Syntax)](#6-core-nahw-grammar--syntax)
7. [Core Quranic High-Frequency Lexicon Summary](#7-core-quranic-high-frequency-lexicon-summary)

---

## 1. Arabic Script & The 28 Letters

Arabic is written **right-to-left (RTL)** in a cursive script where letters adapt their shapes across four positional contexts (`isolated`, `initial`, `medial`, `final`).

### 1.1 Connecting vs. Non-Connecting Letters

- **6 Non-Connecting Letters (Right-Joiners Only):** `ا` `د` `ذ` `ر` `ز` `و` — these connect to the letter *before* them (on the right) but **never** connect to the letter *after* them (on the left), creating a natural visual space inside a word (e.g., `ٱلْقُرْءَانَ`).
- **22 Dual-Connecting Letters:** All remaining letters join smoothly on both right and left.

### 1.2 Sun Letters (Shamsiyyah) vs. Moon Letters (Qamariyyah)

When preceded by the definite article `ٱلـ` (*al-*):
- **14 Sun Letters (`الحروف الشمسية`):** `ت ث د ذ ر ز س ش ص ض ط ظ ل ن` — articulated near the front of the tongue; the `ل` of `ٱلـ` is **silent** (written bare with no sukun) and assimilates completely into the Sun letter, which carries a **shaddah** (`ٱلشَّمْسِ` *ash-shams*).
- **14 Moon Letters (`الحروف القمرية`):** `ا ب ج ح خ ع غ ف ق ك م ه و ي` — mnemonic: `اِبْغِ حَجَّكَ وَخَفْ عَقِيمَهُ` — the `ل` carries an explicit **sukun** (`ٱلْـ`) and is pronounced clearly (`ٱلْقَمَرِ` *al-qamar*).

### 1.3 Heavy (Tafkhim) vs. Light (Tarqiq) Letters

- **Always Heavy (`حروف الاستعلاء` — 7 letters):** `خ ص ض غ ط ق ظ` — memorized as `خُصَّ ضَغْطٍ قِظْ`. The back of the tongue elevates toward the soft palate, giving the consonant and its adjacent fathah/alif a deep, full-mouthed resonance.
- **Conditionally Heavy or Light (3 letters):**
  - `ا` (Alif) — mirrors the heaviness or lightness of the letter immediately preceding it (`قَالَ` heavy vs. `كِتَٰب` light).
  - `ل` (Lam) — always light EXCEPT in the divine name `ٱللَّه` when preceded by fathah or dammah (`هُوَ ٱللَّهُ` heavy vs. `بِسْمِ ٱللَّهِ` light).
  - `ر` (Ra) — heavy with fathah/dammah and light with kasrah (see Section 3.6).
- **Always Light:** All remaining 18 letters.

### 1.4 Five Primary Articulation Regions (`المخارج العامة`)

1. **Al-Jawf (`الجوف`):** Open space of the throat and mouth — produces the three long vowels (`ـَا`, `ـُو`, `ـِي`).
2. **Al-Halq (`الحلق`):** Throat — deepest (`ء ه`), middle (`ع ح`), uppermost (`غ خ`).
3. **Al-Lisan (`اللسان`):** Tongue — 10 sub-points covering 18 letters (`ق ك ج ش ي ض ل ن ر ط د ت ص ز س ظ ذ ث`).
4. **Ash-Shafatan (`الشفتان`):** Lips — `ف` (upper teeth + inner lower lip) and `ب م و` (both lips).
5. **Al-Khayshum (`الخيشوم`):** Nasal passage — produces **Ghunnah** (nasalization) accompanying `ن` and `م`.

### 1.5 Complete 28-Letter Reference Table

| # | ID | Letter | Name | Isolated | Initial | Medial | Final | Connects | Sun/Moon | Weight | Primary Makhraj | Quranic Example (Alislam) |
|---:|---|---:|---|---|---|---|---|:-:|---|---|---|---|
| 1 | `letter_alif` | ا | Alif (`أَلِف`) | ا | ا | ـا | ـا | No | Moon | Follows prev. | Al-Jawf (oral cavity) | `ٱلْكِتَٰبُ` (2:3) |
| 2 | `letter_ba` | ب | Ba (`بَاء`) | ب | بـ | ـبـ | ـب | Yes | Moon | Light (Qalqalah) | Ash-Shafatan (inner lips) | `بِسْمِ` (1:1) |
| 3 | `letter_ta` | ت | Ta (`تَاء`) | ت | تـ | ـتـ | ـت | Yes | Sun | Light | Al-Lisan (tip + upper gum) | `ٱلتِّينِ` (95:2) |
| 4 | `letter_tha` | ث | Tha (`ثَاء`) | ث | ثـ | ـثـ | ـث | Yes | Sun | Light | Al-Lisan (tip + upper incisors) | `ٱلثَّاقِبُ` (86:4) |
| 5 | `letter_jim` | ج | Jim (`جِيم`) | ج | جـ | ـجـ | ـج | Yes | Moon | Light (Qalqalah) | Al-Lisan (mid-tongue + hard palate) | `جَآءَ` (110:2) |
| 6 | `letter_ha` | ح | Ha (`حَاء`) | ح | حـ | ـحـ | ـح | Yes | Moon | Light | Al-Halq (middle throat) | `ٱلْحَمْدُ` (1:2) |
| 7 | `letter_kha` | خ | Kha (`خَاء`) | خ | خـ | ـخـ | ـخ | Yes | Moon | **Heavy** | Al-Halq (upper throat) | `خَلَقَ` (96:2) |
| 8 | `letter_dal` | د | Dal (`دَال`) | د | د | ـد | ـد | No | Sun | Light (Qalqalah) | Al-Lisan (tip + base of upper teeth) | `دِينِ` (110:3) |
| 9 | `letter_dhal` | ذ | Dhal (`ذَال`) | ذ | ذ | ـذ | ـذ | No | Sun | Light | Al-Lisan (tip + edge of upper incisors) | `ذَٰلِكَ` (2:3) |
| 10 | `letter_ra` | ر | Ra (`رَاء`) | ر | ر | ـر | ـر | No | Sun | Conditional | Al-Lisan (front top edge + upper gum) | `رَبِّ` (1:2) |
| 11 | `letter_zay` | ز | Zay (`زَاي`) | ز | ز | ـز | ـز | No | Sun | Light | Al-Lisan (tip + lower incisors) | `زِلْزَالَهَا` (99:2) |
| 12 | `letter_sin` | س | Sin (`سِين`) | س | سـ | ـسـ | ـس | Yes | Sun | Light | Al-Lisan (tip + lower incisors) | `سَلَٰمٌ` (97:6) |
| 13 | `letter_shin` | ش | Shin (`شِين`) | ش | شـ | ـشـ | ـش | Yes | Sun | Light | Al-Lisan (mid-tongue + palate) | `شَرِّ` (113:3) |
| 14 | `letter_sad` | ص | Sad (`صَاد`) | ص | صـ | ـصـ | ـص | Yes | Sun | **Heavy** | Al-Lisan (tip + lower incisors; back raised) | `ٱلصِّرَٰطَ` (1:6) |
| 15 | `letter_dad` | ض | Dad (`ضَاد`) | ض | ضـ | ـضـ | ـض | Yes | Sun | **Heavy** | Al-Lisan (tongue edge + upper molars) | `ٱلضَّآلِّينَ` (1:7) |
| 16 | `letter_ta_emphatic` | ط | Ta (`طَاء`) | ط | طـ | ـطـ | ـط | Yes | Sun | **Heavy** (Qalqalah) | Al-Lisan (tip + gum; back raised) | `طَيْرًا` (105:4) |
| 17 | `letter_za_emphatic` | ظ | Za (`ظَاء`) | ظ | ظـ | ـظـ | ـظ | Yes | Sun | **Heavy** | Al-Lisan (tip + upper teeth; back raised) | `ظِلٍّۢ` (77:31) |
| 18 | `letter_ayn` | ع | Ayn (`عَيْن`) | ع | عـ | ـعـ | ـع | Yes | Moon | Light | Al-Halq (middle throat, voiced) | `عَلَّمَ` (96:5) |
| 19 | `letter_ghayn` | غ | Ghayn (`غَيْن`) | غ | غـ | ـغـ | ـغ | Yes | Moon | **Heavy** | Al-Halq (upper throat, voiced) | `غَاسِقٍ` (113:4) |
| 20 | `letter_fa` | ف | Fa (`فَاء`) | ف | فـ | ـفـ | ـف | Yes | Moon | Light | Ash-Shafatan (upper teeth + lower lip) | `فِى` (114:6) |
| 21 | `letter_qaf` | ق | Qaf (`قَاف`) | ق | قـ | ـقـ | ـق | Yes | Moon | **Heavy** (Qalqalah) | Al-Lisan (deepest back + soft palate) | `قُلْ` (112:2) |
| 22 | `letter_kaf` | ك | Kaf (`كَاف`) | ك | كـ | ـكـ | ـك | Yes | Moon | Light | Al-Lisan (back of tongue forward of ق) | `كُفُوًا` (112:5) |
| 23 | `letter_lam` | ل | Lam (`لَام`) | ل | لـ | ـلـ | ـل | Yes | Sun | Conditional (`ٱللَّه`) | Al-Lisan (front edges + upper gum) | `لَيْلَةِ` (97:2) |
| 24 | `letter_mim` | م | Mim (`مِيم`) | م | مـ | ـمـ | ـم | Yes | Moon | Light (+ Khayshum) | Ash-Shafatan + Al-Khayshum | `مَلِكِ` (114:3) |
| 25 | `letter_nun` | ن | Nun (`نُون`) | ن | نـ | ـنـ | ـن | Yes | Sun | Light (+ Khayshum) | Al-Lisan + Al-Khayshum | `نَعْبُدُ` (1:5) |
| 26 | `letter_ha_soft` | ه | Ha (`هَاء`) | ه | هـ | ـهـ | ـه | Yes | Moon | Light | Al-Halq (deepest throat / vocal cords) | `هُوَ` (112:2) |
| 27 | `letter_waw` | و | Waw (`وَاو`) | و | و | ـو | ـو | No | Moon | Light | Ash-Shafatan (lips rounded) / Al-Jawf | `وَسْوَاسِ` (114:5) |
| 28 | `letter_ya` | ي | Ya (`يَاء`) | ي | يـ | ـيـ | ـي | Yes | Moon | Light | Al-Lisan (mid-tongue) / Al-Jawf | `يَوْمِ` (1:4) |

*(Note on extra orthographic forms in Uthmani script: **Hamzah** `ء / أ / إ / ؤ / ئ` represents the glottal stop from the deepest throat; **Ta Marbutah** `ة` marks feminine singular nouns and softens to `h` on pause; **Alif Maqsurah** `ى` is a dotless final alif carrying a long `ā` vowel.)*

---

## 2. Harakat, Diacritics & Uthmani Orthographic Marks

Every codepoint and corpus frequency below is audited directly from `data/source/quran-uthmani.json`:

| Rule ID | Mark | Arabic Name | Unicode | Corpus Count | Visual Cue & Pronunciation | Quranic Example |
|---|---|---|---|---:|---|---|
| `harakah_fathah` | `ـَ` | Fathah (`فَتْحَة`) | `U+064E` | 122,948 | Short slash above letter -> short `'a'` (1 count) | `خَلَقَ` (96:2) |
| `harakah_kasrah` | `ـِ` | Kasrah (`كَسْرَة`) | `U+0650` | 45,970 | Short slash below letter -> short `'i'` (1 count) | `بِسْمِ` (1:1) |
| `harakah_dammah` | `ـُ` | Dammah (`ضَمَّة`) | `U+064F` | 37,320 | Small waw-loop above -> short rounded `'u'` (1 count) | `قُلْ` (112:2) |
| `harakah_sukun` | `ـْ` | Sukun (`سُكُون`) | `U+0652` | 37,148 | Open crescent / headless ha above -> vowelless consonant; signals Izhar when on `نْ`/`مْ` | `لَمْ يَلِدْ` (112:4) |
| `harakah_shaddah` | `ـّ` | Shaddah (`شَدَّة`) | `U+0651` | 22,678 | Tiny `'w'` above -> doubled consonant (first sukun + second voweled) | `رَبِّ` (1:2) |
| `harakah_tanwin` | `ـً` | Fathatan (`تَنْوِين فَتْح`) | `U+064B` | 3,741 | Doubled fathah -> `'-an'` (softens to 2-count `'ā'` on pause: Madd al-ʿIwaḍ) | `يُسْرًا` (94:6) |
| `harakah_tanwin` | `ـٍ` | Kasratan (`تَنْوِين كَسْر`) | `U+064D` | 2,633 | Doubled kasrah -> `'-in'` (drops to sukun on pause) | `عَلَقٍ` (96:3) |
| `harakah_tanwin` | `ـٌ` | Dammatan (`تَنْوِين ضَمّ`) | `U+064C` | 2,519 | Doubled dammah -> `'-un'` (drops to sukun on pause) | `أَحَدٌ` (112:2) |
| `harakah_dagger_alif` | `ـٰ` | Alif Khanjariyyah (`أَلِف خَنْجَرِيَّة`) | `U+0670` | 9,726 | Miniature vertical alif above -> pronounced like full long `'ā'` (2+ counts) | `ٱلرَّحْمَٰنِ` (1:3) |
| `harakah_hamzat_wasl` | `ٱ` | Hamzat al-Wasl (`هَمْزَة الوَصْل`) | `U+0671` | 13,483 | Alif topped with tiny ṣād -> **dropped** mid-phrase; supplied `a/i/u` only when starting | `ٱهْدِنَا ٱلصِّرَٰطَ` (1:6) |
| `harakah_maddah` | `ـٓ` | Maddah (`عَلَامَة المَدّ`) | `U+0653` | 5,376 | Wavy ribbon above vowel/letter -> extended stretch (4–6 counts) | `ٱلضَّآلِّينَ` (1:7) |
| `harakah_uthmani_zeros` | `۟` | Sifr Mustadir (`صِفْر مُسْتَدِير`) | `U+06DF` | 3,988 | Small closed circle -> letter is **completely silent** in both reading and pausing | `أُو۟لَٰٓئِكَ` (2:6), `ءَامَنُوا۟` (103:4) |
| `harakah_uthmani_zeros` | `۠` | Sifr Mustatil (`صِفْر مُسْتَطِيل`) | `U+06E0` | 66 | Upright narrow oval -> silent when continuing, stretched 2 counts **only if pausing** | `أَنَا۠` (20:15) |
| `harakah_uthmani_zeros` | `ۥ` / `ۦ` | Small Waw / Small Ya | `U+06E5` / `U+06E6` | 1,257 / 995 | Follows `ـهُ` / `ـهِ` -> **Madd aṣ-Ṣilah** (2 counts, or 4–5 with `ٓ`) when continuing | `لَّهُۥ` (112:5), `بِهِۦ` (4:2) |

### Starting Vowel Rule for Hamzat al-Wasl (`ٱ`)
- **On Definite Article `ٱلـ`:** Always start with **Fathah** (`a-`): `ٱلْحَمْدُ` (*al-ḥamdu*).
- **On 7 Special Nouns** (`ٱسْم`, `ٱبْن`, `ٱبْنَت`, `ٱمْرُؤ`, `ٱمْرَأَة`, `ٱثْنَيْن`, `ٱثْنَتَيْن`): Always start with **Kasrah** (`i-`).
- **On Verbs (Imperatives & Forms VII–X):** Inspect the **third letter's original vowel**:
  - If original **Dammah** -> start with **Dammah** (`u-`): `ٱدْخُلُوا۟` (*udkhulū*).
  - If **Fathah** or **Kasrah** -> start with **Kasrah** (`i-`): `ٱقْرَأْ` (*iqraʾ*), `ٱهْدِنَا` (*ihdinā*).

---

## 3. Core Tajweed Rules

### 3.1 Rules of Nun Sakinah (`نْ`) and Tanwin (`ـً ـٍ ـٌ`)

Because tanwin ends in an unspoken vowelless `n` sound, both `نْ` and tanwin obey the exact same four rules depending on the letter that immediately follows:

| Rule | Rule ID | Trigger Letters | Visual Cue in Uthmani Script | Pronunciation | Quranic Example |
|---|---|---|---|---|---|
| **Izhar Halqi** (Clear) | `tajweed_izhar` | 6 throat letters: `ء ه ع ح غ خ` | Explicit sukun on `نْ`; aligned/parallel tanwin | Crisp, clear `'n'` with zero extra nasal hold | `أَنْعَمْتَ` (1:7), `سَلَٰمٌ هِىَ` (97:6) |
| **Idgham bi-Ghunnah** (Merge w/ hum) | `tajweed_idgham` | 4 letters (`يَنْمُو`): `ي ن م و` | Bare `ن` (no sukun); staggered tanwin | Merge `'n'` into next letter + 2-count nasal hum (across 2 words only!) | `فَمَن يَعْمَلْ` (99:8), `مِّن مَّسَدٍ` (111:6) |
| **Idgham bila-Ghunnah** (Merge w/o hum) | `tajweed_idgham` | 2 letters: `ل ر` | Bare `ن` + shaddah on `لّ` / `رّ` | Complete assimilation into `لّ` or `رّ` with **no** nasal hum | `مِّن رَّبِّهِمْ` (2:6), `يَكُن لَّهُۥ` (112:5) |
| **Iqlab** (Conversion) | `tajweed_iqlab` | 1 letter: `ب` | Tiny upright mim `ۢ` (`U+06E2`) or low mim `ۭ` (`U+06ED`) | Convert `'n'` to soft nasal `'m'` for 2 counts before `ب` | `لَيُنۢبَذَنَّ` (104:5), `مِنۢ بَعْضٍ` (3:35) |
| **Ikhfa Haqiqi** (Concealment) | `tajweed_ikhfa` | Remaining 15 letters: `ص ذ ث ك ج ش ق س د ط ز ف ت ض ظ` | Bare `ن`; staggered tanwin; NO shaddah on next letter | Hide `'n'` in 2-count nasal hum while shaping tongue for next letter (heavy hum before `ص ض ط ظ ق`) | `مِن شَرِّ` (113:3), `ٱلْإِنسَٰنَ` (103:3) |

> **Exception (Izhar Mutlaq):** When `نْ` precedes `ي` or `و` *inside a single word* (`ٱلدُّنْيَا`, `بُنْيَٰنٌ`, `صِنْوَانٌ`, `قِنْوَانٌ`), pronounce it clearly without merging so the word's meaning is preserved.

### 3.2 Rules of Mim Sakinah (`مْ`) — `tajweed_mim_sakinah`

| Rule | Trigger Letter | Uthmani Cue | Pronunciation | Quranic Example |
|---|---|---|---|---|
| **Ikhfa Shafawi** | `ب` | Bare `م` before `ب` | Gently close lips with 2-count nasal hum before `ب` | `تَرْمِيهِم بِحِجَارَةٍۢ` (105:5) |
| **Idgham Shafawi** | `م` | Bare `م` before `مّ` | Merge into one doubled `مّ` with 2-count Ghunnah | `أَطْعَمَهُم مِّن جُوعٍۢ` (106:5) |
| **Izhar Shafawi** | Remaining 26 letters | Explicit sukun `مْ` | Clear `'m'` with zero extra hold (extra care before `و` and `ف`) | `لَكُمْ دِينُكُمْ` (109:7) |

### 3.3 Ghunnah (`غُنَّة`) — `tajweed_ghunnah`

- **Strongest Level (`غنة مشددة`):** Always hold a full 2-count nasal hum on `نّ` and `مّ` (`إِنَّآ`, `ٱلنَّاسِ`, `عَمَّ`).
- Also present for 2 counts during Idgham bi-Ghunnah, Iqlab, Ikhfa Haqiqi, Ikhfa Shafawi, and Idgham Shafawi.

### 3.4 Qalqalah (`قَلْقَلَة`) — `tajweed_qalqalah`

- **Five Letters (`قُطْبُ جَدٍّ`):** `ق ط ب ج د`.
- Triggered whenever any of these five letters carries a **sukun** (either mid-word/mid-verse or due to pausing at word end).
- **Three Degrees:**
  1. **Sughra (Minor):** Mid-word or mid-verse (`يَجْعَلْ` 105:3, `ٱقْرَأْ` 96:2).
  2. **Kubra (Major):** Stopping on a single Qalqalah letter at word end (`أَحَدٌ` -> *aḥad* 112:2, `ٱلْفَلَقِ` -> *al-falaq* 113:2).
  3. **Akbar (Strongest):** Stopping on a doubled Qalqalah letter (`وَتَبَّ` 111:2, `ٱلْحَقُّ` 17:82).

### 3.5 Madd (Vowel Elongation) — `tajweed_madd_tabii` & `tajweed_madd_farai`

| Category | Sub-Type | Cause | Counts (Hafs) | Quranic Example |
|---|---|---|---:|---|
| **Madd Tabi'i** (Original) | Natural Long Vowel | Bare `ا` after fathah, `ي` after kasrah, `و` after dammah (no hamzah/sukun after) | **2** | `صُدُورِ` (114:6), `يُولَدْ` (112:4) |
| **Madd Far'i** (Hamzah) | **Wajib Muttasil** (Connected) | Long vowel + hamzah inside the **same** word | **4–5** | `جَآءَ` (110:2), `ٱلسَّمَآءُ` (84:2) |
| **Madd Far'i** (Hamzah) | **Ja'iz Munfasil** (Separated) | Long vowel at end of word + hamzah at start of **next** word | **4–5** *(Shatibiyyah)* | `إِنَّآ أَعْطَيْنَٰكَ` (108:2) |
| **Madd Far'i** (Sukun) | **Lazim Kalimi** (Permanent) | Long vowel followed by permanent shaddah/sukun in same word | **6** (mandatory) | `ٱلضَّآلِّينَ` (1:7) |
| **Madd Far'i** (Sukun) | **ʿĀriḍ lis-Sukūn** (Pause) | Long vowel before the final letter when pausing at verse/word end | **2, 4, or 6** | `ٱلْعَٰلَمِينَ` (1:2) |
| **Madd Far'i** (Diphthong) | **Madd al-Lin** | Vowelless `وْ` or `يْ` after fathah when pausing | **2, 4, or 6** | `قُرَيْشٍ` (106:2), `خَوْفٍ` (106:5) |

### 3.6 Rules of Ra (`ر`) & Lafz al-Jalalah (`ٱللَّه`)

- **Ra (`tajweed_ra_tafkhim`):**
  - **Heavy (Tafkhim):** `رَ` / `رُ`; or `رْ` preceded by fathah/dammah (`وَٱنْحَرْ`, `ٱلْقُرْءَانَ`); or `رْ` after an incidental kasrah/Hamzat al-Wasl (`ٱرْجِعِى`); or `رْ` after original kasrah followed in the same word by an un-kasrah'd heavy letter (`قِرْطَاسٍ`, `مِرْصَادًا`).
  - **Light (Tarqiq):** `رِ` (`رِزْقًا`, `بِرَبِّ`); or `رْ` preceded by original kasrah with no heavy letter after (`فِرْعَوْنَ` 89:11); or paused `ر` preceded by a vowelless `ي` (`قَدِيرٌ` 67:2, `خَيْرٌ`).
- **Lafz al-Jalalah (`tajweed_lafz_jalalah`):**
  - **Heavy:** After fathah, dammah, or when starting (`هُوَ ٱللَّهُ` 112:2, `نَصْرُ ٱللَّهِ` 110:2).
  - **Light:** After kasrah (`بِسْمِ ٱللَّهِ` 1:1, `لِلَّهِ` 1:2).

### 3.7 Disjointed Opening Letters (`الحُرُوف المُقَطَّعَات`) — `tajweed_muqattaat`

Twenty-nine Surahs open with 14 abbreviated letters recited by their full names:
- **0 Counts:** `ا` (*Alif*).
- **2 Counts (`حَيٌّ طَهُرَ`):** `ح ي ط ه ر` (*Ḥā, Yā, Ṭā, Hā, Rā* — e.g., `طه` 20:2).
- **6 Counts (`نَقَصَ عَسَلُكُمْ`):** `ن ق ص ع س ل ك م` (with `ع` permitting 4 or 6 counts — e.g., `الٓمٓ` 2:2, `يسٓ` 36:2, `كٓهيعٓصٓ` 19:2). Standard Tajweed merging applies between the spelled-out names (e.g., `الٓمٓ` merges the ending `m` of *Lām* into the initial `m` of *Mīm* with a 2-count Ghunnah).

---

## 4. Quranic Punctuation & Waqf Symbols

All Uthmani pause marks and recitation signs verified directly against `data/source/quran-uthmani.json`:

| Rule ID | Symbol | Name | Unicode | Corpus Count | Meaning & Recitation Action | Verified Example (Alislam) |
|---|---|---|---|---:|---|---|
| `waqf_lazim` | `ۘ` | **Waqf Lazim** (`وقف لازم`) | `U+06D8` | 22 | **Mandatory Stop.** Continuing would distort or invert the intended meaning. | `فَلَا يَحْزُنكَ قَوْلُهُمْ ۘ إِنَّا نَعْلَمُ...` (36:77) |
| `waqf_mamnu` | `ۙ` | **Waqf Mamnu'** (`لا وقف`) | `U+06D9` | 68 | **Prohibited Stop.** Do NOT pause here; if forced by breath, back up 1–2 words. | `إِلَّا ٱمْرَأَتَهُۥ قَدَّرْنَآ ۙ إِنَّهَا...` (15:61) |
| `waqf_jaiz` | `ۚ` | **Waqf Ja'iz** (`وقف جائز`) | `U+06DA` | 1,972 | **Permissible Stop.** Stopping and continuing are equally valid. | `فَسَبِّحْ بِحَمْدِ رَبِّكَ وَٱسْتَغْفِرْهُ ۚ إِنَّهُۥ...` (110:4) |
| `waqf_wasl_awla` | `ۖ` | **Al-Wasl Awla** (`صِلَى`) | `U+06D6` | 1,682 | **Continuing Preferred.** Pausing is allowed, but joining smoothly is better. | `كَلَّآ ۖ إِنَّهَا لَظَىٰ` (70:16) |
| `waqf_waqf_awla` | `ۗ` | **Al-Waqf Awla** (`قِلَى`) | `U+06D7` | 603 | **Stopping Preferred.** Continuing is allowed, but pausing here is clearer. | `وَبِٱلَّيْلِ ۗ أَفَلَا تَعْقِلُونَ` (37:139) |
| `waqf_muanaqah` | `ۛ ... ۛ` | **Waqf al-Mu'anaqah** (`معانقة`) | `U+06DB` | 12 (6 pairs) | **Paired Embracing Stop.** Pause at **one** of the two marks, **never at both**. | `لَا رَيْبَ ۛ فِيهِ ۛ هُدًۭى...` (2:3) |
| `waqf_sajdah` | `۩` | **Sajdat at-Tilawah** (`سجدة`) | `U+06E9` | 15 | **Prostration Sign.** Liturgical landmark for prostration of humility (Sunnah). | `فَٱسْجُدُوا۟ لِلَّهِ وَٱعْبُدُوا۟ ۩` (53:63) |
| `waqf_rub_hizb` | `۞` | **Rub' al-Hizb** (`ربع الحزب`) | `U+06DE` | 199 | **Quarter-Hizb Marker.** Structural bookmark (1/8 of a Juz); no pause required. | `۞ إِنَّ ٱلْإِنسَٰنَ خُلِقَ هَلُوعًا` (70:20) |

### Rare Special Recitation Marks in Hafs Uthmani Script
- **Saktah / Small High Seen (`ۜ` `U+06DC`, 7 occurrences):** Marks a brief silent pause *without* taking a breath (e.g., `عِوَجَا ۜ` in 18:2), or reading `س` instead of `ص` (`وَيَبْصُۜطُ` 2:246).
- **Imalah (`۪` `U+06EA`, 1 occurrence):** Inclining the fathah halfway toward kasrah in `مَجْر۪ىٰهَا` (*majrēhā*, 11:42).
- **Ishmam (`۫` `U+06EB`, 1 occurrence):** Silently rounding the lips midway through doubled `نّ` in `لَا تَأْمَ۫نَّا` (12:12).
- **Tashil (`۬` `U+06EC`, 1 occurrence):** Softening the second hamzah halfway toward alif in `ءَا۬عْجَمِىٌّ` (41:45).
- **Small High Nun (`ۨ` `U+06E8`, 1 occurrence):** Restores the assimilated second nun in `نُۨجِى ٱلْمُؤْمِنِينَ` (21:89).

---

## 5. Core Sarf (Morphology)

### 5.1 The Triliteral Root & Pattern System (`sarf_root_system`)

Most Quranic nouns and verbs derive from a **3-consonant root (`الجذر`)** mapped onto the placeholder paradigm **`ف - ع - ل`**:
- Example root **`ع - ل - م`** (knowing): `عَلِمَ` (he knew), `عَلَّمَ` (he taught), `عِلْم` (knowledge), `عَٰلِم` (knower), `عَلِيم` (All-Knowing), `مَعْلُوم` (known), `ٱلْعَٰلَمِينَ` (the worlds).
- Example root **`ك - ت - ب`** (writing): `كَتَبَ` (he wrote), `كُتِبَ` (it was prescribed), `كِتَٰب` (Book), `كَٰتِب` (scribe), `مَكْتُوب` (written).

### 5.2 Derived Verb Forms I–X (`sarf_derived_forms`)

| Form | Past Pattern | Imperfect Pattern | Active Participle | Core Semantic Shift | Quranic Example |
|---|---|---|---|---|---|
| **I** | `فَعَلَ` | `يَفْعُلُ / يَفْعِلُ / يَفْعَلُ` | `فَاعِل` | Base root action | `خَلَقَ` (created), `عَلِمَ` (knew) |
| **II** | `فَعَّلَ` | `يُفَعِّلُ` | `مُفَعِّل` | Causative / Intensive | `عَلَّمَ` (taught), `سَبَّحَ` (glorified) |
| **III** | `فَاعَلَ` | `يُفَاعِلُ` | `مُفَاعِل` | Interactive / Trying with another | `جَٰهَدَ` (strove), `عَٰهَدتُّم` (covenanted) |
| **IV** | `أَفْعَلَ` | `يُفْعِلُ` | `مُفْعِل` | Causative / Bringing into state | `أَنزَلَ` (sent down), `ءَامَنَ` (believed), `أَفْلَحَ` (prospered) |
| **V** | `تَفَعَّلَ` | `يَتَفَعَّلُ` | `مُتَفَعِّل` | Reflexive of Form II | `تَنَزَّلُ` (descend), `تَفَكَّرَ` (reflected), `تَزَكَّىٰ` (purified self) |
| **VI** | `تَفَاعَلَ` | `يَتَفَاعَلُ` | `مُتَفَاعِل` | Mutual / Reciprocal | `يَتَسَآءَلُونَ` (ask one another), `تَوَاصَوْا۟` (enjoined one another) |
| **VII** | `ٱنْفَعَلَ` | `يَنفَعِلُ` | `مُنفَعِل` | Reflexive / Medio-passive | `ٱنشَقَّتْ` (split open), `ٱنفَطَرَتْ` (cleft asunder) |
| **VIII** | `ٱفْتَعَلَ` | `يَفْتَعِلُ` | `مُفْتَعِل` | Reflexive / Personal effort | `ٱتَّقُوا۟` (be mindful), `ٱقْتَرِب` (draw near) |
| **IX** | `ٱفْعَلَّ` | `يَفْعَلُّ` | `مُفْعَلّ` | Colors & physical states | `ٱسْوَدَّتْ` (darkened), `ٱبْيَضَّتْ` (brightened) |
| **X** | `ٱسْتَفْعَلَ` | `يَسْتَفْعِلُ` | `مُسْتَفْعِل` | Seeking / Requesting / Considering | `ٱسْتَغْفِرْهُ` (seek His forgiveness), `نَسْتَعِينُ` (we seek help) |

### 5.3 Imperfect Verb Prefixes (`sarf_verb_prefix_imperfect`)

Memorized as **`أَنَيْتُ`**:
- **`أَـ` / `أُـ`** = I (`أَعْبُدُ` *I worship*)
- **`نَـ` / `نُـ`** = We (`نَعْبُدُ` *we worship*, `نَسْتَعِينُ` *we seek help*)
- **`يَـ` / `يُـ`** = He / They (`يَعْلَمُ` *he knows*, `يَدْخُلُونَ` *they enter*)
- **`تَـ` / `تُـ`** = You / She (`تَعْبُدُونَ` *you worship*, `تَزَكَّىٰ`)

### 5.4 Pronouns (`sarf_attached_pronouns`), Plurals (`sarf_sound_plural` & `sarf_broken_plural`) & Definite Article (`sarf_definite_al`)

- **Definite Article:** Indefinite nouns take tanwin (`كِتَٰبٌ` *a book*); definite nouns take `ٱلـ` and drop tanwin (`ٱلْكِتَٰبُ` *the book*). Never both together!
- **Attached Pronouns:** `ـى / ـنِى` (my/me), `ـنَا` (our/us), `ـكَ / ـكِ / ـكُمْ` (your), `ـهُ / ـهَا / ـهُمْ` (his/her/their). Shift `ـهُ / ـهُمْ` -> `ـهِ / ـهِمْ` after kasrah or `يْ` (`عَلَيْهِمْ`, `رَبِّهِمْ`).
- **Sound Plurals:** Masculine `ـُونَ` (Nom.) / `ـِينَ` (Acc./Gen.), e.g., `ٱلْمُفْلِحُونَ` / `ٱلْعَٰلَمِينَ`; Feminine `ـَاتٌ` (Nom.) / `ـَاتٍ` (Acc. AND Gen.), e.g., `ٱلصَّٰلِحَٰتِ`.
- **Broken Plurals:** Internal pattern change (`صَدْر -> صُدُور`, `صَاحِب -> أَصْحَٰب`, `شَعْب -> شُعُوب`, `قَبِيلَة -> قَبَآئِل`). Non-human broken plurals take **feminine singular** grammatical agreement (`تِلْكَ ءَايَٰتُ`).

---

## 6. Core Nahw (Grammar & Syntax)

### 6.1 Three Parts of Speech (`أَقْسَام الكَلَام`)
1. **Ism (`اِسْم` — Noun/Adjective/Pronoun):** Carries meaning independent of tense; accepts `ٱلـ`, tanwin, and genitive case (`رَبّ`, `ٱلْحَمْدُ`, `هُوَ`).
2. **Fi'l (`فِعْل` — Verb):** Action anchored in time — Past (`مَاضِي`: `خَلَقَ`), Present/Future (`مُضَارِع`: `نَعْبُدُ`), or Command (`أَمْر`: `ٱقْرَأْ`, `قُلْ`).
3. **Harf (`حَرْف` — Particle):** Functional connector whose meaning shines in context (`فِى`, `مِن`, `إِنَّ`, `لَمْ`, `إِلَّا`).

### 6.2 I'rab — Grammatical Cases & Verb Moods (`nahw_irab_cases`)

| State | Arabic | Default Marker | Plural Masc. / Dual | Primary Syntactic Roles |
|---|---|---|---|---|
| **Nominative** | `الرَّفْع` (Raf') | `ـُ` / `ـٌ` | `ـُونَ` / `ـَانِ` | Subject of nominal sentence (`Mubtada'`), Predicate (`Khabar`), Doer of verb (`Fa'il`), Indicative imperfect verb |
| **Accusative** | `النَّصْب` (Nasb) | `ـَ` / `ـًا` | `ـِينَ` / `ـَيْنِ` *(Fem. pl. takes `ـَاتِ`!)* | Direct object (`Maf'ul bihi`), Subject of `إِنَّ`, Predicate of `كَانَ`, Adverbs, Subjunctive verb (after `أَن / لَن`) |
| **Genitive** | `الجَرّ` (Jarr) | `ـِ` / `ـٍ` | `ـِينَ` / `ـَيْنِ` | Nouns only: after prepositions (`حروف الجر`) and as possessor in `Idafah` (`مضاف إليه`) |
| **Jussive** | `الجَزْم` (Jazm) | `ـْ` (Sukun) | Dropped final `ن` | Imperfect verbs only: after `لَمْ`, prohibitive `لَا`, and conditional `إِنْ / مَنْ` |

### 6.3 Core Sentence & Phrase Architectures

- **Nominal Sentence (`nahw_jumlah_ismiyyah`):** `Mubtada'` (Definite, Raf') + `Khabar` (Indefinite/Phrase, Raf'). Expresses timeless reality with no present-tense *is*: `ٱللَّهُ ٱلصَّمَدُ` (112:3), `ٱللَّهُ نُورُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضِ` (24:36).
- **Verbal Sentence (`nahw_jumlah_filiyyah`):** `Fi'l` (Verb) + `Fa'il` (Doer, Raf') + `Maf'ul bihi` (Object, Nasb): `جَآءَ نَصْرُ ٱللَّهِ` (110:2), `خَلَقَ ٱلْإِنسَٰنَ` (96:3).
- **Idafah Construct Chain (`nahw_idafah`):** `Mudaf` (NO `ٱلـ`, NO tanwin) + `Mudaf Ilayhi` (ALWAYS Jarr): `مَٰلِكِ يَوْمِ ٱلدِّينِ` (1:4), `لَيْلَةِ ٱلْقَدْرِ` (97:2).

### 6.4 Key Syntactic Particles & Constructions

| Construction | Rule ID | Key Words | Syntactic Effect & Quranic Example |
|---|---|---|---|
| **Prepositions** | `nahw_prepositions` | `فِى، مِن، إِلَىٰ، عَلَىٰ، عَن، بِـ، لِـ` | Put following noun into **Jarr** (`ـِ`): `لَفِى خُسْرٍ` (103:3) |
| **Inna & Sisters** | `nahw_inna_sisters` | `إِنَّ، أَنَّ، كَأَنَّ، لَٰكِنَّ، لَيْتَ، لَعَلَّ` | Put nominal subject into **Nasb** (`ـَ`), predicate stays **Raf'**: `إِنَّ ٱلْإِنسَٰنَ لَفِى خُسْرٍ` (103:3) |
| **Demonstratives** | `nahw_demonstratives` | `هَٰذَا، ذَٰلِكَ، تِلْكَ، أُو۟لَٰٓئِكَ` | Point near/far; + `ٱلـ` = phrase (`هَٰذَا ٱلْبَيْتِ` 106:4) |
| **Relative Pronouns** | `nahw_relative_pronouns` | `ٱلَّذِى، ٱلَّتِى، ٱلَّذِينَ، مَن، مَا` | Link to descriptive clause: `صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ` (1:7) |
| **Conditionals & Questions** | `nahw_conditional` | `إِذَا، إِن، لَوْ، مَن، كَيْفَ، هَلْ، أَ` | `إِنْ / مَنْ` put two verbs in **Jazm**: `فَمَن يَعْمَلْ... يَرَهُۥ` (99:8) |
| **Negation** | `nahw_negation` | `لَا، مَا، لَمْ، لَن، لَيْسَ` | `لَمْ` + Jazm = past (`لَمْ يَلِدْ` 112:4); `لَا` + Jazm = prohibition |
| **Vocative Address** | `nahw_vocative` | `يَٰٓأَيُّهَا، يَٰٓأَيَّتُهَا، رَبَّنَا` | Direct call (`يَٰٓأَيُّهَا ٱلْكَٰفِرُونَ` 109:2; implicit `يَا` in `رَبَّنَآ` 18:11) |
| **Exception & Exclusivity** | `nahw_exception` | `إِلَّا` (`لَا/مَا ... إِلَّا`) | Carves exceptions or expresses absolute exclusivity: `لَآ إِلَٰهَ إِلَّا هُوَ` (27:27) |

---

## 7. Core Quranic High-Frequency Lexicon Summary

The 60 high-frequency words encoded in `public/data/arabic-rules.json` (`highFrequencyWords`) account for **over half of all word tokens in the Holy Quran**:

- **Prepositions & Spatial Connectors (10):** `مِنْ`, `فِى`, `عَلَىٰ`, `إِلَىٰ`, `عَنْ`, `بِـ`, `لِـ`, `مَعَ`, `عِندَ`, `حَتَّىٰ`.
- **Conjunctions, Negation, Emphasis & Conditionals (19):** `وَ`, `فَـ`, `ثُمَّ`, `أَوْ`, `لَا`, `مَا`, `لَمْ`, `إِنَّ`, `أَنَّ`, `أَن`, `إِن`, `إِذَا`, `إِذْ`, `لَوْ`, `إِلَّا`, `قَدْ`, `لَعَلَّ`, `كَلَّا`, `هَلْ`.
- **Pronouns, Relatives, Demonstratives & Quantifiers (12):** `هُوَ`, `هِىَ`, `هُمْ`, `أَنَا۠`, `ٱلَّذِى`, `ٱلَّذِينَ`, `مَن`, `هَٰذَا`, `ذَٰلِكَ`, `تِلْكَ`, `أُو۟لَٰٓئِكَ`, `كُلّ`.
- **Core Theological & Narrative Nouns (12):** `ٱللَّهُ`, `رَبّ`, `ٱلنَّاس`, `ٱلْأَرْض`, `ٱلسَّمَآء`, `يَوْم`, `ٱلْكِتَٰب`, `ءَايَٰت`, `ٱلْحَقّ`, `نَفْس`, `ٱلدِّين`, `رَحْمَة`.
- **Core Action Verbs (7):** `قَالَ` (say), `كَانَ` (be), `ءَامَنُوا۟` (believe), `يَعْلَمُ` (know), `جَعَلَ` (make), `خَلَقَ` (create), `عَمِلُوا۟` (do/work).
