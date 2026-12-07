#!/usr/bin/env python3
"""
QuranGrammar — Deterministic Quranic Verse Complexity Pipeline
===============================================================
Analyzes and sorts ALL 6,348 verses of the Holy Quran (Alislam.org verse
numbering convention: 6,236 base verses + 112 Bismillah prefix verses)
from least grammatically & phonetically complicated to most complicated.

Inputs:
  - data/source/quran-uthmani.json
  - scripts/surah_metadata.py

Outputs:
  - data/sorted-verses-full.json
  - public/data/curriculum-index.json
  - public/data/tiers/tier-1.json .. tier-6.json

Standard library only (Python 3.9+). Fully deterministic.
"""

from __future__ import annotations

import json
import math
import os
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

# Ensure scripts/ is importable regardless of cwd
SCRIPT_DIR = Path(__file__).resolve().parent
ROOT_DIR = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from surah_metadata import SURAHS  # noqa: E402

# ---------------------------------------------------------------------------
# Authoritative Constants & Unicode Character Classes (Uthmani Mushaf)
# ---------------------------------------------------------------------------

VERSION = "2.0.0"
SOURCE_LABEL = "Alislam.org verse numbering + Uthmani Quranic script"

# Diacritics / combining marks present in quran-uthmani.json
FATHATAN = "\u064b"
DAMMATAN = "\u064c"
KASRATAN = "\u064d"
FATHAH = "\u064e"
DAMMAH = "\u064f"
KASRAH = "\u0650"
SHADDAH = "\u0651"
SUKUN = "\u0652"
MADDAH = "\u0653"
HAMZA_ABOVE = "\u0654"
DAGGER_ALIF = "\u0670"
HAMZAT_WASL = "\u0671"

# Uthmani silent/annotation marks
SMALL_HIGH_ROUNDED_ZERO = "\u06df"
SMALL_HIGH_RECT_ZERO = "\u06e0"
SMALL_HIGH_MEEM = "\u06e2"
SMALL_LOW_MEEM = "\u06ed"
SMALL_WAW = "\u06e5"
SMALL_YEH = "\u06e6"
RARE_UTHMANI_MARKS = frozenset({
    "\u06dc",  # small high seen (saktah / sad-seen)
    "\u06e3",  # small low seen
    "\u06e8",  # small high noon
    "\u06ea",  # empty centre low stop (imalah: مجرىها)
    "\u06eb",  # empty centre high stop (ishmam: تأمنا)
    "\u06ec",  # rounded high stop with filled centre (tas-hil: ءاعجمى)
})

# Waqf & Quranic Structural Marks
WAQF_WASL_AWLA = "\u06d6"   # ۖ
WAQF_WAQF_AWLA = "\u06d7"   # ۗ
WAQF_LAZIM = "\u06d8"       # ۘ
WAQF_MAMNU = "\u06d9"       # ۙ
WAQF_JAIZ = "\u06da"        # ۚ
WAQF_MUANAQAH = "\u06db"    # ۛ
WAQF_RUB_HIZB = "\u06de"    # ۞
WAQF_SAJDAH = "\u06e9"      # ۩

ALL_PAUSE_MARKS = frozenset({
    WAQF_WASL_AWLA,
    WAQF_WAQF_AWLA,
    WAQF_LAZIM,
    WAQF_MAMNU,
    WAQF_JAIZ,
    WAQF_MUANAQAH,
    WAQF_SAJDAH,
    WAQF_RUB_HIZB,
})

# Core Arabic letters (including Hamzat al-Wasl and Hamza seats)
ARABIC_LETTER_RE = re.compile(r"[\u0621-\u063a\u0641-\u064a\u0671]")
HAMZA_SEATS = frozenset({"ء", "أ", "إ", "ؤ", "ئ", HAMZA_ABOVE})
TRICKY_HAMZA_SEATS = frozenset({"ء", "ؤ", "ئ", HAMZA_ABOVE})
DIACRITIC_SET = frozenset({
    FATHATAN, DAMMATAN, KASRATAN,
    FATHAH, DAMMAH, KASRAH,
    SHADDAH, SUKUN, MADDAH, HAMZA_ABOVE, DAGGER_ALIF,
    SMALL_HIGH_ROUNDED_ZERO, SMALL_HIGH_RECT_ZERO,
    SMALL_HIGH_MEEM, SMALL_LOW_MEEM,
    SMALL_WAW, SMALL_YEH,
}) | RARE_UTHMANI_MARKS

VOWEL_OR_SUKUN_SET = frozenset({
    FATHATAN, DAMMATAN, KASRATAN,
    FATHAH, DAMMAH, KASRAH,
    SUKUN, SHADDAH, DAGGER_ALIF,
})

TANWIN_SET = frozenset({FATHATAN, DAMMATAN, KASRATAN})

# Phonological Letter Sets for Tajweed
SUN_LETTERS = frozenset(list("تثدذرزسشصضطظلن"))
MOON_LETTERS = frozenset(list("ءأإؤئبجحخعغفقكمهوي"))
QALQALAH_LETTERS = frozenset(list("قطبجد"))
IZHAR_LETTERS = frozenset(list("ءأإؤئهعحغخ"))
IDGHAM_LETTERS = frozenset(list("يرملون"))
IQLAB_LETTERS = frozenset({"ب"})
IKHFA_LETTERS = frozenset(list("تثجدذزسشصضطظفقك"))

# All 30 Quranic verses containing Huruf Muqatta'at (standard surah, standardAyah)
# across 29 Surahs (Surah 42 Ash-Shura has two consecutive Muqatta'at verses: 42:1 & 42:2)
MUQATTAAT_VERSES: Set[Tuple[int, int]] = {
    (2, 1), (3, 1), (7, 1), (10, 1), (11, 1), (12, 1), (13, 1), (14, 1),
    (15, 1), (19, 1), (20, 1), (26, 1), (27, 1), (28, 1), (29, 1), (30, 1),
    (31, 1), (32, 1), (36, 1), (38, 1), (40, 1), (41, 1), (42, 1), (42, 2),
    (43, 1), (44, 1), (45, 1), (46, 1), (50, 1), (68, 1),
}

# Standalone Muqatta'at (entire verse is disjointed letters only)
STANDALONE_MUQATTAAT: Set[Tuple[int, int]] = {
    (2, 1), (3, 1), (7, 1), (19, 1), (20, 1), (26, 1), (28, 1), (29, 1),
    (30, 1), (31, 1), (32, 1), (36, 1), (40, 1), (41, 1), (42, 1), (42, 2),
    (43, 1), (44, 1), (45, 1), (46, 1),
}

# Tier Definitions (exact match with docs/ARCHITECTURE.md Section 2 & 4B)
TIERS_CONFIG = [
    {
        "tier": 1,
        "slug": "foundations",
        "title": "Reading & Harakat Foundations",
        "arabicTitle": "الحروف والحركات",
        "description": "Very short verses focusing on core Arabic letters, short vowels (fathah, kasrah, dammah), sukun, and basic tanwin.",
        "colorToken": "emerald",
        "minScore": 0,
        "maxScore": 18,
    },
    {
        "tier": 2,
        "slug": "fluency",
        "title": "Word Decoding & Joining",
        "arabicTitle": "القراءة والوصل",
        "description": "Short verses introducing shaddah, hamzat al-wasl, sun and moon lam assimilation, and natural long vowels.",
        "colorToken": "sky",
        "minScore": 18,
        "maxScore": 32,
    },
    {
        "tier": 3,
        "slug": "tajweed",
        "title": "Core Tajweed & Articulation",
        "arabicTitle": "أحكام التجويد",
        "description": "Verses rich in qalqalah, ghunnah, nun sakinah & tanwin rules (izhar, idgham, iqlab, ikhfa), mim sakinah, extended madd, and disjointed opening letters.",
        "colorToken": "amber",
        "minScore": 32,
        "maxScore": 48,
    },
    {
        "tier": 4,
        "slug": "waqf",
        "title": "Punctuation, Waqf & Cadence",
        "arabicTitle": "الوقف والابتداء",
        "description": "Medium-length verses introducing Quranic pause signs (ۖ ۗ ۚ ۙ ۘ ۛ), breath phrasing, and multi-clause recitation flow.",
        "colorToken": "violet",
        "minScore": 48,
        "maxScore": 64,
    },
    {
        "tier": 5,
        "slug": "morphology",
        "title": "Morphology (Sarf) & Structures",
        "arabicTitle": "الصرف والتراكيب",
        "description": "Longer verses featuring derived verb forms (II–X), sound & broken plurals, dense attached pronouns, and layered prepositional and idafah chains.",
        "colorToken": "rose",
        "minScore": 64,
        "maxScore": 80,
    },
    {
        "tier": 6,
        "slug": "syntax",
        "title": "Advanced Syntax (Nahw) & Passages",
        "arabicTitle": "النحو والآيات الطوال",
        "description": "Complex legal, theological, and narrative passages with nested conditional, relative, and exception clauses and rich rhetorical architecture.",
        "colorToken": "teal",
        "minScore": 80,
        "maxScore": 100,
    },
]

# Scoring dimension weights (effective composite: 87% core-4 + 13% waqf)
SCORING_WEIGHTS = {
    "reading": 0.2262,
    "tajweed": 0.2088,
    "waqf": 0.1300,
    "morphology": 0.2088,
    "syntax": 0.2262,
}

# Canonical order for detectedRuleIds (41 canonical rules from docs/ARCHITECTURE.md Section 3)
CANONICAL_RULE_ORDER = [
    # harakat (9)
    "harakah_fathah",
    "harakah_kasrah",
    "harakah_dammah",
    "harakah_sukun",
    "harakah_shaddah",
    "harakah_tanwin",
    "harakah_dagger_alif",
    "harakah_hamzat_wasl",
    "harakah_maddah",
    # tajweed (11)
    "tajweed_lam_shamsiyyah",
    "tajweed_lam_qamariyyah",
    "tajweed_qalqalah",
    "tajweed_ghunnah",
    "tajweed_idgham",
    "tajweed_ikhfa",
    "tajweed_iqlab",
    "tajweed_izhar",
    "tajweed_madd_tabii",
    "tajweed_madd_farai",
    "tajweed_muqattaat",
    # waqf (8)
    "waqf_lazim",
    "waqf_mamnu",
    "waqf_jaiz",
    "waqf_wasl_awla",
    "waqf_waqf_awla",
    "waqf_muanaqah",
    "waqf_sajdah",
    "waqf_rub_hizb",
    # sarf (5)
    "sarf_definite_al",
    "sarf_attached_pronouns",
    "sarf_sound_plural",
    "sarf_verb_prefix_imperfect",
    "sarf_derived_forms",
    # nahw (8)
    "nahw_prepositions",
    "nahw_inna_sisters",
    "nahw_relative_pronouns",
    "nahw_demonstratives",
    "nahw_conditional",
    "nahw_negation",
    "nahw_vocative",
    "nahw_exception",
]


# ---------------------------------------------------------------------------
# Helpers for Arabic Tokenization & Stripping
# ---------------------------------------------------------------------------

STRIP_DIACRITICS_RE = re.compile(
    r"[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]"
)


def strip_marks(word: str) -> str:
    """Return base Arabic letters of a word (retaining hamzat al-wasl & hamza seats)."""
    return STRIP_DIACRITICS_RE.sub("", word)


def normalize_skeleton(word: str) -> str:
    """Normalize hamzat al-wasl & alif-hamza variants to bare alif and strip all diacritics for lexical matching."""
    return (
        strip_marks(word)
        .replace(HAMZAT_WASL, "ا")
        .replace("أ", "ا")
        .replace("إ", "ا")
        .replace("آ", "ا")
    )


LEADING_PREFIX_RE = re.compile(r"^(?:[وف][بلس]?|[بلس])")


def split_letter_clusters(word: str) -> List[Tuple[str, str]]:
    """
    Split an Arabic word into a sequence of (base_letter, trailing_marks) tuples.
    Non-letter characters at the start are ignored.
    """
    clusters: List[Tuple[str, str]] = []
    cur_letter: Optional[str] = None
    cur_marks: List[str] = []
    for ch in word:
        if ARABIC_LETTER_RE.match(ch):
            if cur_letter is not None:
                clusters.append((cur_letter, "".join(cur_marks)))
            cur_letter = ch
            cur_marks = []
        else:
            if cur_letter is not None:
                cur_marks.append(ch)
    if cur_letter is not None:
        clusters.append((cur_letter, "".join(cur_marks)))
    return clusters


def extract_words_and_tokens(text: str) -> Tuple[List[str], List[str]]:
    """
    Return (arabic_words, raw_tokens) where arabic_words excludes standalone
    waqf/sajdah/rub-hizb/saktah symbol tokens.
    """
    raw_tokens = text.split()
    words = [tok for tok in raw_tokens if ARABIC_LETTER_RE.search(tok)]
    return words, raw_tokens


# ---------------------------------------------------------------------------
# Precompiled Linguistic Regexes (Calibrated to quran-uthmani.json)
# ---------------------------------------------------------------------------

# Definite Lam Qamariyyah & Shamsiyyah
RE_LAM_QAMARIYYAH = re.compile(
    r"(?:^|[وفبكل][\u064e\u0650\u0651]?)(?:ٱلْ|لِ?لْ|لِّلْ)["
    + "".join(MOON_LETTERS) + r"ا]"
)
RE_LAM_SHAMSIYYAH = re.compile(
    r"(?:^|[وفبكل][\u064e\u0650\u0651]?)(?:(?:ٱل|لِل|لِّل)["
    + "".join(SUN_LETTERS) + r"]\u0651|ٱل\u0651[ذتلي]|لِ?ل\u0651[ذتلي])"
)
# Exclude relative pronouns from noun definite_al count
RELATIVE_SKELETONS = frozenset({
    "الذى", "التى", "الذين", "الذان", "الذين", "الى", "التى", "اللتان", "اللتين",
    "والذى", "والتى", "والذين", "فالذى", "فالتى", "فالذين",
    "بالذى", "بالتى", "بالذين", "للذى", "للتى", "للذين", "كالذى", "كالتى", "كالذين",
    "الـى", "الائى", "الاتى", "الاءى", "اللاى", "اللاتى",
})

# Definite article (word-level)
RE_DEFINITE_WORD = re.compile(
    r"^(?:[وفبكل][\u064e\u0650\u0651]?)?(?:ٱل|لِل|لِّل)"
)

# Attached pronouns (carefully avoiding short 2-3 letter roots like مَلِكِ, إِلَٰهِ, ٱللَّهِ)
ATTACHED_PRONOUN_EXCLUDE = frozenset({
    "الله", "لله", "بالله", "والله", "فالله", "تالله",
    "اله", "الها", "الهى", "الاله", "ملك", "الملك", "فلك", "الفلك",
    "ذلك", "تلك", "هنالك", "اولئك", "هؤلاء", "كذلك", "وذلك", "فذلك", "بذلك", "لذلك",
    "تبارك", "الملائكه", "ملائكه", "سلك", "هلك", "يملك", "تملك", "نملك", "املك",
    "انا", "بنا", "لنا",  # handled explicitly below for true pronoun prepositions
    "ادنى", "اعلى", "اغنى", "اشقى", "اتقى", "ابقى", "اسنى", "اولى", "اخرى",
    "معنى", "مغنى", "مثنى", "الدنيا", "العليا", "الحسنى", "الكبرى", "الصغرى",
    "موسى", "عيسى", "يحيى", "قرى", "القرى", "هدى", "الهدى", "ضحى", "الضحى",
    "سجى", "قلى", "يرضى", "يخشى", "يسعى", "تزكى", "تصلى", "تغشى", "يتلى",
    "وجه", "الوجه", "كره", "سفه", "تيه", "فواكه", "الفاكهه", "شبه", "متشابه",
    "المشرك", "الشرك", "الدرك", "ضنك", "افك", "سك", "مسك", "شك", "فك",
})

RE_ATTACHED_PRONOUN_MULTI = re.compile(
    r"(?:"
    r"هُمَا|هِمَا|هُمُ|هُمْ|هُم|هِمُ|هِمْ|هِم|هُنَّ|هِنَّ|"
    r"كُمَا|كُمُ|كُمْ|كُم|كُنَّ|"
    r"هَا|نَا|نِى|نِىٓ|هُۥ|هِۦ"
    r")[\u0653]?$"
)
RE_ATTACHED_PRONOUN_SING = re.compile(
    r"(?:"
    r"(?:[\u064e\u064f\u0650\u0652\u0670\u0627\u0648\u0649\u064a])(?:هُ|هِ|كَ|كِ)"
    r")[\u0653]?$"
)
# Explicit preposition + pronoun forms (always attached pronouns!)
PREP_WITH_PRONOUN_RE = re.compile(
    r"^(?:[وف])?(?:فِيهِ|فِيهَا|فِيهِمْ|فِيهِم|فِيهِنَّ|فِيكُمْ|فِيكُم|فِينَا|فِىَّ|"
    r"مِنْهُ|مِنْهَا|مِنْهُمْ|مِنْهُم|مِنْهُنَّ|مِنكَ|مِنكِ|مِنكُمْ|مِنكُم|مِنَّا|مِنِّى|"
    r"إِلَيْهِ|إِلَيْهَا|إِلَيْهِمْ|إِلَيْهِم|إِلَيْكَ|إِلَيْكُمْ|إِلَيْكُم|إِلَيْنَا|إِلَىَّ|"
    r"عَلَيْهِ|عَلَيْهَا|عَلَيْهِمْ|عَلَيْهِم|عَلَيْهِنَّ|عَلَيْكَ|عَلَيْكُمْ|عَلَيْكُم|عَلَيْنَا|عَلَىَّ|"
    r"عَنْهُ|عَنْهَا|عَنْهُمْ|عَنْهُم|عَنكَ|عَنكُمْ|عَنكُم|عَنَّا|"
    r"لَهُ|لَهَا|لَهُمْ|لَهُم|لَهُنَّ|لَكَ|لَكِ|لَكُمْ|لَكُم|لَكُنَّ|لَنَا|لِى|"
    r"بِهِ|بِهَا|بِهِمْ|بِهِم|بِهِنَّ|بِكَ|بِكِ|بِكُمْ|بِكُم|بِنَا|بِى|"
    r"مَعَهُ|مَعَهَا|مَعَهُمْ|مَعَهُم|مَعَكَ|مَعَكُمْ|مَعَكُم|مَعَنَا|مَعِى|"
    r"عِندَهُ|عِندَهَا|عِندَهُمْ|عِندَهُم|عِندَكَ|عِندَكُمْ|عِندَكُم|عِندَنَا|عِندِى|"
    r"بَيْنَهُ|بَيْنَهُمْ|بَيْنَكُمْ|بَيْنَنَا|بَيْنِى|دُونِهِ|دُونِهِمْ|دُونِكَ|دُونِكُمْ|دُونِى)"
)

# Sound plurals (nouns/participles — carefully excluding imperfect verbs, proper names & singulars)
RE_SOUND_MASC_PLURAL = re.compile(
    r"(?:ُونَ|ِينَ)$"
)
SOUND_MASC_EXCLUDE = frozenset({
    "هارون", "وهارون", "قارون", "وقارون", "فرعون", "وفرعون", "سينين", "وسينين",
    "زيتون", "وزيتون", "ياسين", "الياسين", "مسكين", "المسكين", "سجين", "عليين",
    "عشرون", "ثلثون", "اربعون", "خمسون", "ستون", "سبعون", "ثمنون", "تسعون",
    "مجنون", "مشحون", "مضمون", "مكنون", "ممنون", "مفتون", "مرقوم", "معلوم",
    "شياطين", "الشياطين", "بساطين", "ميادين", "موازين", "مساكين", "المساكين",
    "ملاعين", "قوانين", "سلاطين", "تنين", "حنين", "يقين", "امين", "يمين",
    "متين", "مبين", "مهين", "معين", "كمين", "رهين", "قرين", "عرين", "وتين",
    "حميم",
})
RE_IMPERFECT_VERB_PLURAL = re.compile(
    r"^(?:[وفلس][\u064e\u0650]?)?[يت][\u064e\u064f]"
)
RE_SOUND_FEM_PLURAL = re.compile(
    r"(?:[\u064e\u0651]ٰت[ٌٍُِۭۢ]?|[\u064e\u0651]ات[ٌٍُِۭۢ]?)$"
)
SOUND_FEM_EXCLUDE = frozenset({
    "مات", "فات", "بات", "ذات", "هيهات", "لات", "شتات", "نبات", "سبات",
    "فرات", "رفات", "صلوات",  # صلوات IS sound fem plural, keep it!
}) - {"صلوات"}

# Dual endings (morphology complexity boost)
RE_DUAL_ENDING = re.compile(r"(?:[\u064e\u0670]انِ|َيْنِ)$")

# Imperfect verb prefixes (y-/t-/n-/a- with verbal morphology)
IMPERFECT_NOUN_EXCLUDE = frozenset({
    "يوم", "يومئذ", "يمين", "يمينك", "يمينه", "يمينها", "يتيم", "يسير", "يقين",
    "يعقوب", "يوسف", "يونس", "يحيى", "يسر", "يسرا", "يقظان", "يابس", "ياقوت", "يقطين",
    "يد", "يدى", "يدي", "يديه", "ايدى", "ايدي", "ايديهم",
    "نار", "ناس", "نفس", "نفسي", "نفسى", "نفسه", "نفسها", "نفسك", "انفسهم",
    "نور", "نعيم", "نعمه", "نعمة", "نعمت", "نهر", "نهار", "نبى", "نبي", "نباء", "نبأ",
    "نذير", "نذر", "نذرا", "نذري", "نذور", "نصير", "نوح", "نطفه", "نطفة",
    "نجوم", "نجم", "نحل", "نمل", "نخل", "نخلا", "نخيل", "نمارق", "نوم", "نومكم",
    "نجوى", "نداء", "نسب", "نصب", "نصر", "نظرة", "نفق", "نفع", "نكال", "نكاح",
    "نهى", "نهاية", "نزل", "نزلهم", "نعم", "نصف", "نحن",
    "تراب", "ترائب", "توبه", "توبة", "تقوى", "تقويم", "تورىه", "توراة", "تابوت",
    "تجار", "تجاره", "تجارة", "تين", "تيه", "تحت", "تحتها", "تلك", "تاره", "تارة",
    "تسع", "تسعة", "تسعين", "تخويف", "تذكرة", "ترجى", "تسنيم", "تصلية", "تطفيف",
    "تعس", "تفسير", "تقدير", "تكذيب", "تلاوة", "تمام", "تأويل", "تب", "تبار", "تبع",
    "تبيان", "تلقاء",
    "احد", "ارض", "اهل", "امر", "امور", "امم", "امه", "اخ", "اخت", "اب", "ام",
    "ابن", "اسم", "اسماء", "اجر", "اجل", "اثر", "اثم", "اله", "اليم", "امين", "امام",
    "انسان", "انعام", "انهار", "انفس", "انبياء", "اعين", "ايد", "ارجل", "اذن", "اذان",
    "الوان", "اصحاب", "اعمال", "اموال", "اولاد", "ازواج", "اقوام", "ابواب", "اشياء",
    "اطعم", "اعلى", "ادنى", "اكبر", "اصغر", "احسن", "اظلم", "اعلم", "اقرب", "ابعد",
    "اشد", "اكثر", "اقل", "اول", "اولى", "اخر", "اخرى", "امثال", "السن", "السنة",
    "الباب", "ابصار", "افئده", "افئدة", "اسفل", "اعظم", "ارحام", "ارزاق", "اقدام",
    "اقلام", "اسباب", "ان", "انما", "انا", "انت", "انتم", "انتما", "اذا", "اذ",
    "الى", "الا", "اما", "او", "ام", "اين", "اى", "ايها", "ايتها", "اولئك",
    "ايمان", "اسلام", "احسان",
})
RE_IMPERFECT_VERB = re.compile(
    r"^(?:[وف][\u064e])?(?:[لس][\u064e\u0650])?"
    r"(?:"
    # يَ/يُ/تَ/تُ/نَ/نُ + consonant + sukun + remaining letters (e.g. يَعْلَمُ, يَخْشَىٰ, تَسْمَعُ, نَعْبُدُ)
    r"[يتن][\u064e\u064f][^\u064b-\u065f\u0670\s]\u0652[^\s]+"
    # Hollow / doubled / Form II-III / Form V-VI imperfect with verbal inflection
    r"|[يتن][\u064e\u064f][^\u064b-\u065f\u0670\s][\u064e\u0650\u064f\u0670\u0627\u0648\u064a][^\s]*(?:ُونَ|ِينَ|َانِ|ُوٓ?ا۟?|ُوا|ْ|ُ|َنَّ|هَا|هُ|هُۥ|هُمْ|هُم|كَ|كُمْ|كُم|نَا|نِى)$"
    # Jussive short hollow/defective imperfect: يَكُن, يَقُلْ, تَكُ, يَدْعُ, نَدْعُ, يَسْرِ, يَخَفْ
    r"|[يتن][\u064e\u064f][^\u064b-\u065f\u0670\s][\u064f\u064e\u0650][^\u064b-\u065f\u0670\s][\u0652\u064f\u0650]$"
    # 1st person singular أَ / أُ imperfect (indicative/jussive/energetic — excludes Form IV past أَتْبَعَ!)
    r"|أَ[^\u064b-\u065f\u0670\s]\u0652[^\s]+(?:ُ|ْ|َنَّ|هُ|هُۥ|هَا|كَ|كُمْ|هُمْ)$"
    r"|أُ[^\u064b-\u065f\u0670\s][\u0652\u064e\u0650\u064f][^\s]+(?:ُ|ْ|َنَّ|هُ|هُۥ|هَا|كَ|كُمْ|هُمْ)$"
    r"|أَ[عكق][ُو][\u0648]?[^\s]+(?:ُ|ْ)$"
    r")"
)
# Exclude clearly nominal words starting with تَفْعِيل (masdar) or definite article
RE_MASDAR_TAFEEL = re.compile(r"^(?:[وفبكل][\u064e\u0650]?)?تَ[^\s]\u0652[^\s]ِي[^\s]")

# Exclude doubled-root Form I nouns/particles (رَبَّكَ, حَقَّتْ, جَنَّتِى, كَلَّا, فَكُّ, etc.) from Form II verb match
FORM_II_EXCLUDE_PREFIX = re.compile(
    r"^(?:[وفبكل][\u064e\u0650]?)?(?:"
    r"رَبّ|حَقّ|جَنّ|شَرّ|بَرّ|ظَنّ|غَمّ|هَمّ|أُمّ|عَمّ|خَطّ|فَكّ|شَكّ|صَمّ|ضَلّ|"
    r"رَدّ|مَدّ|عَدّ|مَسّ|سَدّ|خَصّ|حَجّ|كَلّ|مَلّ|ذَلّ|عَزّ|بَثّ|صَبّ|تَبّ|خَفّ|صَفّ|"
    r"قَصّ|غَضّ|فَضّ|وَدّ|جَدّ|شَدّ|قَدّ|لَدّ|حُقّ|غُلّ|سُرّ|حُرّ|دُرّ|ضُرّ|بِسّ|تُبّ|"
    r"إِنّ|أَنّ|ثُمّ|لَمّ|مِمّ|أَمّ|إِمّ|لَعَلّ|كَأَنّ|لَٰكِنّ|إِيّ|حَتّ"
    r")(?:[\u064e\u064f\u0650](?:$|ت|ة|ك|ه|ن|ا|ى|و|م))"
)
RE_FORM_II_NOUN_ENDING = re.compile(r"(?:ة|[\u064b-\u064d]|ُونَ|ِينَ)$")

# Derived Verb Forms II–X (both finite verbs and derived participles/masdars)
RE_FORM_X = re.compile(
    r"^(?:[وفبلس][\u064e\u0650]?)?(?:ٱلْ)?(?:ٱسْتَ|ٱسْتُ|يَسْتَ|يُسْتَ|تَسْتَ|تُسْتَ|نَسْتَ|أَسْتَ|مُسْتَ)"
)
RE_FORM_VIII = re.compile(
    r"^(?:[وفبلس][\u064e\u0650]?)?(?:ٱلْ)?(?:"
    # Never match definite sun-letter ٱل + تّ/طّ/دّ (e.g. ٱلدِّينِ, ٱلتِّينِ, ٱلطُّورِ)!
    r"ٱ[^\u064b-\u065f\u0670\sل]\u0652?[تطد][\u064e\u0650]"
    r"|ٱل\u0652ت[\u064e\u0650]"
    r"|ٱت\u0651[\u064e\u0650]"
    r"|[يتمناأ][\u064e\u064f]ت\u0651[\u064e\u0650]"
    r"|[يتمناأ][\u064e\u064f][^\u064b-\u065f\u0670\s]\u0652[تط][\u064e\u0650][^\u0627\u0670]"
    r")"
)
RE_FORM_VII = re.compile(
    r"^(?:[وفبلس][\u064e\u0650]?)?(?:ٱلْ)?(?:ٱنفَ|ٱنقَ|ٱنشَ|ٱنطَ|ٱنهَ|ٱنبَ|ٱنكَ|ٱنسَ|ٱنجَ|يَنفَ|يَنقَ|يَنشَ|يَنطَ|يَنهَ|تَنفَ|تَنقَ|مُنفَ|مُنقَ)"
)
RE_FORM_V_VI = re.compile(
    r"^(?:[وفبلس][\u064e\u0650]?)?(?:ٱلْ)?(?:"
    r"[يتنم][\u064e\u064f]تَ[^\u064b-\u065f\u0670\s][\u064e\u0670\u0627][^\u064b-\u065f\u0670\s]\u0651?"
    r"|تَ[^\u064b-\u065f\u0670\s]\u064e[^\u064b-\u065f\u0670\s]\u0651[\u064e\u0650]"
    r"|تَ[^\u064b-\u065f\u0670\s]\u064e[ٰا][^\u064b-\u065f\u0670\s]\u064e"
    r")"
)
RE_FORM_IV = re.compile(
    r"^(?:[وفبلس][\u064e\u0650]?)?(?:"
    # Past Form IV أَفْعَلَ: excludes broken plurals أَفْعَال (no long ا/ٰ or tanwin after C2) & definite elatives ٱلْأَفْعَل
    r"أَ[^\u064b-\u065f\u0670\s][\u0652\u0646][^\u064b-\u065f\u0670\s]\u064e[^\u0627\u0670\u064b-\u064d]"
    r"|أَ[^\u064b-\u065f\u0670\s]\u0652[^\u064b-\u065f\u0670\s]\u0670"  # أَعْطَىٰ, أَوْعَىٰ, أَغْنَىٰ, أَلْقَىٰ
    r"|أُ[^\u064b-\u065f\u0670\s][\u0652\u0646][^\u064b-\u065f\u0670\s]\u0650"  # أُنزِلَ, أُحْكِمَتْ, أُصْلِيهِ
    r"|[يتنأ]ُ[^\u064b-\u065f\u0670\s][\u0652\u0646][^\u064b-\u065f\u0670\s]\u0650"  # يُؤْمِنُونَ, يُنفِقُونَ
    r"|(?:ٱلْ)?مُ[^\u064b-\u065f\u0670\s][\u0652\u0646][^\u064b-\u065f\u0670\s][\u0650\u064e]"  # مُؤْمِنِينَ, مُسْلِمِينَ, مُرْسَلِينَ
    r")"
)
RE_FORM_II_III = re.compile(
    r"^(?:[وفبلس][\u064e\u0650]?)?(?:ٱلْ)?(?:"
    r"[يتنمأ]ُ[^\u064b-\u065f\u0670\s]\u064e[^\u064b-\u065f\u0670\s]\u0651\u0650"  # يُكَذِّبُ, يُعَلِّمُ, مُكَذِّبِينَ
    r"|[يتنمأ]ُ[^\u064b-\u065f\u0670\s]\u064e[ٰا][^\u064b-\u065f\u0670\s]\u0650"  # يُقَٰتِلُونَ, يُخَٰدِعُونَ, مُنَٰفِقِينَ
    r"|[^\u064b-\u065f\u0670\s]\u064e[^\u064b-\u065f\u0670\s]\u0651[\u064e\u0650][^\u064b-\u065f\u0670\s][\u064e\u0652\u0650\u0670]"  # عَلَّمَ, كَذَّبَ, حَدِّثْ, سَبِّحِ, سَوَّىٰ
    r"|[^\u064b-\u065f\u0670\s]\u064f[^\u064b-\u065f\u0670\s]\u0651\u0650[^\u064b-\u065f\u0670\s][\u064e\u0652]"  # فُصِّلَتْ, سُجِّرَتْ, كُوِّرَتْ
    r"|تَ[^\u064b-\u065f\u0670\s]\u0652?[^\u064b-\u065f\u0670\s]ِي[^\u064b-\u065f\u0670\s]"  # تَنزِيلُ, تَذْكِير, تَبْدِيل
    r")"
)

# Broken plural & passive voice extra morphology signals
RE_BROKEN_PLURAL = re.compile(
    r"^(?:[وفبكل][\u064e\u0650]?)?(?:ٱلْ)?(?:"
    r"أَ[^\u064b-\u065f\u0670\s]\u0652[^\u064b-\u065f\u0670\s][\u064e]?[اٰ][^\u064b-\u065f\u0670\s]"
    r"|مَ[^\u064b-\u065f\u0670\s]\u064e[اٰ][^\u064b-\u065f\u0670\s]\u0650[^\u064b-\u065f\u0670\s]"
    r"|[^\u064b-\u065f\u0670\s]\u064e[^\u064b-\u065f\u0670\s]\u064e[آٰ]ئِ[^\u064b-\u065f\u0670\s]"
    r")"
)
RE_PASSIVE_VERB = re.compile(
    r"^(?:[وف][\u064e])?(?:"
    r"[^\u064b-\u065f\u0670\s]\u064f[^\u064b-\u065f\u0670\s]\u0650[^\u064b-\u065f\u0670\s][\u064e\u0652]"
    r"|[يتن]ُ[^\u064b-\u065f\u0670\s]\u0652[^\u064b-\u065f\u0670\s]\u064e"
    r")"
)

# Nahw Lexical & Particle Sets / Patterns
STANDALONE_PREPOSITIONS = frozenset({
    "فى", "في", "من", "الى", "على", "عن", "حتى", "منذ", "مذ",
    "وفى", "ومن", "والى", "وعلى", "وعن", "ففى", "فمن", "فالى", "فعلى",
})
PREP_ROOT_EXCLUDE = frozenset({
    "لباس", "لباسا", "لسان", "لسانا", "بلاد", "البلاد", "بئس", "بئر", "بضع", "بنت", "بكر",
    "لقاء", "لواء", "لحية", "لقاح", "لغو", "لغوا", "لهو", "لهوا", "لعب", "لعبا", "ليل", "اليل",
    "ليلة", "بيض", "بيضاء", "بغض", "بغي", "بغيا", "بغتة", "بكم", "بلد", "بلدة", "بنيان",
    "بيت", "بيوت", "بيع", "بين", "بينة", "بينات",
})
PREFIXED_PREP_RE = re.compile(
    r"^(?:[وف][\u064e])?(?:"
    r"بِٱل|بِـٔ|بِإِ|بِأَ|بِمَا|بِغَيْرِ|بِحَقّ|بِإِذْنِ|بِآ|بِءَا|بِرَبِّ|بِسْمِ|"
    r"لِلْ|لِّلْ|لِلَّ|لِّلَّ|لِل[تثدذرزسشصضطظلن]\u0651|لِّل[تثدذرزسشصضطظلن]\u0651|"
    r"كَٱل|كَمَثَلِ|كَذَٰلِكَ|كَأَن|"
    r"[بل][\u0650\u0651][^\s]{3,}(?:[\u0650\u064d]|ِينَ|ِى|ِهِ|ِهَا|ِهِمْ|ِهِم|ِكَ|ِكُمْ|ِكُم|ِنَا)[\u06e2\u06ed\u06e6\u0653]?$"
    r")"
)
INNA_RE = re.compile(
    r"^(?:[وفبل][\u064e\u0650]?)?(?:إِنَّ|إِنِّى|أَنَّ|أَنِّى|كَأَنَّ|لَٰكِنَّ|لَٰكِنِّى|لَيْتَ|لَعَلَّ|يَٰلَيْتَ)"
)
DEMONSTRATIVE_SKELETONS = frozenset({
    "هذا", "هذه", "هذان", "هذين", "هؤلاء",
    "ذلك", "ذلكم", "ذلكما", "ذلكن", "تلك", "تلكم", "تلكما",
    "اولئك", "اولئكم", "هنا", "هنالك", "ههنا",
    # With prefixes و/ف/ب/ل/ك/أ
    "وهذا", "وهذه", "وهؤلاء", "فهذا", "فهذه", "بهذا", "بهذه", "لهذا", "لهذه", "اهذا", "اهذه", "اهؤلاء",
    "وذلك", "فذلك", "بذلك", "لذلك", "كذلك", "وذلكم", "فذلكم", "ذلكم",
    "وتلك", "فتلك", "بتلك", "لتلك", "واولئك", "فاولئك", "باولئك", "لاولئك",
})
CONDITIONAL_INTERROG_RE = re.compile(
    r"^(?:[وفلب][\u064e\u0650]?)?(?:"
    r"إِذَا|إِن(?:$|[\u0652ۢ])|لَئِن|إِمَّا|"
    r"لَوْ|لَوْلَا|لَوْمَا|مَهْمَا|أَيْنَ|أَيْنَمَا|كَيْفَ|هَلْ|أَيَّانَ|مَتَىٰ|كَمْ|مَاذَا|"
    r"لِمَاذَا|أَلَمْ|أَلَيْسَ|أَفَلَا|أَوَلَمْ|أَوَلَا|أَفَأَنتَ|أَفَمَن|أَفَمِن|أَمَّن|بِمَ|فِيمَ|عَمَّ|مِمَّ|"
    r"أَىُّ|أَىَّ|أَىِّ|أَىُّكُمْ|أَىُّهُمْ|أَييِّكُمُ"
    r")"
)
CONDITIONAL_MAN_RE = re.compile(r"^(?:[وفل][\u064e]?)?مَن(?:$|[\u0652ۢ])")

NEGATION_RE = re.compile(
    r"^(?:[وفأ][\u064e]?)?(?:"
    r"لَا(?:$|ٓ)|لَمْ|لَن(?:$|[\u0652])|لَيْسَ|لَيْسَتْ|لَيْسُوا۟|لَسْتَ|لَسْتُمْ|لَسْتُم|لَسْنَا|لَسْتُ|"
    r"كَلَّا|غَيْر[َُِ]|لَمَّا"
    r")"
)
# Contextual negative ما (e.g., مَا كَانَ / مَا لَهُمْ / مَآ أَنتَ / مَا يَكُونُ / مَآ أَعْبُدُ)
NEGATIVE_MA_PHRASE_RE = re.compile(
    r"(?:^|\s)[وف]?مَآ?\s+(?:كَانَ|كَانُوا۟|كُنتُمْ|كُنتُم|لَهُمْ|لَهُم|لَهُۥ|لَكُمْ|لَكُم|لَكَ|أَنتَ|أَنتُمْ|أَنتُم|هُوَ|هُمْ|هُم|هِىَ|أَنَا۠|نَحْنُ|يَكُونُ|أَعْبُدُ|فَعَلُوا۟|ظَلَمْنَٰهُمْ|قَتَلُوهُ|يَنبَغِى|يُغْنِى)"
)

VOCATIVE_RE = re.compile(
    r"^(?:[وف][\u064e])?(?:يَٰ|ٱللَّهُمَّ|رَبَّنَا|رَبِّىٓ?$)"
)
EXCEPTION_RE = re.compile(r"^(?:[وف][\u064e])?إِلَّآ?$")

# Clause / coordination markers for syntactic density
COORD_SUBORD_RE = re.compile(
    r"^(?:ثُمَّ|أَوْ|بَلْ|حَتَّىٰ|لِكَيْ|كَيْ|إِذْ|إِذًا|لَٰكِن|وَلَٰكِن|أَمْ|فَإِن|وَإِن|فَإِذَا|وَإِذَا|فَلَمَّا|وَلَمَّا)$"
)


# ---------------------------------------------------------------------------
# Feature Extraction & Rule Detection
# ---------------------------------------------------------------------------

def detect_nun_tanwin_mim_rules(
    words: List[str],
    raw_tokens: List[str],
    is_muqattaat: bool,
) -> Dict[str, int]:
    """
    Accurately detect Nun Sakinah, Tanwin, and Mim Sakinah Tajweed rules across
    intra-word and inter-word boundaries (respecting mandatory stops ۘ and
    prohibiting false detections inside Muqatta'at letter sequences).
    """
    counts = {
        "izhar": 0,
        "idgham": 0,
        "iqlab": 0,
        "ikhfa": 0,
        "mim_izhar": 0,
        "mim_idgham": 0,
        "mim_ikhfa": 0,
    }

    # Build a stream of (word_index, cluster_index, letter, marks, blocked_after)
    # where blocked_after is True if separated from the next word by a mandatory stop ۘ
    # or if it is the end of the verse.
    # Also skip the first word if the verse is a Muqatta'at verse (disjointed letters).
    word_blocked_after: List[bool] = []
    # Map each word to whether a mandatory stop (ۘ) immediately follows it
    word_positions_in_raw: List[int] = []
    for idx, tok in enumerate(raw_tokens):
        if ARABIC_LETTER_RE.search(tok):
            word_positions_in_raw.append(idx)

    for w_i, raw_i in enumerate(word_positions_in_raw):
        if w_i == len(word_positions_in_raw) - 1:
            word_blocked_after.append(True)
        else:
            next_raw_i = word_positions_in_raw[w_i + 1]
            between = "".join(raw_tokens[raw_i + 1 : next_raw_i])
            # Mandatory stop (ۘ) breaks cross-word tajweed; other pauses like ۖ / ۚ allow joining
            blocked = WAQF_LAZIM in between
            word_blocked_after.append(blocked)

    start_word_idx = 1 if is_muqattaat else 0
    if start_word_idx >= len(words):
        return counts

    word_clusters = [split_letter_clusters(w) for w in words]

    for w_i in range(start_word_idx, len(words)):
        clusters = word_clusters[w_i]
        n_cl = len(clusters)
        for c_i, (letter, marks) in enumerate(clusters):
            # Determine next pronounced Arabic consonant within the verse
            next_letter: Optional[str] = None
            same_word = True

            # Check if there is a next letter in the same word
            # Note: after fathatan (ً), a trailing silent ا or ى is orthographic only
            has_tanwin = any(t in marks for t in TANWIN_SET)

            if c_i + 1 < n_cl:
                nxt_ch, nxt_mk = clusters[c_i + 1]
                # Skip orthographic silent alif/alif-maksura after fathatan
                if has_tanwin and c_i + 1 == n_cl - 1 and nxt_ch in ("ا", "ى") and not any(v in nxt_mk for v in VOWEL_OR_SUKUN_SET):
                    same_word = False
                else:
                    next_letter = nxt_ch
                    same_word = True
            else:
                same_word = False

            if not same_word:
                if not word_blocked_after[w_i] and w_i + 1 < len(words):
                    nxt_word_clusters = word_clusters[w_i + 1]
                    if nxt_word_clusters:
                        # Skip hamzat al-wasl if followed by consonant?
                        # Actually if next word starts with ٱ (hamzat al-wasl), on joining
                        # nun/tanwin takes kasrah (iltiqa al-sakinayn), NOT standard nun-sakinah rule!
                        first_nxt = nxt_word_clusters[0][0]
                        if first_nxt != HAMZAT_WASL:
                            next_letter = first_nxt

            if next_letter is None:
                continue

            # 1. Tanwin rules (always cross-word)
            if has_tanwin:
                if next_letter in IQLAB_LETTERS:
                    counts["iqlab"] += 1
                elif next_letter in IDGHAM_LETTERS:
                    counts["idgham"] += 1
                elif next_letter in IZHAR_LETTERS:
                    counts["izhar"] += 1
                elif next_letter in IKHFA_LETTERS:
                    counts["ikhfa"] += 1
                continue

            # 2. Nun Sakinah rules
            if letter == "ن":
                has_vowel_or_shaddah = any(
                    v in marks for v in (FATHAH, DAMMAH, KASRAH, SHADDAH, DAGGER_ALIF)
                )
                if not has_vowel_or_shaddah:
                    has_explicit_sukun = SUKUN in marks
                    has_iqlab_mark = SMALL_HIGH_MEEM in marks
                    if has_iqlab_mark or next_letter in IQLAB_LETTERS:
                        counts["iqlab"] += 1
                    elif has_explicit_sukun:
                        # Explicit sukun on nun in Uthmani = Izhar Halqi OR Izhar Mutlaq (دُنْيَا, بُنْيَٰن, قِنْوَان, صِنْوَان)
                        if next_letter in IZHAR_LETTERS or (same_word and next_letter in ("ي", "و")):
                            counts["izhar"] += 1
                    else:
                        # Bare nun (no vowel, no sukun, no shaddah) = Idgham or Ikhfa
                        if next_letter in IDGHAM_LETTERS and not same_word:
                            counts["idgham"] += 1
                        elif next_letter in IKHFA_LETTERS:
                            counts["ikhfa"] += 1
                        elif next_letter in IDGHAM_LETTERS and same_word:
                            # e.g. rare internal assimilation
                            counts["idgham"] += 1

            # 3. Mim Sakinah rules
            elif letter == "م":
                has_vowel_or_shaddah = any(
                    v in marks for v in (FATHAH, DAMMAH, KASRAH, SHADDAH, DAGGER_ALIF)
                )
                if not has_vowel_or_shaddah:
                    if next_letter == "م":
                        counts["mim_idgham"] += 1
                    elif next_letter == "ب":
                        counts["mim_ikhfa"] += 1
                    elif SUKUN in marks:
                        counts["mim_izhar"] += 1

    return counts


def detect_madd_tabii_count(words: List[str], is_muqattaat: bool) -> int:
    """Count occurrences of natural 2-count elongation (Madd Tabi'i)."""
    start_idx = 1 if is_muqattaat else 0
    count = 0
    for w in words[start_idx:]:
        clusters = split_letter_clusters(w)
        n = len(clusters)
        for i, (ch, mk) in enumerate(clusters):
            # Dagger alif without maddah = natural madd
            if DAGGER_ALIF in mk and MADDAH not in mk:
                count += 1
            # Small waw / small yeh (madd silah sughra) without maddah
            if (SMALL_WAW in mk or SMALL_YEH in mk) and MADDAH not in mk:
                count += 1
            # Fathah + bare Alif / Alif Maksura (not followed by maddah or silent zero)
            if i + 1 < n:
                n_ch, n_mk = clusters[i + 1]
                n_has_vowel = any(v in n_mk for v in VOWEL_OR_SUKUN_SET)
                n_has_silent = (SMALL_HIGH_ROUNDED_ZERO in n_mk or SMALL_HIGH_RECT_ZERO in n_mk)
                n_has_maddah = MADDAH in n_mk
                if not n_has_vowel and not n_has_silent and not n_has_maddah:
                    # Also ensure the letter after isn't shaddah (which would be madd lazim)
                    if FATHAH in mk and n_ch in ("ا", "ى"):
                        count += 1
                    elif DAMMAH in mk and n_ch == "و":
                        count += 1
                    elif KASRAH in mk and n_ch in ("ي", "ى"):
                        count += 1
    return count


def clamp(val: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, val))


def sat_log(x: float, scale: float, max_val: float = 100.0) -> float:
    """Smooth concave logarithmic saturation: 0 at x=0, approaches max_val cleanly."""
    if x <= 0:
        return 0.0
    return clamp(max_val * (math.log1p(x) / math.log1p(scale)), 0.0, max_val)


def sat_pow(x: float, ref: float, power: float = 0.58, max_val: float = 100.0) -> float:
    """Smooth power-root scale: gentle near x=1, avoids premature ceiling saturation."""
    if x <= 0:
        return 0.0
    return clamp(max_val * ((x / ref) ** power), 0.0, max_val)


def sat_tail(
    x: float,
    ref: float,
    tail_ref: float,
    power: float = 0.50,
    main_max: float = 86.0,
    total_max: float = 100.0,
) -> float:
    """
    Strictly monotonic two-regime smooth saturation:
    - [0, ref]: power curve 0 -> main_max (calibrated to 97th-98th percentile passages)
    - (ref, tail_ref]: smooth log tail main_max -> total_max so Ayat al-Dayn (128 words)
      stands uniquely at 100.00 without compressing 40-80 word Tier 6 passages.
    """
    if x <= 0:
        return 0.0
    if x <= ref:
        return main_max * ((x / ref) ** power)
    tail_span = max(1.0, tail_ref - ref)
    tail_frac = min(1.0, math.log1p(x - ref) / math.log1p(tail_span))
    return clamp(main_max + (total_max - main_max) * tail_frac, 0.0, total_max)


def lift_above_floor(score: float, floor: float, headroom_scale: float = 0.12) -> float:
    """Smoothly enforce a pedagogical prerequisite floor without creating flat boundary ties."""
    if floor <= 0.0:
        return score
    return max(score, floor + headroom_scale * score)


def word_rarity(skel: str, word_freq: Optional[Counter[str]]) -> float:
    """Return 0.0 for high-frequency Quranic words (>=15x) up to 1.0 for hapax legomena."""
    if not word_freq:
        return 0.0
    c = word_freq.get(skel, 1)
    if c >= 15:
        return 0.0
    return max(0.0, 1.0 - math.log(c) / math.log(15.0))


def analyze_verse(
    surah: int,
    standard_ayah: int,
    alislam_ayah: int,
    arabic_text: str,
    is_bismillah: bool,
    is_repeated_bismillah: bool,
    surah_name: str,
    surah_arabic_name: str,
    word_freq: Optional[Counter[str]] = None,
) -> Dict[str, Any]:
    """
    Perform complete v2.0.0 5-dimension linguistic analysis, 41-rule detection,
    and pedagogical staircase complexity scoring on a single Uthmani Quranic verse.
    """
    words, raw_tokens = extract_words_and_tokens(arabic_text)
    word_count = len(words)
    letters = ARABIC_LETTER_RE.findall(arabic_text)
    letter_count = len(letters)
    diacritic_count = sum(1 for c in arabic_text if c in DIACRITIC_SET)
    word_lens = [len(ARABIC_LETTER_RE.findall(w)) for w in words]
    avg_word_length = round(letter_count / word_count, 2) if word_count > 0 else 0.0
    max_word_length = max(word_lens) if word_lens else 0

    is_muqattaat = (surah, standard_ayah) in MUQATTAAT_VERSES
    is_standalone_muqattaat = (surah, standard_ayah) in STANDALONE_MUQATTAAT
    start_w = 1 if is_muqattaat else 0

    detected: Set[str] = set()

    # ------------------------------------------------------------------
    # 1. HARAKAT & READING DIMENSION
    # ------------------------------------------------------------------
    fathah_cnt = arabic_text.count(FATHAH)
    kasrah_cnt = arabic_text.count(KASRAH)
    dammah_cnt = arabic_text.count(DAMMAH)
    sukun_cnt = arabic_text.count(SUKUN)
    shaddah_cnt = arabic_text.count(SHADDAH)
    tanwin_cnt = sum(arabic_text.count(t) for t in TANWIN_SET)
    dagger_alif_cnt = arabic_text.count(DAGGER_ALIF)
    hamzat_wasl_cnt = arabic_text.count(HAMZAT_WASL)
    maddah_cnt = arabic_text.count(MADDAH)
    hamza_seat_cnt = sum(1 for c in arabic_text if c in HAMZA_SEATS)
    tricky_hamza_cnt = sum(1 for c in arabic_text if c in TRICKY_HAMZA_SEATS)
    silent_zero_cnt = arabic_text.count(SMALL_HIGH_ROUNDED_ZERO) + arabic_text.count(SMALL_HIGH_RECT_ZERO)
    rare_mark_cnt = sum(1 for c in arabic_text if c in RARE_UTHMANI_MARKS)
    small_wy_cnt = arabic_text.count(SMALL_WAW) + arabic_text.count(SMALL_YEH)

    if fathah_cnt > 0:
        detected.add("harakah_fathah")
    if kasrah_cnt > 0:
        detected.add("harakah_kasrah")
    if dammah_cnt > 0:
        detected.add("harakah_dammah")
    if sukun_cnt > 0:
        detected.add("harakah_sukun")
    if shaddah_cnt > 0:
        detected.add("harakah_shaddah")
    if tanwin_cnt > 0:
        detected.add("harakah_tanwin")
    if dagger_alif_cnt > 0:
        detected.add("harakah_dagger_alif")
    if hamzat_wasl_cnt > 0:
        detected.add("harakah_hamzat_wasl")
    if maddah_cnt > 0:
        detected.add("harakah_maddah")

    verse_skels = [normalize_skeleton(w) for w in words[start_w:]]
    mean_rarity = (
        sum(word_rarity(sk, word_freq) for sk in verse_skels) / len(verse_skels)
        if verse_skels
        else 0.0
    )

    # Reading score (0-100): smooth log-tail above 97th-percentile (42 words / 180 letters)
    reading_words = sat_tail(word_count, ref=42.0, tail_ref=128.0, power=0.50, main_max=34.0, total_max=42.0)
    reading_letters = sat_tail(letter_count, ref=180.0, tail_ref=550.0, power=0.50, main_max=21.0, total_max=26.0)
    reading_word_shape = (
        clamp((avg_word_length - 3.0) * 2.2, 0.0, 8.0)
        + clamp((max_word_length - 4) * 1.25, 0.0, 8.0)
    )
    complex_ortho_units = (
        shaddah_cnt * 1.0
        + hamzat_wasl_cnt * 0.8
        + dagger_alif_cnt * 0.75
        + tanwin_cnt * 0.75
        + (hamza_seat_cnt - tricky_hamza_cnt) * 0.5
        + tricky_hamza_cnt * 1.8
        + silent_zero_cnt * 1.4
        + maddah_cnt * 2.1
        + small_wy_cnt * 0.6
        + rare_mark_cnt * 5.0
    )
    reading_ortho = sat_tail(complex_ortho_units, ref=52.0, tail_ref=155.0, power=0.50, main_max=10.0, total_max=12.0)
    reading_rarity = clamp(mean_rarity * 4.0, 0.0, 4.0)
    reading_score = clamp(reading_words + reading_letters + reading_word_shape + reading_ortho + reading_rarity)

    # ------------------------------------------------------------------
    # 2. TAJWEED & PHONETIC DIMENSION
    # ------------------------------------------------------------------
    lam_shams_cnt = sum(1 for w in words if RE_LAM_SHAMSIYYAH.search(w))
    lam_qamar_cnt = sum(1 for w in words if RE_LAM_QAMARIYYAH.search(w))

    # Qalqalah: explicit sukun on ق ط ب ج د (Sughra) + verse-final ق ط ب ج د (Kubra on waqf)
    qalqalah_sughra = 0
    qalqalah_kubra = 0
    for w_idx, w in enumerate(words[start_w:], start=start_w):
        clusters = split_letter_clusters(w)
        for c_idx, (ch, mk) in enumerate(clusters):
            if ch in QALQALAH_LETTERS:
                if SUKUN in mk:
                    qalqalah_sughra += 1
                elif w_idx == len(words) - 1 and c_idx == len(clusters) - 1:
                    # Stopping at end of verse makes the final qalqalah letter sakin (Qalqalah Kubra)
                    qalqalah_kubra += 1
                elif (
                    w_idx == len(words) - 1
                    and c_idx == len(clusters) - 2
                    and clusters[-1][0] in ("ا", "ى")
                    and FATHATAN in mk
                ):
                    # Fathatan on qalqalah letter stops on alif (Madd 'Iwad), NOT qalqalah
                    pass

    qalqalah_cnt = qalqalah_sughra + qalqalah_kubra

    # Ghunnah: نّ or مّ
    ghunnah_cnt = len(re.findall(r"[نم]\u0651", arabic_text))

    # Nun Sakinah, Tanwin & Mim Sakinah
    ntm = detect_nun_tanwin_mim_rules(words, raw_tokens, is_muqattaat)
    izhar_cnt = ntm["izhar"]
    idgham_cnt = ntm["idgham"] + ntm["mim_idgham"]
    iqlab_cnt = ntm["iqlab"]
    ikhfa_cnt = ntm["ikhfa"] + ntm["mim_ikhfa"]

    # Madd Tabi'i & Madd Far'i
    madd_tabii_cnt = detect_madd_tabii_count(words, is_muqattaat)
    madd_farai_cnt = maddah_cnt
    # Extra weight for Madd Lazim Kalimi (maddah immediately followed by shaddah on next letter, e.g. ٱلضَّآلِّينَ, ٱلْحَآقَّةُ)
    madd_lazim_kalimi_cnt = len(re.findall(r"\u0653[\u0621-\u064a]\u0651", arabic_text))

    if lam_shams_cnt > 0:
        detected.add("tajweed_lam_shamsiyyah")
    if lam_qamar_cnt > 0:
        detected.add("tajweed_lam_qamariyyah")
    if qalqalah_cnt > 0:
        detected.add("tajweed_qalqalah")
    if ghunnah_cnt > 0:
        detected.add("tajweed_ghunnah")
    if idgham_cnt > 0:
        detected.add("tajweed_idgham")
    if ikhfa_cnt > 0:
        detected.add("tajweed_ikhfa")
    if iqlab_cnt > 0:
        detected.add("tajweed_iqlab")
    if izhar_cnt > 0:
        detected.add("tajweed_izhar")
    if madd_tabii_cnt > 0:
        detected.add("tajweed_madd_tabii")
    if madd_farai_cnt > 0:
        detected.add("tajweed_madd_farai")
    if is_muqattaat:
        detected.add("tajweed_muqattaat")
        # Standalone Muqatta'at like طه still have 2-count Harfi Madd (طا ها)
        if madd_farai_cnt == 0:
            detected.add("tajweed_madd_tabii")

    # Tajweed weighted units (distinguishes easy fluency rules from core Tajweed rules)
    tajweed_units = (
        madd_tabii_cnt * 0.35
        + lam_qamar_cnt * 0.65
        + lam_shams_cnt * 0.90
        + ntm["mim_izhar"] * 0.70
        + qalqalah_kubra * 1.1
        + qalqalah_sughra * 1.7
        + ghunnah_cnt * 1.8
        + izhar_cnt * 1.9
        + ntm["mim_idgham"] * 2.4
        + ntm["mim_ikhfa"] * 2.7
        + idgham_cnt * 2.8
        + ikhfa_cnt * 3.0
        + iqlab_cnt * 3.6
        + madd_farai_cnt * 3.2
        + madd_lazim_kalimi_cnt * 6.0
        + rare_mark_cnt * 5.0
        + (6.5 if is_muqattaat else 0.0)
    )
    tajweed_rule_variety = sum(
        1 for r in (
            "tajweed_lam_shamsiyyah", "tajweed_lam_qamariyyah", "tajweed_qalqalah",
            "tajweed_ghunnah", "tajweed_idgham", "tajweed_ikhfa", "tajweed_iqlab",
            "tajweed_izhar", "tajweed_madd_tabii", "tajweed_madd_farai", "tajweed_muqattaat",
        )
        if r in detected
    )
    hard_tajweed_types = sum(
        1 for r in (
            "tajweed_idgham", "tajweed_ikhfa", "tajweed_iqlab",
            "tajweed_madd_farai", "tajweed_muqattaat",
        )
        if r in detected
    )
    tajweed_score = clamp(
        sat_tail(tajweed_units, ref=52.0, tail_ref=165.0, power=0.49, main_max=56.0, total_max=68.0)
        + min(16.0, tajweed_rule_variety * 1.6)
        + min(16.0, hard_tajweed_types * 3.5)
    )

    # Phonetic floor for Muqatta'at (specialized 6-count Madd Lazim Harfi letter recitation)
    if is_muqattaat:
        if maddah_cnt > 0:
            muq_floor = 58.0 + min(18.0, maddah_cnt * 4.5 + max(0, letter_count - 2) * 1.8)
            tajweed_score = max(tajweed_score, muq_floor)
        else:
            tajweed_score = max(tajweed_score, 46.0)

    # ------------------------------------------------------------------
    # 3. WAQF & PUNCTUATION DIMENSION
    # ------------------------------------------------------------------
    waqf_lazim_cnt = arabic_text.count(WAQF_LAZIM)
    waqf_mamnu_cnt = arabic_text.count(WAQF_MAMNU)
    waqf_jaiz_cnt = arabic_text.count(WAQF_JAIZ)
    waqf_wasl_awla_cnt = arabic_text.count(WAQF_WASL_AWLA)
    waqf_waqf_awla_cnt = arabic_text.count(WAQF_WAQF_AWLA)
    waqf_muanaqah_cnt = arabic_text.count(WAQF_MUANAQAH)
    waqf_sajdah_cnt = arabic_text.count(WAQF_SAJDAH)
    waqf_rub_hizb_cnt = arabic_text.count(WAQF_RUB_HIZB)
    # Saktah (standalone ۜ token)
    saktah_cnt = sum(1 for tok in raw_tokens if tok == "\u06dc")

    if waqf_lazim_cnt > 0:
        detected.add("waqf_lazim")
    if waqf_mamnu_cnt > 0:
        detected.add("waqf_mamnu")
    if waqf_jaiz_cnt > 0:
        detected.add("waqf_jaiz")
    if waqf_wasl_awla_cnt > 0:
        detected.add("waqf_wasl_awla")
    if waqf_waqf_awla_cnt > 0:
        detected.add("waqf_waqf_awla")
    if waqf_muanaqah_cnt > 0:
        detected.add("waqf_muanaqah")
    if waqf_sajdah_cnt > 0:
        detected.add("waqf_sajdah")
    if waqf_rub_hizb_cnt > 0:
        detected.add("waqf_rub_hizb")

    # Actual recitation pause/prostration signs (excluding non-pause structural ۞ marker)
    real_pause_count = (
        waqf_lazim_cnt
        + waqf_mamnu_cnt
        + waqf_jaiz_cnt
        + waqf_wasl_awla_cnt
        + waqf_waqf_awla_cnt
        + (waqf_muanaqah_cnt // 2 if waqf_muanaqah_cnt >= 2 else waqf_muanaqah_cnt)
        + waqf_sajdah_cnt
        + saktah_cnt
    )
    pause_mark_count = real_pause_count
    waqf_weighted = (
        waqf_jaiz_cnt * 2.2
        + waqf_wasl_awla_cnt * 2.4
        + waqf_waqf_awla_cnt * 2.6
        + waqf_mamnu_cnt * 3.2
        + waqf_lazim_cnt * 4.0
        + (waqf_muanaqah_cnt * 2.4)  # comes in pairs ۛ ... ۛ
        + waqf_sajdah_cnt * 3.8
        + saktah_cnt * 4.5
    )
    real_waqf_variety = sum(
        1 for r in (
            "waqf_lazim", "waqf_mamnu", "waqf_jaiz", "waqf_wasl_awla",
            "waqf_waqf_awla", "waqf_muanaqah", "waqf_sajdah",
        )
        if r in detected
    )
    if waqf_weighted > 0:
        waqf_score = clamp(
            12.0
            + sat_tail(waqf_weighted, ref=15.0, tail_ref=44.0, power=0.52, main_max=58.0, total_max=72.0)
            + min(16.0, real_waqf_variety * 4.0)
        )
    elif waqf_rub_hizb_cnt > 0:
        # Quarter-hizb marker ۞ is a structural bookmark, not a recitation pause rule
        waqf_score = 4.0
    else:
        waqf_score = 0.0

    # ------------------------------------------------------------------
    # 4. MORPHOLOGY (SARF) DIMENSION
    # ------------------------------------------------------------------
    definite_al_cnt = 0
    attached_pronoun_cnt = 0
    sound_plural_cnt = 0
    dual_cnt = 0
    imperfect_verb_cnt = 0
    derived_form_cnt = 0
    advanced_derived_cnt = 0  # Forms V-X
    broken_plural_cnt = 0
    passive_verb_cnt = 0

    unique_skeletons: Set[str] = set()

    for w in words[start_w:]:
        skel = normalize_skeleton(w)
        unique_skeletons.add(skel)
        has_tanwin_w = any(t in w for t in TANWIN_SET)
        skel_nopref = LEADING_PREFIX_RE.sub("", skel) if len(skel) >= 4 else skel

        # Definite article (excluding relative pronouns)
        if RE_DEFINITE_WORD.search(w) and skel not in RELATIVE_SKELETONS:
            definite_al_cnt += 1

        # Attached pronouns
        if PREP_WITH_PRONOUN_RE.search(w):
            attached_pronoun_cnt += 1
        elif skel not in ATTACHED_PRONOUN_EXCLUDE and len(skel) >= 3:
            if RE_ATTACHED_PRONOUN_MULTI.search(w):
                attached_pronoun_cnt += 1
            elif len(skel) >= 4 and RE_ATTACHED_PRONOUN_SING.search(w):
                attached_pronoun_cnt += 1

        # Sound plurals (excluding imperfect verbs, proper names & singulars)
        if (
            RE_SOUND_MASC_PLURAL.search(w)
            and len(skel) >= 5
            and skel not in SOUND_MASC_EXCLUDE
            and skel_nopref not in SOUND_MASC_EXCLUDE
        ):
            if not RE_IMPERFECT_VERB_PLURAL.search(w):
                sound_plural_cnt += 1
        elif RE_SOUND_FEM_PLURAL.search(w) and len(skel) >= 4 and skel not in SOUND_FEM_EXCLUDE:
            sound_plural_cnt += 1

        # Dual forms
        if RE_DUAL_ENDING.search(w) and len(skel) >= 4:
            dual_cnt += 1

        # Imperfect verb prefixes (strictly excluding nouns, tanwin words & Form IV past verbs)
        if (
            not has_tanwin_w
            and not RE_DEFINITE_WORD.search(w)
            and not RE_MASDAR_TAFEEL.search(w)
            and not w.startswith("بِ")
            and skel not in IMPERFECT_NOUN_EXCLUDE
            and skel_nopref not in IMPERFECT_NOUN_EXCLUDE
            and RE_IMPERFECT_VERB.search(w)
        ):
            imperfect_verb_cnt += 1

        # Derived verb / participle / masdar forms II-X
        if RE_FORM_X.search(w):
            derived_form_cnt += 1
            advanced_derived_cnt += 1
        elif RE_FORM_VII.search(w) or RE_FORM_V_VI.search(w):
            derived_form_cnt += 1
            advanced_derived_cnt += 1
        elif RE_FORM_VIII.search(w) and len(skel) >= 5 and skel not in RELATIVE_SKELETONS:
            derived_form_cnt += 1
            advanced_derived_cnt += 1
        elif RE_FORM_IV.search(w) and len(skel_nopref) >= 4 and not has_tanwin_w:
            derived_form_cnt += 1
        elif (
            RE_FORM_II_III.search(w)
            and len(skel_nopref) >= 3
            and not FORM_II_EXCLUDE_PREFIX.search(w)
            and not (
                RE_FORM_II_NOUN_ENDING.search(w)
                and not w.startswith("مُ")
                and not w.startswith("ٱلْمُ")
            )
        ):
            derived_form_cnt += 1

        # Broken plurals & passive voice
        if RE_BROKEN_PLURAL.search(w) and len(skel) >= 4:
            broken_plural_cnt += 1
        if (
            RE_PASSIVE_VERB.search(w)
            and not has_tanwin_w
            and not RE_DEFINITE_WORD.search(w)
            and skel not in IMPERFECT_NOUN_EXCLUDE
        ):
            passive_verb_cnt += 1

    if definite_al_cnt > 0:
        detected.add("sarf_definite_al")
    if attached_pronoun_cnt > 0:
        detected.add("sarf_attached_pronouns")
    if sound_plural_cnt > 0:
        detected.add("sarf_sound_plural")
    if imperfect_verb_cnt > 0:
        detected.add("sarf_verb_prefix_imperfect")
    if derived_form_cnt > 0:
        detected.add("sarf_derived_forms")

    sarf_units = (
        definite_al_cnt * 0.7
        + attached_pronoun_cnt * 1.9
        + sound_plural_cnt * 2.2
        + dual_cnt * 2.6
        + imperfect_verb_cnt * 2.0
        + derived_form_cnt * 2.8
        + advanced_derived_cnt * 1.8
        + broken_plural_cnt * 1.5
        + passive_verb_cnt * 2.2
    )
    sarf_variety = sum(
        1 for r in (
            "sarf_definite_al", "sarf_attached_pronouns", "sarf_sound_plural",
            "sarf_verb_prefix_imperfect", "sarf_derived_forms",
        )
        if r in detected
    )
    lexical_diversity = sat_tail(len(unique_skeletons), ref=38.0, tail_ref=105.0, power=0.49, main_max=19.0, total_max=24.0)
    morph_density = sat_tail(sarf_units, ref=45.0, tail_ref=145.0, power=0.49, main_max=48.0, total_max=58.0)
    morphology_score = clamp(morph_density + lexical_diversity + min(18.0, sarf_variety * 3.6))

    # ------------------------------------------------------------------
    # 5. SYNTAX (NAHW) DIMENSION
    # ------------------------------------------------------------------
    preposition_cnt = 0
    inna_cnt = 0
    relative_cnt = 0
    demonstrative_cnt = 0
    conditional_cnt = 0
    negation_cnt = 0
    vocative_cnt = 0
    exception_cnt = 0
    coord_subord_cnt = 0

    for w in words[start_w:]:
        skel = normalize_skeleton(w)
        skel_nopref = LEADING_PREFIX_RE.sub("", skel) if len(skel) >= 4 else skel

        if (
            skel in STANDALONE_PREPOSITIONS
            or PREP_WITH_PRONOUN_RE.search(w)
            or (
                PREFIXED_PREP_RE.search(w)
                and skel not in PREP_ROOT_EXCLUDE
                and skel_nopref not in PREP_ROOT_EXCLUDE
            )
        ):
            preposition_cnt += 1
        if INNA_RE.search(w):
            inna_cnt += 1
        if skel in RELATIVE_SKELETONS:
            relative_cnt += 1
        if skel in DEMONSTRATIVE_SKELETONS:
            demonstrative_cnt += 1
        if CONDITIONAL_INTERROG_RE.search(w) or CONDITIONAL_MAN_RE.search(w):
            conditional_cnt += 1
        if NEGATION_RE.search(w):
            negation_cnt += 1
        if VOCATIVE_RE.search(w):
            vocative_cnt += 1
        if EXCEPTION_RE.search(w):
            exception_cnt += 1
        if COORD_SUBORD_RE.search(w):
            coord_subord_cnt += 1
        # Attached coordinating conjunctions وَ / فَ on longer phrases
        elif len(skel) >= 3 and (w.startswith("وَ") or w.startswith("فَ")) and w not in ("وَيْلٌۭ", "وَيْلٌ", "فَكُّ"):
            coord_subord_cnt += 0.35

    # Contextual negative ما
    negation_cnt += len(NEGATIVE_MA_PHRASE_RE.findall(arabic_text))

    if preposition_cnt > 0:
        detected.add("nahw_prepositions")
    if inna_cnt > 0:
        detected.add("nahw_inna_sisters")
    if relative_cnt > 0:
        detected.add("nahw_relative_pronouns")
    if demonstrative_cnt > 0:
        detected.add("nahw_demonstratives")
    if conditional_cnt > 0:
        detected.add("nahw_conditional")
    if negation_cnt > 0:
        detected.add("nahw_negation")
    if vocative_cnt > 0:
        detected.add("nahw_vocative")
    if exception_cnt > 0:
        detected.add("nahw_exception")

    nahw_units = (
        preposition_cnt * 1.4
        + inna_cnt * 2.4
        + relative_cnt * 3.0
        + demonstrative_cnt * 2.1
        + conditional_cnt * 3.2
        + negation_cnt * 2.2
        + vocative_cnt * 2.4
        + exception_cnt * 3.5
        + coord_subord_cnt * 1.15
    )
    nahw_variety = sum(
        1 for r in (
            "nahw_prepositions", "nahw_inna_sisters", "nahw_relative_pronouns",
            "nahw_demonstratives", "nahw_conditional", "nahw_negation",
            "nahw_vocative", "nahw_exception",
        )
        if r in detected
    )
    # Clause span proxy: multi-word syntactic span + structural depth
    clause_span = sat_tail(max(0, word_count - 1), ref=41.0, tail_ref=128.0, power=0.49, main_max=21.0, total_max=26.0)
    syntax_score = clamp(
        sat_tail(nahw_units, ref=39.0, tail_ref=125.0, power=0.49, main_max=41.0, total_max=50.0)
        + min(24.0, nahw_variety * 3.6)
        + clause_span
    )

    # ------------------------------------------------------------------
    # COMPOSITE COMPLEXITY SCORE (0 - 100) + PEDAGOGICAL STAIRCASE
    # ------------------------------------------------------------------
    raw_composite = (
        SCORING_WEIGHTS["reading"] * reading_score
        + SCORING_WEIGHTS["tajweed"] * tajweed_score
        + SCORING_WEIGHTS["waqf"] * waqf_score
        + SCORING_WEIGHTS["morphology"] * morphology_score
        + SCORING_WEIGHTS["syntax"] * syntax_score
    )

    # Anchored cleanly so Ayat al-Dayn (2:283) stands uniquely at 100.00
    # while Ayat al-Kursi / Ayat an-Nur sit solidly in Tier 6 (~83-85)
    complexity_score = clamp(raw_composite * 1.036, 0.0, 100.0)

    # Pedagogical Prerequisite Floors:
    # Prevents short verses containing advanced Tajweed, Waqf, derived morphology,
    # or complex syntax from leaking into child-level Tier 1 / early Tier 2.
    hard_taj_count = idgham_cnt + ikhfa_cnt + iqlab_cnt + madd_farai_cnt + rare_mark_cnt
    floor = 0.0

    # 1. Madd Lazim Kalimi (ٱلْحَآقَّةُ, ٱلضَّآلِّينَ) -> Core Tajweed (Tier 3)
    if madd_lazim_kalimi_cnt > 0:
        floor = max(floor, 34.0 + min(4.0, madd_lazim_kalimi_cnt * 1.5))

    # 2. Rare Uthmani recitation marks (Saktah مَنْ ۜ رَاقٍۢ, Imalah, Ishmam, Tas-hil) -> Tier 3
    if rare_mark_cnt > 0:
        floor = max(floor, 35.0)

    # 3. Standalone Huruf Muqatta'at (non-literal letter-name Tajweed) -> Tier 3
    if is_standalone_muqattaat:
        if maddah_cnt >= 2:
            floor = max(floor, 36.0 + min(6.5, maddah_cnt * 1.6 + max(0, letter_count - 3) * 1.0))
        elif maddah_cnt == 1:
            floor = max(floor, 34.0)
        else:
            floor = max(floor, 32.0)
        reading_score = max(reading_score, 18.0 + min(12.0, letter_count * 2.2))

    # 4. Nun/Tanwin/Mim & Extended Madd rules: strictly excluded from Tier 1
    if iqlab_cnt > 0:
        floor = max(floor, 27.0 if hard_taj_count == 1 else 32.5)
    if madd_farai_cnt > 0:
        floor = max(floor, 25.0 if (madd_farai_cnt == 1 and hard_taj_count == 1) else 32.5)
    if ikhfa_cnt > 0:
        floor = max(floor, 21.5 if hard_taj_count == 1 else 32.0)
    if idgham_cnt > 0:
        floor = max(floor, 20.0 if hard_taj_count == 1 else 32.0)
    if hard_tajweed_types >= 2:
        floor = max(floor, 32.0 + min(4.0, (hard_tajweed_types - 2) * 1.5))

    # 5. Real Quranic Waqf pause marks (ۖ ۗ ۘ ۙ ۚ ۛ ۩): strictly excluded from Tiers 1-2
    if real_pause_count >= 1:
        floor = max(floor, 38.0 if word_count <= 8 else 47.0)
    if real_pause_count >= 2:
        floor = max(floor, 48.0)

    # 6. Derived morphology, agglutinated words, and complex syntax: strictly excluded from Tier 1
    if advanced_derived_cnt > 0 or max_word_length >= 8:
        floor = max(floor, 19.5)
    elif derived_form_cnt > 0 or passive_verb_cnt > 0 or dual_cnt > 0:
        floor = max(floor, 18.0)
    if exception_cnt > 0 or relative_cnt > 0 or conditional_cnt > 0:
        floor = max(floor, 19.0)
    elif inna_cnt > 0:
        floor = max(floor, 18.0)
    if word_count >= 6 or letter_count >= 24:
        floor = max(floor, 18.0)

    # 7. Clean Tier 1 child-level micro-progression (strictly for verses with floor == 0.0):
    #    Starts with purest 2-word harakat verses (zero shaddah/wasl/tajweed),
    #    gradually introducing basic definite al-, single shaddah, and short foundational Surahs.
    if floor == 0.0:
        t1_score = (
            1.2
            + (word_count - 1) * 1.05
            + max(0, letter_count - 5) * 0.20
            + max(0.0, avg_word_length - 3.2) * 0.65
            + max(0, max_word_length - 4) * 0.45
            + sukun_cnt * 0.38
            + tanwin_cnt * 0.65
            + dagger_alif_cnt * 0.42
            + tricky_hamza_cnt * 1.65
            + (hamza_seat_cnt - tricky_hamza_cnt) * 0.28
            + silent_zero_cnt * 1.4
            + (2.0 + min(1.3, (hamzat_wasl_cnt - 1) * 0.30) if hamzat_wasl_cnt > 0 else 0.0)
            + (2.2 + min(1.4, (shaddah_cnt - 1) * 0.35) if shaddah_cnt > 0 else 0.0)
            + min(1.0, lam_shams_cnt * 0.35)
            + qalqalah_kubra * 0.80
            + qalqalah_sughra * 1.50
            + ghunnah_cnt * 1.60
            + izhar_cnt * 1.40
            + attached_pronoun_cnt * 1.10
            + sound_plural_cnt * 1.15
            + imperfect_verb_cnt * 1.10
            + preposition_cnt * 0.65
            + negation_cnt * 1.00
            + demonstrative_cnt * 1.45
            + vocative_cnt * 1.25
            + mean_rarity * 1.50
        )
        if t1_score < 18.0:
            complexity_score = t1_score
        else:
            complexity_score = max(18.0 + 0.15 * (t1_score - 18.0), min(complexity_score, t1_score))
    else:
        complexity_score = lift_above_floor(complexity_score, floor, headroom_scale=0.12)

    complexity_score = round(clamp(complexity_score, 0.0, 100.0), 2)

    # Order detectedRuleIds canonically
    detected_ordered = [r for r in CANONICAL_RULE_ORDER if r in detected]

    # Assign tier (1..6) using exact ARCHITECTURE.md Section 2 thresholds
    if complexity_score < 18.0:
        tier = 1
    elif complexity_score < 32.0:
        tier = 2
    elif complexity_score < 48.0:
        tier = 3
    elif complexity_score < 64.0:
        tier = 4
    elif complexity_score < 80.0:
        tier = 5
    else:
        tier = 6

    alislam_key = f"{surah}:{alislam_ayah}"
    standard_key = f"{surah}:{standard_ayah}"

    return {
        "rank": 0,          # populated after sorting
        "uniqueRank": None, # populated after sorting (1..6236 for unique, None for repeated Bismillah)
        "surah": surah,
        "surahName": surah_name,
        "surahArabicName": surah_arabic_name,
        "alislamAyah": alislam_ayah,
        "standardAyah": standard_ayah,
        "alislamKey": alislam_key,
        "standardKey": standard_key,
        "alislamUrl": f"https://www.alislam.org/quran/app/{surah}:{alislam_ayah}",
        "audioUrl": f"https://everyayah.com/data/Alafasy_128kbps/{surah:03d}{standard_ayah:03d}.mp3",
        "arabicText": arabic_text,
        "isBismillah": is_bismillah,
        "isRepeatedBismillah": is_repeated_bismillah,
        "tier": tier,
        "complexityScore": complexity_score,
        "dimensions": {
            "reading": round(reading_score, 2),
            "tajweed": round(tajweed_score, 2),
            "waqf": round(waqf_score, 2),
            "morphology": round(morphology_score, 2),
            "syntax": round(syntax_score, 2),
        },
        "metrics": {
            "wordCount": word_count,
            "letterCount": letter_count,
            "diacriticCount": diacritic_count,
            "avgWordLength": avg_word_length,
            "pauseMarkCount": pause_mark_count,
            "ruleCount": len(detected_ordered),
        },
        "detectedRuleIds": detected_ordered,
    }


# ---------------------------------------------------------------------------
# Alafasy Word-Level Audio Sync Segments & English Translations
# ---------------------------------------------------------------------------

BISMILLAH_DURATION_MS = 6090
BISMILLAH_SEGMENTS: List[List[int]] = [
    [1, 0, 580],
    [2, 580, 1409],
    [3, 1409, 2502],
    [4, 2502, 5840],
]
BISMILLAH_TRANSLATION_EN = "In the name of Allāh, the Entirely Merciful, the Especially Merciful."
BISMILLAH_WORD_TRANSLATIONS = ["In (the) name", "(of) Allah", "the Most Gracious", "the Most Merciful"]
BISMILLAH_WORD_TRANSLITERATIONS = ["bis'mi", "l-lahi", "l-raḥmāni", "l-raḥīmi"]
SEGMENT_PAUSE_SIGN_RE = re.compile(r"^[\u06D6-\u06ED\u06DE\u06E9]+$")
SEGMENT_DIACRITICS_RE = re.compile(r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]")
VERSE_NUM_GLOSS_RE = re.compile(r"^\(\d+\)$")


def align_word_translations(
    surah: int,
    standard_ayah: int,
    arabic_text: str,
    raw_tr: Optional[Dict[str, Any]],
) -> Tuple[str, List[str], List[str]]:
    """Return (translationEn, wordTranslations, wordTransliterations) aligned 1-to-1 with spoken words."""
    if standard_ayah == 0:
        return (
            BISMILLAH_TRANSLATION_EN,
            list(BISMILLAH_WORD_TRANSLATIONS),
            list(BISMILLAH_WORD_TRANSLITERATIONS),
        )

    spoken = [t for t in arabic_text.split() if not SEGMENT_PAUSE_SIGN_RE.match(t)]
    spoken_count = len(spoken)
    if not raw_tr:
        return "", [], []

    en_full = str(raw_tr.get("en") or "").strip()
    w_en = [str(x or "").strip() for x in (raw_tr.get("w") or [])]
    w_tr = [str(x or "").strip() for x in (raw_tr.get("tr") or [])]

    # Fix QDC edge case 2:181 where a trailing verse marker "(181)" was tagged as a word
    while len(w_en) > spoken_count and VERSE_NUM_GLOSS_RE.match(w_en[-1]):
        w_en.pop()
        if len(w_tr) > len(w_en):
            w_tr.pop()

    # Fix QDC edge case 37:130 where "إِلْ يَاسِينَ" is 2 Uthmani tokens mapped to 1 QDC word
    if surah == 37 and standard_ayah == 130 and spoken_count == 4 and len(w_en) == 3:
        w_en = [w_en[0], w_en[1], "Il- (Elijah)", "Yasin (Elijah)"]
        w_tr = [w_tr[0], w_tr[1], "il", "yāsīna"]

    # Pad or trim defensively if any unexpected discrepancy ever occurs
    if len(w_en) < spoken_count:
        w_en.extend([""] * (spoken_count - len(w_en)))
    elif len(w_en) > spoken_count:
        w_en = w_en[:spoken_count]

    if len(w_tr) < spoken_count:
        w_tr.extend([""] * (spoken_count - len(w_tr)))
    elif len(w_tr) > spoken_count:
        w_tr = w_tr[:spoken_count]

    return en_full, w_en, w_tr


def build_verse_segments(
    arabic_text: str,
    standard_ayah: int,
    raw_entry: Optional[Dict[str, Any]],
) -> Tuple[Optional[int], List[List[int]]]:
    """Return (durationMs, cleaned [spokenWordIdx1Based, startMs, endMs] segments)."""
    if standard_ayah == 0:
        return BISMILLAH_DURATION_MS, [list(seg) for seg in BISMILLAH_SEGMENTS]

    if not raw_entry:
        return None, []

    dur_ms = int(raw_entry.get("durationMs") or 0)
    raw_segs = raw_entry.get("segments") or []
    spoken = [t for t in arabic_text.split() if not SEGMENT_PAUSE_SIGN_RE.match(t)]
    spoken_count = len(spoken)

    if not raw_segs or spoken_count == 0:
        return (dur_ms if dur_ms > 0 else None), []

    cleaned: List[List[int]] = []
    for seg in raw_segs:
        if len(seg) < 3:
            continue
        w = max(1, min(spoken_count, int(seg[0])))
        s_ms = max(0, int(seg[1]))
        e_ms = max(s_ms, int(seg[2]))
        if dur_ms > 0:
            s_ms = min(dur_ms, s_ms)
            e_ms = max(s_ms, min(dur_ms, e_ms))
        cleaned.append([w, s_ms, e_ms])

    if not cleaned:
        return (dur_ms if dur_ms > 0 else None), []

    max_w = max(s[0] for s in cleaned)
    # Fix rare QDC dataset edge case (e.g., 5:1) where final word index wrapped
    if max_w == spoken_count - 1 and cleaned[-1][0] < max_w:
        if len(cleaned) >= 2 and cleaned[-2][0] == max_w:
            cleaned[-1][0] = spoken_count
            max_w = spoken_count

    # Interpolate any remaining tail words if QDC segments stopped early
    if max_w < spoken_count and dur_ms > 0:
        last_end = cleaned[-1][2]
        remaining_words = spoken[max_w:]
        tail_end = max(last_end + 100, int(round(dur_ms * 0.97)))
        if tail_end > last_end and remaining_words:
            weights = [max(1.4, float(len(SEGMENT_DIACRITICS_RE.sub("", w)))) for w in remaining_words]
            total_w = sum(weights)
            cursor = float(last_end)
            span = float(tail_end - last_end)
            for offset, wt in enumerate(weights, start=1):
                w_start = int(round(cursor))
                cursor += (wt / total_w) * span
                w_end = int(round(cursor))
                cleaned.append([max_w + offset, w_start, max(w_start, w_end)])

    return (dur_ms if dur_ms > 0 else None), cleaned


# ---------------------------------------------------------------------------
# Main Pipeline
# ---------------------------------------------------------------------------

def build_and_export() -> None:
    source_path = ROOT_DIR / "data" / "source" / "quran-uthmani.json"
    with open(source_path, "r", encoding="utf-8") as f:
        source_data = json.load(f)

    segments_path = ROOT_DIR / "data" / "source" / "alafasy-segments.json"
    segments_chapters: Dict[str, Dict[str, Any]] = {}
    if segments_path.exists():
        with open(segments_path, "r", encoding="utf-8") as f:
            segments_chapters = json.load(f).get("chapters", {})

    translations_path = ROOT_DIR / "data" / "source" / "quran-translations-en.json"
    translations_chapters: Dict[str, Dict[str, Any]] = {}
    if translations_path.exists():
        with open(translations_path, "r", encoding="utf-8") as f:
            translations_chapters = json.load(f).get("chapters", {})

    bismillah_text: str = source_data["bismillah"]
    surahs_text: Dict[str, List[str]] = source_data["surahs"]

    # Compute normalized Quran-wide word frequency (for lexical familiarity / rarity signal)
    word_freq: Counter[str] = Counter()
    for ayahs in surahs_text.values():
        for raw_txt in ayahs:
            w_list, _ = extract_words_and_tokens(raw_txt)
            for w in w_list:
                word_freq[normalize_skeleton(w)] += 1

    surah_meta_map = {
        num: {
            "number": num,
            "name": name,
            "arabicName": ar_name,
            "englishTitle": en_title,
            "revelationType": rev_type,
            "standardCount": std_cnt,
        }
        for (num, name, ar_name, en_title, rev_type, std_cnt) in SURAHS
    }

    verses: List[Dict[str, Any]] = []

    for surah_num in range(1, 115):
        meta = surah_meta_map[surah_num]
        raw_verses = surahs_text[str(surah_num)]
        assert len(raw_verses) == meta["standardCount"], (
            f"Surah {surah_num} count mismatch: {len(raw_verses)} vs {meta['standardCount']}"
        )

        if surah_num == 1:
            # Al-Fatihah: 7 verses; Verse 1 is canonical Bismillah
            for idx, text in enumerate(raw_verses, start=1):
                verses.append(
                    analyze_verse(
                        surah=1,
                        standard_ayah=idx,
                        alislam_ayah=idx,
                        arabic_text=text,
                        is_bismillah=(idx == 1),
                        is_repeated_bismillah=False,
                        surah_name=meta["name"],
                        surah_arabic_name=meta["arabicName"],
                        word_freq=word_freq,
                    )
                )
        elif surah_num == 9:
            # At-Tawbah: 129 verses; NO Bismillah prefix
            for idx, text in enumerate(raw_verses, start=1):
                verses.append(
                    analyze_verse(
                        surah=9,
                        standard_ayah=idx,
                        alislam_ayah=idx,
                        arabic_text=text,
                        is_bismillah=False,
                        is_repeated_bismillah=False,
                        surah_name=meta["name"],
                        surah_arabic_name=meta["arabicName"],
                        word_freq=word_freq,
                    )
                )
        else:
            # Surahs 2-8 and 10-114: Bismillah is Alislam Ayah 1 (standardAyah=0),
            # shifting all subsequent verses by +1
            verses.append(
                analyze_verse(
                    surah=surah_num,
                    standard_ayah=0,
                    alislam_ayah=1,
                    arabic_text=bismillah_text,
                    is_bismillah=True,
                    is_repeated_bismillah=True,
                    surah_name=meta["name"],
                    surah_arabic_name=meta["arabicName"],
                    word_freq=word_freq,
                )
            )
            for idx, text in enumerate(raw_verses, start=1):
                verses.append(
                    analyze_verse(
                        surah=surah_num,
                        standard_ayah=idx,
                        alislam_ayah=idx + 1,
                        arabic_text=text,
                        is_bismillah=False,
                        is_repeated_bismillah=False,
                        surah_name=meta["name"],
                        surah_arabic_name=meta["arabicName"],
                        word_freq=word_freq,
                    )
                )

    # Attach word-level Alafasy audio sync segments & English translations to every verse
    verses_with_segments = 0
    verses_with_translations = 0
    for v in verses:
        s_num = v["surah"]
        std_ayah = v["standardAyah"]
        raw_entry = (
            None
            if std_ayah == 0
            else segments_chapters.get(str(s_num), {}).get(f"{s_num}:{std_ayah}")
        )
        dur_ms, segs = build_verse_segments(v["arabicText"], std_ayah, raw_entry)
        if dur_ms is not None:
            v["audioDurationMs"] = dur_ms
        if segs:
            v["segments"] = segs
            verses_with_segments += 1

        raw_tr = (
            None
            if std_ayah == 0
            else translations_chapters.get(str(s_num), {}).get(f"{s_num}:{std_ayah}")
        )
        en_full, w_en, w_tr = align_word_translations(s_num, std_ayah, v["arabicText"], raw_tr)
        if en_full:
            v["translationEn"] = en_full
            verses_with_translations += 1
        if w_en:
            v["wordTranslations"] = w_en
        if w_tr:
            v["wordTransliterations"] = w_tr

    # Verify exact Alislam.org verse count invariant
    total_verses = len(verses)
    repeated_bismillahs = sum(1 for v in verses if v["isRepeatedBismillah"])
    unique_verses = total_verses - repeated_bismillahs
    assert total_verses == 6348, f"Expected 6348 total verses, got {total_verses}"
    assert repeated_bismillahs == 112, f"Expected 112 repeated Bismillahs, got {repeated_bismillahs}"
    assert unique_verses == 6236, f"Expected 6236 unique verses, got {unique_verses}"
    print(f"Attached Alafasy word timing segments to {verses_with_segments}/{total_verses} verses.")
    print(f"Attached English verse + word-by-word translations to {verses_with_translations}/{total_verses} verses.")

    # Deterministic sort from easiest to hardest
    # Tie-breaker puts canonical 1:1 Bismillah before the 112 repeated Bismillahs
    verses.sort(
        key=lambda v: (
            v["complexityScore"],
            v["metrics"]["wordCount"],
            v["metrics"]["letterCount"],
            v["metrics"]["ruleCount"],
            1 if v["isRepeatedBismillah"] else 0,
            v["surah"],
            v["alislamAyah"],
        )
    )

    # Assign monotonic rank (1..6348) and uniqueRank (1..6236 or None)
    unique_counter = 0
    for idx, v in enumerate(verses, start=1):
        v["rank"] = idx
        if not v["isRepeatedBismillah"]:
            unique_counter += 1
            v["uniqueRank"] = unique_counter
        else:
            v["uniqueRank"] = None

    assert unique_counter == 6236

    # Group verses by tier
    tiers_verses: Dict[int, List[Dict[str, Any]]] = {t["tier"]: [] for t in TIERS_CONFIG}
    for v in verses:
        tiers_verses[v["tier"]].append(v)

    # Rule counts across all 6,348 verses
    rule_counter: Counter[str] = Counter()
    for v in verses:
        rule_counter.update(v["detectedRuleIds"])
    top_rule_counts = {
        rule_id: count
        for rule_id, count in sorted(rule_counter.items(), key=lambda x: (-x[1], x[0]))
    }

    # Per-Surah summaries (114 Surahs)
    surah_grouped_all: Dict[int, List[Dict[str, Any]]] = {n: [] for n in range(1, 115)}
    surah_grouped_unique: Dict[int, List[Dict[str, Any]]] = {n: [] for n in range(1, 115)}
    for v in verses:
        surah_grouped_all[v["surah"]].append(v)
        if not v["isRepeatedBismillah"]:
            surah_grouped_unique[v["surah"]].append(v)

    surah_summaries = []
    for surah_num in range(1, 115):
        meta = surah_meta_map[surah_num]
        all_sv = surah_grouped_all[surah_num]
        uniq_sv = surah_grouped_unique[surah_num]
        scores = [v["complexityScore"] for v in uniq_sv]
        easiest_rank = min(v["rank"] for v in uniq_sv)
        surah_summaries.append({
            "number": surah_num,
            "name": meta["name"],
            "arabicName": meta["arabicName"],
            "englishTitle": meta["englishTitle"],
            "revelationType": meta["revelationType"],
            "verseCount": len(all_sv),  # Alislam.org verse count
            "avgComplexity": round(sum(scores) / len(scores), 2),
            "minComplexity": round(min(scores), 2),
            "maxComplexity": round(max(scores), 2),
            "easiestRank": easiest_rank,
        })

    # Tier index metadata
    tiers_index = []
    for t_cfg in TIERS_CONFIG:
        t_num = t_cfg["tier"]
        tv = tiers_verses[t_num]
        uniq_tv = [v for v in tv if not v["isRepeatedBismillah"]]
        tiers_index.append({
            "tier": t_num,
            "slug": t_cfg["slug"],
            "title": t_cfg["title"],
            "arabicTitle": t_cfg["arabicTitle"],
            "description": t_cfg["description"],
            "colorToken": t_cfg["colorToken"],
            "minScore": t_cfg["minScore"],
            "maxScore": t_cfg["maxScore"],
            "verseCount": len(tv),
            "uniqueVerseCount": len(uniq_tv),
            "rankStart": tv[0]["rank"] if tv else 0,
            "rankEnd": tv[-1]["rank"] if tv else 0,
            "dataPath": f"/data/tiers/tier-{t_num}.json",
            "sampleVerses": uniq_tv[:5],
        })

    # Write output files
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    # 1. data/sorted-verses-full.json
    full_out_path = ROOT_DIR / "data" / "sorted-verses-full.json"
    full_out_path.parent.mkdir(parents=True, exist_ok=True)
    full_payload = {
        "version": VERSION,
        "generatedAt": generated_at,
        "source": SOURCE_LABEL,
        "totalVerses": total_verses,
        "uniqueCurriculumVerses": unique_verses,
        "repeatedBismillahCount": repeated_bismillahs,
        "scoringWeights": SCORING_WEIGHTS,
        "tiers": [
            {k: v for k, v in ti.items() if k != "sampleVerses"}
            for ti in tiers_index
        ],
        "verses": verses,
    }
    with open(full_out_path, "w", encoding="utf-8") as f:
        json.dump(full_payload, f, ensure_ascii=False, indent=2)

    # 2. public/data/curriculum-index.json
    index_out_path = ROOT_DIR / "public" / "data" / "curriculum-index.json"
    index_out_path.parent.mkdir(parents=True, exist_ok=True)
    index_payload = {
        "version": VERSION,
        "source": SOURCE_LABEL,
        "totalVerses": total_verses,
        "uniqueCurriculumVerses": unique_verses,
        "repeatedBismillahCount": repeated_bismillahs,
        "tiers": tiers_index,
        "surahs": surah_summaries,
        "topRuleCounts": top_rule_counts,
    }
    with open(index_out_path, "w", encoding="utf-8") as f:
        json.dump(index_payload, f, ensure_ascii=False, indent=2)

    # 3. public/data/tiers/tier-1.json .. tier-6.json
    tiers_dir = ROOT_DIR / "public" / "data" / "tiers"
    tiers_dir.mkdir(parents=True, exist_ok=True)
    for t_cfg in TIERS_CONFIG:
        t_num = t_cfg["tier"]
        tier_payload = {
            "tier": t_num,
            "slug": t_cfg["slug"],
            "title": t_cfg["title"],
            "verses": tiers_verses[t_num],
        }
        tier_path = tiers_dir / f"tier-{t_num}.json"
        with open(tier_path, "w", encoding="utf-8") as f:
            json.dump(tier_payload, f, ensure_ascii=False, separators=(",", ":"))

    # Print diagnostic summary
    print("=" * 72)
    print("QuranGrammar Complexity Pipeline — Completed Successfully")
    print("=" * 72)
    print(f"Total verses (Alislam.org): {total_verses}")
    print(f"Unique curriculum verses:   {unique_verses}")
    print(f"Repeated Bismillahs:        {repeated_bismillahs}")
    print("\nTier Distribution:")
    for ti in tiers_index:
        tv_uniq = [v for v in tiers_verses[ti["tier"]] if not v["isRepeatedBismillah"]]
        avg_wc = sum(v["metrics"]["wordCount"] for v in tv_uniq) / len(tv_uniq) if tv_uniq else 0.0
        print(
            f"  Tier {ti['tier']} ({ti['slug']:11s}) [{ti['minScore']:2d}-{ti['maxScore']:3d}]: "
            f"{ti['verseCount']:4d} total ({ti['uniqueVerseCount']:4d} unique) | "
            f"ranks {ti['rankStart']:4d}..{ti['rankEnd']:4d} | avg words={avg_wc:5.1f}"
        )

    uniq_sorted = [v for v in verses if not v["isRepeatedBismillah"]]
    print("\nTop 25 Easiest Unique Verses:")
    for v in uniq_sorted[:25]:
        print(
            f"  #{v['uniqueRank']:4d} (r={v['rank']:4d}) [{v['complexityScore']:5.2f} T{v['tier']}] "
            f"{v['alislamKey']:7s} (std {v['standardKey']:7s}) w={v['metrics']['wordCount']:2d} | "
            f"{v['arabicText']} | rules={v['metrics']['ruleCount']}"
        )

    print("\nTop 15 Hardest Unique Verses:")
    for v in reversed(uniq_sorted[-15:]):
        snippet = v["arabicText"][:65] + ("..." if len(v["arabicText"]) > 65 else "")
        print(
            f"  #{v['uniqueRank']:4d} (r={v['rank']:4d}) [{v['complexityScore']:5.2f} T{v['tier']}] "
            f"{v['alislamKey']:7s} (std {v['standardKey']:7s}) w={v['metrics']['wordCount']:3d} | "
            f"{snippet} | rules={v['metrics']['ruleCount']}"
        )

    print("\nMuqatta'at Placement Sample:")
    muq_v = [v for v in uniq_sorted if "tajweed_muqattaat" in v["detectedRuleIds"]]
    for v in muq_v[:10]:
        print(
            f"  #{v['uniqueRank']:4d} [{v['complexityScore']:5.2f} T{v['tier']}] "
            f"{v['alislamKey']:6s} {v['arabicText'][:40]}"
        )


if __name__ == "__main__":
    build_and_export()
