import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  ArabicFontScale,
  HighlightMode,
  LearnerProgress,
  SortedVerse,
  TierNumber,
  VerseSnapshot,
} from '../types/grammar';

const STORAGE_KEY_PREFIX = 'qawaid_learning_progress_v1';

function getStorageKey(userId?: string): string {
  return userId ? `${STORAGE_KEY_PREFIX}_${userId}` : STORAGE_KEY_PREFIX;
}

const DEFAULT_PROGRESS: LearnerProgress = {
  completedVerseKeys: [],
  bookmarkedVerseKeys: [],
  masteredRuleIds: [],
  lastStudiedVerseKey: null,
  lastStudiedTier: null,
  showRepeatedBismillah: false,
  arabicFontScale: 'L',
  highlightMode: 'harakat',
  verseSnapshots: {},
};

function loadInitialProgress(storageKey: string): LearnerProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LearnerProgress>;
    return {
      completedVerseKeys: Array.isArray(parsed.completedVerseKeys)
        ? parsed.completedVerseKeys.filter((k): k is string => typeof k === 'string')
        : [],
      bookmarkedVerseKeys: Array.isArray(parsed.bookmarkedVerseKeys)
        ? parsed.bookmarkedVerseKeys.filter((k): k is string => typeof k === 'string')
        : [],
      masteredRuleIds: Array.isArray(parsed.masteredRuleIds)
        ? parsed.masteredRuleIds.filter((k): k is string => typeof k === 'string')
        : [],
      lastStudiedVerseKey:
        typeof parsed.lastStudiedVerseKey === 'string' ? parsed.lastStudiedVerseKey : null,
      lastStudiedTier:
        typeof parsed.lastStudiedTier === 'number' &&
        parsed.lastStudiedTier >= 1 &&
        parsed.lastStudiedTier <= 6
          ? (parsed.lastStudiedTier as TierNumber)
          : null,
      showRepeatedBismillah: Boolean(parsed.showRepeatedBismillah),
      arabicFontScale:
        parsed.arabicFontScale === 'S' ||
        parsed.arabicFontScale === 'M' ||
        parsed.arabicFontScale === 'L' ||
        parsed.arabicFontScale === 'XL'
          ? parsed.arabicFontScale
          : 'L',
      highlightMode:
        parsed.highlightMode === 'clean' ||
        parsed.highlightMode === 'harakat' ||
        parsed.highlightMode === 'tajweed' ||
        parsed.highlightMode === 'waqf'
          ? parsed.highlightMode
          : 'harakat',
      verseSnapshots:
        parsed.verseSnapshots && typeof parsed.verseSnapshots === 'object'
          ? parsed.verseSnapshots
          : {},
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function toSnapshot(verse: SortedVerse): VerseSnapshot {
  return {
    alislamKey: verse.alislamKey,
    tier: verse.tier,
    surahName: verse.surahName,
    surahArabicName: verse.surahArabicName,
    arabicText: verse.arabicText,
    complexityScore: verse.complexityScore,
    rank: verse.rank,
  };
}

interface LearningContextValue extends LearnerProgress {
  completedSet: Set<string>;
  bookmarkedSet: Set<string>;
  masteredRuleSet: Set<string>;
  completedByTier: Record<TierNumber, number>;
  toggleVerseCompleted: (verse: SortedVerse) => void;
  markVerseCompleted: (verse: SortedVerse) => void;
  toggleVerseBookmarked: (verse: SortedVerse) => void;
  removeBookmarkByKey: (alislamKey: string) => void;
  toggleRuleMastered: (ruleId: string) => void;
  recordLastStudied: (verse: SortedVerse) => void;
  setShowRepeatedBismillah: (show: boolean) => void;
  setArabicFontScale: (scale: ArabicFontScale) => void;
  setHighlightMode: (mode: HighlightMode) => void;
  resetProgress: () => void;
}

const LearningContext = createContext<LearningContextValue | null>(null);

export function LearningProvider({
  userId,
  children,
}: {
  userId?: string;
  children: ReactNode;
}) {
  const storageKey = getStorageKey(userId);
  const [progress, setProgress] = useState<LearnerProgress>(() =>
    loadInitialProgress(storageKey)
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [progress, storageKey]);

  const toggleVerseCompleted = useCallback((verse: SortedVerse) => {
    setProgress((prev) => {
      const exists = prev.completedVerseKeys.includes(verse.alislamKey);
      const nextKeys = exists
        ? prev.completedVerseKeys.filter((k) => k !== verse.alislamKey)
        : [...prev.completedVerseKeys, verse.alislamKey];
      return {
        ...prev,
        completedVerseKeys: nextKeys,
        verseSnapshots: {
          ...prev.verseSnapshots,
          [verse.alislamKey]: toSnapshot(verse),
        },
      };
    });
  }, []);

  const markVerseCompleted = useCallback((verse: SortedVerse) => {
    setProgress((prev) => {
      if (prev.completedVerseKeys.includes(verse.alislamKey)) {
        return prev;
      }
      return {
        ...prev,
        completedVerseKeys: [...prev.completedVerseKeys, verse.alislamKey],
        verseSnapshots: {
          ...prev.verseSnapshots,
          [verse.alislamKey]: toSnapshot(verse),
        },
      };
    });
  }, []);

  const toggleVerseBookmarked = useCallback((verse: SortedVerse) => {
    setProgress((prev) => {
      const exists = prev.bookmarkedVerseKeys.includes(verse.alislamKey);
      const nextKeys = exists
        ? prev.bookmarkedVerseKeys.filter((k) => k !== verse.alislamKey)
        : [verse.alislamKey, ...prev.bookmarkedVerseKeys];
      return {
        ...prev,
        bookmarkedVerseKeys: nextKeys,
        verseSnapshots: {
          ...prev.verseSnapshots,
          [verse.alislamKey]: toSnapshot(verse),
        },
      };
    });
  }, []);

  const removeBookmarkByKey = useCallback((alislamKey: string) => {
    setProgress((prev) => ({
      ...prev,
      bookmarkedVerseKeys: prev.bookmarkedVerseKeys.filter((k) => k !== alislamKey),
    }));
  }, []);

  const toggleRuleMastered = useCallback((ruleId: string) => {
    setProgress((prev) => {
      const exists = prev.masteredRuleIds.includes(ruleId);
      return {
        ...prev,
        masteredRuleIds: exists
          ? prev.masteredRuleIds.filter((id) => id !== ruleId)
          : [...prev.masteredRuleIds, ruleId],
      };
    });
  }, []);

  const recordLastStudied = useCallback((verse: SortedVerse) => {
    setProgress((prev) => {
      const existingSnap = prev.verseSnapshots[verse.alislamKey];
      if (
        prev.lastStudiedVerseKey === verse.alislamKey &&
        prev.lastStudiedTier === verse.tier &&
        existingSnap
      ) {
        return prev;
      }
      return {
        ...prev,
        lastStudiedVerseKey: verse.alislamKey,
        lastStudiedTier: verse.tier,
        verseSnapshots: {
          ...prev.verseSnapshots,
          [verse.alislamKey]: toSnapshot(verse),
        },
      };
    });
  }, []);

  const setShowRepeatedBismillah = useCallback((show: boolean) => {
    setProgress((prev) => ({ ...prev, showRepeatedBismillah: show }));
  }, []);

  const setArabicFontScale = useCallback((scale: ArabicFontScale) => {
    setProgress((prev) => ({ ...prev, arabicFontScale: scale }));
  }, []);

  const setHighlightMode = useCallback((mode: HighlightMode) => {
    setProgress((prev) => ({ ...prev, highlightMode: mode }));
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
  }, []);

  const completedSet = useMemo(
    () => new Set(progress.completedVerseKeys),
    [progress.completedVerseKeys]
  );

  const bookmarkedSet = useMemo(
    () => new Set(progress.bookmarkedVerseKeys),
    [progress.bookmarkedVerseKeys]
  );

  const masteredRuleSet = useMemo(
    () => new Set(progress.masteredRuleIds),
    [progress.masteredRuleIds]
  );

  const completedByTier = useMemo(() => {
    const counts: Record<TierNumber, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const key of progress.completedVerseKeys) {
      const snap = progress.verseSnapshots[key];
      if (snap && snap.tier >= 1 && snap.tier <= 6) {
        counts[snap.tier] += 1;
      }
    }
    return counts;
  }, [progress.completedVerseKeys, progress.verseSnapshots]);

  const value = useMemo<LearningContextValue>(
    () => ({
      ...progress,
      completedSet,
      bookmarkedSet,
      masteredRuleSet,
      completedByTier,
      toggleVerseCompleted,
      markVerseCompleted,
      toggleVerseBookmarked,
      removeBookmarkByKey,
      toggleRuleMastered,
      recordLastStudied,
      setShowRepeatedBismillah,
      setArabicFontScale,
      setHighlightMode,
      resetProgress,
    }),
    [
      progress,
      completedSet,
      bookmarkedSet,
      masteredRuleSet,
      completedByTier,
      toggleVerseCompleted,
      markVerseCompleted,
      toggleVerseBookmarked,
      removeBookmarkByKey,
      toggleRuleMastered,
      recordLastStudied,
      setShowRepeatedBismillah,
      setArabicFontScale,
      setHighlightMode,
      resetProgress,
    ]
  );

  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>;
}

export function useLearning(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) {
    throw new Error('useLearning must be used inside LearningProvider');
  }
  return ctx;
}
