import type { WordSegment } from '../types/grammar';

export interface DiacriticInfo {
  char: string;
  name: string;
  arabicName: string;
  kind: 'vowel' | 'shaddah' | 'sukun' | 'tanwin' | 'madd' | 'waqf' | 'other';
}

export interface LetterCluster {
  cluster: string;
  baseChar: string;
  baseName: string;
  baseArabicName: string;
  transliteration: string;
  diacritics: DiacriticInfo[];
  isQalqalah: boolean;
  isSunLetter: boolean;
  isWaqfSign: boolean;
  isHamzatWasl: boolean;
}

export interface WordFeatureTag {
  label: string;
  arabicLabel: string;
  tone: 'emerald' | 'sky' | 'amber' | 'violet' | 'rose' | 'teal';
}

export interface AnalyzedArabicWord {
  index: number;
  /** 1-based index among spoken words (null for standalone waqf/section signs) */
  spokenWordIndex: number | null;
  /** Preceding 1-based spoken word index (used to anchor pause signs during live sync) */
  anchorSpokenIndex: number;
  text: string;
  isStandaloneSign: boolean;
  clusters: LetterCluster[];
  features: WordFeatureTag[];
  hasHarakatSpecial: boolean;
  hasShaddah: boolean;
  hasTanwin: boolean;
  hasMadd: boolean;
  hasQalqalah: boolean;
  hasGhunnah: boolean;
  hasIqlab: boolean;
  hasWaqf: boolean;
  hasHamzatWasl: boolean;
}

const QALQALAH_LETTERS = new Set(['ق', 'ط', 'ب', 'ج', 'د']);
const SUN_LETTERS = new Set([
  'ت', 'ث', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ل', 'ن',
]);

const WAQF_MARKS: Record<string, { name: string; arabicName: string }> = {
  '\u06D6': { name: 'Wasl Awla (Continue Preferred)', arabicName: 'الوصل أولى' },
  '\u06D7': { name: 'Waqf Awla (Stop Preferred)', arabicName: 'الوقف أولى' },
  '\u06D8': { name: 'Waqf Lazim (Mandatory Stop)', arabicName: 'وقف لازم' },
  '\u06D9': { name: 'La Waqf (Do Not Stop)', arabicName: 'لا وقف' },
  '\u06DA': { name: 'Waqf Jaiz (Permissible Stop)', arabicName: 'وقف جائز' },
  '\u06DB': { name: "Mu'anaqah (Paired Stop)", arabicName: 'معانقة' },
  '\u06DC': { name: 'Small High Seen', arabicName: 'سين صغيرة' },
  '\u06DE': { name: 'Rub al-Hizb Marker', arabicName: 'ربع الحزب' },
  '\u06E9': { name: 'Sajdah (Prostration)', arabicName: 'سجدة' },
};

const DIACRITIC_MAP: Record<string, Omit<DiacriticInfo, 'char'>> = {
  '\u064E': { name: 'Fathah', arabicName: 'فَتْحَة', kind: 'vowel' },
  '\u0650': { name: 'Kasrah', arabicName: 'كَسْرَة', kind: 'vowel' },
  '\u064F': { name: 'Dammah', arabicName: 'ضَمَّة', kind: 'vowel' },
  '\u0651': { name: 'Shaddah', arabicName: 'شَدَّة', kind: 'shaddah' },
  '\u0652': { name: 'Sukun', arabicName: 'سُكُون', kind: 'sukun' },
  '\u06DF': { name: 'Rounded Zero (Silent)', arabicName: 'صفر مستدير', kind: 'sukun' },
  '\u06E0': { name: 'Upright Zero', arabicName: 'صفر مستطيل', kind: 'sukun' },
  '\u06E1': { name: 'Quranic Sukun (Jazm)', arabicName: 'سُكُون قرآني', kind: 'sukun' },
  '\u064B': { name: 'Fathatan (Tanwin)', arabicName: 'تنوين فتح', kind: 'tanwin' },
  '\u064C': { name: 'Dammatan (Tanwin)', arabicName: 'تنوين ضم', kind: 'tanwin' },
  '\u064D': { name: 'Kasratan (Tanwin)', arabicName: 'تنوين كسر', kind: 'tanwin' },
  '\u08F0': { name: 'Open Fathatan', arabicName: 'تنوين فتح متتابع', kind: 'tanwin' },
  '\u08F1': { name: 'Open Dammatan', arabicName: 'تنوين ضم متتابع', kind: 'tanwin' },
  '\u08F2': { name: 'Open Kasratan', arabicName: 'تنوين كسر متتابع', kind: 'tanwin' },
  '\u0670': { name: 'Dagger Alif', arabicName: 'أَلِف خَنْجَرِيَّة', kind: 'madd' },
  '\u0653': { name: 'Maddah Sign', arabicName: 'مَدَّة', kind: 'madd' },
  '\u06E4': { name: 'Small High Madda', arabicName: 'مَدَّة صغيرة', kind: 'madd' },
  '\u06E5': { name: 'Small Waw (Silah)', arabicName: 'واو صغيرة', kind: 'madd' },
  '\u06E6': { name: 'Small Ya (Silah)', arabicName: 'ياء صغيرة', kind: 'madd' },
  '\u06E2': { name: 'Small High Meem (Iqlab)', arabicName: 'ميم الإقلاب', kind: 'other' },
  '\u06ED': { name: 'Small Low Meem (Iqlab)', arabicName: 'ميم الإقلاب', kind: 'other' },
  '\u0654': { name: 'Hamza Above', arabicName: 'همزة فوقية', kind: 'other' },
  '\u0655': { name: 'Hamza Below', arabicName: 'همزة تحتية', kind: 'other' },
  '\u0656': { name: 'Subscript Alif', arabicName: 'ألف تحتية', kind: 'madd' },
  '\u0657': { name: 'Inverted Dammah', arabicName: 'ضمة مقلوبة', kind: 'madd' },
  '\u06E3': { name: 'Small Low Seen', arabicName: 'سين صغيرة', kind: 'other' },
  '\u06E7': { name: 'Small High Yeh', arabicName: 'ياء صغيرة', kind: 'madd' },
  '\u06E8': { name: 'Small High Noon', arabicName: 'نون صغيرة', kind: 'other' },
  '\u06EA': { name: 'Empty Centre Low Stop', arabicName: 'نقطة إمالة', kind: 'other' },
  '\u06EB': { name: 'Empty Centre High Stop', arabicName: 'نقطة إشمام', kind: 'other' },
  '\u06EC': { name: 'Rounded High Stop', arabicName: 'نقطة تسهيل', kind: 'other' },
};

const BASE_LETTERS: Record<string, { name: string; arabicName: string; transliteration: string }> = {
  'ا': { name: 'Alif', arabicName: 'ألف', transliteration: 'ā' },
  'أ': { name: 'Alif with Hamza Above', arabicName: 'ألف مهموزة', transliteration: "'a / 'u" },
  'إ': { name: 'Alif with Hamza Below', arabicName: 'ألف مكسورة', transliteration: "'i" },
  'آ': { name: 'Alif Maddah', arabicName: 'ألف ممدودة', transliteration: "'ā" },
  'ٱ': { name: 'Hamzat al-Wasl', arabicName: 'همزة الوصل', transliteration: '(connecting)' },
  'ء': { name: 'Hamzah', arabicName: 'همزة', transliteration: "'" },
  'ؤ': { name: 'Waw with Hamzah', arabicName: 'واو مهموزة', transliteration: "'" },
  'ئ': { name: 'Ya with Hamzah', arabicName: 'ياء مهموزة', transliteration: "'" },
  'ب': { name: 'Ba', arabicName: 'باء', transliteration: 'b' },
  'ت': { name: 'Ta', arabicName: 'تاء', transliteration: 't' },
  'ة': { name: 'Ta Marbutah', arabicName: 'تاء مربوطة', transliteration: 't / h' },
  'ث': { name: 'Tha', arabicName: 'ثاء', transliteration: 'th' },
  'ج': { name: 'Jim', arabicName: 'جيم', transliteration: 'j' },
  'ح': { name: 'Ha', arabicName: 'حاء', transliteration: 'ḥ' },
  'خ': { name: 'Kha', arabicName: 'خاء', transliteration: 'kh' },
  'د': { name: 'Dal', arabicName: 'دال', transliteration: 'd' },
  'ذ': { name: 'Dhal', arabicName: 'ذال', transliteration: 'dh' },
  'ر': { name: 'Ra', arabicName: 'راء', transliteration: 'r' },
  'ز': { name: 'Zay', arabicName: 'زاي', transliteration: 'z' },
  'س': { name: 'Sin', arabicName: 'سين', transliteration: 's' },
  'ش': { name: 'Shin', arabicName: 'شين', transliteration: 'sh' },
  'ص': { name: 'Sad', arabicName: 'صاد', transliteration: 'ṣ' },
  'ض': { name: 'Dad', arabicName: 'ضاد', transliteration: 'ḍ' },
  'ط': { name: 'Ta (Emphatic)', arabicName: 'طاء', transliteration: 'ṭ' },
  'ظ': { name: 'Za (Emphatic)', arabicName: 'ظاء', transliteration: 'ẓ' },
  'ع': { name: 'Ayn', arabicName: 'عين', transliteration: 'ʿ' },
  'غ': { name: 'Ghayn', arabicName: 'غين', transliteration: 'gh' },
  'ف': { name: 'Fa', arabicName: 'فاء', transliteration: 'f' },
  'ق': { name: 'Qaf', arabicName: 'قاف', transliteration: 'q' },
  'ك': { name: 'Kaf', arabicName: 'كاف', transliteration: 'k' },
  'ل': { name: 'Lam', arabicName: 'لام', transliteration: 'l' },
  'م': { name: 'Mim', arabicName: 'ميم', transliteration: 'm' },
  'ن': { name: 'Nun', arabicName: 'نون', transliteration: 'n' },
  'ه': { name: 'Ha (Soft)', arabicName: 'هاء', transliteration: 'h' },
  'و': { name: 'Waw', arabicName: 'واو', transliteration: 'w / ū' },
  'ي': { name: 'Ya', arabicName: 'ياء', transliteration: 'y / ī' },
  'ى': { name: 'Alif Maqsurah', arabicName: 'ألف مقصورة', transliteration: 'ā' },
  'ـ': { name: 'Tatweel', arabicName: 'تطويل', transliteration: '—' },
};

function isCombiningMark(char: string): boolean {
  const code = char.charCodeAt(0);
  return (
    (code >= 0x064b && code <= 0x065f) ||
    code === 0x0670 ||
    (code >= 0x06d6 && code <= 0x06dc) ||
    (code >= 0x06df && code <= 0x06e8) ||
    (code >= 0x06ea && code <= 0x06ed) ||
    (code >= 0x08f0 && code <= 0x08f3)
  );
}

export function isWaqfOrSectionChar(char: string): boolean {
  return char in WAQF_MARKS;
}

export function isStandaloneWaqfToken(token: string): boolean {
  const chars = Array.from(token.trim());
  if (chars.length === 0) return false;
  return chars.every((c) => isWaqfOrSectionChar(c));
}

export function splitArabicWordIntoClusters(word: string): LetterCluster[] {
  const chars = Array.from(word);
  const clusters: LetterCluster[] = [];

  for (const ch of chars) {
    if (ch in WAQF_MARKS) {
      const info = WAQF_MARKS[ch];
      clusters.push({
        cluster: ch,
        baseChar: ch,
        baseName: info.name,
        baseArabicName: info.arabicName,
        transliteration: 'pause',
        diacritics: [{ char: ch, name: info.name, arabicName: info.arabicName, kind: 'waqf' }],
        isQalqalah: false,
        isSunLetter: false,
        isWaqfSign: true,
        isHamzatWasl: false,
      });
      continue;
    }

    if (isCombiningMark(ch)) {
      const diacriticMeta = DIACRITIC_MAP[ch] || {
        name: 'Quranic Mark',
        arabicName: 'علامة ضبط',
        kind: 'other' as const,
      };
      if (clusters.length > 0 && !clusters[clusters.length - 1].isWaqfSign) {
        const last = clusters[clusters.length - 1];
        last.cluster += ch;
        last.diacritics.push({ char: ch, ...diacriticMeta });
      } else {
        clusters.push({
          cluster: ch,
          baseChar: ch,
          baseName: diacriticMeta.name,
          baseArabicName: diacriticMeta.arabicName,
          transliteration: '',
          diacritics: [{ char: ch, ...diacriticMeta }],
          isQalqalah: false,
          isSunLetter: false,
          isWaqfSign: false,
          isHamzatWasl: false,
        });
      }
      continue;
    }

    const baseInfo = BASE_LETTERS[ch] || {
      name: 'Arabic Symbol',
      arabicName: 'رمز',
      transliteration: '',
    };

    clusters.push({
      cluster: ch,
      baseChar: ch,
      baseName: baseInfo.name,
      baseArabicName: baseInfo.arabicName,
      transliteration: baseInfo.transliteration,
      diacritics: [],
      isQalqalah: QALQALAH_LETTERS.has(ch),
      isSunLetter: SUN_LETTERS.has(ch),
      isWaqfSign: false,
      isHamzatWasl: ch === 'ٱ',
    });
  }

  return clusters;
}

export function analyzeArabicVerseWords(arabicText: string): AnalyzedArabicWord[] {
  const rawTokens = arabicText
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  let spokenCounter = 0;

  return rawTokens.map((text, index) => {
    const isStandaloneSign = isStandaloneWaqfToken(text);
    const spokenWordIndex = isStandaloneSign ? null : ++spokenCounter;
    const anchorSpokenIndex = spokenCounter;
    const clusters = splitArabicWordIntoClusters(text);

    let hasShaddah = false;
    let hasTanwin = false;
    let hasMadd = false;
    let hasQalqalah = false;
    let hasGhunnah = false;
    let hasIqlab = false;
    let hasWaqf = isStandaloneSign;
    let hasHamzatWasl = false;

    for (const c of clusters) {
      if (c.isWaqfSign) hasWaqf = true;
      if (c.isHamzatWasl) hasHamzatWasl = true;

      let clusterHasShaddah = false;
      let clusterHasSukun = false;

      for (const d of c.diacritics) {
        if (d.kind === 'shaddah') {
          hasShaddah = true;
          clusterHasShaddah = true;
        }
        if (d.kind === 'sukun') clusterHasSukun = true;
        if (d.kind === 'tanwin') hasTanwin = true;
        if (d.kind === 'madd') hasMadd = true;
        if (d.char === '\u06E2' || d.char === '\u06ED') hasIqlab = true;
      }

      if (c.isQalqalah && clusterHasSukun) {
        hasQalqalah = true;
      }
      if ((c.baseChar === 'ن' || c.baseChar === 'م') && clusterHasShaddah) {
        hasGhunnah = true;
      }
    }

    const features: WordFeatureTag[] = [];
    if (hasWaqf) {
      features.push({ label: 'Pause / Quranic Sign', arabicLabel: 'علامة وقف', tone: 'sky' });
    }
    if (hasHamzatWasl) {
      features.push({ label: 'Hamzat al-Wasl', arabicLabel: 'همزة الوصل', tone: 'teal' });
    }
    if (hasGhunnah) {
      features.push({ label: 'Ghunnah (Nasalization)', arabicLabel: 'غُنَّة', tone: 'rose' });
    } else if (hasShaddah) {
      features.push({ label: 'Shaddah (Doubled)', arabicLabel: 'شَدَّة', tone: 'rose' });
    }
    if (hasQalqalah) {
      features.push({ label: 'Qalqalah Echo', arabicLabel: 'قَلْقَلَة', tone: 'amber' });
    }
    if (hasIqlab) {
      features.push({ label: 'Iqlab Sign', arabicLabel: 'إِقْلَاب', tone: 'amber' });
    }
    if (hasMadd) {
      features.push({ label: 'Elongation / Madd', arabicLabel: 'مَدّ', tone: 'violet' });
    }
    if (hasTanwin) {
      features.push({ label: 'Tanwin (Nunation)', arabicLabel: 'تَنْوِين', tone: 'emerald' });
    }

    const hasHarakatSpecial = hasShaddah || hasTanwin || hasMadd || hasHamzatWasl;

    return {
      index,
      spokenWordIndex,
      anchorSpokenIndex,
      text,
      isStandaloneSign,
      clusters,
      features,
      hasHarakatSpecial,
      hasShaddah,
      hasTanwin,
      hasMadd,
      hasQalqalah,
      hasGhunnah,
      hasIqlab,
      hasWaqf,
      hasHamzatWasl,
    };
  });
}

export interface ActiveSyncState {
  /** 1-based spoken word index currently active (0 = before first word, > spokenCount = completed) */
  activeSpokenWordIdx: number;
  /** True when the reciter paused and is repeating an earlier phrase */
  isRepeatingPhrase: boolean;
}

/**
 * Resolves the active 1-based spoken word index from Alafasy word timing segments.
 * Scales smoothly if the loaded audio duration differs slightly from segment reference duration.
 */
export function resolveActiveWordFromSegments(
  segments: WordSegment[] | undefined,
  currentTimeMs: number,
  actualDurationMs: number,
  referenceDurationMs: number | undefined,
  spokenCount: number
): ActiveSyncState {
  if (spokenCount <= 0) {
    return { activeSpokenWordIdx: 0, isRepeatingPhrase: false };
  }

  const durationMs = actualDurationMs > 0 ? actualDurationMs : referenceDurationMs || 0;

  if (!segments || segments.length === 0) {
    const ratio = durationMs > 0 ? Math.max(0, Math.min(1, currentTimeMs / durationMs)) : 0;
    const idx = Math.min(spokenCount, Math.max(1, Math.ceil(ratio * spokenCount)));
    return { activeSpokenWordIdx: ratio <= 0.01 ? 0 : idx, isRepeatingPhrase: false };
  }

  // Compensate proportionally if browser-decoded MP3 duration differs noticeably from reference
  let scaledTimeMs = currentTimeMs;
  if (
    referenceDurationMs &&
    referenceDurationMs > 0 &&
    actualDurationMs > 0 &&
    Math.abs(actualDurationMs - referenceDurationMs) > 350
  ) {
    scaledTimeMs = currentTimeMs * (referenceDurationMs / actualDurationMs);
  }

  // Tiny perceptual lead (+45ms) so visual highlight snaps crisply with syllable onset
  const t = scaledTimeMs + 45;

  if (t < segments[0][1]) {
    return { activeSpokenWordIdx: 0, isRepeatingPhrase: false };
  }

  let matchedSegIdx = -1;
  for (let i = 0; i < segments.length; i++) {
    const [, startMs, endMs] = segments[i];
    if (t >= startMs && t < endMs) {
      matchedSegIdx = i;
      break;
    }
    if (t >= endMs) {
      matchedSegIdx = i;
    } else {
      break;
    }
  }

  if (matchedSegIdx < 0) {
    return { activeSpokenWordIdx: 0, isRepeatingPhrase: false };
  }

  const lastSeg = segments[segments.length - 1];
  if (matchedSegIdx === segments.length - 1 && t > lastSeg[2] + 350) {
    return { activeSpokenWordIdx: spokenCount + 1, isRepeatingPhrase: false };
  }

  const activeSpokenWordIdx = segments[matchedSegIdx][0];
  let isRepeatingPhrase = false;
  for (let i = 0; i < matchedSegIdx; i++) {
    if (segments[i][0] === activeSpokenWordIdx) {
      isRepeatingPhrase = true;
      break;
    }
  }

  return { activeSpokenWordIdx, isRepeatingPhrase };
}

/**
 * Returns the start timestamp (in seconds) for a 1-based spoken word index,
 * allowing learners to click any word to jump directly to its recitation.
 */
export function getWordStartTimeSeconds(
  segments: WordSegment[] | undefined,
  spokenWordIndex: number | null,
  actualDurationSec: number,
  referenceDurationMs: number | undefined,
  spokenCount: number
): number | null {
  if (!spokenWordIndex || spokenWordIndex < 1) return null;

  if (segments && segments.length > 0) {
    const seg = segments.find(([wIdx]) => wIdx === spokenWordIndex);
    if (seg) {
      let startMs = seg[1];
      const actualDurationMs = actualDurationSec * 1000;
      if (
        referenceDurationMs &&
        referenceDurationMs > 0 &&
        actualDurationMs > 0 &&
        Math.abs(actualDurationMs - referenceDurationMs) > 350
      ) {
        startMs = startMs * (actualDurationMs / referenceDurationMs);
      }
      return Math.max(0, startMs / 1000);
    }
  }

  if (actualDurationSec > 0 && spokenCount > 0) {
    return ((spokenWordIndex - 1) / spokenCount) * actualDurationSec;
  }

  return null;
}

/** Strips Arabic diacritics and normalizes Alif/Ya variants for forgiving search matching. */
export function normalizeArabicForSearch(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08F3]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\u0640/g, '')
    .trim();
}
