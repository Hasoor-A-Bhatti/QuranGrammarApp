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

## 3. Feature Extraction & Five-Dimension Scoring Model

Every verse is evaluated across **41 canonical rule IDs** (matching `docs/ARCHITECTURE.md` Section 3: 9 Harakat, 11 Tajweed, 8 Waqf, 5 Sarf, 8 Nahw) and scored on **five transparent `0–100` dimensions** using smooth concave power-root scaling:

$$\text{sat\_pow}(x; R, p, M) = \min\!\left(M,\; M \cdot \left(\frac{x}{R}\right)^{p}\right)$$

Unlike raw `log1p(x)` (which jumps steeply at `x = 1..3` and saturates prematurely on long verses), power-root scaling (`p ≈ 0.47–0.52`) keeps genuinely simple 1–3 word verses cleanly inside Tier 1 (`0–18`) while preventing ceiling pile-up at the top end (`90–100`).

### Dimension Breakdown & Composite Formula

$$\text{rawComposite} = 0.24 \cdot R + 0.22 \cdot T + 0.12 \cdot W + 0.20 \cdot M + 0.22 \cdot S$$

$$\text{complexityScore} = \text{clamp}\!\left(1.12 \cdot \text{rawComposite},\; 0,\; 100\right)$$

1. **Reading & Harakat (`reading`, weight `0.24`):**
   - Power-root scaled lexical word count (`ref=95, p=0.48, max=44`) and letter count (`ref=410, p=0.48, max=26`), excluding standalone Waqf/Sajdah/Rub-Hizb tokens.
   - Average word length penalty above `2.8` letters (`max=10`).
   - Complex orthography density (`ref=100, p=0.50, max=20`): weighted count of Shaddah (`0.9`), Hamzat al-Wasl (`0.7`), Dagger Alif (`0.8`), Hamza seats `ء أ إ ؤ ئ ٔ` (`1.1`), Tanwin (`0.7`), Uthmani silent zeros `۟ ۠` (`1.2`), Maddah (`1.5`), and rare Tajweed marks `ۜ ۣ ۨ ۪ ۫ ۬` (`3.5`).

2. **Tajweed & Phonetics (`tajweed`, weight `0.22`):**
   - Weighted phonological rule units (`ref=95, p=0.47, max=70`) + overall Tajweed variety (`max=16`) + advanced Tier-3 Tajweed rule variety (`max=14`):
     - Lower weight (fluency level): Madd Tabi'i (`0.45`), Lam Qamariyyah (`0.7`), Lam Shamsiyyah (`0.9`), Mim Izhar Shafawi (`0.8`).
     - Core Tajweed weight: Qalqalah Kubra on verse-end stop (`1.3`), Qalqalah Sughra (`1.8`), Ghunnah `نّ`/`مّ` (`1.9`), Nun/Tanwin Izhar (`2.1`), Mim Idgham (`2.2`), Mim Ikhfa (`2.5`), Nun/Tanwin Idgham (`2.6`), Nun/Tanwin Ikhfa (`2.8`), Madd Far'i (`3.0`), Iqlab (`3.4`), Madd Lazim Kalimi `ٓ + C + ّ` (`4.5`).
   - **Huruf Muqatta'at Phonetic Floor (30 verses across 29 Surahs, including Surah 42:1 & 42:2):**  
     Standalone disjointed letters (`الٓمٓ`, `يسٓ`, `حمٓ`, `طه`, `طسٓمٓ`, `عٓسٓقٓ`, `الٓمٓصٓ`, `كٓهيعٓصٓ`) are **never** ranked as Tier 1 beginner reading exercises because they cannot be sounded out phonetically from harakat—they require specialized letter-name recitation, 6-count Madd Lazim Harfi, and hidden inter-letter Idgham/Ikhfa. Standalone Muqatta'at receive a Tajweed floor (`42–72`) and composite score floor (`24.5` for `طه`, `28.5` for `يسٓ`/`حمٓ`, `37.1–41.0` for multi-maddah sequences like `الٓمٓ` and `كٓهيعٓصٓ`), placing them naturally in **Tiers 2–3**.

3. **Waqf & Punctuation (`waqf`, weight `0.12`):**
   - `0.0` when no Quranic pause/structural signs are present.
   - When present: `26.0 + sat_pow(weighted_marks, ref=32, p=0.52, max=60) + min(14, variety * 4.0)`, weighting `waqf_jaiz` (`2.2`), `waqf_wasl_awla` (`2.4`), `waqf_waqf_awla` (`2.6`), `waqf_mamnu` (`3.0`), `waqf_lazim` (`3.6`), `waqf_muanaqah` (`2.2` per dot / `4.4` per pair), `waqf_sajdah` (`3.5`), `waqf_rub_hizb` (`1.4`), and standalone saktah `ۜ` (`4.0`).

4. **Morphology / Sarf (`morphology`, weight `0.20`):**
   - Weighted morphological features (`ref=85, p=0.49, max=58`): definite article `ال` (`0.8`, excluding relative pronouns), attached possessive/object pronouns (`1.8`, with root-letter exclusions and exact `هُۥ`/`هِۦ` detection), sound masculine/feminine plurals (`2.2`, excluding imperfect plural verbs), dual endings (`2.4`), imperfect verb prefixes (`2.0`, with noun exclusion list), and derived verb/participle/masdar patterns Forms II–X (`2.6`, plus `+1.4` bonus for Forms V–X).
   - Lexical diversity (`sat_pow(unique_stems, ref=82, p=0.49, max=24)`) + Sarf rule variety (`min(18, variety * 3.6)`).

5. **Syntax / Nahw (`syntax`, weight `0.22`):**
   - Weighted syntactic constructions (`ref=72, p=0.49, max=50`): prepositions / Harf Jarr (`1.4`), Inna & sisters (`2.2`), relative pronouns (`2.8`), demonstratives (`2.0`), conditional & interrogative particles (`3.0`), negation particles including contextual negative `مَا` (`2.1`), vocatives (`2.2`), exception `إِلَّا` (`3.2`), and coordinating/subordinating conjunctions (`1.1`).
   - Syntactic variety (`min(24, variety * 3.6)`) + multi-word clause span (`sat_pow(wordCount - 1, ref=90, p=0.49, max=26)`).

---

## 4. Six-Tier Curriculum Distribution

Using the exact score boundaries defined in `docs/ARCHITECTURE.md` Section 2:

| Tier | Slug | Title | Score Band | Total Verses | Unique Verses | Global Rank Range | Avg Words (Unique) |
|---:|---|---|---|---:|---:|---|---:|
| **1** | `foundations` | Reading & Harakat Foundations | `0 – 18` | 446 | 334 | `1 – 446` | 2.8 |
| **2** | `fluency` | Word Decoding & Joining | `18 – 32` | 1,828 | 1,828 | `447 – 2,274` | 5.0 |
| **3** | `tajweed` | Core Tajweed & Articulation | `32 – 48` | 2,080 | 2,080 | `2,275 – 4,354` | 10.7 |
| **4** | `waqf` | Punctuation, Waqf & Cadence | `48 – 64` | 1,453 | 1,453 | `4,355 – 5,807` | 18.4 |
| **5** | `morphology` | Morphology (Sarf) & Structures | `64 – 80` | 455 | 455 | `5,808 – 6,262` | 30.3 |
| **6** | `syntax` | Advanced Syntax (Nahw) & Passages | `80 – 100` | 86 | 86 | `6,263 – 6,348` | 53.3 |
| **All** | — | **Complete Holy Quran** | **`0 – 100`** | **6,348** | **6,236** | **`1 – 6,348`** | **12.4** |

> **Note on Bismillah (`1:1` and 112 prefixes):** Canonical `1:1` (`بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ`) scores `16.82` (Tier 1, `uniqueRank=241`), immediately followed by the 112 repeated Bismillah prefixes (`uniqueRank=null`), keeping all 113 Bismillahs cleanly grouped while allowing the learner UI to toggle unique vs. complete 6,348-verse mode.

### Iconic Benchmark Verses

| Benchmark Verse | Alislam Key (Std) | Unique Rank | Score | Tier | Words | Rules |
|---|---|---:|---:|---:|---:|---:|
| Bismillah (`بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ`) | `1:1` (`1:1`) | 241 | 16.82 | 1 | 4 | 9 |
| Al-Fatihah Opening (`ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ`) | `1:2` (`1:2`) | 588 | 20.26 | 2 | 4 | 12 |
| Al-Ikhlas v.1 (`قُلْ هُوَ ٱللَّهُ أَحَدٌ`) | `112:2` (`112:1`) | 77 | 13.69 | 1 | 4 | 9 |
| Al-Kawthar v.1 (`إِنَّآ أَعْطَيْنَٰكَ ٱلْكَوْثَرَ`) | `108:2` (`108:1`) | 1,439 | 26.31 | 2 | 3 | 16 |
| Muqatta'at (`الٓمٓ`) | `2:2` (`2:1`) | 2,800 | 37.10 | 3 | 1 | 3 |
| Al-Fatihah Closing (`صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ…`) | `1:7` (`1:7`) | 3,238 | 40.19 | 3 | 9 | 21 |
| Ayat an-Nur / Light Verse | `24:36` (`24:35`) | 6,175 | 82.97 | 6 | 48 | 30 |
| Ayat al-Kursi / Throne Verse | `2:256` (`2:255`) | 6,181 | 83.60 | 6 | 50 | 30 |
| **Ayat al-Dayn / Verse of Debt** | **`2:283` (`2:282`)** | **6,236** | **100.00** | **6** | **128** | **35** |

---

## 5. Top 25 Easiest Unique Verses

| Unique Rank | Alislam Key (Std) | Score | Arabic Text (Uthmani) | Detected Canonical Rules |
|---:|---|---:|---|---|
| 1 | `90:14` (`90:13`) | 5.17 | فَكُّ رَقَبَةٍ | `harakah_fathah`, `harakah_dammah`, `harakah_shaddah`, `harakah_tanwin` |
| 2 | `20:31` (`20:30`) | 8.38 | هَٰرُونَ أَخِى | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_dagger_alif`, `tajweed_madd_tabii` |
| 3 | `106:2` (`106:1`) | 8.93 | لِإِيلَٰفِ قُرَيْشٍ | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_sukun`, `harakah_tanwin`, `harakah_dagger_alif`, `tajweed_madd_tabii` |
| 4 | `86:17` (`86:16`) | 9.20 | وَأَكِيدُ كَيْدًۭا | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_sukun`, `harakah_tanwin`, `tajweed_madd_tabii` |
| 5 | `56:95` (`56:94`) | 9.33 | وَتَصْلِيَةُ جَحِيمٍ | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_sukun`, `harakah_tanwin`, `tajweed_madd_tabii` |
| 6 | `79:24` (`79:23`) | 9.88 | فَحَشَرَ فَنَادَىٰ | `harakah_fathah`, `harakah_dagger_alif`, `tajweed_madd_tabii` |
| 7 | `74:20` (`74:19`) | 10.00 | فَقُتِلَ كَيْفَ قَدَّرَ | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_sukun`, `harakah_shaddah`, `nahw_conditional` |
| 8 | `103:2` (`103:1`) | 10.74 | وَٱلْعَصْرِ | `harakah_fathah`, `harakah_kasrah`, `harakah_sukun`, `harakah_hamzat_wasl`, `tajweed_lam_qamariyyah`, `sarf_definite_al` |
| 9 | `101:12` (`101:11`) | 10.74 | نَارٌ حَامِيَةٌۢ | `harakah_fathah`, `harakah_kasrah`, `harakah_tanwin`, `tajweed_izhar`, `tajweed_madd_tabii` |
| 10 | `80:16` (`80:15`) | 10.92 | بِأَيْدِى سَفَرَةٍۢ | `harakah_fathah`, `harakah_kasrah`, `harakah_sukun`, `harakah_tanwin`, `tajweed_madd_tabii`, `nahw_prepositions` |
| 11 | `74:8` (`74:7`) | 10.93 | وَلِرَبِّكَ فَٱصْبِرْ | `harakah_fathah`, `harakah_kasrah`, `harakah_sukun`, `harakah_shaddah`, `harakah_hamzat_wasl`, `sarf_attached_pronouns` |
| 12 | `80:10` (`80:9`) | 11.01 | وَهُوَ يَخْشَىٰ | `harakah_fathah`, `harakah_dammah`, `harakah_sukun`, `harakah_dagger_alif`, `tajweed_madd_tabii`, `sarf_verb_prefix_imperfect` |
| 13 | `74:3` (`74:2`) | 11.11 | قُمْ فَأَنذِرْ | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_sukun`, `tajweed_ikhfa` |
| 14 | `85:19` (`85:18`) | 11.11 | فِرْعَوْنَ وَثَمُودَ | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_sukun`, `tajweed_qalqalah`, `tajweed_madd_tabii` |
| 15 | `101:2` (`101:1`) | 11.16 | ٱلْقَارِعَةُ | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_sukun`, `harakah_hamzat_wasl`, `tajweed_lam_qamariyyah`, `tajweed_madd_tabii`, `sarf_definite_al` |
| 16 | `80:17` (`80:16`) | 11.17 | كِرَامٍۭ بَرَرَةٍۢ | `harakah_fathah`, `harakah_kasrah`, `harakah_tanwin`, `tajweed_iqlab`, `tajweed_madd_tabii` |
| 17 | `55:2` (`55:1`) | 11.19 | ٱلرَّحْمَٰنُ | `harakah_fathah`, `harakah_dammah`, `harakah_sukun`, `harakah_shaddah`, `harakah_dagger_alif`, `harakah_hamzat_wasl`, `tajweed_lam_shamsiyyah`, `tajweed_madd_tabii`, `sarf_definite_al` |
| 18 | `56:23` (`56:22`) | 11.28 | وَحُورٌ عِينٌۭ | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_tanwin`, `tajweed_izhar`, `tajweed_madd_tabii` |
| 19 | `75:9` (`75:8`) | 11.37 | وَخَسَفَ ٱلْقَمَرُ | `harakah_fathah`, `harakah_dammah`, `harakah_sukun`, `harakah_hamzat_wasl`, `tajweed_lam_qamariyyah`, `sarf_definite_al` |
| 20 | `89:3` (`89:2`) | 11.44 | وَلَيَالٍ عَشْرٍۢ | `harakah_fathah`, `harakah_sukun`, `harakah_tanwin`, `tajweed_izhar`, `tajweed_madd_tabii` |
| 21 | `101:3` (`101:2`) | 11.63 | مَا ٱلْقَارِعَةُ | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_sukun`, `harakah_hamzat_wasl`, `tajweed_lam_qamariyyah`, `tajweed_madd_tabii`, `sarf_definite_al` |
| 22 | `74:23` (`74:22`) | 11.64 | ثُمَّ عَبَسَ وَبَسَرَ | `harakah_fathah`, `harakah_dammah`, `harakah_shaddah`, `tajweed_ghunnah` |
| 23 | `30:3` (`30:2`) | 11.67 | غُلِبَتِ ٱلرُّومُ | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_shaddah`, `harakah_hamzat_wasl`, `tajweed_lam_shamsiyyah`, `tajweed_madd_tabii`, `sarf_definite_al` |
| 24 | `44:47` (`44:46`) | 11.68 | كَغَلْىِ ٱلْحَمِيمِ | `harakah_fathah`, `harakah_kasrah`, `harakah_sukun`, `harakah_hamzat_wasl`, `tajweed_lam_qamariyyah`, `tajweed_madd_tabii`, `sarf_definite_al` |
| 25 | `69:30` (`69:29`) | 11.80 | هَلَكَ عَنِّى سُلْطَٰنِيَهْ | `harakah_fathah`, `harakah_kasrah`, `harakah_dammah`, `harakah_sukun`, `harakah_shaddah`, `harakah_dagger_alif`, `tajweed_ghunnah`, `tajweed_madd_tabii` |

---

## 6. Top 15 Most Complex Unique Verses

Ayat al-Dayn (`2:283` Alislam / `2:282` standard) stands uniquely at **#6,236 (`100.00`)** with 128 Arabic words, 16 pause marks, and 35 active canonical rules—including all 8 Nahw categories—with zero premature ceiling clipping on the next 14 passages:

| Unique Rank | Alislam Key (Std) | Score | Words | Pause Marks | Rules | Arabic Snippet |
|---:|---|---:|---:|---:|---:|---|
| **6,236** | **`2:283`** (`2:282`) | **100.00** | 128 | 16 | 35 | يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوٓا۟ إِذَا تَدَايَنتُم بِدَيْنٍ إِلَىٰٓ أَجَلٍۢ مُّسَمًّى… |
| 6,235 | `33:54` (`33:53`) | 99.12 | 69 | 6 | 34 | يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ لَا تَدْخُلُوا۟ بُيُوتَ ٱلنَّبِىِّ إِلَّآ أَن يُؤْذَنَ… |
| 6,234 | `5:42` (`5:41`) | 98.41 | 67 | 8 | 33 | ۞ يَٰٓأَيُّهَا ٱلرَّسُولُ لَا يَحْزُنكَ ٱلَّذِينَ يُسَٰرِعُونَ فِى ٱلْكُفْرِ… |
| 6,233 | `73:21` (`73:20`) | 98.30 | 78 | 12 | 30 | ۞ إِنَّ رَبَّكَ يَعْلَمُ أَنَّكَ تَقُومُ أَدْنَىٰ مِن ثُلُثَىِ ٱلَّيْلِ وَنِصْفَهُۥ… |
| 6,232 | `4:13` (`4:12`) | 97.77 | 88 | 11 | 28 | ۞ وَلَكُمْ نِصْفُ مَا تَرَكَ أَزْوَٰجُكُمْ إِن لَّمْ يَكُن لَّهُنَّ وَلَدٌۭ… |
| 6,231 | `24:32` (`24:31`) | 97.40 | 78 | 4 | 29 | وَقُل لِّلْمُؤْمِنَٰتِ يَغْضُضْنَ مِنْ أَبْصَٰرِهِنَّ وَيَحْفَظْنَ فُرُوجَهُنَّ… |
| 6,230 | `2:234` (`2:233`) | 97.33 | 64 | 9 | 33 | ۞ وَٱلْوَٰلِدَٰتُ يُرْضِعْنَ أَوْلَٰدَهُنَّ حَوْلَيْنِ كَامِلَيْنِ ۖ لِمَنْ أَرَادَ… |
| 6,229 | `2:103` (`2:102`) | 96.61 | 74 | 8 | 30 | وَٱتَّبَعُوا۟ مَا تَتْلُوا۟ ٱلشَّيَٰطِينُ عَلَىٰ مُلْكِ سُلَيْمَٰنَ ۖ وَمَا كَفَرَ… |
| 6,228 | `4:12` (`4:11`) | 95.94 | 71 | 10 | 30 | يُوصِيكُمُ ٱللَّهُ فِىٓ أَوْلَٰدِكُمْ ۖ لِلذَّكَرِ مِثْلُ حَظِّ ٱلْأُنثَيَيْنِ… |
| 6,227 | `3:155` (`3:154`) | 95.48 | 75 | 8 | 31 | ثُمَّ أَنزَلَ عَلَيْكُم مِّنۢ بَعْدِ ٱلْغَمِّ أَمَنَةًۭ نُّعَاسًۭا يَغْشَىٰ طَآئِفَةًۭ… |
| 6,226 | `2:197` (`2:196`) | 95.48 | 73 | 8 | 30 | وَأَتِمُّوا۟ ٱلْحَجَّ وَٱلْعُمْرَةَ لِلَّهِ ۚ فَإِنْ أُحْصِرْتُمْ فَمَا ٱسْتَيْسَرَ… |
| 6,225 | `60:11` (`60:10`) | 94.65 | 55 | 9 | 31 | يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوٓا۟ إِذَا جَآءَكُمُ ٱلْمُؤْمِنَٰتُ مُهَٰجِرَٰتٍۢ… |
| 6,224 | `24:62` (`24:61`) | 93.79 | 76 | 3 | 29 | لَّيْسَ عَلَى ٱلْأَعْمَىٰ حَرَجٌۭ وَلَا عَلَى ٱلْأَعْرَجِ حَرَجٌۭ وَلَا عَلَى ٱلْمَرِيضِ… |
| 6,223 | `2:188` (`2:187`) | 93.29 | 65 | 8 | 29 | أُحِلَّ لَكُمْ لَيْلَةَ ٱلصِّيَامِ ٱلرَّفَثُ إِلَىٰ نِسَآئِكُمْ ۚ هُنَّ لِبَاسٌۭ لَّكُمْ… |
| 6,222 | `4:26` (`4:25`) | 92.67 | 58 | 7 | 29 | وَمَن لَّمْ يَسْتَطِعْ مِنكُمْ طَوْلًا أَن يَنكِحَ ٱلْمُحْصَنَٰتِ ٱلْمُؤْمِنَٰتِ… |

---

## 7. Easiest vs. Hardest Surahs by Average Complexity

Average complexity is computed over each Surah's unique non-repeated-Bismillah verses (so repeated Bismillah prefixes do not distort per-Surah difficulty). Remarkably, **all 10 easiest Surahs are short Meccan Juz 'Amma Surahs**, while **all 10 hardest Surahs are legislative Medinan Surahs**:

### 10 Easiest Surahs

| # | Surah | Arabic | Period | Alislam Verses | Avg Score | Min | Max |
|---:|---|---|---|---:|---:|---:|---:|
| 112 | Al-Ikhlas | الإخلاص | Meccan | 5 | **17.01** | 13.69 | 20.20 |
| 94 | Ash-Sharh | الشرح | Meccan | 9 | **18.43** | 12.79 | 22.89 |
| 114 | An-Nas | الناس | Meccan | 7 | **18.55** | 13.44 | 23.89 |
| 101 | Al-Qari'ah | القارعة | Meccan | 12 | **18.78** | 10.74 | 25.92 |
| 88 | Al-Ghashiyah | الغاشية | Meccan | 27 | **18.99** | 12.33 | 26.01 |
| 102 | At-Takathur | التكاثر | Meccan | 9 | **19.27** | 15.21 | 25.28 |
| 80 | 'Abasa | عبس | Meccan | 43 | **19.43** | 10.92 | 28.24 |
| 93 | Ad-Duha | الضحى | Meccan | 12 | **19.73** | 12.14 | 25.75 |
| 113 | Al-Falaq | الفلق | Meccan | 6 | **20.00** | 15.82 | 26.21 |
| 81 | At-Takwir | التكوير | Meccan | 30 | **20.43** | 14.56 | 32.50 |

### 10 Most Complex Surahs

| # | Surah | Arabic | Period | Alislam Verses | Avg Score | Min | Max |
|---:|---|---|---|---:|---:|---:|---:|
| 60 | Al-Mumtahanah | الممتحنة | Medinan | 14 | **64.93** | 47.24 | 94.65 |
| 5 | Al-Ma'idah | المائدة | Medinan | 121 | **59.22** | 30.45 | 98.41 |
| 65 | At-Talaq | الطلاق | Medinan | 13 | **58.94** | 20.38 | 81.44 |
| 58 | Al-Mujadila | المجادلة | Medinan | 23 | **58.64** | 36.01 | 88.35 |
| 2 | Al-Baqarah | البقرة | Medinan | 287 | **55.59** | 25.25 | 100.00 |
| 4 | An-Nisa | النساء | Medinan | 177 | **55.53** | 20.46 | 97.77 |
| 49 | Al-Hujurat | الحجرات | Medinan | 19 | **55.43** | 33.10 | 80.16 |
| 9 | At-Tawbah | التوبة | Medinan | 129 | **55.04** | 32.25 | 83.88 |
| 13 | Ar-Ra'd | الرعد | Medinan | 44 | **54.93** | 22.62 | 83.03 |
| 66 | At-Tahrim | التحريم | Medinan | 13 | **54.59** | 41.06 | 83.01 |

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
