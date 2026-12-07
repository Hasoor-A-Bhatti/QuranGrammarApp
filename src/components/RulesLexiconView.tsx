import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Moon,
  Search,
  Sun,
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
import { getColorTheme, getTierTheme } from '../utils/theme';
import { GeometricPattern, MasteryRing } from './GeometricPattern';
import { GlassButton } from './liquid-glass';
import { toast } from './liquid-glass/glass-toast';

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
        <div className="surface-card rounded-[24px] p-10 text-center space-y-2">
          <BookOpen className="h-7 w-7 mx-auto text-emerald-400" />
          <h1 className="text-lg font-bold text-white">
            Arabic Rules Guide is Preparing
          </h1>
          <p className="text-sm text-zinc-400">
            The reference catalog will appear automatically once loaded.
          </p>
        </div>
      </div>
    );
  }

  const showAlphabetSection = activeCategory === 'alphabet';
  const showRulesSection = activeCategory !== 'alphabet';
  const rulesMasteryPct =
    rulesCatalog.rules.length > 0
      ? Math.min(100, Math.round((masteredRuleSet.size / rulesCatalog.rules.length) * 100))
      : 0;
  const grammarJewel = getTierTheme(4);

  return (
    <div className="mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-2.5 sm:pt-4 pb-10 space-y-5 sm:space-y-7">
      {/* Electric Aurora Violet Grammar Reference Header */}
      <section
        className="jewel-stage rounded-[28px] p-5 sm:p-8 text-white"
        style={{ backgroundImage: grammarJewel.jewelGradient }}
      >
        <GeometricPattern variant="lattice" color="#ffffff" opacity={0.11} />

        {/* Giant Editorial Arabic Calligraphic Watermark */}
        <span
          aria-hidden="true"
          dir="rtl"
          className="pointer-events-none select-none font-arabic absolute -top-4 -right-2 text-[140px] sm:text-[200px] leading-none text-white/[0.08]"
        >
          قَوَاعِد
        </span>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Grammar &amp; Alphabet
              </h1>
              <span dir="rtl" lang="ar" className="font-arabic text-2xl text-white/95">
                القَوَاعِد وَالحُرُوف
              </span>
            </div>
            <p className="text-sm font-semibold text-white/85 tabular-nums">
              {rulesCatalog.alphabet.length} letters · {rulesCatalog.rules.length} rules
            </p>
          </div>

          <MasteryRing
            percent={rulesMasteryPct}
            size={76}
            strokeWidth={6}
            progressColor="#ffffff"
            trackColor="rgba(255,255,255,0.2)"
            label={`${masteredRuleSet.size}/${rulesCatalog.rules.length}`}
            sublabel="Rules"
          />
        </div>
      </section>

      {/* Luminous Smoked-Glass Category Pills + Search */}
      <div className="surface-card rounded-[24px] p-4 sm:p-5 space-y-4">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`shrink-0 rounded-2xl px-4 py-2 text-xs transition cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-white text-zinc-950 font-bold shadow-[0_6px_20px_-4px_rgba(255,255,255,0.35)]'
                : 'apple-pill-btn font-bold text-zinc-300 hover:text-white'
            }`}
          >
            All Rules ({rulesCatalog.rules.length})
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
                className={`shrink-0 flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  active ? theme.pillActive : 'apple-pill-btn text-zinc-300 hover:text-white'
                }`}
              >
                <span>{cat.title}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-white/85' : 'text-zinc-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search letters or rules..."
            aria-label="Search rules and alphabet"
            className="duo-input h-12 w-full pl-10 pr-4 text-sm text-white placeholder:font-semibold placeholder:text-zinc-400"
          />
        </div>
      </div>

      {/* 28-Letter Interactive Arabic Alphabet */}
      {showAlphabetSection && filteredAlphabet.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-white">
              Arabic Alphabet
            </h2>
            <div className="hidden sm:flex items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/18 border border-amber-400/30 px-2.5 py-1 text-amber-300">
                <Sun className="h-3 w-3" /> Sun (شمسية)
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/18 border border-sky-400/30 px-2.5 py-1 text-sky-300">
                <Moon className="h-3 w-3" /> Moon (قمرية)
              </span>
            </div>
          </div>

          {selectedLetter && (
            <div className="surface-card card-tint-emerald rounded-[24px] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-4 flex items-center gap-4">
                <div className="g2-squircle flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-400 to-teal-600 border border-emerald-300/35 text-white shadow-[0_10px_28px_-4px_rgba(16,185,129,0.55)]">
                  <span dir="rtl" lang="ar" className="font-arabic text-5xl leading-none">
                    {selectedLetter.letter}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-2xl font-bold text-white">
                      {selectedLetter.name}
                    </h3>
                    <span dir="rtl" className="font-arabic text-xl text-zinc-300">
                      {selectedLetter.arabicName}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-white/[0.07] border border-white/[0.12] px-2.5 py-0.5 text-xs font-semibold text-zinc-200">
                      /{selectedLetter.transliteration}/
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        selectedLetter.sunOrMoon === 'sun'
                          ? 'bg-amber-500/18 border-amber-400/30 text-amber-300'
                          : 'bg-sky-500/18 border-sky-400/30 text-sky-300'
                      }`}
                    >
                      {selectedLetter.sunOrMoon === 'sun' ? (
                        <Sun className="h-3 w-3" />
                      ) : (
                        <Moon className="h-3 w-3" />
                      )}
                      {selectedLetter.sunOrMoon === 'sun' ? 'Sun Letter' : 'Moon Letter'}
                    </span>
                    <span className="rounded-full bg-emerald-500/18 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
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
                    className="surface-vellum rounded-2xl p-2.5 text-center"
                  >
                    <div dir="rtl" lang="ar" className="font-arabic text-2xl leading-[1.8] text-white">
                      {glyph}
                    </div>
                    <div className="text-[10px] font-semibold text-zinc-400">
                      {label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Makhraj & Example */}
              <div className="lg:col-span-4 space-y-2 text-xs">
                <div className="surface-vellum rounded-2xl p-3.5 space-y-1">
                  <div className="font-semibold text-white">
                    Makhraj: <span className="text-emerald-300">{selectedLetter.makhraj}</span>
                  </div>
                  <p className="text-zinc-300 leading-relaxed">{selectedLetter.pronunciationTip}</p>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-black/35 border border-white/[0.12] px-3.5 py-2">
                  <span className="text-[11px] font-medium text-zinc-400">
                    Quran Example ({selectedLetter.exampleRef})
                  </span>
                  <span dir="rtl" lang="ar" className="font-arabic text-xl text-white">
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
                      ? 'bg-emerald-500/20 border border-emerald-400/60 ring-1 ring-emerald-400/50 text-white shadow-[0_0_24px_rgba(16,185,129,0.28)] -translate-y-0.5'
                      : 'bg-white/[0.05] border border-white/[0.10] text-white hover:bg-white/[0.10] hover:border-emerald-400/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-[9px] font-semibold">
                    <span className={isSelected ? 'text-emerald-200' : 'text-zinc-400'}>
                      {letter.order}
                    </span>
                    {letter.sunOrMoon === 'sun' ? (
                      <Sun className={`h-2.5 w-2.5 ${isSelected ? 'text-amber-300' : 'text-amber-400/90'}`} />
                    ) : (
                      <Moon className={`h-2.5 w-2.5 ${isSelected ? 'text-sky-300' : 'text-sky-400/90'}`} />
                    )}
                  </div>
                  <div
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-2xl leading-[1.7] my-0.5 text-white"
                  >
                    {letter.letter}
                  </div>
                  <div
                    className={`truncate text-[10px] font-semibold ${
                      isSelected ? 'text-white' : 'text-zinc-300'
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
          <h2 className="text-lg font-bold tracking-tight text-white">
            {activeCategory === 'all'
              ? `All Rules (${filteredRules.length})`
              : `${sortedCategories.find((c) => c.id === activeCategory)?.title || activeCategory} (${filteredRules.length})`}
          </h2>

          {filteredRules.length === 0 ? (
            <div className="surface-card rounded-[24px] p-10 text-center text-sm text-zinc-400">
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
                    className={`surface-card surface-card-interactive ${theme.cardTint} rounded-[22px] p-5 flex flex-col gap-3.5 transition-all ${
                      isExpanded ? 'md:col-span-2 ring-1 ring-emerald-400/45 shadow-[0_0_32px_rgba(16,185,129,0.12)]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectRuleId(isExpanded ? null : rule.id)}
                        className="text-left flex-1 min-w-0 cursor-pointer group"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${theme.badge}`}>
                            T{rule.tier}
                          </span>
                          {rule.symbol && (
                            <span
                              dir="rtl"
                              className="rounded-md bg-black/35 border border-white/[0.12] px-2 py-0.5 font-arabic text-base text-white"
                            >
                              {rule.symbol}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap items-baseline gap-2">
                          <h3 className="text-[16px] font-bold text-white group-hover:text-emerald-300 transition-colors">
                            {rule.title}
                          </h3>
                          <span dir="rtl" lang="ar" className="font-arabic text-lg text-zinc-400">
                            {rule.arabicTitle}
                          </span>
                        </div>

                        <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-zinc-300">
                          {rule.shortSummary}
                        </p>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            toggleRuleMastered(rule.id);
                            if (!isMastered) {
                              toast.success('Rule mastered', { description: rule.title });
                            }
                          }}
                          aria-pressed={isMastered}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                            isMastered
                              ? 'bg-emerald-500 text-white shadow-[0_4px_16px_rgba(16,185,129,0.45)]'
                              : 'apple-pill-btn text-zinc-200 hover:text-white'
                          }`}
                        >
                          <Check className="h-3 w-3" />
                          {isMastered ? 'Done' : 'Mark'}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectRuleId(isExpanded ? null : rule.id)}
                          aria-label={isExpanded ? 'Collapse rule details' : 'Expand rule details'}
                          className="apple-pill-btn flex h-8 w-8 items-center justify-center rounded-full text-zinc-300 hover:text-white cursor-pointer"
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
                      <div className="pt-3.5 border-t border-white/[0.08] space-y-4">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                          <div className="surface-vellum rounded-2xl p-4 space-y-1.5">
                            <div className="text-xs font-bold text-white">
                              Explanation
                            </div>
                            <p className="text-xs sm:text-[13px] leading-relaxed text-zinc-300">
                              {rule.explanation}
                            </p>
                          </div>

                          <div className="surface-vellum rounded-2xl p-4 space-y-1.5">
                            <div className="text-xs font-bold text-emerald-300">
                              How to Spot It
                            </div>
                            <p className="text-xs sm:text-[13px] leading-relaxed text-zinc-300">
                              {rule.howToSpot}
                            </p>
                          </div>

                          <div className="surface-vellum rounded-2xl p-4 space-y-1.5">
                            <div className="text-xs font-bold text-amber-300">
                              Pronunciation &amp; Application
                            </div>
                            <p className="text-xs sm:text-[13px] leading-relaxed text-zinc-300">
                              {rule.pronunciationGuide}
                            </p>
                          </div>
                        </div>

                        {rule.examples?.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-xs font-bold text-zinc-300">
                              Quranic Examples
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {rule.examples.map((ex, exIdx) => (
                                <div
                                  key={`${rule.id}-ex-${exIdx}`}
                                  className="surface-vellum rounded-2xl p-4 space-y-1.5"
                                >
                                  <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
                                    <span className="tabular-nums">{ex.alislamKey}</span>
                                    {ex.highlight && (
                                      <span
                                        dir="rtl"
                                        className="rounded-md bg-emerald-500/18 border border-emerald-400/30 px-2 py-0.5 font-arabic text-sm text-emerald-300"
                                      >
                                        {ex.highlight}
                                      </span>
                                    )}
                                  </div>
                                  <p
                                    dir="rtl"
                                    lang="ar"
                                    className="font-arabic text-2xl leading-[2.3] text-right text-white"
                                  >
                                    {ex.arabic}
                                  </p>
                                  <div className="text-xs text-zinc-300">
                                    <span className="italic font-medium">{ex.transliteration}</span>
                                    {ex.meaning && (
                                      <span className="text-zinc-400"> — {ex.meaning}</span>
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
                                <span className="text-[11px] font-semibold text-zinc-400 mr-1">
                                  Related:
                                </span>
                                {rule.relatedRuleIds.map((relId) => {
                                  const relRule = ruleMap.get(relId);
                                  return (
                                    <button
                                      key={relId}
                                      type="button"
                                      onClick={() => onSelectRuleId(relId)}
                                      className="rounded-full bg-white/[0.07] border border-white/[0.12] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/[0.14] hover:text-white transition cursor-pointer"
                                    >
                                      {relRule?.title || relId}
                                    </button>
                                  );
                                })}
                              </>
                            )}
                          </div>

                          <GlassButton
                            size="md"
                            material="tinted"
                            className="bg-emerald-500 text-white shadow-[0_8px_24px_-6px_rgba(16,185,129,0.55)]"
                            icon={<ArrowRight />}
                            onClick={() => {
                              const targetTier = (
                                rule.tier >= 1 && rule.tier <= 6 ? rule.tier : 1
                              ) as TierNumber;
                              onPracticeRuleInPath(rule.id, targetTier);
                            }}
                          >
                            Practice Verses with This Rule
                          </GlassButton>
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
