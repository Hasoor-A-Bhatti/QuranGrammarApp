#!/usr/bin/env python3
"""
Qawa'id — Textbook-Driven Retailored Curriculum Builder (v3.0.0)
================================================================
Uses the extracted grammar curriculum from:
  1. Alan Jones — Arabic Through the Qur'an (Islamic Texts Society, 2005)
  2. J. A. Haywood & H. M. Nahmad — A New Arabic Grammar of the Written Language (1965)

Rebuilds all 6 tiers (36 structured textbook lessons, 6 per tier) so that:
  - NO lesson contains super-long passages (strict max 20 words across entire curriculum;
    T1: 2–5w, T2: 2–8w, T3: 3–11w, T4: 4–14w, T5: 4–17w, T6: 5–20w).
  - EVERY verse in T1–T6 is a complete, standalone, meaningful Arabic/English statement
    (no hanging fragments like "We sent upon them", "Aaron, my brother", "And [by] Mount Sinai",
    dangling commas/prepositions, or half-quotes).
  - T1 contains the shortest, simplest complete verses with the lowest grammatical complexity.
  - Each tier progresses systematically through Alan Jones (Lessons 1–40) & Haywood/Nahmad
    (Chapters 1–52), with concise textbook lesson objectives, Arabic patterns, and key takeaways.
"""

from __future__ import annotations

import json
import re
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

ROOT = Path(__file__).resolve().parent.parent
FULL_VERSES_PATH = ROOT / "data" / "sorted-verses-full.json"
KNOWLEDGE_PATH = ROOT / "research" / "knowledge" / "tier-curriculum-knowledge.json"
RULES_CATALOG_PATH = ROOT / "public" / "data" / "arabic-rules.json"
OUT_INDEX_PATH = ROOT / "public" / "data" / "curriculum-index.json"
OUT_TIERS_DIR = ROOT / "public" / "data" / "tiers"

VERSION = "3.0.0"

# ---------------------------------------------------------------------------
# Arabic Normalization & Linguistic Helpers
# ---------------------------------------------------------------------------

DIAC_RE = re.compile(r"[\u064b-\u065f\u0670\u06d6-\u06ed]")
PUNCT_AR_RE = re.compile(r"[\u06d6-\u06ed\u06de\u06e9]")

def strip_diac(text: str) -> str:
    s = (
        text.replace("\u0671", "ا")
        .replace("أ", "ا")
        .replace("إ", "ا")
        .replace("آ", "ا")
        .replace("ى", "ي")
    )
    return DIAC_RE.sub("", s)

def raw_tokens(text: str) -> List[str]:
    return [t for t in text.split() if not PUNCT_AR_RE.fullmatch(t)]

# ---------------------------------------------------------------------------
# Strict Standalone Completeness Filter (Zero Fragments, Zero Super-Long Verses)
# ---------------------------------------------------------------------------

FRAGMENT_STARTS = re.compile(
    r"^(Is|Are|Was|Were|Be|Being|Been|Like|As|Without|Except|Unless|Until|Till|Or|Nor|Neither|Either|"
    r"That|Which|Who|Whom|Whose|Wherein|Therein|Thereof|Whereby|While|Whilst|Because|Since|Although|Though|"
    r"Rather|Nay|Instead|About\s+what\s+they\s+used|Besides|Apart|"
    r"For\s+a|For\s+the|For\s+them|For\s+him|For\s+you|For\s+us|For\s+those|For\s+whom|"
    r"In\s+it|In\s+them|In\s+the|In\s+a|In\s+which|In\s+this|In\s+that|"
    r"From\s|Upon\s|Unto\s|To\s|With\s|By\s+the|By\s+\[|By\s+a|"
    r"Above\s|Beneath\s|Between\s|Before\s|After\s|Against\s|Over\s|Under\s|Into\s|Out\s+of|Of\s|"
    r"Working|Laughing|Altering|Burning|Entering|Abiding|Reclining|Returning|Fearing|Knowing|Hearing|"
    r"Seeing|Giving|Taking|Making|Going|Coming|Saying|Having|Doing|Seeking|Calling|Standing|Sitting|"
    r"Running|Walking|Weeping|Smiling|Humbled|Covered|Inscribed|Raised|Spread|Poured|Filled|Broken|"
    r"Other\s+than|Covering|Bearing|Carrying|Drinking|Eating|Following|Leaving|Looking|Waiting|Turning|Crying|"
    r"And\s+\[|\[)\b",
    re.I,
)

LEADING_CONJ = re.compile(r"^(And|So|Then|But|Yet|Thus|Furthermore|Moreover)\b", re.I)

# Missing core clause elements supplied in brackets by translator
BRACKET_CORE_MISSING = re.compile(
    r"\[(It is|They are|They will|Those of|for them|is|are|was|were|will be|shall be|by|"
    r"his people|again|saying|to be|there is|there are|it will|he is|she is|they were|"
    r"and|who are|who is|which is|which are|their destination)\b",
    re.I,
)

# Dangling transitive verb with only a prepositional pronoun ("We sent upon them.", "He said to them.")
DANGLING_TRANSITIVE = re.compile(
    r"\b(sent|send|said|say|spoke|speak|gave|give|brought|bring|made|make|revealed|reveal|"
    r"cast|put|set|showed|show|told|tell|called|call|commanded|ordered|wrote)\s+"
    r"(upon|onto|unto|to|at|over|in|for|with|about|from)\s+(him|her|them|it|you|us|me)[.!?\"'\u201d]*$",
    re.I,
)

# Real finite verb / complete clause indicator in English translation (outside brackets)
HAS_FINITE_CLAUSE = re.compile(
    r"\b(is|are|was|were|am|will|shall|would|should|can|could|may|might|must|do|does|did|have|has|had|"
    r"say|says|said|tell|know|knows|knew|see|sees|saw|hear|hears|heard|create|created|creates|make|made|makes|"
    r"give|gave|gives|send|sent|sends|come|came|comes|go|went|goes|worship|guide|fear|fears|feared|"
    r"believe|believed|believes|disbelieve|disbelieved|forgive|forgives|forgave|praise|glory|exalted|blessed|"
    r"curse|cursed|eat|drink|pray|read|recite|remember|follow|obey|ask|seek|turn|return|enter|dwell|abide|"
    r"judge|judges|reward|punish|destroy|destroyed|saved|save|help|helped|protect|love|loves|hate|hates|"
    r"taught|teaches|learn|write|wrote|spoke|speak|called|call|answered|answer|covers|cover|covered|"
    r"approached|approaches|diverts|granted|grants|belongs|belong|succeeds|prospered|failed|lost|won|"
    r"awaits|await|witness|bear|bears|begets|born|equals|equal|reaches|reached|strikes|struck|splits|split|"
    r"darkens|shines|rises|sets|flows|grows|dies|die|live|lives|lived|resurrect|gather|gathers|gathered|"
    r"show|shows|showed|hide|hides|conceal|reveal|revealed|look|behold|wait|stop|leave|keep|prostrate|"
    r"prostrates|descend|descends|ascend|ascends|inherit|inherits|spend|spends|pay|pays|fight|strive|"
    r"repent|repents|thank|thanks|deny|denies|reject|rejects|mock|mocks|plot|plots|plan|plans|trust|"
    r"rely|relies|benefit|harms|harm|prevail|prevails|perish|perished|drowned|burn|burns|burned|"
    r"established|establish|raised|spread|fashioned|shaped|formed|guided|misguided|sealed|opened|"
    r"forbid|forbids|permitted|permits|decreed|decree|ordained|promised|promise|warns|warn|warned|"
    r"bring|brings|brought|take|takes|took|hold|holds|held|seize|seizes|seized|free|frees|freed|"
    r"increase|increases|increased|decrease|decreases|multiply|multiplies|accept|accepts|accepted|"
    r"respond|responds|responded|listen|listens|reflect|ponder|think|suppose|reckon|claim|claims)\b",
    re.I,
)

# Iconic, pedagogically celebrated standalone Quranic verses (explicitly audited as complete propositions,
# even where Sahih International joins them to the next ayah with a comma/dash/quote)
CURATED_COMPLETE_OVERRIDES: Set[str] = {
    "1:1",    # بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
    "1:2",    # ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ
    "1:5",    # إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ
    "1:6",    # ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ
    "55:6",   # ٱلشَّمْسُ وَٱلْقَمَرُ بِحُسْبَانٍ
    "55:7",   # وَٱلنَّجْمُ وَٱلشَّجَرُ يَسْجُدَانِ
    "94:7",   # إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا
    "102:2",  # أَلْهَىٰكُمُ ٱلتَّكَاثُرُ
    "103:3",  # إِنَّ ٱلْإِنسَٰنَ لَفِى خُسْرٍ
    "108:2",  # إِنَّا أَعْطَيْنَٰكَ ٱلْكَوْثَرَ
    "108:3",  # فَصَلِّ لِرَبِّكَ وَٱنْحَرْ
    "108:4",  # إِنَّ شَانِئَكَ هُوَ ٱلْأَبْتَرُ
    "112:2",  # قُلْ هُوَ ٱللَّهُ أَحَدٌ
    "112:3",  # ٱللَّهُ ٱلصَّمَدُ
    "112:4",  # لَمْ يَلِدْ وَلَمْ يُولَدْ
    "114:2",  # قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ
    "113:2",  # قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ
    "109:2",  # قُلْ يَٰٓأَيُّهَا ٱلْكَٰفِرُونَ
    "109:3",  # لَا أَعْبُدُ مَا تَعْبُدُونَ
    "109:7",  # لَكُمْ دِينُكُمْ وَلِىَ دِينِ
    "96:2",   # ٱقْرَأْ بِٱسْمِ رَبِّكَ ٱلَّذِى خَلَقَ
    "96:4",   # ٱقْرَأْ وَرَبُّكَ ٱلْأَكْرَمُ
    "97:2",   # إِنَّا أَنزَلْنَٰهُ فِى لَيْلَةِ ٱلْقَدْرِ
    "97:4",   # لَيْلَةُ ٱلْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ
    "101:3",  # مَا ٱلْقَارِعَةُ
    "105:2",  # أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَٰبِ ٱلْفِيلِ
    "107:2",  # أَرَءَيْتَ ٱلَّذِى يُكَذِّبُ بِٱلدِّينِ
    "20:115", # ...
}

# Explicit rejects that look deceptively complete in English but are Arabic fragments without context
EXPLICIT_FRAGMENT_REJECTS: Set[str] = {
    "20:31",  # هَٰرُونَ أَخِى (accusative appositive fragment)
    "101:12", # نَارٌ حَامِيَةٌۢ (bare indefinite predicate fragment)
    "56:4",   # خَافِضَةٌۭ رَّافِعَةٌ (bare indefinite participles)
    "83:10",  # كِتَٰبٌۭ مَّرْقُومٌۭ (bare indefinite noun+adj)
    "83:21",  # كِتَٰبٌۭ مَّرْقُومٌۭ
    "88:4",   # عَامِلَةٌۭ نَّاصِبَةٌۭ
    "80:40",  # ضَاحِكَةٌۭ مُّسْتَبْشِرَةٌۭ
    "74:30",  # لَوَّاحَةٌۭ لِّلْبَشَرِ
    "69:24",  # قُطُوفُهَا دَانِيَةٌۭ (translation is verbless fragment)
    "15:94",  # عَمَّا كَانُوا۟ يَعْمَلُونَ (prepositional fragment)
    "101:10", # فَأُمُّهُۥ هَاوِيَةٌۭ (starts with fa- continuation)
    "74:33",  # كَلَّا وَٱلْقَمَرِ (bare oath fragment)
    "74:34",  # وَٱلَّيْلِ إِذْ أَدْبَرَ
    "74:35",  # وَٱلصُّبْحِ إِذَا أَسْفَرَ
    "78:5",   # كَلَّا سَيَعْلَمُونَ (context-dependent rebuttal)
    "78:6",   # ثُمَّ كَلَّا سَيَعْلَمُونَ
    "102:4",  # كَلَّا سَوْفَ تَعْلَمُونَ
    "102:5",  # ثُمَّ كَلَّا سَوْفَ تَعْلَمُونَ
    "79:8",   # تَتْبَعُهَا ٱلرَّادِفَةُ (unanchored pronoun "it")
    "56:68",  # بَلْ نَحْنُ مَحْرُومُونَ
    "68:28",  # بَلْ نَحْنُ مَحْرُومُونَ
}

def is_standalone_meaningful(v: Dict[str, Any]) -> bool:
    key = v["alislamKey"]
    if key in EXPLICIT_FRAGMENT_REJECTS:
        return False
    wc = v["metrics"]["wordCount"]
    if wc < 2 or wc > 20:
        return False
    if "muqattaat" in v.get("detectedRuleIds", []):
        return False
    if key in CURATED_COMPLETE_OVERRIDES:
        return True

    tr = (v.get("translationEn") or "").strip()
    if not tr:
        return False

    # Must end with terminal sentence punctuation (. ! ? optionally followed by closing quote)
    if not re.search(r'[.!?]["\'\u201d]?$', tr):
        return False

    # Reject unmatched quote fragments (tail or start of a multi-verse quote)
    if tr.count('"') % 2 != 0:
        return False

    # Reject single-clause dangling "When ..." without a main clause (ignoring commas inside [i.e., ...])
    tr_no_brackets_check = re.sub(r"\[[^\]]+\]", "", tr)
    if re.match(r"^When\s+", tr_no_brackets_check, re.I) and "," not in tr_no_brackets_check:
        return False

    # Reject Muqatta'at opening verses
    if re.match(r"^(Alif|Ḥā|Ṭā|Yā|Kāf|Ṣād|Qāf|Nūn)[,.\s]", tr):
        return False

    # Reject dangling fragment starters
    if FRAGMENT_STARTS.match(tr):
        return False

    # Reject questions starting with "About ..." unless ending with "?"
    if re.match(r"^About\b", tr, re.I) and not tr.rstrip('"\u201d').endswith("?"):
        return False

    # On short verses (<= 6 words), reject leading continuation conjunctions ("And...", "So...", "Then...", "But...")
    if wc <= 6 and LEADING_CONJ.match(tr):
        return False

    # On very short Arabic verses (<= 3 words), reject Arabic starting with continuation فَـ or ثُمَّ or وَ with no subject
    toks = raw_tokens(v["arabicText"])
    if not toks:
        return False
    first_plain = strip_diac(toks[0])
    if wc <= 3 and first_plain.startswith(("ف", "ثم", "بل", "او", "الا")):
        return False

    # Reject bare indefinite noun + indefinite adjective 2-word fragments (e.g. نَارٌ حَامِيَةٌ)
    if wc == 2 and ("\u064c" in toks[0] or "\u064b" in toks[0] or "\u064d" in toks[0]):
        return False

    # Reject translations where core clause elements had to be bracket-supplied
    if wc <= 10 and BRACKET_CORE_MISSING.search(tr):
        return False
    brackets = re.findall(r"\[[^\]]+\]", tr)
    if wc <= 6 and len(brackets) >= 1:
        # Allow only short explanatory glosses if main sentence outside brackets has a real verb
        tr_no_br = re.sub(r"\[[^\]]+\]", "", tr).strip()
        if not HAS_FINITE_CLAUSE.search(tr_no_br):
            return False
    if len(brackets) >= 3:
        return False

    # Reject dangling transitive verbs with no explicit object ("We sent upon them.")
    if DANGLING_TRANSITIVE.search(tr):
        return False

    # Must have a real finite verb / clause outside brackets
    tr_clean = re.sub(r"\[[^\]]+\]", "", tr)
    if not HAS_FINITE_CLAUSE.search(tr_clean):
        return False

    # On ultra-short 2-3w verses, reject unanchored pronoun subjects without a concrete noun
    if (
        wc <= 3
        and re.match(r"^(He|She|It|They|That|This|Those|These)\s+(was|were|is|are|did|had|will)\b", tr_clean)
        and not re.search(
            r"Allāh|God|Lord|man|mankind|earth|heaven|day|night|fire|water|sun|moon|path|truth|book|mercy|peace|light|darkness|heart|soul|hell|paradise|garden|spring",
            tr_clean,
            re.I,
        )
    ):
        return False

    # Reject bare "No! ..." two/three-word interjections unless concrete noun present
    if wc <= 3 and re.match(r"^No!", tr_clean) and not re.search(r"refuge|escape|helper|god|deity|blame|fear", tr_clean, re.I):
        return False

    return True

# ---------------------------------------------------------------------------
# Textbook Grammar Feature Detectors (Alan Jones L1–40 + Haywood/Nahmad Ch 1–52)
# ---------------------------------------------------------------------------

def detect_textbook_features(v: Dict[str, Any]) -> Set[str]:
    ar = v["arabicText"]
    plain = strip_diac(ar)
    toks = raw_tokens(ar)
    ptoks = [strip_diac(t) for t in toks]
    existing = set(v.get("detectedRuleIds", []))
    feats: Set[str] = set()

    # --- Tier 1 Features (Reading, Definite Al-, Nominal, Gender, Core Prepositions) ---
    if any(t.startswith(("ال", "وال", "فال", "بال", "لل")) and len(t) > 3 for t in ptoks):
        feats.add("definite_al")
    if "shamsiyyah" in existing or "qamariyyah" in existing:
        feats.add("sun_moon_letters")
    if any(t.endswith("ة") for t in ptoks):
        feats.add("ta_marbutah_gender")
    if any(t in {"في", "من", "الي", "علي", "عن", "مع", "عند", "بين"} or t.startswith(("ب", "ل")) and len(t) >= 3 for t in ptoks):
        if any(t in {"في", "من", "الي", "علي", "عن", "مع"} for t in ptoks) or "preposition" in existing:
            feats.add("core_prepositions")
    if "\u064e" in ar or "\u064f" in ar or "\u0650" in ar:
        feats.add("basic_harakat")

    # --- Tier 2 Features (Cases/Tanwin, Plurals, Pronouns, Demonstratives, Idafah, Form I Perfect) ---
    if any(m in ar for m in ("\u064b", "\u064c", "\u064d")):
        feats.add("tanwin_cases")
    if any(t.endswith(("ون", "ين", "ات")) and len(t) >= 5 for t in ptoks):
        feats.add("sound_plurals")
    if any(t in {"هو", "هي", "هم", "انت", "انتم", "انا", "نحن"} for t in ptoks):
        feats.add("independent_pronouns")
    if any(t.endswith(("هم", "كم", "نا", "ها", "ه")) and len(t) >= 4 for t in ptoks):
        feats.add("attached_pronouns")
    if any(t in {"هذا", "هذه", "ذلك", "تلك", "اولائك", "اولئك", "هؤلاء", "ذالك"} or "demonstrative" in existing for t in ptoks) or re.search(r"هَٰذَ|ذَٰلِك|أُو۟لَٰٓئِك|تِلْكَ", ar):
        feats.add("demonstratives")
    # Broad Idafah detector: construct noun (no ال, no tanwin) followed by definite noun or Allah
    if "idafah" in existing or re.search(
        r"(^|\s)(رَبّ|يَوْم|بِسْم|أَهْل|عَبْد|عِبَاد|سَبِيل|كِتَٰب|ءَايَٰت|دِين|أَصْحَٰب|نِعْمَة|رَحْمَة|عَذَاب|عِلْم|حَقّ|قَوْم|بَنِى|لَيْلَة|مَلِك|إِلَٰه|عِند|دُون|مِثْل|بَعْض|كُلّ|خَيْر|شَرّ|ذِكْر|أَمْر|خَلْق|نُور|وَعْد|لِقَآء|دَار|جَنَّٰت|عَٰقِبَة)[^\s]{0,3}\s+(ٱل|ٱللَّ)",
        ar,
    ):
        feats.add("idafah")
    if re.search(r"(^|\s)(وَ|فَ)?(خَلَقَ|جَعَلَ|كَتَبَ|عَلِمَ|سَمِعَ|دَخَلَ|خَرَجَ|فَعَلَ|نَزَلَ|بَلَغَ|ظَلَمَ|شَهِدَ|صَبَرَ|شَكَرَ|كَفَرَ|غَفَرَ|رَحِمَ|حَكَمَ|قَتَلَ|نَصَرَ|ذَكَرَ|رَفَعَ|ضَرَبَ|فَتَحَ|بَعَثَ|عَبَدَ|حَمَلَ|جَمَعَ|سَجَدَ|رَجَعَ|نَظَرَ|فَطَرَ|رَزَقَ|صَدَقَ|حَشَرَ|بَسَطَ|قَبَضَ)", ar):
        feats.add("perfect_form1")

    # --- Tier 3 Features (Imperfect & Future, Kana, Inna, Negation Ma/La, Interrogatives, Vocative, Dual, Numbers) ---
    if re.search(r"(^|\s)(فَ|وَ)?(سَ[أَإِتَيَنُ]|سَوْفَ)", ar):
        feats.add("future_imperfect")
    if re.search(r"(^|\s)(وَ|فَ)?(يَ|تَ|نَ|أَ)(عْلَمُ|عْبُدُ|خْلُقُ|رْزُقُ|سْمَعُ|غْفِرُ|ذْكُرُ|شْكُرُ|كْفُرُ|ظْلِمُ|حْكُمُ|فْعَلُ|سْجُدُ|نْظُرُ|دْخُلُ|خْرُجُ|رْجِعُ|حْسَبُ|عْقِلُ|صْنَعُ|كْتُبُ|شْهَدُ|مْلِكُ|قْدِرُ|فْرَحُ)", ar):
        feats.add("imperfect_indicative")
    if any(t in {"كان", "كانت", "كانوا", "يكون", "تكون", "نكون", "كنت", "كنتم", "كنا", "وكان", "فكان"} for t in ptoks):
        feats.add("kana_sisters")
    if re.search(r"(^|\s)(إِنَّ|إِنَّا|إِنَّهُ|إِنَّهُمْ|إِنَّكَ|إِنَّكُمْ|إِنِّى|فَإِنَّ|وَإِنَّ|أَنَّ|لَٰكِنَّ|لَعَلَّ|لَيْتَ|كَأَنَّ)", ar):
        feats.add("inna_sisters")
    if re.search(r"(^|\s)(مَا|وَمَا|فَمَا)\s+", ar):
        feats.add("particle_ma")
    if re.search(r"(^|\s)(هَلْ|فَهَلْ|أَفَلَا|أَلَمْ|أَوَلَمْ|أَأَنتُمْ|مَاذَا|كَيْفَ|أَيْنَ|مَتَىٰ|أَيَّانَ|أَىُّ|أَىَّ|مَن\s+ذَا)", ar) or (v.get("translationEn") or "").strip().rstrip('"\u201d').endswith("?"):
        feats.add("interrogatives")
    if re.search(r"(^|\s)(يَٰٓأَيُّهَا|يَٰقَوْمِ|يَٰبَنِىٓ|يَٰعِبَادِ|يَٰنُوحُ|يَٰمُوسَىٰ|يَٰٓإِبْرَٰهِيمُ|يَٰٓأَبَتِ|يَٰمَرْيَمُ|رَبَّنَا|رَبِّ\s)", ar):
        feats.add("vocative")
    if re.search(r"(عَيْنَانِ|جَنَّتَانِ|فَرِيقَانِ|خَصْمَانِ|بَحْرَيْنِ|مَشْرِقَيْنِ|مَغْرِبَيْنِ|أَبَوَيْهِ|وَالِدَيْهِ|يَدَيْهِ|يَسْجُدَانِ|تَجْرِيَانِ|نَضَّاخَتَانِ|ٱثْنَيْنِ|ٱثْنَتَيْنِ)", ar) or re.search(r"\b(وَٰحِد|ٱثْنَ|ثَلَٰث|أَرْبَع|خَمْس|سِتّ|سَبْع|ثَمَٰنِ|تِسْع|عَشْر|مِا۟ئَة|أَلْف)\b", ar):
        feats.add("dual_numbers")

    # --- Tier 4 Features (Derived Forms II–X, Subjunctive, Jussive, Imperative, Passive, Relatives, Laysa, Idh/Idha) ---
    if re.search(r"(^|\s)(وَ|فَ)?(أَنزَلَ|أَنزَلْنَ|أَرْسَلَ|أَرْسَلْنَ|أَعْطَى|أَعْطَيْنَ|أَخْرَجَ|أَدْخَلَ|أَحْيَا|أَمَاتَ|أَصْلَحَ|أَفْسَدَ|أَحْسَنَ|أَسْلَمَ|أَشْرَكَ|أَطَاعَ|عَلَّمَ|نَزَّلَ|كَذَّبَ|صَدَّقَ|بَشَّرَ|سَبَّحَ|حَرَّمَ|فَضَّلَ|قَاتَلَ|جَٰهَدَ|نَادَىٰ|بَارَكَ|ءَاتَىٰ|ءَامَنَ|سَوَّى|زَكَّى|قَدَّرَ|دَبَّرَ|يُؤْمِنُ|يُقِيمُ|يُنفِقُ|يُنَزِّلُ|يُسَبِّحُ|يُحِبُّ|يُدْخِلُ|يُخْرِجُ|يُحْىِۦ|يُمِيتُ)", ar):
        feats.add("derived_forms_2_4")
    if re.search(r"(^|\s)(وَ|فَ)?(تَوَكَّلَ|تَذَكَّرَ|تَفَكَّرَ|تَبَيَّنَ|تَوَلَّىٰ|تَقَبَّلَ|يَتَفَكَّرُ|يَتَذَكَّرُ|يَتَوَكَّلُ|يَتَسَآءَلُ|ٱتَّقُوا۟|ٱتَّقَىٰ|ٱتَّبَعَ|ٱتَّخَذَ|ٱهْتَدَىٰ|ٱقْتَرَبَ|ٱخْتَلَفَ|ٱبْتُلِىَ|ٱنطَلَقَ|ٱنقَلَبَ|ٱنفَطَرَتْ|ٱنشَقَّتْ|ٱسْتَغْفِرْ|ٱسْتَغْفَرَ|ٱسْتَكْبَرَ|ٱسْتَجَابَ|نَسْتَعِينُ|يَسْتَغْفِرُ|يَسْتَكْبِرُ|يَسْتَهْزِئُ)", ar):
        feats.add("derived_forms_5_10")
    if re.search(r"(^|\s)(أَن\s+يَ|أَن\s+تَ|أَن\s+نَ|أَن\s+أَ|أَلَّا\s+تَ|لَن\s+يَ|لَن\s+تَ|لَن\s+نَ|لِكَيْ|حَتَّىٰ\s+يَ|حَتَّىٰ\s+تَ|لِيَغْفِرَ|لِيَعْلَمَ|لِيُبَيِّنَ|لِيَهْدِيَ|لِتَعْلَمُوا۟|لِتَشْكُرُوا۟|لِتَتَّقُوا۟)", ar):
        feats.add("subjunctive_mood")
    if re.search(r"(^|\s)(لَمْ\s|وَلَمْ\s|أَلَمْ\s|لَمَّا\s+يَ|فَلْيَ|وَلْيَ|لِيُنفِقْ|لَا\s+تَخَفْ|لَا\s+تَحْزَنْ|لَا\s+تَقْرَبَا|لَا\s+تُشْرِكْ|لَا\s+تَعْبُدُوا۟|لَا\s+تُفْسِدُوا۟|لَا\s+تَقُولُوا۟|لَا\s+تَتَّبِعُوا۟|لَا\s+تُؤَاخِذْنَا)", ar):
        feats.add("jussive_mood")
    if re.search(r"(^|\s)(قُلْ|قُمْ|ٱقْرَأْ|ٱهْدِنَا|ٱعْبُدُوا۟|ٱتَّقُوا۟|ٱذْكُرُوا۟|ٱشْكُرُوا۟|ٱصْبِرْ|ٱصْبِرُوا۟|ٱسْتَغْفِرُوا۟|أَقِيمُوا۟|ءَاتُوا۟|أَطِيعُوا۟|سَبِّحِ|فَصَلِّ|ٱنْحَرْ|كُلُوا۟|ٱشْرَبُوا۟|ٱدْخُلُوا۟|ٱرْكَعُوا۟|ٱسْجُدُوا۟|تُوبُوٓا۟|ٱعْلَمُوٓا۟|ٱنظُرْ|ٱنظُرُوٓا۟)", ar):
        feats.add("imperative_mood")
    if re.search(r"(^|\s)(وَ|فَ)?(خُلِقَ|قُتِلَ|كُتِبَ|جُعِلَ|ضُرِبَ|فُتِحَتْ|سُيِّرَتْ|كُوِّرَتْ|قِيلَ|زُلْزِلُ|ٱبْتُلِىَ|يُسْقَوْنَ|يُقَالُ|يُؤْمَرُ|يُغْفَرُ|يُؤْتَىٰ|تُرْجَعُونَ|يُرْجَعُونَ|تُحْشَرُونَ|يُحْشَرُونَ|يُنفَخُ|نُفِخَ|يُولَدْ|يُظْلَمُونَ|لَا\s+يُظْلَمُونَ|يُرْزَقُونَ|يُجْزَىٰ|يُعَذَّبُ|يُبْعَثُونَ)", ar):
        feats.add("passive_voice")
    if re.search(r"(^|\s)(ٱلَّذِى|ٱلَّذِينَ|ٱلَّتِى|ٱلَّٰٓـِٔى|ٱلَّذَانِ|لَّ?يْسَ|لَّ?يْسَتْ|لَّ?سْتَ|لَّ?سْتُمْ|وَلَيْسَ|إِذْ\s|وَإِذْ\s|إِذَا\s|وَإِذَا\s)", ar):
        feats.add("relatives_laysa_idh")

    # --- Tier 5 Features (Weak Verbs, Elatives, Exceptives, Advanced Accusatives) ---
    if re.search(r"(^|\s)(سَأَلَ|يَسْـَٔلُ|قَرَأَ|يَقْرَأُ|أَمَرَ|يَأْمُرُ|أَخَذَ|يَأْخُذُ|أَكَلَ|يَأْكُلُ|أَذِنَ|ءَامَنَ|وَعَدَ|يَعِدُ|وَجَدَ|يَجِدُ|وَهَبَ|يَهَبُ|وَضَعَ|يَضَعُ|وَقَعَ|يَقَعُ|وَصَلَ|يَصِلُ|وَلَدَ|يَلِدُ|يَذَرُ|يَدَعُ)", ar):
        feats.add("hamzated_assimilated_verbs")
    if re.search(r"(^|\s)(قَالَ|قَالُوا۟|يَقُولُ|تَقُولُ|جَآءَ|جَآءَتْ|يَجِىٓءُ|شَآءَ|يَشَآءُ|خَافَ|يَخَافُ|نَامَ|مَاتَ|يَمُوتُ|زَادَ|يَزِيدُ|سَارَ|عَادَ|يَعُودُ|تَابَ|يَتُوبُ|ضَلَّ|يَضِلُّ|مَسَّ|يَمَسُّ|رَدَّ|يَرُدُّ|ظَنَّ|يَظُنُّ|حَقَّ|شَدَّ|عَدَّ|وَدَّ|مَدَّ)", ar):
        feats.add("doubled_hollow_verbs")
    if re.search(r"(^|\s)(دَعَا|يَدْعُو|هَدَىٰ|يَهْدِى|أَتَىٰ|يَأْتِى|رَأَىٰ|يَرَىٰ|تَرَىٰ|قَضَىٰ|يَقْضِى|بَغَىٰ|نَهَىٰ|رَضِىَ|يَرْضَىٰ|خَشِىَ|يَخْشَىٰ|نَسِىَ|يَنسَىٰ|بَقِىَ|لَقِىَ|يَلْقَىٰ|أَوْحَىٰ|تَوَفَّىٰ|ٱشْتَرَىٰ|ٱفْتَرَىٰ)", ar):
        feats.add("defective_weak_verbs")
    if re.search(r"(^|\s)(أَكْبَرُ|أَكْبَرَ|أَعْلَمُ|أَحْسَنُ|أَحْسَنَ|أَكْثَرُ|أَكْثَرَ|أَشَدُّ|أَشَدَّ|أَظْلَمُ|أَقْرَبُ|أَهْدَىٰ|أَوْلَىٰ|أَعْلَىٰ|أَدْنَىٰ|أَبْقَىٰ|أَتْقَىٰ|أَخْفَى|أَقْوَمُ|أَصْدَقُ|أَرْحَمُ|أَحْكَمُ|خَيْرٌ\s+مِّن|خَيْرًا\s+مِّن|شَرٌّ\s+مِّن)", ar):
        feats.add("elative_comparative")
    if re.search(r"(^|\s)(إِلَّا\s|غَيْرَ\s|غَيْرِ\s|غَيْرُ\s|بِغَيْرِ\s|إِن\s+كُلُّ\s+نَفْسٍۢ\s+لَّمَّا)", ar):
        feats.add("exceptive_illa")
    if re.search(r"(^|\s)(إِيَّاكَ|إِيَّاهُ|إِيَّاىَ|إِيَّانَا)", ar) or re.search(r"(لَا\s+رَيْبَ|لَا\s+إِلَٰهَ|لَا\s+جُنَاحَ|لَا\s+إِكْرَاهَ|لَا\s+خَوْفَ|لَا\s+تَثْرِيبَ|لَا\s+وِزْرَ|لَا\s+وَزَرَ|لَا\s+ضَيْرَ)", ar) or re.search(r"(تَكْلِيمًا|تَنزِيلًا|فَتْحًا|نَصْرًا|عَذَابًا\s+أَلِيمًا|فَوْزًا\s+عَظِيمًا|ضَلَٰلًا\s+مُّبِينًا|حُبًّا|كَيْدًا|سُجَّدًا|قَائِمًا|خَٰشِعِينَ|صَٰغِرِينَ|مُخْلِصِينَ|جَمِيعًا|قَلِيلًا|كَثِيرًا)", ar):
        feats.add("advanced_accusatives")

    # --- Tier 6 Features (Conditionals, Law/Lawla, Energetic, Oaths, Asa/Ma Kana, Ni'ma/Bi'sa/Ta'ajjub) ---
    if re.search(r"(^|\s)(إِن\s+تَ|إِن\s+يَ|وَإِن\s+تَ|وَإِن\s+يَ|فَإِن\s|لَئِن\s|إِمَّا\s|مَن\s+يَعْمَلْ|مَن\s+يُطِعِ|مَن\s+يَتَّقِ|مَن\s+يَتَوَكَّلْ|مَن\s+جَآءَ|مَن\s+يُضْلِلِ|مَن\s+يَهْدِ|وَمَا\s+تُنفِقُوا۟|وَمَا\s+تَفْعَلُوا۟)", ar):
        feats.add("real_conditionals")
    if re.search(r"(^|\s)(لَوْ\s|وَلَوْ\s|فَلَوْ\s|لَوْلَا\s|فَلَوْلَا\s|وَلَوْلَا\s)", ar):
        feats.add("hypothetical_law_lawla")
    if re.search(r"(لَتَرَوُنَّ|لَتُسْـَٔلُنَّ|لَنُدْخِلَنَّ|لَنَهْدِيَنَّ|لَأَمْلَأَنَّ|لَأُعَذِّبَنَّ|لَنُخْرِجَنَّ|لَيَطْغَىٰ|لَنَسْفَعًۢا|لَيُنبَذَنَّ|لَتُبْلَوُنَّ|لَيَجْمَعَنَّ|وَلَيَنصُرَنَّ|لَنَصْبِرَنَّ|تَٱللَّهِ|لَآ\s+أُقْسِمُ|فَلَآ\s+أُقْسِمُ|فَوَرَبِّكَ)", ar) or re.search(r"(^|\s)لَ[أَإِتَيَنُ][^\s]{2,10}نَّ(\s|$)", ar):
        feats.add("energetic_oaths")
    if re.search(r"(^|\s)(عَسَىٰ|فَعَسَىٰ|وَعَسَىٰ|مَا\s+كَانَ\s+لِ|وَمَا\s+كَانَ\s+ٱللَّهُ\s+لِ|وَمَا\s+كَانَ\s+لِ|لَعَلَّكُمْ|لَعَلَّهُمْ)", ar):
        feats.add("special_asa_makana")
    if re.search(r"(^|\s)(نِعْمَ|فَنِعْمَ|وَنِعْمَ|بِئْسَ|فَبِئْسَ|وَبِئْسَ|لَبِئْسَ|سَآءَ|وَسَآءَ|فَسَآءَ|مَآ\s+أَصْبَرَهُمْ|أَسْمِعْ\s+بِهِمْ|قُتِلَ\s+ٱلْإِنسَٰنُ\s+مَآ\s+أَكْفَرَهُ)", ar):
        feats.add("praise_blame_wonder")

    return feats

# ---------------------------------------------------------------------------
# 36 Structured Textbook Lesson Definitions (6 per Tier, Alan Jones + Haywood/Nahmad)
# ---------------------------------------------------------------------------

TIER_CONFIGS: List[Dict[str, Any]] = [
    {
        "tier": 1,
        "slug": "tier-1",
        "title": "Reading, Script & First Sentences",
        "arabicTitle": "الحروف والجمل البسيطة",
        "description": "The shortest, clearest complete Quranic sentences — master vocalized reading, Al- definiteness, gender, and core prepositions.",
        "colorToken": "emerald",
        "minWords": 2,
        "maxWords": 6,
        "lessons": [
            {
                "id": "t1-l1",
                "lessonNumber": 1,
                "title": "First Complete Verses & Harakat",
                "arabicTitle": "الحركات والقراءة الأولى",
                "objective": "Read complete 2–4 word vocalized verses smoothly with Fathah, Kasrah, Dammah, Sukun, and Shaddah.",
                "textbookRefs": ["Alan Jones Alphabet & L1", "Haywood & Nahmad Ch. 1"],
                "patterns": ["فَعَلَ (a-a-a)", "فُعِلَ / فَعِلَ", "سُكُون (ـْ) & شَدَّة (ـّ)"],
                "keyGrammarPoints": [
                    "Short vowels (Fathah, Kasrah, Dammah) sit above or below each consonant and define both pronunciation and grammar.",
                    "A consonant with Sukun closes the syllable; Shaddah doubles the consonant into two articulated beats.",
                    "Every verse here is a complete, meaningful thought so you read real Arabic from Verse #1."
                ],
                "matchFeatures": ["basic_harakat"],
                "targetMax": 22,
            },
            {
                "id": "t1-l2",
                "lessonNumber": 2,
                "title": "The Definite Article (Al-) & Sun/Moon Letters",
                "arabicTitle": "أَلِ التَّعْرِيف وَالحُرُوف الشَّمْسِيَّة وَالقَمَرِيَّة",
                "objective": "Distinguish definite nouns prefixed with الـ and pronounce Sun-letter assimilation versus crisp Moon-letter Lām.",
                "textbookRefs": ["Alan Jones L1", "Haywood & Nahmad Ch. 2"],
                "patterns": ["ٱلْقَمَرُ (Moon: clear لْ)", "ٱلشَّمْسُ (Sun: assimilated ل + شّ)"],
                "keyGrammarPoints": [
                    "Prefixing الـ makes an indefinite noun definite and removes Tanwin from its ending.",
                    "Before the 14 Sun letters (ت ث د ذ ر ز س ش ص ض ط ظ ل ن), the Lām assimilates into a doubled consonant.",
                    "Before the 14 Moon letters, the Lām carries a crisp Sukun and is pronounced distinctly."
                ],
                "matchFeatures": ["sun_moon_letters", "definite_al"],
                "targetMax": 22,
            },
            {
                "id": "t1-l3",
                "lessonNumber": 3,
                "title": "Simple Nominal Sentences (Mubtada' & Khabar)",
                "arabicTitle": "الجُمْلَةُ الِاسْمِيَّةُ",
                "objective": "Understand equational sentences ('X is Y') without a present-tense verb 'to be'.",
                "textbookRefs": ["Alan Jones L1", "Haywood & Nahmad Ch. 2"],
                "patterns": ["مُبْتَدَأٌ (مَعْرِفَة) + خَبَرٌ (نَكِرَة)", "ٱللَّهُ ٱلصَّمَدُ"],
                "keyGrammarPoints": [
                    "Arabic has no present-tense verb 'is/are'; placing a definite Subject (Mubtada') before an indefinite Predicate (Khabar) creates a complete sentence.",
                    "Both the Subject and Predicate default to the Nominative case (Raf', ending in -u / -un).",
                    "When both Subject and Predicate are definite, the sentence expresses exclusivity or grand definition."
                ],
                "matchFeatures": ["definite_al", "independent_pronouns"],
                "targetMax": 22,
            },
            {
                "id": "t1-l4",
                "lessonNumber": 4,
                "title": "Gender & Basic Adjectives",
                "arabicTitle": "التَّذْكِيرُ وَالتَّأْنِيثُ وَالصِّفَةُ",
                "objective": "Recognize masculine vs feminine nouns (Tāʾ Marbūṭah ـة) and adjective-noun agreement.",
                "textbookRefs": ["Alan Jones L1", "Haywood & Nahmad Ch. 3 & 11"],
                "patterns": ["اسْمٌ + صِفَةٌ (تَطَابُق فِي الجِنْسِ وَالتَّعْرِيفِ)", "ـة (تَاء مَرْبُوطَة)"],
                "keyGrammarPoints": [
                    "Most feminine nouns end in Tāʾ Marbūṭah (ـة), while paired body parts and key nature nouns (شَمْس، أَرْض، نَار) are inherently feminine.",
                    "An attributive adjective always follows its noun and matches it in definiteness, gender, number, and case.",
                    "A predicate adjective stays indefinite after a definite subject to complete the sentence ('The path is straight')."
                ],
                "matchFeatures": ["ta_marbutah_gender"],
                "targetMax": 22,
            },
            {
                "id": "t1-l5",
                "lessonNumber": 5,
                "title": "Core Prepositions (Fi, Min, Ila, Ala, Bi, Li)",
                "arabicTitle": "حُرُوفُ الجَرِّ الأَسَاسِيَّةُ",
                "objective": "Read essential Quranic prepositions and spot the Genitive Kasrah (-i / -in) they trigger on the following noun.",
                "textbookRefs": ["Alan Jones L4", "Haywood & Nahmad Ch. 4 & 47"],
                "patterns": ["فِي / مِنْ / إِلَىٰ / عَلَىٰ / بِـ / لِـ + اسْمٌ مَجْرُورٌ (ـِ / ـٍ)"],
                "keyGrammarPoints": [
                    "Every Arabic preposition puts the immediately following noun into the Genitive case (Jarr, marked by Kasrah).",
                    "Single-letter prepositions بِـ (with/in/by) and لِـ (to/for/belonging to) attach directly to the word.",
                    "When a prepositional phrase begins a sentence before an indefinite noun, it expresses 'there is / has' (e.g., لِلَّهِ = belongs to Allah)."
                ],
                "matchFeatures": ["core_prepositions"],
                "targetMax": 24,
            },
            {
                "id": "t1-l6",
                "lessonNumber": 6,
                "title": "Short Clear Quranic Statements",
                "arabicTitle": "آيَاتٌ قَصِيرَةٌ وَاضِحَةُ المَعْنَى",
                "objective": "Consolidate all Tier 1 reading, vocalization, definiteness, and preposition skills on concise 3–6 word verses.",
                "textbookRefs": ["Alan Jones L1 & L4", "Haywood & Nahmad Ch. 1–4"],
                "patterns": ["جُمْلَةٌ اسْمِيَّةٌ + جَارٌّ وَمَجْرُورٌ"],
                "keyGrammarPoints": [
                    "Read each short verse as a single smooth phrase rather than isolated letters.",
                    "Notice how word endings carry grammatical meaning even in 3–6 word sentences.",
                    "Use Harakat highlight mode and word-by-word audio sync to verify every vowel before moving to Tier 2."
                ],
                "matchFeatures": ["basic_harakat"],
                "targetMax": 24,
            },
        ],
    },
    {
        "tier": 2,
        "slug": "tier-2",
        "title": "Cases, Plurals, Pronouns & First Verbs",
        "arabicTitle": "الإعراب والجموع والإضافة والماضي",
        "description": "Master the three cases (I'rab), plurals, pronouns, demonstratives, Idafah construct chains, and the Form I Perfect tense.",
        "colorToken": "sky",
        "minWords": 2,
        "maxWords": 8,
        "lessons": [
            {
                "id": "t2-l1",
                "lessonNumber": 1,
                "title": "The Three Cases (Raf', Nasb, Jarr) & Tanwin",
                "arabicTitle": "الإِعْرَابُ وَالحَالَاتُ الثَّلَاثُ",
                "objective": "Read Nominative (-u/-un), Accusative (-a/-an), and Genitive (-i/-in) endings to tell who acts and who receives the action.",
                "textbookRefs": ["Alan Jones L3", "Haywood & Nahmad Ch. 4"],
                "patterns": ["رَفْعٌ (ـُ / ـٌ)", "نَصْبٌ (ـَ / ـًا)", "جَرٌّ (ـِ / ـٍ)"],
                "keyGrammarPoints": [
                    "Nominative (Raf') marks the subject of a verb or nominal sentence; Accusative (Nasb) marks the direct object; Genitive (Jarr) follows prepositions and forms Idafah.",
                    "Triptotes take all three vowels and Tanwin when indefinite; Diptotes (e.g., أَحْمَدُ، جَهَنَّمَ) never take Tanwin and use Fathah for Genitive when indefinite.",
                    "Indefinite Accusative Tanwin adds a silent seat Alif (ـًا) except on Tāʾ Marbūṭah (ـةً) or final Hamza after Alif."
                ],
                "matchFeatures": ["tanwin_cases"],
                "targetMax": 45,
            },
            {
                "id": "t2-l2",
                "lessonNumber": 2,
                "title": "Sound & Broken Plurals",
                "arabicTitle": "جَمْعُ السَّالِمِ وَجَمْعُ التَّكْسِيرِ",
                "objective": "Recognize Sound Masculine (-ūna/-īna), Sound Feminine (-āt), and common Broken Plural patterns plus non-human agreement.",
                "textbookRefs": ["Alan Jones L2", "Haywood & Nahmad Ch. 5–7"],
                "patterns": ["ـُونَ (رَفْع) / ـِينَ (نَصْب وَجَرّ)", "ـَاتٌ / ـَاتٍ", "أَفْعَالٌ / فُعُولٌ / فِعَالٌ"],
                "keyGrammarPoints": [
                    "Sound Masculine Plural ends in ـُونَ in Nominative and ـِينَ in Accusative/Genitive (used for rational males/mixed groups).",
                    "Sound Feminine Plural ends in ـَاتٌ (Nom.) and ـَاتٍ (both Acc. and Gen. — never takes Fathah!).",
                    "Crucial rule: Non-human plurals (e.g., books, days, signs) take Feminine Singular adjectives and verbs."
                ],
                "matchFeatures": ["sound_plurals"],
                "targetMax": 45,
            },
            {
                "id": "t2-l3",
                "lessonNumber": 3,
                "title": "Independent & Attached Pronouns",
                "arabicTitle": "الضَّمَائِرُ المُنْفَصِلَةُ وَالمُتَّصِلَةُ",
                "objective": "Identify subject pronouns (هُوَ، هُمْ، أَنْتُمْ، نَحْنُ) and attached suffixes (ـهُ، ـهَا، ـكُمْ، ـهُمْ، ـنَا) on nouns, prepositions, and verbs.",
                "textbookRefs": ["Alan Jones L5 & L9", "Haywood & Nahmad Ch. 9 & 13"],
                "patterns": ["كِتَابُهُ / رَبُّكُمْ / بِهِمْ / عَلَيْنَا", "ضَمِيرُ الفَصْلِ (هُوَ)"],
                "keyGrammarPoints": [
                    "Attached to a noun, a pronoun suffix expresses possession ('his/their/our') and makes the noun definite.",
                    "Attached to a verb, the same suffix acts as the direct object ('He guided them', 'We created you').",
                    "Vowel harmony: ـهُ / ـهُمْ / ـهُنَّ shift to ـهِ / ـهِمْ / ـهِنَّ after a Kasrah or Yāʾ (e.g., بِهِ، فِيهِمْ)."
                ],
                "matchFeatures": ["independent_pronouns", "attached_pronouns"],
                "targetMax": 45,
            },
            {
                "id": "t2-l4",
                "lessonNumber": 4,
                "title": "Demonstratives (Hadha, Dhalika, Ula'ika)",
                "arabicTitle": "أَسْمَاءُ الإِشَارَةِ",
                "objective": "Distinguish demonstrative phrases ('this book') from demonstrative sentences ('this is a book').",
                "textbookRefs": ["Alan Jones L6", "Haywood & Nahmad Ch. 10"],
                "patterns": ["هَٰذَا ٱلْكِتَٰبُ (phrase: this book)", "هَٰذَا كِتَٰبٌ (sentence: this is a book)", "ذَٰلِكَ / تِلْكَ / أُو۟لَٰٓئِكَ"],
                "keyGrammarPoints": [
                    "When a demonstrative precedes a noun WITH الـ, it forms a single phrase ('that Book'); without الـ, it forms a complete sentence ('that is a book').",
                    "To say 'This is the book' with a definite predicate, Arabic inserts a Pronoun of Separation (ضَمِيرُ الفَصْلِ): أُو۟لَٰٓئِكَ هُمُ ٱلْمُفْلِحُونَ.",
                    "Demonstratives are indeclinable (Mabnī) in the singular and plural, keeping the same form in all three cases."
                ],
                "matchFeatures": ["demonstratives"],
                "targetMax": 45,
            },
            {
                "id": "t2-l5",
                "lessonNumber": 5,
                "title": "The Construct Chain (Idafah)",
                "arabicTitle": "الإِضَافَةُ (المُضَافُ وَالمُضَافُ إِلَيْهِ)",
                "objective": "Read possessive chains ('Lord of the worlds', 'Day of Judgment') and spot the genitive second term.",
                "textbookRefs": ["Alan Jones L7", "Haywood & Nahmad Ch. 8"],
                "patterns": ["مُضَافٌ (بِلَا الـ وَلَا تَنْوِين) + مُضَافٌ إِلَيْهِ (مَجْرُورٌ)", "رَبُّ ٱلْعَٰلَمِينَ"],
                "keyGrammarPoints": [
                    "The first noun (Muḍāf) NEVER takes الـ and NEVER takes Tanwin (and drops final ن in dual/sound masculine plural).",
                    "The second noun (Muḍāf Ilayhi) is ALWAYS in the Genitive case (Jarr) and determines whether the entire chain is definite or indefinite.",
                    "Nothing may come between Muḍāf and Muḍāf Ilayhi — any adjective modifying either noun must sit AFTER the entire chain."
                ],
                "matchFeatures": ["idafah"],
                "targetMax": 45,
            },
            {
                "id": "t2-l6",
                "lessonNumber": 6,
                "title": "The Perfect Tense (Al-Madi) & Verbal Sentences",
                "arabicTitle": "الفِعْلُ المَاضِي وَالجُمْلَةُ الفِعْلِيَّةُ",
                "objective": "Read Form I past-tense verbs (فَعَلَ / فَعِلَ / فَعُلَ) and classical Verb-Subject-Object (VSO) agreement.",
                "textbookRefs": ["Alan Jones L8 & L11", "Haywood & Nahmad Ch. 12"],
                "patterns": ["فِعْلٌ مَاضٍ + فَاعِلٌ (مَرْفُوعٌ) + مَفْعُولٌ بِهِ (مَنْصُوبٌ)", "خَلَقَ ٱللَّهُ ٱلسَّمَٰوَٰتِ"],
                "keyGrammarPoints": [
                    "Arabic verbal sentences normally place the Verb first, followed by the Nominative Subject (Fāʿil), then the Accusative Object (Mafʿūl bihi).",
                    "When the verb precedes an explicit plural subject, the verb remains SINGULAR (matching only in gender!).",
                    "Person, gender, and number in the Perfect tense are marked by suffixes (ـتَ، ـتُمْ، ـُوا۟، ـنَا)."
                ],
                "matchFeatures": ["perfect_form1"],
                "targetMax": 45,
            },
        ],
    },
    {
        "tier": 3,
        "slug": "tier-3",
        "title": "Imperfect Tense, Kana, Inna & Particles",
        "arabicTitle": "المضارع وكان وإنَّ والاستفهام والنداء",
        "description": "Step into present/future verbs, Kana & Inna clause architecture, negation with Ma, interrogatives, vocatives, duals, and numbers.",
        "colorToken": "amber",
        "minWords": 3,
        "maxWords": 11,
        "lessons": [
            {
                "id": "t3-l1",
                "lessonNumber": 1,
                "title": "The Imperfect Tense (Al-Mudari') & Future (Sa-/Sawfa)",
                "arabicTitle": "الفِعْلُ المُضَارِعُ وَالِاسْتِقْبَالُ",
                "objective": "Read present/habitual/future verbs marked by prefixes (أَـ نَـ يَـ تَـ) and future particles سَـ / سَوْفَ.",
                "textbookRefs": ["Alan Jones L16", "Haywood & Nahmad Ch. 14"],
                "patterns": ["يَفْعُلُ / يَفْعِلُ / يَفْعَلُ", "سَـ / سَوْفَ + مُضَارِعٌ"],
                "keyGrammarPoints": [
                    "Imperfect verbs use the four prefixes أَ (I), نَ (we), يَ (he/they), تَ (you/she) and end in Dammah (-u) or ـُونَ in the indicative mood.",
                    "Prefixing سَـ (attached) or placing سَوْفَ before an imperfect verb explicitly locks the meaning to the future ('will / shall').",
                    "Because Arabic has aspect rather than strict tense, the Imperfect expresses ongoing, habitual, timeless truth, or future action."
                ],
                "matchFeatures": ["future_imperfect", "imperfect_indicative"],
                "targetMax": 50,
            },
            {
                "id": "t3-l2",
                "lessonNumber": 2,
                "title": "Kana & Past Nominal Predicates",
                "arabicTitle": "كَانَ وَأَخَوَاتُهَا",
                "objective": "Understand how كَانَ shifts a nominal sentence into the past or timeless state and puts its predicate into the Accusative.",
                "textbookRefs": ["Alan Jones L12", "Haywood & Nahmad Ch. 13"],
                "patterns": ["كَانَ + اسْمُهَا (مَرْفُوعٌ) + خَبَرُهَا (مَنْصُوبٌ)", "وَكَانَ ٱللَّهُ غَفُورًا رَّحِيمًا"],
                "keyGrammarPoints": [
                    "كَانَ keeps its subject in the Nominative (Raf') and puts its predicate (Khabar Kāna) into the Accusative (Nasb, e.g., غَفُورًا رَّحِيمًا).",
                    "In Quranic descriptions of Allah, كَانَ expresses eternal, unchanging reality ('Allah is ever All-Forgiving, Merciful').",
                    "كَانَ + Imperfect expresses continuous or habitual past ('they used to do')."
                ],
                "matchFeatures": ["kana_sisters"],
                "targetMax": 50,
            },
            {
                "id": "t3-l3",
                "lessonNumber": 3,
                "title": "Inna & Its Sisters (Emphasis Clauses)",
                "arabicTitle": "إِنَّ وَأَخَوَاتُهَا",
                "objective": "Recognize إِنَّ، أَنَّ، لَٰكِنَّ، لَعَلَّ، لَيْتَ، كَأَنَّ and their inverse case effect on nominal sentences.",
                "textbookRefs": ["Alan Jones L19", "Haywood & Nahmad Ch. 18"],
                "patterns": ["إِنَّ + اسْمُهَا (مَنْصُوبٌ) + خَبَرُهَا (مَرْفُوعٌ)", "إِنَّ ٱللَّهَ عَلِيمٌ حَكِيمٌ"],
                "keyGrammarPoints": [
                    "إِنَّ and its sisters do the EXACT opposite of كَانَ: they put the Subject into the Accusative (Nasb) and leave the Predicate Nominative (Raf').",
                    "When the subject of إِنَّ is a pronoun, it attaches directly as a suffix (إِنَّهُ، إِنَّهُمْ، إِنَّا، إِنِّى).",
                    "An emphatic Lām (لَامُ المُزَحْلَقَةِ) often attaches to the predicate of إِنَّ for double emphasis (إِنَّ ٱلْإِنسَٰنَ لَفِى خُسْرٍ)."
                ],
                "matchFeatures": ["inna_sisters"],
                "targetMax": 50,
            },
            {
                "id": "t3-l4",
                "lessonNumber": 4,
                "title": "Negation & The Versatile Particle Ma",
                "arabicTitle": "النَّفْيُ وَأَنْوَاعُ «مَا»",
                "objective": "Distinguish negative مَا ('not'), relative مَا ('that which / whatever'), and interrogative مَا ('what?').",
                "textbookRefs": ["Alan Jones L10", "Haywood & Nahmad Ch. 13 & 34"],
                "patterns": ["مَا + مَاضٍ (negation)", "مَا + جُمْلَةٌ (relative: that which)", "لَا + مُضَارِعٌ (present negation)"],
                "keyGrammarPoints": [
                    "مَا before a Perfect verb usually negates the past ('did not'), while لَا before an Imperfect verb negates the present/general truth ('does not').",
                    "Relative مَا ('what / that which') is one of the highest-frequency words in the Quran (e.g., يَعْلَمُ مَا تَفْعَلُونَ).",
                    "In Hijazi/Quranic Arabic, مَا can also negate a nominal sentence like لَيْسَ, taking a predicate introduced by بِـ (وَمَا رَبُّكَ بِظَلَّٰمٍ)."
                ],
                "matchFeatures": ["particle_ma"],
                "targetMax": 50,
            },
            {
                "id": "t3-l5",
                "lessonNumber": 5,
                "title": "Interrogatives & Rhetorical Questions",
                "arabicTitle": "أَدَوَاتُ الِاسْتِفْهَامِ",
                "objective": "Read Quranic questions opened by أَـ، هَلْ، مَنْ، مَاذَا، كَيْفَ، أَيْنَ، أَىُّ and rhetorical أَلَمْ / أَفَلَا.",
                "textbookRefs": ["Alan Jones L17", "Haywood & Nahmad Ch. 10 & App. C §2"],
                "patterns": ["هَلْ / أَـ (yes/no)", "أَلَمْ / أَفَلَا (rhetorical)", "كَيْفَ / أَيْنَ / مَنْ / مَاذَا"],
                "keyGrammarPoints": [
                    "Yes/no questions are introduced by أَـ (attached directly to the first word) or هَلْ (used only in positive questions, never before negation).",
                    "Rhetorical openings like أَلَمْ تَرَ ('Have you not seen?') and أَفَلَا تَعْقِلُونَ ('Will you not reason?') invite certain affirmation.",
                    "Interrogative مَا shortens to مَ after prepositions (عَمَّ = عن + ما, فِيمَ = في + ما, لِمَ = لـ + ما)."
                ],
                "matchFeatures": ["interrogatives"],
                "targetMax": 50,
            },
            {
                "id": "t3-l6",
                "lessonNumber": 6,
                "title": "The Vocative (Ya / Ya Ayyuha), Dual & Numbers",
                "arabicTitle": "النِّدَاءُ وَالمُثَنَّى وَالعَدَدُ",
                "objective": "Recognize direct address (يَٰٓأَيُّهَا، رَبَّنَا), Dual noun/verb endings (ـَانِ / ـَيْنِ), and Quranic numerals.",
                "textbookRefs": ["Alan Jones L13, L14, L29 & L31", "Haywood & Nahmad Ch. 16, 36–37"],
                "patterns": ["يَا + مُنَادَى / يَٰٓأَيُّهَا ٱلَّذِينَ", "ـَانِ (رَفْع) / ـَيْنِ (نَصْب وَجَرّ)"],
                "keyGrammarPoints": [
                    "Direct address uses يَا before an indefinite/Idafah noun (Accusative: يَٰعِبَادِى, رَبَّنَا) or يَٰٓأَيُّهَا before a noun with الـ (Nominative: يَٰٓأَيُّهَا ٱلنَّاسُ).",
                    "Arabic has a dedicated Dual grammatical number: nouns end in ـَانِ (Nom.) / ـَيْنِ (Acc./Gen.), and verbs take ـَا / ـَانِ.",
                    "Cardinal numbers 3–10 exhibit gender polarity (masculine number with feminine plural noun, feminine number with masculine plural noun)."
                ],
                "matchFeatures": ["vocative", "dual_numbers"],
                "targetMax": 50,
            },
        ],
    },
    {
        "tier": 4,
        "slug": "tier-4",
        "title": "Derived Verbs, Moods, Passive & Relatives",
        "arabicTitle": "الأفعال المزيدة والنصب والجزم والمجهول",
        "description": "Unlock the 10-form Arabic verb engine (Forms II–X), Subjunctive & Jussive moods, Imperatives, Passive voice, and Relative clauses.",
        "colorToken": "violet",
        "minWords": 4,
        "maxWords": 14,
        "lessons": [
            {
                "id": "t4-l1",
                "lessonNumber": 1,
                "title": "Derived Verb Forms II–IV (Causative & Intensive)",
                "arabicTitle": "الأَفْعَالُ المَزِيدَةُ (فَعَّلَ، فَاعَلَ، أَفْعَلَ)",
                "objective": "Decode Form II (فَعَّلَ intensive/causative), Form III (فَاعَلَ associative), and Form IV (أَفْعَلَ causative) plus their يُـ imperfects.",
                "textbookRefs": ["Alan Jones L15", "Haywood & Nahmad Ch. 19–20"],
                "patterns": ["II: فَعَّلَ / يُفَعِّلُ", "III: فَاعَلَ / يُفَاعِلُ", "IV: أَفْعَلَ / يُفْعِلُ"],
                "keyGrammarPoints": [
                    "Forms II, III, and IV ALL take a Dammah on their imperfect prefix (يُعَلِّمُ، يُقَاتِلُ، يُنزِلُ) — an instant visual giveaway!",
                    "Form II doubles the middle radical for intensity or causation (نَزَلَ 'came down' → نَزَّلَ 'sent down repeatedly/gradually').",
                    "Form IV prefixes أَـ in the perfect for direct causation (أَنزَلَ 'sent down', أَرْسَلَ 'dispatched', أَسْلَمَ 'submitted')."
                ],
                "matchFeatures": ["derived_forms_2_4"],
                "targetMax": 50,
            },
            {
                "id": "t4-l2",
                "lessonNumber": 2,
                "title": "Derived Verb Forms V–X (Reflexive & Seeking)",
                "arabicTitle": "الأَفْعَالُ المَزِيدَةُ (تَفَعَّلَ إلى اسْتَفْعَلَ)",
                "objective": "Recognize reflexive Form V/VI (تَـ), passive-reflexive Form VII (انْـ), Form VIII (اِفْتَعَلَ), and seeking Form X (اِسْتَفْعَلَ).",
                "textbookRefs": ["Alan Jones L15", "Haywood & Nahmad Ch. 21–23"],
                "patterns": ["V: تَفَعَّلَ", "VI: تَفَاعَلَ", "VII: اِنْفَعَلَ", "VIII: اِفْتَعَلَ", "X: اِسْتَفْعَلَ"],
                "keyGrammarPoints": [
                    "Form V (تَفَعَّلَ) is the reflexive of Form II (عَلَّمَ 'taught' → تَعَلَّمَ 'learned'); Form VI (تَفَاعَلَ) expresses mutual action (تَسَآءَلُوا۟ 'asked one another').",
                    "Form VIII inserts an infixed ت after the first root letter (اِتَّبَعَ، اِتَّقَىٰ، اِهْتَدَىٰ); watch for assimilation after emphatic letters!",
                    "Form X prefixes اِسْتَـ to mean 'seeking or considering' (غَفَرَ 'forgave' → اِسْتَغْفَرَ 'sought forgiveness'; نَسْتَعِينُ 'we seek help')."
                ],
                "matchFeatures": ["derived_forms_5_10"],
                "targetMax": 50,
            },
            {
                "id": "t4-l3",
                "lessonNumber": 3,
                "title": "The Subjunctive Mood (An, Lan, Kay, Hatta, Li-)",
                "arabicTitle": "نَصْبُ الفِعْلِ المُضَارِعِ",
                "objective": "Spot Subjunctive particles (أَنْ، لَنْ، كَيْ، حَتَّىٰ، لِـ) changing the imperfect ending from -u to -a or dropping the final Nūn.",
                "textbookRefs": ["Alan Jones L18", "Haywood & Nahmad Ch. 15"],
                "patterns": ["أَنْ / لَنْ / كَيْ / حَتَّىٰ / لِـ + يَفْعَلَ / يَفْعَلُوا۟"],
                "keyGrammarPoints": [
                    "Subjunctive replaces final Dammah (-u) with Fathah (-a) and drops the final ن from plural/2fs forms (يَفْعَلُونَ → أَن يَفْعَلُوا۟).",
                    "أَنْ ('that / to') builds verbal clauses; لَنْ ('will never') is emphatic future negation; لِـ / كَيْ ('in order that') express purpose.",
                    "Always distinguish أَنْ + Subjunctive verb from أَنَّ + Accusative noun/pronoun!"
                ],
                "matchFeatures": ["subjunctive_mood"],
                "targetMax": 50,
            },
            {
                "id": "t4-l4",
                "lessonNumber": 4,
                "title": "The Jussive Mood (Lam, Prohibition La, Indirect Commands)",
                "arabicTitle": "جَزْمُ الفِعْلِ المُضَارِعِ",
                "objective": "Read Jussive endings (Sukun or dropped Nūn/weak letter) after لَمْ ('did not'), prohibitive لَا ('do not!'), and لِـ / فَلْـ ('let him...').",
                "textbookRefs": ["Alan Jones L20", "Haywood & Nahmad Ch. 16"],
                "patterns": ["لَمْ + يَفْعَلْ (negated past)", "لَا + تَفْعَلْ / تَفْعَلُوا۟ (prohibition)", "فَلْيَفْعَلْ (indirect command)"],
                "keyGrammarPoints": [
                    "لَمْ + Jussive is the standard classical way to negate the past tense (لَمْ يَلِدْ وَلَمْ يُولَدْ = 'He neither begot nor was begotten').",
                    "Prohibition ('Do not...!') ALWAYS uses لَا + 2nd-person Jussive (لَا تَحْزَنْ، لَا تُفْسِدُوا۟).",
                    "Indirect 3rd-person commands ('Let them...') use لِـ or فَلْـ / وَلْـ + Jussive (فَلْيَعْبُدُوا۟)."
                ],
                "matchFeatures": ["jussive_mood"],
                "targetMax": 50,
            },
            {
                "id": "t4-l5",
                "lessonNumber": 5,
                "title": "The Imperative (Al-Amr) & Passive Voice (Al-Majhul)",
                "arabicTitle": "فِعْلُ الأَمْرِ وَالمَبْنِيُّ لِلْمَجْهُولِ",
                "objective": "Form direct commands from the Jussive stem and decode the internal u–i / u–a vowel melody of the Passive voice.",
                "textbookRefs": ["Alan Jones L32–33", "Haywood & Nahmad Ch. 17–18"],
                "patterns": ["اُفْعُلْ / اِفْعِلْ / اِفْعَلْ / قُلْ", "فُعِلَ (مَاضٍ مَجْهُول) / يُفْعَلُ (مُضَارِع مَجْهُول)"],
                "keyGrammarPoints": [
                    "The Imperative is built directly from the 2nd-person Jussive by dropping the تَـ prefix (and adding a helping Hamzat al-Wasl if the stem starts with a Sukun: اِقْرَأْ، اُعْبُدُوا۟).",
                    "The Passive voice uses an unmistakable internal vowel pattern: u–i in the Perfect (خُلِقَ 'was created', كُتِبَ 'was prescribed') and u–a in the Imperfect (يُقَالُ 'is said', تُرْجَعُونَ 'you will be returned').",
                    "Classical Arabic uses the passive only when the agent is left unstated; the former object becomes the Nominative Deputy Subject (نَائِبُ الفَاعِلِ)."
                ],
                "matchFeatures": ["imperative_mood", "passive_voice"],
                "targetMax": 50,
            },
            {
                "id": "t4-l6",
                "lessonNumber": 6,
                "title": "Relative Clauses (Alladhi / Man), Laysa & Temporal Idh/Idha",
                "arabicTitle": "المَوْصُولُ وَلَيْسَ وَإِذْ وَإِذَا",
                "objective": "Link clauses with ٱلَّذِى / ٱلَّذِينَ + resumptive pronoun, negate nominal sentences with لَيْسَ, and read temporal إِذْ / إِذَا.",
                "textbookRefs": ["Alan Jones L21 & L23", "Haywood & Nahmad Ch. 32 & 34"],
                "patterns": ["ٱلَّذِى / ٱلَّذِينَ + صِلَةُ المَوْصُولِ", "لَيْسَ + اسْمٌ + خَبَرٌ (مَنْصُوبٌ / بِـ)", "إِذْ (past) / إِذَا (future when)"],
                "keyGrammarPoints": [
                    "Relative pronouns (ٱلَّذِى، ٱلَّتِى، ٱلَّذِينَ) are used ONLY after a DEFINITE antecedent; after an indefinite noun, the relative clause joins directly with no pronoun!",
                    "لَيْسَ ('is not') conjugates in the Perfect form with present meaning and puts its predicate in the Accusative (or introduces it with بِـ).",
                    "إِذْ means 'when' in the past ('[Remember] when...'), whereas إِذَا means 'when / whenever' in the future (usually followed by a Perfect verb with future meaning!)."
                ],
                "matchFeatures": ["relatives_laysa_idh"],
                "targetMax": 50,
            },
        ],
    },
    {
        "tier": 5,
        "slug": "tier-5",
        "title": "Weak Verbs, Elatives & Accusative Syntax",
        "arabicTitle": "الأفعال المعتلة وأفعل التفضيل والمنصوبات",
        "description": "Master Arabic weak & irregular verb morphology (Hamzated, Assimilated, Doubled, Hollow, Defective), Elatives, Exceptives, and advanced Accusatives.",
        "colorToken": "rose",
        "minWords": 4,
        "maxWords": 17,
        "lessons": [
            {
                "id": "t5-l1",
                "lessonNumber": 1,
                "title": "Hamzated & Assimilated Verbs (Initial Wāw/Yāʾ)",
                "arabicTitle": "الفِعْلُ المَهْمُوزُ وَالمِثَالُ",
                "objective": "Trace Hamza seat changes (أَخَذَ، سَأَلَ، قَرَأَ، ءَامَنَ) and recognize how Assimilated verbs (وَجَدَ، وَعَدَ) drop initial و in the imperfect.",
                "textbookRefs": ["Alan Jones L22 & L24", "Haywood & Nahmad Ch. 25–27"],
                "patterns": ["وَجَدَ → يَجِدُ / وَعَدَ → يَعِدُ", "أَمَرَ / سَأَلَ / قَرَأَ / اِتَّخَذَ"],
                "keyGrammarPoints": [
                    "Hamza chooses its seat (ئ، ؤ، أ، ء) by vowel hierarchy: Kasrah > Dammah > Fathah > Sukun.",
                    "Assimilated verbs starting with و drop the و in the Imperfect and Imperative (وَجَدَ → يَجِدُ، وَعَدَ → يَعِدُ، وَهَبَ → يَهَبُ / هَبْ).",
                    "Watch the ultra-common Form VIII assimilation of أَخَذَ → اِتَّخَذَ ('took for oneself') and apocopated imperatives خُذْ، كُلْ، مُرْ."
                ],
                "matchFeatures": ["hamzated_assimilated_verbs"],
                "targetMax": 50,
            },
            {
                "id": "t5-l2",
                "lessonNumber": 2,
                "title": "Doubled & Hollow Verbs (Qala, Kana, Jaa, Dalla)",
                "arabicTitle": "الفِعْلُ المُضَعَّفُ وَالأَجْوَفُ",
                "objective": "Decode Doubled roots (ضَلَّ، مَسَّ، ظَنَّ) and high-frequency Hollow verbs (قَالَ، جَآءَ، شَآءَ، خَافَ) across vowel shortening.",
                "textbookRefs": ["Alan Jones L26 & L28", "Haywood & Nahmad Ch. 24 & 28"],
                "patterns": ["قَالَ / يَقُولُ / قُلْتُ / قُلْ", "جَآءَ / يَجِىٓءُ", "ضَلَّ / يَضِلُّ / ضَلَلْتُ"],
                "keyGrammarPoints": [
                    "Hollow verbs have a weak middle radical (و or ي) that appears as a long vowel (قَالَ/يَقُولُ) in open syllables and shortens before a consonant suffix (قُلْتُ، قُلْ، يَكُنْ).",
                    "Doubled verbs merge identical 2nd and 3rd radicals with a Shaddah whenever the 3rd radical carries a vowel (رَدَّ، ظَنَّ), and separate them before consonant suffixes (ظَنَنتُمْ).",
                    "In Hollow Jussive and Imperative, the long middle vowel drops to prevent two consecutive Sukuns (لَمْ يَكُنْ، لَا تَخَفْ، قُلْ)."
                ],
                "matchFeatures": ["doubled_hollow_verbs"],
                "targetMax": 50,
            },
            {
                "id": "t5-l3",
                "lessonNumber": 3,
                "title": "Defective & Doubly Weak Verbs (Final Wāw/Yāʾ)",
                "arabicTitle": "الفِعْلُ النَّاقِصُ وَاللَّفِيفُ",
                "objective": "Read final-weak verbs (دَعَا، هَدَىٰ، رَأَىٰ، أَتَىٰ، رَضِىَ، خَشِىَ) and spot how their final weak radical drops in the Jussive & Imperative.",
                "textbookRefs": ["Alan Jones L30", "Haywood & Nahmad Ch. 29–30"],
                "patterns": ["دَعَا / يَدْعُو / اُدْعُ", "هَدَىٰ / يَهْدِى / اِهْدِ", "رَأَىٰ / يَرَىٰ / لَمْ تَرَ"],
                "keyGrammarPoints": [
                    "Defective verbs end in a weak radical: Alif ṭawīlah (دَعَا) signals original و (يَدْعُو), while Alif maqṣūrah (هَدَىٰ، قَضَىٰ) signals original ي (يَهْدِى، يَقْضِى).",
                    "In the Jussive and Imperative, the final weak vowel is clipped completely, leaving only the matching short vowel (لَمْ تَرَ، اِهْدِنَا، فَصَلِّ).",
                    "رَأَىٰ ('saw') drops its medial Hamza across the entire Imperfect (يَرَىٰ، تَرَىٰ، نَرَىٰ)."
                ],
                "matchFeatures": ["defective_weak_verbs"],
                "targetMax": 50,
            },
            {
                "id": "t5-l4",
                "lessonNumber": 4,
                "title": "The Elative (Comparative & Superlative Af'alu)",
                "arabicTitle": "أَفْعَلُ التَّفْضِيلِ",
                "objective": "Distinguish Comparative ('greater than': أَفْعَلُ مِنْ) from Superlative ('the greatest': ٱلْأَفْعَلُ or أَفْعَلُ in Idafah).",
                "textbookRefs": ["Alan Jones L25", "Haywood & Nahmad Ch. 11 & 40"],
                "patterns": ["أَفْعَلُ مِنْ (comparative)", "أَفْعَلُ + مُضَافٌ إِلَيْهِ (superlative)", "خَيْرٌ مِنْ / شَرٌّ مِنْ"],
                "keyGrammarPoints": [
                    "The Elative pattern أَفْعَلُ is a Diptote (no Tanwin: أَكْبَرُ، أَعْلَمُ، أَحْسَنُ) and serves as both comparative and superlative depending on syntax.",
                    "Followed by مِنْ, it is comparative and invariable in gender/number (لَيْلَةُ ٱلْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ).",
                    "خَيْرٌ ('better/best') and شَرٌّ ('worse/worst') function as irregular elatives without the أَـ prefix."
                ],
                "matchFeatures": ["elative_comparative"],
                "targetMax": 50,
            },
            {
                "id": "t5-l5",
                "lessonNumber": 5,
                "title": "Exceptive Clauses (Illa & Ghayr)",
                "arabicTitle": "أُسْلُوبُ الِاسْتِثْنَاءِ (إِلَّا وَغَيْر)",
                "objective": "Master restrictive ('nothing except / only': مَا ... إِلَّا) and positive exceptive constructions with إِلَّا and غَيْر.",
                "textbookRefs": ["Alan Jones L27 & L34", "Haywood & Nahmad Ch. 51"],
                "patterns": ["مَا / لَا / إِنْ ... إِلَّا (حَصْر: only)", "جُمْلَةٌ مُثْبَتَةٌ + إِلَّا + مُسْتَثْنًى (مَنْصُوبٌ)", "غَيْرُ / غَيْرَ + مَجْرُورٌ"],
                "keyGrammarPoints": [
                    "In a negative sentence with no stated general group (مَا / لَا ... إِلَّا), the construction expresses restriction ('only'): وَمَا أَرْسَلْنَٰكَ إِلَّا رَحْمَةً.",
                    "In a positive complete sentence, the excepted noun after إِلَّا takes the Accusative case (Mustathnā Manṣūb).",
                    "غَيْر is a noun that takes the case of the excepted slot itself while putting the following noun into the Genitive (Idafah)."
                ],
                "matchFeatures": ["exceptive_illa"],
                "targetMax": 50,
            },
            {
                "id": "t5-l6",
                "lessonNumber": 6,
                "title": "Advanced Accusatives (Hal, Tamyiz, Maf'ul Mutlaq & La of Absolute Negation)",
                "arabicTitle": "المَنْصُوبَاتُ (الحَالُ وَالتَّمْيِيزُ وَالمَفْعُولُ المُطْلَقُ)",
                "objective": "Decode circumstantial Ḥāl, cognate Mafʿūl Muṭlaq, specification Tamyīz, fronted object إِيَّاكَ, and absolute negation لَا رَيْبَ.",
                "textbookRefs": ["Alan Jones L35", "Haywood & Nahmad Ch. 45"],
                "patterns": ["المَفْعُولُ المُطْلَقُ (فَتْحًا مُّبِينًا)", "الحَالُ (سُجَّدًا / مُخْلِصِينَ)", "لَا النَّافِيَةُ لِلْجِنْسِ (لَا رَيْبَ)", "إِيَّاكَ نَعْبُدُ"],
                "keyGrammarPoints": [
                    "Mafʿūl Muṭlaq places a verb's own Maṣdar in the Accusative to intensify or describe the action (كَلَّمَ ٱللَّهُ مُوسَىٰ تَكْلِيمًا).",
                    "Ḥāl is an indefinite Accusative participle/adjective describing the state of the subject or object during the verb ('while prostrating', 'sincerely').",
                    "لَا of Absolute Negation (لَا النَّافِيَةُ لِلْجِنْسِ) puts an indefinite singular noun in the Accusative WITHOUT Tanwin (لَا رَيْبَ، لَا إِلَٰهَ، لَا إِكْرَاهَ); إِيَّاكَ fronts the object for exclusivity ('You ALONE we worship')."
                ],
                "matchFeatures": ["advanced_accusatives"],
                "targetMax": 50,
            },
        ],
    },
    {
        "tier": 6,
        "slug": "tier-6",
        "title": "Conditionals, Energetic, Oaths & Classical Syntax",
        "arabicTitle": "الشرط والتوكيد والقسم والأساليب القرآنية",
        "description": "Master the pinnacle of Quranic grammar on crisp, readable passages (under 20 words): conditionals, Law/Lawla, Energetic mood, oaths, and classical rhetoric.",
        "colorToken": "teal",
        "minWords": 4,
        "maxWords": 20,
        "lessons": [
            {
                "id": "t6-l1",
                "lessonNumber": 1,
                "title": "Real Conditional Sentences (In, Man, Ma, Jawab al-Talab)",
                "arabicTitle": "جُمْلَةُ الشَّرْطِ (إِنْ، مَنْ، مَا)",
                "objective": "Track Protasis (Sharṭ) and Apodosis (Jawāb) in real conditionals, double Jussive verbs, and mandatory فَـ triggers.",
                "textbookRefs": ["Alan Jones L36", "Haywood & Nahmad Ch. 35"],
                "patterns": ["إِنْ / مَنْ / مَا + شَرْطٌ (مَاضٍ أَوْ مَجْزُومٌ) + جَوَابٌ (مَجْزُومٌ أَوْ فَـ)"],
                "keyGrammarPoints": [
                    "Conditional particles إِنْ ('if'), مَنْ ('whoever'), and مَا ('whatever') govern BOTH clauses, placing imperfect verbs in the Jussive (or Perfect with future meaning).",
                    "The result clause (Jawāb) MUST be introduced by فَـ whenever it is a nominal sentence, imperative, or begins with قَدْ، سَـ، سَوْفَ، لَنْ، مَا، or إِنَّ.",
                    "Jawāb al-Ṭalab: an Imperative followed directly by a Jussive expresses an implied conditional ('Remember Me, [and] I will remember you': فَٱذْكُرُونِى أَذْكُرْكُمْ)."
                ],
                "matchFeatures": ["real_conditionals"],
                "targetMax": 50,
            },
            {
                "id": "t6-l2",
                "lessonNumber": 2,
                "title": "Hypothetical Conditionals (Law & Lawla)",
                "arabicTitle": "لَوْ وَوَلَوْ وَلَوْلَا",
                "objective": "Read contrary-to-fact conditionals with لَوْ ... لَـ ('if it had been ... surely ...') and the two Quranic uses of لَوْلَا.",
                "textbookRefs": ["Alan Jones L36 & L38", "Haywood & Nahmad Ch. 35"],
                "patterns": ["لَوْ + مَاضٍ + لَـ + مَاضٍ", "لَوْلَا + اسْمٌ مَرْفُوعٌ ('were it not for')", "لَوْلَا + فِعْلٌ ('why not?')"],
                "keyGrammarPoints": [
                    "لَوْ introduces unreal/hypothetical conditions (never triggers Jussive) and typically marks its positive result clause with لَـ (لَوْ شَآءَ رَبُّكَ لَجَعَلَ...).",
                    "لَوْلَا followed by a Nominative noun means 'Were it not for X...' (with an implied predicate 'existing').",
                    "لَوْلَا followed by a verb means 'Why not...?' (urgent rhetorical rebuke: لَوْلَا تَسْتَغْفِرُونَ ٱللَّهَ)."
                ],
                "matchFeatures": ["hypothetical_law_lawla"],
                "targetMax": 50,
            },
            {
                "id": "t6-l3",
                "lessonNumber": 3,
                "title": "The Energetic Mood (Nun al-Tawkid) & Quranic Oaths",
                "arabicTitle": "نُونُ التَّوْكِيدِ وَأُسْلُوبُ القَسَمِ",
                "objective": "Decode emphatic לَـ...ـنَّ Energetic verbs ('you shall most surely...') and oath openings (تَٱللَّهِ، لَآ أُقْسِمُ، فَوَرَبِّكَ).",
                "textbookRefs": ["Alan Jones L39", "Haywood & Nahmad Ch. 16 & 50"],
                "patterns": ["لَـ + مُضَارِعٌ + ـنَّ (نُونُ التَّوْكِيدِ الثَّقِيلَةِ)", "وَالْـ / تَٱللَّهِ / لَآ أُقْسِمُ + جَوَابُ القَسَمِ"],
                "keyGrammarPoints": [
                    "The Energetic mood combines prefixed لَـ with suffixed heavy ـنَّ (or rare light ـنْ / ـًۢا as in لَنَسْفَعًۢا) to express solemn certainty.",
                    "Oaths take the Genitive particle وَـ، بِـ، or تَـ (تَٱللَّهِ) and answer with إِنَّ, لَقَدْ, or an Energetic verb.",
                    "In لَآ أُقْسِمُ, classical grammarians read لَا as intensifying the solemn oath ('I do indeed swear by...')."
                ],
                "matchFeatures": ["energetic_oaths"],
                "targetMax": 45,
            },
            {
                "id": "t6-l4",
                "lessonNumber": 4,
                "title": "Special Quranic Constructions (Asa, La'alla, Ma Kana + Lam al-Juhud)",
                "arabicTitle": "عَسَىٰ وَلَعَلَّ وَلَامُ الجُحُودِ",
                "objective": "Master hope/expectation with عَسَىٰ & لَعَلَّ and emphatic denial with مَا كَانَ ... لِـ (Lām al-Juḥūd).",
                "textbookRefs": ["Alan Jones L37 & L40", "Haywood & Nahmad Ch. 32"],
                "patterns": ["عَسَىٰ رَبُّكُمْ أَن يَرْحَمَكُمْ", "لَعَلَّكُمْ تَتَّقُونَ", "وَمَا كَانَ ٱللَّهُ لِيُعَذِّبَهُمْ"],
                "keyGrammarPoints": [
                    "عَسَىٰ ('it may be / perhaps') is a defective perfect-only verb whose predicate is an أَنْ + Subjunctive clause; when ascribed to Allah it signals assured hope.",
                    "In the Quran, لَعَلَّ ('so that / in order that') very often expresses purpose rather than mere doubt.",
                    "Lām al-Juḥūd (مَا كَانَ ... لِـ + Subjunctive) expresses absolute impossibility or categorical negation ('It was never for Allah to...')."
                ],
                "matchFeatures": ["special_asa_makana"],
                "targetMax": 45,
            },
            {
                "id": "t6-l5",
                "lessonNumber": 5,
                "title": "Verbs of Praise, Blame & Wonder (Ni'ma, Bi'sa, Sa'a, Ta'ajjub)",
                "arabicTitle": "أَفْعَالُ المَدْحِ وَالذَّمِّ وَالتَّعَجُّبِ",
                "objective": "Recognize rigid classical verbs of praise (نِعْمَ), blame (بِئْسَ، سَآءَ), and exclamation of wonder (مَا أَفْعَلَهُ / أَفْعِلْ بِهِ).",
                "textbookRefs": ["Alan Jones L40", "Haywood & Nahmad Ch. 32"],
                "patterns": ["نِعْمَ ٱلْمَوْلَىٰ وَنِعْمَ ٱلنَّصِيرُ", "بِئْسَ ٱلْمَصِيرُ / سَآءَ مَثَلًا", "مَآ أَكْفَرَهُ / أَسْمِعْ بِهِمْ"],
                "keyGrammarPoints": [
                    "نِعْمَ ('how excellent is!') and بِئْسَ ('how evil is!') are frozen perfect verbs (no imperfect or imperative) followed by a definite generic subject or Accusative Tamyīz.",
                    "سَآءَ ('how evil!') works like بِئْسَ and frequently introduces rhetorical condemnation.",
                    "Verbs of Wonder (Taʿajjub) take two fixed templates: مَا أَفْعَلَ + Accusative (مَآ أَصْبَرَهُمْ) or أَفْعِلْ بِـ (أَسْمِعْ بِهِمْ وَأَبْصِرْ)."
                ],
                "matchFeatures": ["praise_blame_wonder"],
                "targetMax": 45,
            },
            {
                "id": "t6-l6",
                "lessonNumber": 6,
                "title": "Synthesizing Complex Classical Quranic Syntax",
                "arabicTitle": "التَّرَاكِيبُ النَّحْوِيَّةُ المُتَقَدِّمَةُ",
                "objective": "Read complete, richly layered 10–20 word verses combining conditionals, weak verbs, emphasis, and rhetorical symmetry without bloated passage length.",
                "textbookRefs": ["Alan Jones L34–40", "Haywood & Nahmad Ch. 45–51 & App. C"],
                "patterns": ["تَرْكِيبٌ نَحْوِيٌّ مُتَكَامِلٌ (شَرْط + تَوْكِيد + إِعْرَاب)"],
                "keyGrammarPoints": [
                    "Break every 12–20 word verse into clause boundaries: Main Clause, Relative/Conditional Clause, and Circumstantial/Purpose Clause.",
                    "Track coreference pronouns (ـهُ، ـهُمْ، ـهَا) back to their antecedents across clauses.",
                    "Notice how every single word ending (I'rab) resolves ambiguity even when Quranic word order shifts for rhetorical emphasis."
                ],
                "matchFeatures": ["real_conditionals", "hypothetical_law_lawla", "energetic_oaths", "special_asa_makana", "exceptive_illa"],
                "targetMax": 50,
            },
        ],
    },
]

# Pedagogical minimum tier floor by textbook feature
FEATURE_MIN_TIER = {
    # Tier 6 features
    "real_conditionals": 6,
    "hypothetical_law_lawla": 6,
    "energetic_oaths": 6,
    "special_asa_makana": 6,
    "praise_blame_wonder": 6,
    # Tier 5 features
    "hamzated_assimilated_verbs": 5,
    "doubled_hollow_verbs": 5,
    "defective_weak_verbs": 5,
    "elative_comparative": 5,
    "exceptive_illa": 5,
    "advanced_accusatives": 5,
    # Tier 4 features
    "derived_forms_2_4": 4,
    "derived_forms_5_10": 4,
    "subjunctive_mood": 4,
    "jussive_mood": 4,
    "imperative_mood": 4,
    "passive_voice": 4,
    "relatives_laysa_idh": 4,
    # Tier 3 features
    "future_imperfect": 3,
    "imperfect_indicative": 3,
    "kana_sisters": 3,
    "inna_sisters": 3,
    "particle_ma": 3,
    "interrogatives": 3,
    "vocative": 3,
    "dual_numbers": 3,
    # Tier 2 features
    "sound_plurals": 2,
    "demonstratives": 2,
    "perfect_form1": 2,
    "independent_pronouns": 2,
}

# Hard rules that disqualify a verse from Tier 1 (keep T1 genuinely beginner-friendly)
T1_DISQUALIFY_FEATURES = {
    "real_conditionals", "hypothetical_law_lawla", "energetic_oaths",
    "special_asa_makana", "praise_blame_wonder",
    "doubled_hollow_verbs", "defective_weak_verbs", "elative_comparative",
    "exceptive_illa", "subjunctive_mood", "jussive_mood", "passive_voice",
    "derived_forms_5_10", "future_imperfect", "kana_sisters", "relatives_laysa_idh",
}

T1_DISQUALIFY_EXISTING_RULES = {
    "madd_lazim", "madd_muttasil", "waqf_lazim", "waqf_muanaqah",
    "sajdah", "iqlab", "conditional_sentence", "energetic_mood",
}

def compute_pedagogical_tier(v: Dict[str, Any], feats: Set[str]) -> int:
    wc = v["metrics"]["wordCount"]
    existing = set(v.get("detectedRuleIds", []))
    key = v["alislamKey"]

    # Iconic T1 starters that every learner should read in Tier 1
    if key in {"1:1", "1:2", "112:3", "55:6", "101:3", "109:7", "94:7", "103:3"}:
        return 1
    if key in {"112:2", "1:6", "114:2", "113:2", "108:3", "108:4", "102:2", "55:7"}:
        return 2

    # Check highest textbook grammar feature tier
    max_feat_tier = 1
    for f in feats:
        ft = FEATURE_MIN_TIER.get(f, 1)
        if ft > max_feat_tier:
            max_feat_tier = ft

    # Tier 1 strict gate: 2-6 words, zero advanced grammar/weak verbs/passive/Laysa/future, zero Waqf pauses
    if (
        2 <= wc <= 6
        and not (feats & T1_DISQUALIFY_FEATURES)
        and not (existing & T1_DISQUALIFY_EXISTING_RULES)
        and v["metrics"].get("pauseMarkCount", 0) == 0
        and max_feat_tier <= 3
        and v["complexityScore"] <= 36.0
    ):
        # Keep pure short sentences (no Kana/Inna/Imperfect unless ultra-simple 2-5w)
        if not (feats & {"inna_sisters", "imperfect_indicative", "interrogatives", "vocative", "dual_numbers"}):
            return 1
        if wc <= 4 and v["complexityScore"] <= 26.0:
            return 1

    # Length-guided baseline + grammar floor
    if wc <= 5:
        len_tier = 2
    elif wc <= 8:
        len_tier = 2
    elif wc <= 11:
        len_tier = 3
    elif wc <= 14:
        len_tier = 4
    elif wc <= 17:
        len_tier = 5
    else:
        len_tier = 6

    tier = max(max_feat_tier, len_tier)

    if tier == 6 and max_feat_tier < 6 and wc < 15:
        tier = 5
    return max(1, min(6, tier))


def enrich_rules_catalog(rules_catalog: Dict[str, Any], knowledge: Dict[str, Any]) -> Dict[str, Any]:
    """Add key textbook rules from Alan Jones & Haywood/Nahmad if not already present,
    and attach textbook citations to existing rules."""
    existing_ids = {r["id"] for r in rules_catalog["rules"]}

    # Textbook reference annotations for existing rules
    REF_MAP = {
        "harakat_fathah": "Alan Jones Alphabet · Haywood & Nahmad Ch. 1",
        "harakat_kasrah": "Alan Jones Alphabet · Haywood & Nahmad Ch. 1",
        "harakat_dammah": "Alan Jones Alphabet · Haywood & Nahmad Ch. 1",
        "sukun": "Alan Jones Alphabet · Haywood & Nahmad Ch. 1",
        "shaddah": "Alan Jones Alphabet · Haywood & Nahmad Ch. 1",
        "tanwin_fath": "Alan Jones L3 · Haywood & Nahmad Ch. 4",
        "tanwin_damm": "Alan Jones L3 · Haywood & Nahmad Ch. 4",
        "tanwin_kasr": "Alan Jones L3 · Haywood & Nahmad Ch. 4",
        "shamsiyyah": "Alan Jones L1 · Haywood & Nahmad Ch. 2",
        "qamariyyah": "Alan Jones L1 · Haywood & Nahmad Ch. 2",
        "hamzat_wasl": "Alan Jones Alphabet · Haywood & Nahmad Ch. 1",
        "idafah": "Alan Jones L7 · Haywood & Nahmad Ch. 8",
        "nominal_sentence": "Alan Jones L1 · Haywood & Nahmad Ch. 2",
        "verbal_sentence": "Alan Jones L8 · Haywood & Nahmad Ch. 12",
        "kana_sisters": "Alan Jones L12 & L38 · Haywood & Nahmad Ch. 13 & 32",
        "inna_sisters": "Alan Jones L19 · Haywood & Nahmad Ch. 18",
        "interrogative": "Alan Jones L17 · Haywood & Nahmad Ch. 10 & App. C",
        "vocative": "Alan Jones L29 · Haywood & Nahmad Ch. 16 & 50",
        "negation": "Alan Jones L10, L20–21 · Haywood & Nahmad Ch. 16 & 32",
        "conditional": "Alan Jones L36 & L38 · Haywood & Nahmad Ch. 35",
        "relative_clause": "Alan Jones L23 · Haywood & Nahmad Ch. 34",
        "derived_verbs": "Alan Jones L15 · Haywood & Nahmad Ch. 19–23",
    }

    for r in rules_catalog["rules"]:
        if r["id"] in REF_MAP and "textbookRef" not in r:
            r["textbookRef"] = REF_MAP[r["id"]]

    # Add high-value textbook rules missing from the original 51-rule catalog
    NEW_TEXTBOOK_RULES = [
        {
            "id": "textbook_three_cases",
            "category": "nahw",
            "tier": 2,
            "title": "The Three Cases (Raf', Nasb, Jarr)",
            "arabicTitle": "الإِعْرَابُ (الرَّفْعُ وَالنَّصْبُ وَالجَرُّ)",
            "symbol": "ـُ / ـَ / ـِ",
            "shortSummary": "Final vowel endings identify whether a noun is the Subject (Raf'), Direct Object (Nasb), or after a Preposition/Idafah (Jarr).",
            "explanation": "From Alan Jones (L3) & Haywood/Nahmad (Ch. 4): Arabic is an inflected language where case endings carry sentence structure. Nominative (-u/-un) marks subjects and nominal predicates; Accusative (-a/-an) marks direct objects, adverbs, and Khabar Kana; Genitive (-i/-in) follows every preposition and serves as the second term of Idafah.",
            "howToSpot": "Look at the final vowel on every noun: Dammah (-u/-un) = Subject; Fathah (-a/-an) = Object/Adverb; Kasrah (-i/-in) = after preposition or Muḍāf Ilayhi.",
            "pronunciationGuide": "Pronounce full case endings in connected recitation; in pause (Waqf) at the end of a verse, short vowels and Tanwin drop except Fathatan (-an), which becomes a long -ā.",
            "colorToken": "sky",
            "textbookRef": "Alan Jones L3 · Haywood & Nahmad Ch. 4",
            "examples": [
                {"arabic": "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ", "highlight": "ٱلْحَمْدُ ... لِلَّهِ", "transliteration": "al-ḥamdu li-llāhi rabbi l-ʿālamīn", "meaning": "Praise (Nom.) is to Allah (Gen.), Lord (Gen.) of the worlds.", "alislamKey": "1:2"}
            ],
            "relatedRuleIds": ["tanwin_damm", "tanwin_fath", "tanwin_kasr"]
        },
        {
            "id": "textbook_subjunctive_jussive",
            "category": "nahw",
            "tier": 4,
            "title": "Subjunctive & Jussive Verb Moods",
            "arabicTitle": "نَصْبُ وَجَزْمُ الفِعْلِ المُضَارِعِ",
            "symbol": "أَنْ يَفْعَلَ / لَمْ يَفْعَلْ",
            "shortSummary": "Particles like أَنْ/لَنْ put imperfect verbs in the Subjunctive (-a), while لَمْ/لَا/إِنْ clip them into the Jussive (Sukun or dropped Nūn).",
            "explanation": "From Alan Jones (L18, L20) & Haywood/Nahmad (Ch. 15–16): The Arabic Imperfect has three primary moods. Indicative (-u) states facts; Subjunctive (-a, triggered by أَنْ، لَنْ، كَيْ، حَتَّىٰ، لِـ) expresses intention, 'that', or 'will never'; Jussive (Sukun, triggered by لَمْ، لَمَّا، prohibitive لَا، indirect command لِـ، and conditionals) negates the past, forbids actions, or builds conditionals.",
            "howToSpot": "Scan immediately before any imperfect verb for أَنْ/لَنْ/لِـ (Subjunctive: final Fathah or dropped ن) or لَمْ/لَا/فَلْـ (Jussive: final Sukun, dropped ن, or clipped weak vowel).",
            "pronunciationGuide": "Hold crisp Sukun on Jussive verb endings; when followed by Hamzat al-Wasl, a Jussive Sukun takes a temporary connecting Kasrah (لَمْ يَكُنِ ٱلَّذِينَ).",
            "colorToken": "violet",
            "textbookRef": "Alan Jones L18 & L20 · Haywood & Nahmad Ch. 15–16",
            "examples": [
                {"arabic": "لَمْ يَلِدْ وَلَمْ يُولَدْ", "highlight": "لَمْ يَلِدْ", "transliteration": "lam yalid wa-lam yūlad", "meaning": "He neither begets nor is born.", "alislamKey": "112:4"}
            ],
            "relatedRuleIds": []
        },
        {
            "id": "textbook_passive_voice",
            "category": "sarf",
            "tier": 4,
            "title": "The Passive Voice (Al-Majhul)",
            "arabicTitle": "الفِعْلُ المَبْنِيُّ لِلْمَجْهُولِ",
            "symbol": "فُعِلَ / يُفْعَلُ",
            "shortSummary": "Internal vowel melodies u–i (Past) and u–a (Present) turn any transitive verb passive without auxiliary verbs.",
            "explanation": "From Alan Jones (L33) & Haywood/Nahmad (Ch. 18): Arabic forms the passive internally. In the Perfect, vowel the verb u–i (خَلَقَ 'created' → خُلِقَ 'was created'; كَتَبَ → كُتِبَ 'was prescribed'). In the Imperfect, vowel the prefix with u and the penultimate letter with a (يُقَالُ 'is said', تُرْجَعُونَ 'you will be returned').",
            "howToSpot": "A Dammah on the first letter of a Perfect verb (كُتِبَ، قُتِلَ، خُلِقَ) or Dammah-prefix + Fathah-stem on an Imperfect verb (يُؤْمَرُونَ، يُظْلَمُونَ).",
            "pronunciationGuide": "Pronounce the opening Dammah clearly — changing a single vowel from كَتَبَ (kataba) to كُتِبَ (kutiba) flips active to passive.",
            "colorToken": "rose",
            "textbookRef": "Alan Jones L33 · Haywood & Nahmad Ch. 18",
            "examples": [
                {"arabic": "كُتِبَ عَلَيْكُمُ ٱلصِّيَامُ", "highlight": "كُتِبَ", "transliteration": "kutiba ʿalaykumu ṣ-ṣiyām", "meaning": "Fasting has been prescribed for you.", "alislamKey": "2:184"}
            ],
            "relatedRuleIds": []
        },
        {
            "id": "textbook_weak_verbs",
            "category": "sarf",
            "tier": 5,
            "title": "Weak & Irregular Verbs (Hollow, Defective, Doubled, Assimilated)",
            "arabicTitle": "الأَفْعَالُ المُعْتَلَّةُ وَالمُضَعَّفَةُ",
            "symbol": "قَالَ / هَدَىٰ / وَجَدَ / ضَلَّ",
            "shortSummary": "Roots containing و, ي, Hamza, or doubled radicals undergo predictable vowel shortening and contraction.",
            "explanation": "From Alan Jones (L22, L24, L26, L28, L30) & Haywood/Nahmad (Ch. 24–30): Weak verbs follow systematic phonetic rules: Assimilated (وَعَدَ → يَعِدُ) drop initial و; Hollow (قَالَ/يَقُولُ/قُلْ) shorten their middle long vowel before Sukun; Defective (دَعَا/يَدْعُو، هَدَىٰ/يَهْدِى) clip their final vowel in Jussive/Imperative; Doubled (ضَلَّ/ضَلَلْتُ) merge identical radicals with Shaddah.",
            "howToSpot": "Look for seemingly 'two-letter' verbs (قُلْ، يَكُنْ، لَمْ تَرَ، هَبْ) or verbs ending in Alif/Alif Maqṣūrah (دَعَا، هَدَىٰ) — always reconstruct the 3rd root letter!",
            "pronunciationGuide": "Keep shortened vowels crisp (قُلْ qul, not qūl) and preserve the full two-beat Shaddah on doubled roots (ضَلَّ ḍalla).",
            "colorToken": "rose",
            "textbookRef": "Alan Jones L22–30 · Haywood & Nahmad Ch. 24–30",
            "examples": [
                {"arabic": "قُلْ هُوَ ٱللَّهُ أَحَدٌ", "highlight": "قُلْ", "transliteration": "qul huwa llāhu aḥad", "meaning": "Say, 'He is Allah, One.'", "alislamKey": "112:2"}
            ],
            "relatedRuleIds": []
        },
        {
            "id": "textbook_elative_exceptive",
            "category": "nahw",
            "tier": 5,
            "title": "Elatives (Af'alu) & Exceptive Clauses (Illa)",
            "arabicTitle": "أَفْعَلُ التَّفْضِيلِ وَالِاسْتِثْنَاءُ",
            "symbol": "أَفْعَلُ مِنْ / مَا ... إِلَّا",
            "shortSummary": "Express 'greater/greatest' with Diptote أَفْعَلُ and 'only / except' with إِلَّا and غَيْر.",
            "explanation": "From Alan Jones (L25, L27) & Haywood/Nahmad (Ch. 40, 51): Pattern أَفْعَلُ (أَكْبَرُ، أَعْلَمُ، أَحْسَنُ) plus irregular خَيْرٌ/شَرٌّ forms comparatives (with مِنْ) and superlatives (with الـ or Idafah). Negative + إِلَّا creates rhetorical restriction ('nothing except / only').",
            "howToSpot": "Diptote أَفْعَلُ without Tanwin followed by مِنْ or a genitive noun; or negation (مَا/لَا/إِنْ) paired later in the clause with إِلَّا.",
            "pronunciationGuide": "Do not add Tanwin to Elatives on the أَفْعَلُ pattern (read أَكْبَرُ akbaru, never akbarun).",
            "colorToken": "rose",
            "textbookRef": "Alan Jones L25 & L27 · Haywood & Nahmad Ch. 40 & 51",
            "examples": [
                {"arabic": "لَيْلَةُ ٱلْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ", "highlight": "خَيْرٌ مِّنْ", "transliteration": "laylatu l-qadri khayrun min alfi shahr", "meaning": "The Night of Decree is better than a thousand months.", "alislamKey": "97:4"}
            ],
            "relatedRuleIds": []
        },
        {
            "id": "textbook_advanced_accusatives",
            "category": "nahw",
            "tier": 5,
            "title": "Advanced Accusatives (Hal, Tamyiz, Maf'ul Mutlaq, Absolute La)",
            "arabicTitle": "الحَالُ وَالتَّمْيِيزُ وَالمَفْعُولُ المُطْلَقُ",
            "symbol": "ـًا / لَا رَيْبَ / إِيَّاكَ",
            "shortSummary": "Accusative nouns go far beyond direct objects: they convey manner (Hal), emphasis (Maf'ul Mutlaq), specification (Tamyiz), and categorical denial.",
            "explanation": "From Alan Jones (L35) & Haywood/Nahmad (Ch. 45): Arabic uses the Accusative case as its adverbial powerhouse. Mafʿūl Muṭlaq echoes the verb's own Maṣdar for emphasis; Ḥāl describes the condition during an action; Tamyīz clarifies an ambiguous quantity/quality; لَا النَّافِيَةُ لِلْجِنْسِ negates an entire category (لَا رَيْبَ = 'no doubt whatsoever').",
            "howToSpot": "Indefinite Accusative nouns/participles answering 'how?' (Ḥāl), 'in what respect?' (Tamyīz), or echoing the verb's root (Mafʿūl Muṭlaq); or لَا + indefinite singular noun ending in bare Fathah (ـَ).",
            "pronunciationGuide": "Notice that لَا رَيْبَ (lā rayba) has NO Tanwin — that missing Tanwin is the signature of absolute categorical negation.",
            "colorToken": "rose",
            "textbookRef": "Alan Jones L35 · Haywood & Nahmad Ch. 45",
            "examples": [
                {"arabic": "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", "highlight": "إِيَّاكَ", "transliteration": "iyyāka naʿbudu wa-iyyāka nastaʿīn", "meaning": "You alone we worship and You alone we ask for help.", "alislamKey": "1:5"}
            ],
            "relatedRuleIds": []
        },
        {
            "id": "textbook_conditionals_energetic",
            "category": "nahw",
            "tier": 6,
            "title": "Conditionals (In, Law, Lawla) & Energetic Mood (Nun al-Tawkid)",
            "arabicTitle": "الشَّرْطُ وَلَوْلَا وَنُونُ التَّوْكِيدِ",
            "symbol": "إِنْ ... فَـ / لَوْ ... لَـ / لَـ...ـنَّ",
            "shortSummary": "Master real & hypothetical conditional architectures plus solemn Energetic verbs and Quranic oaths.",
            "explanation": "From Alan Jones (L36, L38, L39, L40) & Haywood/Nahmad (Ch. 16, 32, 35, 50): Real conditionals (إِنْ، مَنْ، مَا) govern two clauses in the Jussive/Perfect and introduce non-verbal results with فَـ. Hypothetical لَوْ marks results with لَـ; لَوْلَا means 'were it not for' (before nouns) or 'why not?' (before verbs). Energetic verbs (لَـ + verb + ـنَّ) deliver solemn oath certainty.",
            "howToSpot": "Clause pairs opened by إِنْ/مَنْ/لَوْ/لَوْلَا followed by فَـ or لَـ; or verbs framed by opening لَـ and suffixed doubled ـنَّ (لَتُسْـَٔلُنَّ، لَيَطْغَىٰ).",
            "pronunciationGuide": "Hold full two-beat Ghunnah nasalization on the doubled Nūn al-Tawkīd (ـنَّ) in Energetic verbs.",
            "colorToken": "teal",
            "textbookRef": "Alan Jones L36–40 · Haywood & Nahmad Ch. 16, 32, 35, 50",
            "examples": [
                {"arabic": "فَٱذْكُرُونِىٓ أَذْكُرْكُمْ وَٱشْكُرُوا۟ لِى وَلَا تَكْفُرُونِ", "highlight": "فَٱذْكُرُونِىٓ أَذْكُرْكُمْ", "transliteration": "fa-dhkurūnī adhkurkum", "meaning": "So remember Me; I will remember you.", "alislamKey": "2:153"}
            ],
            "relatedRuleIds": []
        },
    ]

    for nr in NEW_TEXTBOOK_RULES:
        if nr["id"] not in existing_ids:
            rules_catalog["rules"].append(nr)
            existing_ids.add(nr["id"])

    rules_catalog["version"] = "2.0.0"
    rules_catalog["generatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return rules_catalog


def main() -> None:
    raw = json.load(open(FULL_VERSES_PATH, encoding="utf-8"))
    knowledge = json.load(open(KNOWLEDGE_PATH, encoding="utf-8"))
    rules_catalog = json.load(open(RULES_CATALOG_PATH, encoding="utf-8"))

    all_unique = [v for v in raw["verses"] if not v.get("isRepeatedBismillah")]
    print(f"Loaded {len(all_unique)} unique Quran verses.")

    # Step 1: Filter to strictly standalone, complete, meaningful verses (<= 20 words)
    vetted: List[Tuple[Dict[str, Any], Set[str], int]] = []
    for v in all_unique:
        if not is_standalone_meaningful(v):
            continue
        feats = detect_textbook_features(v)
        tier = compute_pedagogical_tier(v, feats)
        # Enforce per-tier word count cap so NO lesson ever has super-long passages
        cfg = TIER_CONFIGS[tier - 1]
        wc = v["metrics"]["wordCount"]
        if wc < cfg["minWords"] or wc > cfg["maxWords"]:
            # Try placing in the nearest higher tier whose word budget fits (never above T6 max 20w)
            placed = False
            for alt_t in range(tier + 1, 7):
                alt_cfg = TIER_CONFIGS[alt_t - 1]
                if alt_cfg["minWords"] <= wc <= alt_cfg["maxWords"]:
                    tier = alt_t
                    placed = True
                    break
            if not placed:
                continue
        vetted.append((v, feats, tier))

    print(f"Vetted standalone meaningful verses (2–20w): {len(vetted)}")
    by_tier_pool: Dict[int, List[Tuple[Dict[str, Any], Set[str]]]] = defaultdict(list)
    for v, feats, tier in vetted:
        by_tier_pool[tier].append((v, feats))

    for t in range(1, 7):
        wcs = [v["metrics"]["wordCount"] for v, _ in by_tier_pool[t]]
        print(f"  Pool T{t}: {len(wcs)} verses | wc min={min(wcs) if wcs else 0} max={max(wcs) if wcs else 0}")

    # Step 2: Assign verses to the 36 textbook lessons (6 per tier), shortest & simplest first
    tier_outputs: Dict[int, Dict[str, Any]] = {}
    all_selected_verses: List[Dict[str, Any]] = []
    global_rank = 0
    rule_counts: Counter = Counter()

    # Map textbook features to enriched rule IDs so every verse links cleanly into Rules Guide
    FEATURE_TO_RULE_ID = {
        "tanwin_cases": "textbook_three_cases",
        "subjunctive_mood": "textbook_subjunctive_jussive",
        "jussive_mood": "textbook_subjunctive_jussive",
        "passive_voice": "textbook_passive_voice",
        "hamzated_assimilated_verbs": "textbook_weak_verbs",
        "doubled_hollow_verbs": "textbook_weak_verbs",
        "defective_weak_verbs": "textbook_weak_verbs",
        "elative_comparative": "textbook_elative_exceptive",
        "exceptive_illa": "textbook_elative_exceptive",
        "advanced_accusatives": "textbook_advanced_accusatives",
        "real_conditionals": "textbook_conditionals_energetic",
        "hypothetical_law_lawla": "textbook_conditionals_energetic",
        "energetic_oaths": "textbook_conditionals_energetic",
        "special_asa_makana": "textbook_conditionals_energetic",
        "praise_blame_wonder": "textbook_conditionals_energetic",
    }

    for cfg in TIER_CONFIGS:
        t = cfg["tier"]
        pool = by_tier_pool[t]
        # Sort pool shortest -> fewest rules -> lowest complexity score -> curated priority
        pool.sort(
            key=lambda item: (
                0 if item[0]["alislamKey"] in CURATED_COMPLETE_OVERRIDES else 1,
                item[0]["metrics"]["wordCount"],
                len(item[0].get("detectedRuleIds", [])),
                item[0]["complexityScore"],
                item[0]["surah"],
                item[0]["alislamAyah"],
            )
        )

        used_keys: Set[str] = set()
        lesson_buckets: Dict[str, List[Tuple[Dict[str, Any], Set[str]]]] = {
            ls["id"]: [] for ls in cfg["lessons"]
        }

        # Pass A: Specific feature lessons first (lessons 1..5 or specific matchers before fallback)
        specific_lessons = cfg["lessons"][:-1] if t in (1, 6) else cfg["lessons"]
        fallback_lesson = cfg["lessons"][-1]

        # Score each verse to its best matching specific lesson to ensure balanced coverage
        # On Tier 1, prioritize specific feature lessons (L2..L5) before generic L1/L6
        lesson_order = (
            [ls for ls in cfg["lessons"] if ls["id"] in {"t1-l4", "t1-l5", "t1-l2", "t1-l3"}]
            if t == 1
            else specific_lessons
        )
        for v, feats in pool:
            key = v["alislamKey"]
            if key in used_keys:
                continue
            # Curated T1 anchor placement
            if t == 1 and key in {"1:1", "1:2", "109:7", "94:7"}:
                lesson_buckets["t1-l5"].append((v, feats))
                used_keys.add(key)
                continue
            if t == 1 and key in {"112:3", "101:3", "103:3"}:
                lesson_buckets["t1-l1"].append((v, feats))
                used_keys.add(key)
                continue
            if t == 1 and key == "55:6":
                lesson_buckets["t1-l2"].append((v, feats))
                used_keys.add(key)
                continue

            # Find matching lessons that still have capacity
            matching = []
            for ls in lesson_order:
                if len(lesson_buckets[ls["id"]]) >= ls["targetMax"]:
                    continue
                overlap = len(feats & set(ls["matchFeatures"]))
                if overlap > 0:
                    # Prefer less-filled lessons with stronger feature match
                    matching.append((overlap, -len(lesson_buckets[ls["id"]]), ls["lessonNumber"], ls["id"]))

            if matching:
                matching.sort(key=lambda x: (-x[0], -x[1], x[2]))
                chosen_id = matching[0][3]
                lesson_buckets[chosen_id].append((v, feats))
                used_keys.add(key)

        # Pass B: Balance remaining verses across underfilled lessons (e.g. t1-l1, t1-l6, etc.)
        for v, feats in pool:
            key = v["alislamKey"]
            if key in used_keys:
                continue
            underfilled = [ls for ls in cfg["lessons"] if len(lesson_buckets[ls["id"]]) < ls["targetMax"]]
            if underfilled:
                underfilled.sort(key=lambda ls: (len(lesson_buckets[ls["id"]]), ls["lessonNumber"]))
                lesson_buckets[underfilled[0]["id"]].append((v, feats))
                used_keys.add(key)

        # Build clean ordered tier verses grouped cleanly by Lesson 1 -> Lesson 6,
        # and shortest/simplest first inside every lesson!
        tier_verses_out: List[Dict[str, Any]] = []
        tier_lessons_out: List[Dict[str, Any]] = []

        for ls in cfg["lessons"]:
            bucket = lesson_buckets[ls["id"]]
            bucket.sort(
                key=lambda item: (
                    item[0]["metrics"]["wordCount"],
                    len(item[0].get("detectedRuleIds", [])),
                    item[0]["complexityScore"],
                )
            )

            lesson_verse_keys: List[str] = []
            for v, feats in bucket:
                global_rank += 1
                # Merge existing detected rules + newly matched textbook rule IDs
                det_rules = list(v.get("detectedRuleIds", []))
                for f in feats:
                    mapped_rid = FEATURE_TO_RULE_ID.get(f)
                    if mapped_rid and mapped_rid not in det_rules:
                        det_rules.append(mapped_rid)
                for rid in det_rules:
                    rule_counts[rid] += 1

                # Re-normalize complexity score cleanly within tier range so progression is monotonic
                # T1: 4-19, T2: 20-35, T3: 36-51, T4: 52-67, T5: 68-83, T6: 84-99
                base_min = (t - 1) * 16 + 4
                wc_norm = (v["metrics"]["wordCount"] - cfg["minWords"]) / max(1, (cfg["maxWords"] - cfg["minWords"]))
                raw_norm = min(1.0, max(0.0, v["complexityScore"] / 100.0))
                new_score = round(base_min + (0.55 * wc_norm + 0.45 * raw_norm) * 15.0, 1)

                v_copy = dict(v)
                v_copy["rank"] = global_rank
                v_copy["uniqueRank"] = global_rank
                v_copy["tier"] = t
                v_copy["complexityScore"] = new_score
                v_copy["detectedRuleIds"] = det_rules
                v_copy["lessonId"] = ls["id"]
                v_copy["lessonNumber"] = ls["lessonNumber"]
                v_copy["lessonTitle"] = ls["title"]
                v_copy["textbookRefs"] = ls["textbookRefs"]
                tier_verses_out.append(v_copy)
                all_selected_verses.append(v_copy)
                lesson_verse_keys.append(v_copy["alislamKey"])

            tier_lessons_out.append({
                "id": ls["id"],
                "tier": t,
                "lessonNumber": ls["lessonNumber"],
                "title": ls["title"],
                "arabicTitle": ls["arabicTitle"],
                "objective": ls["objective"],
                "textbookRefs": ls["textbookRefs"],
                "patterns": ls["patterns"],
                "keyGrammarPoints": ls["keyGrammarPoints"],
                "verseCount": len(lesson_verse_keys),
                "minWords": min((x["metrics"]["wordCount"] for x, _ in bucket), default=0),
                "maxWords": max((x["metrics"]["wordCount"] for x, _ in bucket), default=0),
            })

        tier_outputs[t] = {
            "tier": t,
            "slug": cfg["slug"],
            "title": cfg["title"],
            "arabicTitle": cfg["arabicTitle"],
            "description": cfg["description"],
            "colorToken": cfg["colorToken"],
            "lessons": tier_lessons_out,
            "verses": tier_verses_out,
        }

    # Step 3: Write tier-1.json .. tier-6.json
    OUT_TIERS_DIR.mkdir(parents=True, exist_ok=True)
    tier_summaries = []
    for t in range(1, 7):
        td = tier_outputs[t]
        out_path = OUT_TIERS_DIR / f"tier-{t}.json"
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(
                {
                    "tier": td["tier"],
                    "slug": td["slug"],
                    "title": td["title"],
                    "lessons": td["lessons"],
                    "verses": td["verses"],
                },
                f,
                ensure_ascii=False,
            )

        vs = td["verses"]
        tier_summaries.append({
            "tier": td["tier"],
            "slug": td["slug"],
            "title": td["title"],
            "arabicTitle": td["arabicTitle"],
            "description": td["description"],
            "colorToken": td["colorToken"],
            "minScore": min((v["complexityScore"] for v in vs), default=0),
            "maxScore": max((v["complexityScore"] for v in vs), default=0),
            "verseCount": len(vs),
            "uniqueVerseCount": len(vs),
            "rankStart": vs[0]["rank"] if vs else 0,
            "rankEnd": vs[-1]["rank"] if vs else 0,
            "dataPath": f"/data/tiers/tier-{t}.json",
            "lessons": td["lessons"],
            "sampleVerses": vs[:6],
        })

    # Step 4: Rebuild Surah complexity summaries based on the retailored curriculum verses
    old_index = json.load(open(OUT_INDEX_PATH, encoding="utf-8"))
    old_surah_meta = {s["number"]: s for s in old_index.get("surahs", [])}
    surah_groups: Dict[int, List[Dict[str, Any]]] = defaultdict(list)
    for v in all_selected_verses:
        surah_groups[v["surah"]].append(v)

    surahs_out = []
    for snum in sorted(old_surah_meta.keys()):
        meta = old_surah_meta[snum]
        svs = surah_groups.get(snum, [])
        if not svs:
            continue
        scores = [v["complexityScore"] for v in svs]
        surahs_out.append({
            "number": snum,
            "name": meta["name"],
            "arabicName": meta["arabicName"],
            "englishTitle": meta["englishTitle"],
            "revelationType": meta["revelationType"],
            "verseCount": len(svs),
            "avgComplexity": round(sum(scores) / len(scores), 2),
            "minComplexity": round(min(scores), 2),
            "maxComplexity": round(max(scores), 2),
            "easiestRank": min(v["rank"] for v in svs),
        })

    # Step 5: Write curriculum-index.json
    index_out = {
        "version": VERSION,
        "source": "Retailored Textbook Curriculum (Alan Jones + Haywood & Nahmad) on Uthmani Quranic Arabic",
        "totalVerses": len(all_selected_verses),
        "uniqueCurriculumVerses": len(all_selected_verses),
        "repeatedBismillahCount": 0,
        "totalLessons": sum(len(td["lessons"]) for td in tier_outputs.values()),
        "maxVerseWords": max((v["metrics"]["wordCount"] for v in all_selected_verses), default=0),
        "tiers": tier_summaries,
        "surahs": surahs_out,
        "topRuleCounts": dict(rule_counts.most_common(40)),
    }
    with open(OUT_INDEX_PATH, "w", encoding="utf-8") as f:
        json.dump(index_out, f, ensure_ascii=False, indent=2)

    # Step 6: Write enriched arabic-rules.json
    enriched_rules = enrich_rules_catalog(rules_catalog, knowledge)
    with open(RULES_CATALOG_PATH, "w", encoding="utf-8") as f:
        json.dump(enriched_rules, f, ensure_ascii=False, indent=2)

    # Report summary & audit samples!
    print("\n=== RETAILORED CURRICULUM v3.0.0 SUMMARY ===")
    print(f"Total standalone curated verses: {len(all_selected_verses)} across {index_out['totalLessons']} lessons (max {index_out['maxVerseWords']} words)")
    print(f"Enriched rules catalog: {len(enriched_rules['rules'])} rules")
    for t in range(1, 7):
        td = tier_outputs[t]
        vs = td["verses"]
        wcs = [v["metrics"]["wordCount"] for v in vs]
        print(f"\nT{t} — {td['title']}: {len(vs)} verses | wc {min(wcs)}–{max(wcs)}w")
        for ls in td["lessons"]:
            print(f"  L{ls['lessonNumber']}: {ls['title']} ({ls['verseCount']}v, {ls['minWords']}–{ls['maxWords']}w)")
        print("  Sample verses:")
        for v in vs[:5]:
            print(f"    #{v['rank']} [{v['lessonId']}] {v['alislamKey']} ({v['metrics']['wordCount']}w, sc={v['complexityScore']}): {v['arabicText']} || {v.get('translationEn','')}")


if __name__ == "__main__":
    main()
