import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Moon,
  Search,
  Sparkles,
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

  // When arriving directly via #/rules/:ruleId, ensure its category is visible and scroll into view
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

  // Select first alphabet letter by default when alphabet loads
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
        <div className="glass-card rounded-3xl p-10 text-center space-y-2">
          <BookOpen className="h-8 w-8 mx-auto text-emerald-600" />
          <h1 className="text-lg font-extrabold text-slate-900">
            Arabic Rules Lexicon is Preparing
          </h1>
          <p className="text-sm text-slate-500">
            The reference catalog (public/data/arabic-rules.json) will appear automatically once generated.
          </p>
        </div>
      </div>
    );
  }

  const showAlphabetSection = activeCategory === 'all' || activeCategory === 'alphabet';
  const showRulesSection = activeCategory !== 'alphabet';

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <BookOpen className="h-3.5 w-3.5" />
            Complete Reference Library
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Arabic Rules &amp; Alphabet Lexicon
          </h1>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
          <span className="rounded-full bg-emerald-500/12 px-3 py-1.5 text-emerald-800">
            {masteredRuleSet.size} / {rulesCatalog.rules.length} rules mastered
          </span>
        </div>
      </div>

      {/* Category Tabs + Search */}
      <div className="glass-card rounded-3xl p-4 space-y-3.5">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`shrink-0 rounded-2xl px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'glass-control text-slate-700 hover:text-slate-900'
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
                className={`shrink-0 flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
                  active ? theme.pillActive : 'glass-control text-slate-700 hover:text-slate-900'
                }`}
              >
                <span>{cat.title}</span>
                <span
                  dir="rtl"
                  className={`font-arabic text-sm ${active ? 'text-white/90' : 'text-slate-500'}`}
                >
                  {cat.arabicTitle}
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-900/[0.07] text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any letter, harakah, Tajweed rule, Waqf sign, or grammar term..."
            className="w-full rounded-2xl bg-white/85 py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder-slate-400 outline-none ring-1 ring-slate-900/[0.09] focus:bg-white focus:ring-2 focus:ring-emerald-500/45 transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-900/[0.07] hover:text-slate-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 28-Letter Interactive Arabic Alphabet Grid */}
      {showAlphabetSection && filteredAlphabet.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" />
                28 Arabic Letters • Positional Forms &amp; Makharij
              </div>
              <h2 className="mt-0.5 text-lg sm:text-xl font-extrabold text-slate-900">
                Interactive Arabic Alphabet
              </h2>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-1 text-amber-900">
                <Sun className="h-3 w-3" /> Sun Letter (شمسية)
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2.5 py-1 text-sky-900">
                <Moon className="h-3 w-3" /> Moon Letter (قمرية)
              </span>
            </div>
          </div>

          {/* Focused Letter Detail Panel */}
          {selectedLetter && (
            <div className="glass-card rounded-3xl p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-4 flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25">
                  <span dir="rtl" lang="ar" className="font-arabic text-5xl leading-none">
                    {selectedLetter.letter}
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-extrabold text-slate-900">
                      {selectedLetter.name}
                    </h3>
                    <span dir="rtl" className="font-arabic text-xl font-bold text-slate-600">
                      {selectedLetter.arabicName}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-slate-900/[0.07] px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      /{selectedLetter.transliteration}/
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        selectedLetter.sunOrMoon === 'sun'
                          ? 'bg-amber-500/14 text-amber-900'
                          : 'bg-sky-500/12 text-sky-900'
                      }`}
                    >
                      {selectedLetter.sunOrMoon === 'sun' ? (
                        <Sun className="h-3 w-3" />
                      ) : (
                        <Moon className="h-3 w-3" />
                      )}
                      {selectedLetter.sunOrMoon === 'sun' ? 'Sun Letter' : 'Moon Letter'}
                    </span>
                    <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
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
                    className="rounded-2xl bg-white/80 p-2.5 text-center ring-1 ring-slate-900/[0.07]"
                  >
                    <div dir="rtl" lang="ar" className="font-arabic text-2xl leading-[1.8] text-slate-900">
                      {glyph}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Makhraj & Example */}
              <div className="lg:col-span-4 space-y-2 text-xs">
                <div className="rounded-2xl bg-white/75 p-3 ring-1 ring-slate-900/[0.07] space-y-1">
                  <div className="font-bold text-slate-900">
                    Makhraj: <span className="font-semibold text-emerald-700">{selectedLetter.makhraj}</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{selectedLetter.pronunciationTip}</p>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-slate-900/[0.04] px-3 py-2">
                  <span className="text-[11px] font-bold text-slate-500">
                    Quran Example ({selectedLetter.exampleRef})
                  </span>
                  <span dir="rtl" lang="ar" className="font-arabic text-xl font-bold text-slate-900">
                    {selectedLetter.exampleWord}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 28 Letter Tiles Grid (RTL order) */}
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
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25 ring-2 ring-emerald-700/30 -translate-y-0.5'
                      : 'glass-card hover:bg-white text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between text-[9px] font-bold">
                    <span className={isSelected ? 'text-white/75' : 'text-slate-400'}>
                      {letter.order}
                    </span>
                    {letter.sunOrMoon === 'sun' ? (
                      <Sun className={`h-2.5 w-2.5 ${isSelected ? 'text-amber-200' : 'text-amber-500'}`} />
                    ) : (
                      <Moon className={`h-2.5 w-2.5 ${isSelected ? 'text-sky-200' : 'text-sky-500'}`} />
                    )}
                  </div>
                  <div
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-2xl leading-[1.7] font-bold my-0.5"
                  >
                    {letter.letter}
                  </div>
                  <div
                    className={`truncate text-[10px] font-bold ${
                      isSelected ? 'text-white/95' : 'text-slate-600'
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
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              {activeCategory === 'all'
                ? `All Grammar & Recitation Rules (${filteredRules.length})`
                : `${sortedCategories.find((c) => c.id === activeCategory)?.title || activeCategory} (${filteredRules.length})`}
            </h2>
          </div>

          {filteredRules.length === 0 ? (
            <div className="glass-card rounded-3xl p-10 text-center text-sm text-slate-500">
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
                    className={`glass-card rounded-3xl p-5 flex flex-col gap-3.5 transition-all ${
                      isExpanded ? 'md:col-span-2 ring-2 ring-emerald-500/40 bg-white/85' : ''
                    }`}
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectRuleId(isExpanded ? null : rule.id)}
                        className="text-left flex-1 min-w-0 cursor-pointer group"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${theme.badge}`}>
                            {rule.category}
                          </span>
                          <span className="rounded-full bg-slate-900/[0.06] px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            Tier {rule.tier}
                          </span>
                          {rule.symbol && (
                            <span
                              dir="rtl"
                              className="rounded-lg bg-slate-900/[0.07] px-2 py-0.5 font-arabic text-base text-slate-800"
                            >
                              {rule.symbol}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
                          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-emerald-800 transition-colors">
                            {rule.title}
                          </h3>
                          <span dir="rtl" lang="ar" className="font-arabic text-lg font-bold text-slate-600">
                            {rule.arabicTitle}
                          </span>
                        </div>

                        <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-slate-600">
                          {rule.shortSummary}
                        </p>
                      </button>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleRuleMastered(rule.id)}
                          aria-pressed={isMastered}
                          className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                            isMastered
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'glass-control text-slate-700'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {isMastered ? 'Mastered' : 'Master'}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectRuleId(isExpanded ? null : rule.id)}
                          aria-label={isExpanded ? 'Collapse rule details' : 'Expand rule details'}
                          className="glass-control flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Expanded Detail Content */}
                    {isExpanded && (
                      <div className="pt-3 border-t border-slate-900/[0.08] space-y-4">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                          <div className="rounded-2xl bg-white/85 p-4 ring-1 ring-slate-900/[0.07] space-y-1">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                              Explanation
                            </div>
                            <p className="text-xs sm:text-[13px] leading-relaxed text-slate-700">
                              {rule.explanation}
                            </p>
                          </div>

                          <div className="rounded-2xl bg-white/85 p-4 ring-1 ring-slate-900/[0.07] space-y-1">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                              How to Spot It
                            </div>
                            <p className="text-xs sm:text-[13px] leading-relaxed text-slate-700">
                              {rule.howToSpot}
                            </p>
                          </div>

                          <div className="rounded-2xl bg-white/85 p-4 ring-1 ring-slate-900/[0.07] space-y-1">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                              Pronunciation / Application
                            </div>
                            <p className="text-xs sm:text-[13px] leading-relaxed text-slate-700">
                              {rule.pronunciationGuide}
                            </p>
                          </div>
                        </div>

                        {/* Quranic Examples */}
                        {rule.examples?.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                              Quranic Examples
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {rule.examples.map((ex, exIdx) => (
                                <div
                                  key={`${rule.id}-ex-${exIdx}`}
                                  className="rounded-2xl bg-slate-50/90 p-3.5 ring-1 ring-slate-900/[0.07] space-y-1.5"
                                >
                                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                                    <span>Alislam {ex.alislamKey}</span>
                                    {ex.highlight && (
                                      <span
                                        dir="rtl"
                                        className="rounded-lg bg-emerald-500/12 px-2 py-0.5 font-arabic text-sm text-emerald-900"
                                      >
                                        {ex.highlight}
                                      </span>
                                    )}
                                  </div>
                                  <p
                                    dir="rtl"
                                    lang="ar"
                                    className="font-arabic text-2xl leading-[2.3] text-right text-slate-900"
                                  >
                                    {ex.arabic}
                                  </p>
                                  <div className="text-xs text-slate-600">
                                    <span className="italic font-medium">{ex.transliteration}</span>
                                    {ex.meaning && (
                                      <span className="text-slate-500"> — {ex.meaning}</span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Related Rules & Practice CTA */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {rule.relatedRuleIds?.length > 0 && (
                              <>
                                <span className="text-[11px] font-bold text-slate-500 mr-1">
                                  Related:
                                </span>
                                {rule.relatedRuleIds.map((relId) => {
                                  const relRule = ruleMap.get(relId);
                                  return (
                                    <button
                                      key={relId}
                                      type="button"
                                      onClick={() => onSelectRuleId(relId)}
                                      className="rounded-full bg-slate-900/[0.06] px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-900/[0.12] cursor-pointer"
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
                            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700 cursor-pointer transition"
                          >
                            <Compass className="h-4 w-4" />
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
