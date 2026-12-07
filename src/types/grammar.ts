export type ColorToken = 'emerald' | 'sky' | 'amber' | 'violet' | 'rose' | 'teal';

export type RuleCategoryId =
  | 'alphabet'
  | 'harakat'
  | 'tajweed'
  | 'waqf'
  | 'sarf'
  | 'nahw';

export type TierNumber = 1 | 2 | 3 | 4 | 5 | 6;

export type ArabicFontScale = 'S' | 'M' | 'L' | 'XL';

export type HighlightMode = 'clean' | 'harakat' | 'tajweed' | 'waqf';

export interface RuleCategory {
  id: RuleCategoryId;
  title: string;
  arabicTitle: string;
  description: string;
  colorToken: ColorToken;
  order: number;
}

export interface ArabicLetterForms {
  isolated: string;
  initial: string;
  medial: string;
  final: string;
}

export interface ArabicLetter {
  id: string;
  order: number;
  letter: string;
  name: string;
  arabicName: string;
  transliteration: string;
  forms: ArabicLetterForms;
  connectsNext: boolean;
  sunOrMoon: 'sun' | 'moon';
  makhraj: string;
  pronunciationTip: string;
  exampleWord: string;
  exampleRef: string;
}

export interface RuleExample {
  arabic: string;
  highlight: string;
  transliteration: string;
  meaning: string;
  alislamKey: string;
}

export interface GrammarRule {
  id: string;
  category: RuleCategoryId;
  tier: number;
  title: string;
  arabicTitle: string;
  symbol: string;
  shortSummary: string;
  explanation: string;
  howToSpot: string;
  pronunciationGuide: string;
  colorToken: ColorToken;
  textbookRef?: string;
  examples: RuleExample[];
  relatedRuleIds: string[];
}

export interface ArabicRulesCatalog {
  version: string;
  generatedAt: string;
  categories: RuleCategory[];
  alphabet: ArabicLetter[];
  rules: GrammarRule[];
}

export interface VerseDimensions {
  reading: number;
  tajweed: number;
  waqf: number;
  morphology: number;
  syntax: number;
}

export interface VerseMetrics {
  wordCount: number;
  letterCount: number;
  diacriticCount: number;
  avgWordLength: number;
  pauseMarkCount: number;
  ruleCount: number;
}

/** [spokenWordIndex1Based, startMs, endMs] relative to the verse MP3 start */
export type WordSegment = [number, number, number];

export interface TierLesson {
  id: string;
  tier: TierNumber;
  lessonNumber: number;
  title: string;
  arabicTitle: string;
  objective: string;
  textbookRefs: string[];
  patterns: string[];
  keyGrammarPoints: string[];
  verseCount: number;
  minWords: number;
  maxWords: number;
}

export interface SortedVerse {
  rank: number;
  uniqueRank: number | null;
  surah: number;
  surahName: string;
  surahArabicName: string;
  alislamAyah: number;
  standardAyah: number;
  alislamKey: string;
  standardKey: string;
  alislamUrl: string;
  audioUrl: string;
  audioDurationMs?: number;
  segments?: WordSegment[];
  arabicText: string;
  translationEn?: string;
  wordTranslations?: string[];
  wordTransliterations?: string[];
  isBismillah: boolean;
  isRepeatedBismillah: boolean;
  tier: TierNumber;
  complexityScore: number;
  dimensions: VerseDimensions;
  metrics: VerseMetrics;
  detectedRuleIds: string[];
  lessonId?: string;
  lessonNumber?: number;
  lessonTitle?: string;
  textbookRefs?: string[];
}

export interface TierSummary {
  tier: TierNumber;
  slug: string;
  title: string;
  arabicTitle: string;
  description: string;
  colorToken: ColorToken;
  minScore: number;
  maxScore: number;
  verseCount: number;
  uniqueVerseCount: number;
  rankStart: number;
  rankEnd: number;
  dataPath: string;
  lessons?: TierLesson[];
  sampleVerses?: SortedVerse[];
}

export interface SurahComplexitySummary {
  number: number;
  name: string;
  arabicName: string;
  englishTitle: string;
  revelationType: string;
  verseCount: number;
  avgComplexity: number;
  minComplexity: number;
  maxComplexity: number;
  easiestRank: number;
}

export interface CurriculumIndex {
  version: string;
  source: string;
  totalVerses: number;
  uniqueCurriculumVerses: number;
  repeatedBismillahCount: number;
  totalLessons?: number;
  maxVerseWords?: number;
  tiers: TierSummary[];
  surahs: SurahComplexitySummary[];
  topRuleCounts: Record<string, number>;
}

export interface TierData {
  tier: TierNumber;
  slug: string;
  title: string;
  lessons?: TierLesson[];
  verses: SortedVerse[];
}

export interface VerseSnapshot {
  alislamKey: string;
  tier: TierNumber;
  surahName: string;
  surahArabicName: string;
  arabicText: string;
  complexityScore: number;
  rank: number;
}

export interface LearnerProgress {
  completedVerseKeys: string[];
  bookmarkedVerseKeys: string[];
  masteredRuleIds: string[];
  lastStudiedVerseKey: string | null;
  lastStudiedTier: TierNumber | null;
  showRepeatedBismillah: boolean;
  arabicFontScale: ArabicFontScale;
  highlightMode: HighlightMode;
  verseSnapshots: Record<string, VerseSnapshot>;
}
