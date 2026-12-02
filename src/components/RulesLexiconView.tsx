import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLearning } from '../context/LearningContext';
import type {
  ArabicLetter,
  ArabicRulesCatalog,
  GrammarRule,
  RuleCategoryId,
  TierNumber,
} from '../types/grammar';
import { getColorTheme } from '../utils/theme';

interface RulesLexiconViewProps {
  rulesCatalog: ArabicRulesCatalog | null;
  selectedRuleId: string | null;
  onSelectRuleId: (ruleId: string | null) => void;
  onPracticeRuleInPath: (ruleId: string, tier: TierNumber) => void;
}

type CategoryTab = 'all' | RuleCategoryId;

const ROMAN_STAGE: Record<TierNumber, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
};

export function RulesLexiconView({
  rulesCatalog,
  selectedRuleId,
  onSelectRuleId,
  onPracticeRuleInPath,
}: RulesLexiconViewProps) {
  const { masteredRuleSet, toggleRuleMastered } = useLearning();

  const [activeCategory, setActiveCategory] = useState<CategoryTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLetter, setSelectedLetter] = useState<ArabicLetter | null>(null);

  useEffect(() => {
    if (!selectedRuleId || !rulesCatalog) return;
    const match = rulesCatalog.rules.find((r) => r.id === selectedRuleId);
    if (match) {
      setActiveCategory((curr) => (curr === 'all' || curr === match.category ? curr : match.category));
      requestAnimationFrame(() => {
        const el = document.querySelector(`[data-rule-id="${CSS.escape(selectedRuleId)}"]`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  }, [selectedRuleId, rulesCatalog]);

  useEffect(() => {
    if (rulesCatalog?.alphabet?.length && !selectedLetter) {
      setSelectedLetter(rulesCatalog.alphabet[0]);
    }
  }, [rulesCatalog, selectedLetter]);

  const sortedCategories = useMemo(() => {
    if (!rulesCatalog?.categories) return [];
    return [...rulesCatalog.categories].sort((a, b) => a.order - b.order);
  }, [rulesCatalog]);

  const ruleMap = useMemo(() => {
    const map = new Map<string, GrammarRule>();
    for (const r of rulesCatalog?.rules ?? []) {
      map.set(r.id, r);
    }
    return map;
  }, [rulesCatalog]);

  const filteredAlphabet = useMemo(() => {
    const list = rulesCatalog?.alphabet ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.arabicName.includes(searchQuery.trim()) ||
        l.letter.includes(searchQuery.trim()) ||
        l.transliteration.toLowerCase().includes(q) ||
        l.makhraj.toLowerCase().includes(q)
    );
  }, [rulesCatalog, searchQuery]);

  const filteredRules = useMemo(() => {
    const list = rulesCatalog?.rules ?? [];
    const q = searchQuery.trim().toLowerCase();
    const rawQ = searchQuery.trim();

    return list.filter((rule) => {
      if (activeCategory !== 'all' && rule.category !== activeCategory) return false;
      if (!q) return true;
      return (
        rule.title.toLowerCase().includes(q) ||
        rule.arabicTitle.includes(rawQ) ||
        rule.symbol.includes(rawQ) ||
        rule.shortSummary.toLowerCase().includes(q) ||
        rule.explanation.toLowerCase().includes(q) ||
        rule.id.toLowerCase().includes(q)
      );
    });
  }, [rulesCatalog, activeCategory, searchQuery]);

  if (!rulesCatalog) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12">
        <div className="glass-card rounded-[26px] p-10 text-center space-y-2">
          <BookOpen className="h-7 w-7 mx-auto text-[#1e4d3b]" />
          <h1 className="font-display text-lg font-semibold text-stone-900">
            Arabic Rules Lexicon is Preparing
          </h1>
          <p className="text-sm text-stone-500">
            The reference catalog will appear automatically once loaded.
          </p>
        </div>
      </div>
    );
  }

  const showAlphabetSection = activeCategory === 'all' || activeCategory === 'alphabet';
  const showRulesSection = activeCategory !== 'alphabet';

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-7 lg:px-10 py-6 sm:py-9 space-y-7">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-stone-500">
            28 Arabic Letters · 51 Reading, Tajweed &amp; Grammar Rules
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-stone-900">
            Script &amp; Rules Lexicon
          </h1>
        </div>

        <span className="self-start sm:self-auto rounded-full bg-[#1e4d3b]/10 px-3.5 py-1.5 text-xs font-semibold text-[#173d2e] tabular-nums">
          {masteredRuleSet.size} / {rulesCatalog.rules.length} rules mastered
        </span>
      </div>

      {/* Category Tabs + Search */}
      <div className="glass-card rounded-[26px] p-4 space-y-3.5">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-stone-900 text-[#faf7f0] shadow-xs'
                : 'glass-control text-stone-700 hover:text-stone-900'
            }`}
          >
            All Topics ({rulesCatalog.rules.length + rulesCatalog.alphabet.length})
          </button>

          {sortedCategories.map((cat) => {
            const theme = getColorTheme(cat.colorToken);
            const active = activeCategory === cat.id;
            const count =
              cat.id === 'alphabet'
                ? rulesCatalog.alphabet.length
                : rulesCatalog.rules.filter((r) => r.category === cat.id).length;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`shrink-0 flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  active ? theme.pillActive : 'glass-control text-stone-700 hover:text-stone-900'
                }`}
              >
                <span>{cat.title}</span>
                <span
                  dir="rtl"
                  className={`font-arabic text-sm ${active ? 'text-[#faf7f0]/90' : 'text-stone-500'}`}
                >
                  {cat.arabicTitle}
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-[#faf7f0]' : 'bg-stone-900/[0.06] text-stone-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any letter, harakah, Tajweed rule, Waqf sign, or grammar term..."
            className="w-full rounded-2xl bg-[#faf7f0]/90 py-2.5 pl-10 pr-9 text-sm text-stone-900 placeholder-stone-400 outline-none ring-1 ring-stone-900/[0.09] focus:bg-[#fffdf9] focus:ring-2 focus:ring-[#1e4d3b]/35 transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-stone-400 hover:bg-stone-900/[0.07] hover:text-stone-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 28-Letter Interactive Arabic Alphabet */}
      {showAlphabetSection && filteredAlphabet.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Arabic Script &amp; Letter Forms
              </h2>
              <p className="text-xs text-stone-500">
                Select a letter to inspect its four joining shapes, makhraj, and Quranic example
              </p>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#9c6b1c]/12 px-2.5 py-1 text-[#6f4a0e]">
                <Sun className="h-3 w-3" /> Sun (شمسية)
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#2a5078]/10 px-2.5 py-1 text-[#1f3d5c]">
                <Moon className="h-3 w-3" /> Moon (قمرية)
              </span>
            </div>
          </div>

          {selectedLetter && (
            <div className="glass-card rounded-[26px] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-4 flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-[#1e4d3b] text-[#faf7f0] shadow-sm">
                  <span dir="rtl" lang="ar" className="font-arabic text-5xl leading-none">
                    {selectedLetter.letter}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-baseline gap-2">
                    <h3 className="font-display text-2xl font-semibold text-stone-900">
                      {selectedLetter.name}
                    </h3>
                    <span dir="rtl" className="font-arabic text-xl text-stone-600">
                      {selectedLetter.arabicName}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-stone-900/[0.06] px-2.5 py-0.5 text-xs font-semibold text-stone-700">
                      /{selectedLetter.transliteration}/
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        selectedLetter.sunOrMoon === 'sun'
                          ? 'bg-[#9c6b1c]/12 text-[#6f4a0e]'
                          : 'bg-[#2a5078]/10 text-[#1f3d5c]'
                      }`}
                    >
                      {selectedLetter.sunOrMoon === 'sun' ? (
                        <Sun className="h-3 w-3" />
                      ) : (
                        <Moon className="h-3 w-3" />
                      )}
                      {selectedLetter.sunOrMoon === 'sun' ? 'Sun Letter' : 'Moon Letter'}
                    </span>
                    <span className="rounded-full bg-[#1e4d3b]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#173d2e]">
                      {selectedLetter.connectsNext ? 'Connects Both Sides' : 'Right-Joining Only'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 4 Positional Forms */}
              <div className="lg:col-span-4 grid grid-cols-4 gap-2" dir="rtl">
                {(
                  [
                    ['Isolated', selectedLetter.forms.isolated],
                    ['Initial', selectedLetter.forms.initial],
                    ['Medial', selectedLetter.forms.medial],
                    ['Final', selectedLetter.forms.final],
                  ] as const
                ).map(([label, glyph]) => (
                  <div
                    key={label}
                    dir="ltr"
                    className="glass-vellum rounded-2xl p-2.5 text-center"
                  >
                    <div dir="rtl" lang="ar" className="font-arabic text-2xl leading-[1.8] text-stone-900">
                      {glyph}
                    </div>
                    <div className="text-[10px] font-semibold text-stone-500">
                      {label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Makhraj & Example */}
              <div className="lg:col-span-4 space-y-2 text-xs">
                <div className="glass-vellum rounded-2xl p-3.5 space-y-1">
                  <div className="font-semibold text-stone-900">
                    Makhraj: <span className="text-[#1e4d3b]">{selectedLetter.makhraj}</span>
                  </div>
                  <p className="text-stone-600 leading-relaxed">{selectedLetter.pronunciationTip}</p>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-stone-900/[0.04] px-3.5 py-2">
                  <span className="text-[11px] font-medium text-stone-500">
                    Quran Example ({selectedLetter.exampleRef})
                  </span>
                  <span dir="rtl" lang="ar" className="font-arabic text-xl text-stone-900">
                    {selectedLetter.exampleWord}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 28 Letter Tiles Grid (RTL) */}
          <div
            dir="rtl"
            className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-10 xl:grid-cols-14 gap-2"
          >
            {filteredAlphabet.map((letter) => {
              const isSelected = selectedLetter?.id === letter.id;
              return (
                <button
                  key={letter.id}
                  type="button"
                  onClick={() => setSelectedLetter(letter)}
                  dir="ltr"
                  className={`group rounded-2xl p-2.5 text-center transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#1e4d3b] text-[#faf7f0] shadow-sm -translate-y-0.5'
                      : 'glass-card text-stone-900'
                  }`}
                >
                  <div className="flex items-center justify-between text-[9px] font-semibold">
                    <span className={isSelected ? 'text-[#faf7f0]/70' : 'text-stone-400'}>
                      {letter.order}
                    </span>
                    {letter.sunOrMoon === 'sun' ? (
                      <Sun className={`h-2.5 w-2.5 ${isSelected ? 'text-[#e5c88c]' : 'text-[#9c6b1c]'}`} />
                    ) : (
                      <Moon className={`h-2.5 w-2.5 ${isSelected ? 'text-[#c3d9ea]' : 'text-[#2a5078]'}`} />
                    )}
                  </div>
                  <div
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-2xl leading-[1.7] my-0.5"
                  >
                    {letter.letter}
                  </div>
                  <div
                    className={`truncate text-[10px] font-semibold ${
                      isSelected ? 'text-[#faf7f0]/90' : 'text-stone-600'
                    }`}
                  >
                    {letter.name}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Grammar & Reading Rules Section */}
      {showRulesSection && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-stone-900">
            {activeCategory === 'all'
              ? `Grammar & Recitation Rules (${filteredRules.length})`
              : `${sortedCategories.find((c) => c.id === activeCategory)?.title || activeCategory} (${filteredRules.length})`}
          </h2>

          {filteredRules.length === 0 ? (
            <div className="glass-card rounded-[26px] p-10 text-center text-sm text-stone-500">
              No grammar rules match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRules.map((rule) => {
                const theme = getColorTheme(rule.colorToken);
                const isExpanded = selectedRuleId === rule.id;
                const isMastered = masteredRuleSet.has(rule.id);

                return (
                  <article
                    key={rule.id}
                    data-rule-id={rule.id}
                    className={`glass-card rounded-[26px] p-5 flex flex-col gap-3.5 transition-all ${
                      isExpanded ? 'md:col-span-2 ring-1 ring-[#1e4d3b]/35' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectRuleId(isExpanded ? null : rule.id)}
                        className="text-left flex-1 min-w-0 cursor-pointer group"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${theme.badge}`}>
                            {rule.category}
                          </span>
                          <span className="rounded-full bg-stone-900/[0.05] px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                            Stage {ROMAN_STAGE[rule.tier as TierNumber] ?? rule.tier}
                          </span>
                          {rule.symbol && (
                            <span
                              dir="rtl"
                              className="rounded-md bg-stone-900/[0.06] px-2 py-0.5 font-arabic text-base text-stone-800"
                            >
                              {rule.symbol}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
                          <h3 className="font-display text-lg font-semibold text-stone-900 group-hover:text-[#1e4d3b] transition-colors">
                            {rule.title}
                          </h3>
                          <span dir="rtl" lang="ar" className="font-arabic text-xl text-stone-600">
                            {rule.arabicTitle}
                          </span>
                        </div>

                        <p className="mt-1 text-xs sm:text-[13.5px] leading-relaxed text-stone-600">
                          {rule.shortSummary}
                        </p>
                      </button>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleRuleMastered(rule.id)}
                          aria-pressed={isMastered}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                            isMastered
                              ? 'bg-[#1e4d3b] text-[#faf7f0]'
                              : 'glass-control text-stone-700'
                          }`}
                        >
                          <Check className="h-3 w-3" />
                          {isMastered ? 'Mastered' : 'Master'}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectRuleId(isExpanded ? null : rule.id)}
                          aria-label={isExpanded ? 'Collapse rule details' : 'Expand rule details'}
                          className="glass-control flex h-8 w-8 items-center justify-center rounded-full text-stone-600 cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pt-3.5 border-t border-stone-900/[0.08] space-y-4">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                          <div className="glass-vellum rounded-2xl p-4 space-y-1.5">
                            <div className="font-display text-xs font-semibold text-stone-800">
                              Explanation
                            </div>
                            <p className="text-xs sm:text-[13px] leading-relaxed text-stone-600">
                              {rule.explanation}
                            </p>
                          </div>

                          <div className="glass-vellum rounded-2xl p-4 space-y-1.5">
                            <div className="font-display text-xs font-semibold text-[#1e4d3b]">
                              How to Spot It
                            </div>
                            <p className="text-xs sm:text-[13px] leading-relaxed text-stone-600">
                              {rule.howToSpot}
                            </p>
                          </div>

                          <div className="glass-vellum rounded-2xl p-4 space-y-1.5">
                            <div className="font-display text-xs font-semibold text-[#8c5d14]">
                              Pronunciation &amp; Application
                            </div>
                            <p className="text-xs sm:text-[13px] leading-relaxed text-stone-600">
                              {rule.pronunciationGuide}
                            </p>
                          </div>
                        </div>

                        {rule.examples?.length > 0 && (
                          <div className="space-y-2">
                            <div className="font-display text-xs font-semibold text-stone-600">
                              Quranic Examples
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {rule.examples.map((ex, exIdx) => (
                                <div
                                  key={`${rule.id}-ex-${exIdx}`}
                                  className="glass-vellum rounded-2xl p-4 space-y-1.5"
                                >
                                  <div className="flex items-center justify-between text-[11px] font-medium text-stone-500">
                                    <span>Alislam {ex.alislamKey}</span>
                                    {ex.highlight && (
                                      <span
                                        dir="rtl"
                                        className="rounded-md bg-[#1e4d3b]/10 px-2 py-0.5 font-arabic text-sm text-[#173d2e]"
                                      >
                                        {ex.highlight}
                                      </span>
                                    )}
                                  </div>
                                  <p
                                    dir="rtl"
                                    lang="ar"
                                    className="font-arabic text-2xl leading-[2.3] text-right text-stone-900"
                                  >
                                    {ex.arabic}
                                  </p>
                                  <div className="text-xs text-stone-600">
                                    <span className="italic font-medium">{ex.transliteration}</span>
                                    {ex.meaning && (
                                      <span className="text-stone-500"> — {ex.meaning}</span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {rule.relatedRuleIds?.length > 0 && (
                              <>
                                <span className="text-[11px] font-semibold text-stone-500 mr-1">
                                  Related:
                                </span>
                                {rule.relatedRuleIds.map((relId) => {
                                  const relRule = ruleMap.get(relId);
                                  return (
                                    <button
                                      key={relId}
                                      type="button"
                                      onClick={() => onSelectRuleId(relId)}
                                      className="rounded-full bg-stone-900/[0.05] px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-900/[0.11] cursor-pointer"
                                    >
                                      {relRule?.title || relId}
                                    </button>
                                  );
                                })}
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const targetTier = (
                                rule.tier >= 1 && rule.tier <= 6 ? rule.tier : 1
                              ) as TierNumber;
                              onPracticeRuleInPath(rule.id, targetTier);
                            }}
                            className="inline-flex items-center gap-2 rounded-full bg-[#1e4d3b] px-4 py-2.5 text-xs font-semibold text-[#faf7f0] shadow-xs hover:bg-[#163a2c] cursor-pointer transition"
                          >
                            <Compass className="h-3.5 w-3.5" />
                            Practice Verses with This Rule
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
