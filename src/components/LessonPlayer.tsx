import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type {
  GeneratedQuestionInstance,
  KazanimDef,
  KazanimProgress,
  ResolvedSolidMetrics,
  UnitDef,
  Vec2,
} from '../types/geometry';
import { computeRightSolidMetrics, resolveScene } from '../engine/geometryKernel';
import { generateParametricQuestion } from '../engine/questionEngine';
import { GeometryStage2D } from './GeometryStage2D';
import { GeometryStage3D } from './GeometryStage3D';
import { SpecialQuadExplorer } from './SpecialQuadExplorer';
import { MathText } from './MathText';

interface LessonPlayerProps {
  unit: UnitDef;
  kazanim: KazanimDef;
  progress?: KazanimProgress;
  onBack: () => void;
  onStepComplete: (stepId: string, options?: { isVerify?: boolean; usedHeavyHint?: boolean }) => void;
  onSelectKazanim: (code: string) => void;
}

const PHASE_LABELS: Record<string, string> = {
  explore: 'Keşfet',
  formalize: 'Kavra',
  apply: 'Uygula',
  verify: 'Doğrula',
};

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  unit,
  kazanim,
  progress,
  onBack,
  onStepComplete,
  onSelectKazanim,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const step = kazanim.steps[stepIdx] ?? kazanim.steps[0];

  const [pointOverrides, setPointOverrides] = useState<Record<string, Vec2>>({});
  const [sliderValues, setSliderValues] = useState<Record<string, number>>({});
  const [hoveredIds, setHoveredIds] = useState<string[]>([]);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [metrics3D, setMetrics3D] = useState<ResolvedSolidMetrics | null>(null);

  // Parametric question state
  const [seedOffset, setSeedOffset] = useState(0);
  const [numericInput, setNumericInput] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [checkState, setCheckState] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // Reset local step UI state whenever kazanım or step changes
  useEffect(() => {
    setPointOverrides({});
    setSliderValues({});
    setHoveredIds([]);
    setHintLevel(0);
    setSeedOffset(0);
    setNumericInput('');
    setSelectedChoice(null);
    setCheckState('idle');
    setMetrics3D(null);
  }, [kazanim.code, step.id]);

  // Reset step index when switching kazanım
  useEffect(() => {
    setStepIdx(0);
  }, [kazanim.code]);

  const parametricInstance: GeneratedQuestionInstance | null = useMemo(() => {
    if (step.question?.kind !== 'parametric') return null;
    return generateParametricQuestion(step.question.templateId, step.question.defaultSeed + seedOffset);
  }, [step.question, seedOffset]);

  const activeScene = parametricInstance ? parametricInstance.scene : step.scene;
  const activeScene3D = parametricInstance ? parametricInstance.scene3D : step.scene3D;

  const resolved = useMemo(() => {
    if (!activeScene) return null;
    return resolveScene(activeScene, pointOverrides, sliderValues);
  }, [activeScene, pointOverrides, sliderValues]);

  const effectiveMetrics3D = useMemo(() => {
    if (metrics3D) return metrics3D;
    if (!activeScene3D) return null;
    return computeRightSolidMetrics(
      activeScene3D.solidKind,
      activeScene3D.baseEdge,
      activeScene3D.height,
      activeScene3D.baseDepth,
      activeScene3D.initialUnfold ?? 0,
      activeScene3D.showCrossSection ?? false
    );
  }, [metrics3D, activeScene3D]);

  // Live evaluation for manipulative target questions (2D or 3D)
  const manipulativeResult = useMemo(() => {
    if (step.question?.kind === 'manipulative_target' && resolved) {
      return step.question.evaluate(resolved);
    }
    if (step.question?.kind === 'manipulative_3d_target' && effectiveMetrics3D) {
      return step.question.evaluate3D(effectiveMetrics3D);
    }
    return null;
  }, [step.question, resolved, effectiveMetrics3D]);

  // Auto-mark manipulative step complete when passed
  useEffect(() => {
    if (manipulativeResult?.passed) {
      onStepComplete(step.id, { isVerify: step.phase === 'verify', usedHeavyHint: hintLevel >= 2 });
    }
  }, [manipulativeResult?.passed, step.id, step.phase, hintLevel, onStepComplete]);

  // Active hints from either manipulative (2D/3D) or parametric question
  const activeHints = useMemo(() => {
    if (step.question?.kind === 'manipulative_target' || step.question?.kind === 'manipulative_3d_target') {
      return step.question.hints;
    }
    if (parametricInstance) return parametricInstance.hints;
    return null;
  }, [step.question, parametricInstance]);

  const hintHighlightIds = useMemo(() => {
    if (!activeHints || hintLevel === 0) return [];
    return activeHints[hintLevel - 1]?.highlightIds ?? [];
  }, [activeHints, hintLevel]);

  const hintAuxiliaryObjects = useMemo(() => {
    if (!activeHints || hintLevel === 0) return [];
    return activeHints[hintLevel - 1]?.auxiliaryObjects ?? [];
  }, [activeHints, hintLevel]);

  const combinedHighlights = useMemo(
    () => Array.from(new Set([...hoveredIds, ...hintHighlightIds])),
    [hoveredIds, hintHighlightIds]
  );

  const handleCheckParametric = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parametricInstance) return;

    let isCorrect = false;
    if (parametricInstance.kind === 'numeric' && parametricInstance.expectedNumeric !== undefined) {
      const normalized = numericInput.trim().replace(',', '.');
      const parsed = Number(normalized);
      if (!Number.isNaN(parsed) && normalized !== '') {
        const tol = parametricInstance.numericTolerance ?? 0.05;
        isCorrect = Math.abs(parsed - parametricInstance.expectedNumeric) <= tol;
      }
    } else if (parametricInstance.kind === 'choice') {
      isCorrect = selectedChoice === parametricInstance.expectedChoiceIndex;
    }

    if (isCorrect) {
      setCheckState('correct');
      onStepComplete(step.id, { isVerify: step.phase === 'verify', usedHeavyHint: hintLevel >= 2 });
    } else {
      setCheckState('wrong');
      setHintLevel((prev) => (prev < 3 ? ((prev + 1) as 1 | 2 | 3) : 3));
    }
  };

  const handleNextStep = () => {
    // Mark pure exploration/formalization steps complete when moving forward
    if (!step.question) {
      onStepComplete(step.id);
    }
    if (stepIdx < kazanim.steps.length - 1) {
      setStepIdx((i) => i + 1);
    } else {
      // Advance to next kazanım in this unit if available
      const idxInUnit = unit.kazanimlar.findIndex((k) => k.code === kazanim.code);
      if (idxInUnit >= 0 && idxInUnit < unit.kazanimlar.length - 1) {
        onSelectKazanim(unit.kazanimlar[idxInUnit + 1].code);
      } else {
        onBack();
      }
    }
  };

  const handleNewSeed = () => {
    setSeedOffset((s) => s + 1);
    setNumericInput('');
    setSelectedChoice(null);
    setCheckState('idle');
    setHintLevel(0);
  };

  const completedSet = new Set(progress?.completedStepIds ?? []);
  const isStepSolved =
    !step.question ||
    ((step.question.kind === 'manipulative_target' || step.question.kind === 'manipulative_3d_target') &&
      manipulativeResult?.passed) ||
    (step.question.kind === 'parametric' && checkState === 'correct') ||
    completedSet.has(step.id);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6">
      {/* Top Breadcrumb & Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Müfredat
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {unit.code} {unit.title} · Kazanım {kazanim.code}
            </div>
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-50 truncate">
              {kazanim.shortTitle}
            </h1>
          </div>
        </div>

        {/* Phase Stepper (Functional Segmented Buttons) */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
          {kazanim.steps.map((st, idx) => {
            const active = idx === stepIdx;
            const done = completedSet.has(st.id);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStepIdx(idx)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                <span>
                  {idx + 1}. {PHASE_LABELS[st.phase]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Zone Sandbox Layout: 65% Interactive Stage + 35% Concept & Embedded Question Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Zone: Interactive 2D / 3D / SpecialQuad Geometry Stage */}
        <div className="lg:col-span-8 flex flex-col">
          {step.specialQuadExplorer && !parametricInstance ? (
            <SpecialQuadExplorer />
          ) : activeScene3D ? (
            <GeometryStage3D
              scene3D={activeScene3D}
              onMetricsChange={setMetrics3D}
            />
          ) : (
            activeScene &&
            resolved && (
              <GeometryStage2D
                scene={activeScene}
                resolved={resolved}
                userPointOverrides={pointOverrides}
                sliderValues={sliderValues}
                highlightedIds={combinedHighlights}
                auxiliaryObjects={hintAuxiliaryObjects}
                onPointDrag={(ptId, pos) =>
                  setPointOverrides((prev) => ({ ...prev, [ptId]: pos }))
                }
                onSliderChange={(slId, val) =>
                  setSliderValues((prev) => ({ ...prev, [slId]: val }))
                }
                onResetScene={() => {
                  setPointOverrides({});
                  setSliderValues({});
                }}
              />
            )
          )}
        </div>

        {/* Right Zone: Micro-Step Instruction, Live Readouts, Embedded Question & Scaffolding */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col gap-4 flex-1">
            <div>
              <div className="text-xs font-medium text-blue-700 dark:text-sky-400 mb-1">
                {PHASE_LABELS[step.phase]} · Adım {stepIdx + 1} / {kazanim.steps.length}
              </div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50 leading-snug">
                {step.title}
              </h2>
            </div>

            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              <MathText text={step.microPromptLatex} />
            </p>

            {/* Live Deterministic Readouts with Bidirectional Hover */}
            {step.liveReadouts && resolved && step.liveReadouts.length > 0 && (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                {step.liveReadouts.map((ro, idx) => (
                  <div
                    key={idx}
                    onMouseEnter={() => ro.highlightId && setHoveredIds([ro.highlightId])}
                    onMouseLeave={() => setHoveredIds([])}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs bg-slate-50/70 dark:bg-slate-950/40 hover:bg-blue-50/60 dark:hover:bg-sky-950/30 transition-colors cursor-default"
                  >
                    <span className="text-slate-600 dark:text-slate-300">
                      <MathText text={ro.labelLatex} />
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {ro.compute(resolved)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Live Deterministic Readouts for 3D Solids */}
            {step.liveReadouts3D && effectiveMetrics3D && step.liveReadouts3D.length > 0 && (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                {step.liveReadouts3D.map((ro, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs bg-slate-50/70 dark:bg-slate-950/40"
                  >
                    <span className="text-slate-600 dark:text-slate-300">
                      <MathText text={ro.labelLatex} />
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {ro.compute(effectiveMetrics3D)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Embedded Manipulative Question (2D or 3D) */}
            {(step.question?.kind === 'manipulative_target' || step.question?.kind === 'manipulative_3d_target') &&
              manipulativeResult && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-3">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    <MathText text={step.question.promptLatex} />
                  </div>
                  <div
                    className={`p-3.5 rounded-lg border text-xs leading-relaxed flex items-start gap-2.5 ${
                      manipulativeResult.passed
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                        : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {manipulativeResult.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <HelpCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <MathText text={manipulativeResult.feedbackLatex} />
                  </div>
                </div>
              )}

            {/* Embedded Parametric Deterministic Question */}
            {parametricInstance && (
              <form
                onSubmit={handleCheckParametric}
                className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-3.5"
              >
                <div className="text-sm leading-relaxed text-slate-900 dark:text-slate-100">
                  <MathText text={parametricInstance.promptLatex} />
                </div>

                {parametricInstance.kind === 'numeric' ? (
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={numericInput}
                        onChange={(e) => {
                          setNumericInput(e.target.value);
                          if (checkState !== 'idle') setCheckState('idle');
                        }}
                        placeholder="Yanıtını yaz..."
                        aria-label="Sayısal yanıt"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-sky-400"
                      />
                      {parametricInstance.unit && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500 dark:text-slate-400">
                          {parametricInstance.unit}
                        </span>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer"
                    >
                      Kontrol Et
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {parametricInstance.choicesLatex?.map((choice, idx) => {
                      const isSel = selectedChoice === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setSelectedChoice(idx);
                            setCheckState('idle');
                          }}
                          className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                            isSel
                              ? 'bg-blue-50 dark:bg-sky-950/50 border-blue-600 dark:border-sky-400 text-blue-950 dark:text-sky-100 font-medium'
                              : 'bg-slate-50/70 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <span className="font-mono text-xs text-slate-400 mr-2">
                            {String.fromCharCode(65 + idx)})
                          </span>
                          <MathText text={choice} />
                        </button>
                      );
                    })}
                    <button
                      type="submit"
                      disabled={selectedChoice === null}
                      className="mt-1 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-45 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      Kontrol Et
                    </button>
                  </div>
                )}

                {checkState === 'correct' && (
                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      Doğru! Çözüm matematiksel motorla doğrulandı.
                    </span>
                    <button
                      type="button"
                      onClick={handleNewSeed}
                      className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Yeni Sayılarla
                    </button>
                  </div>
                )}

                {checkState === 'wrong' && (
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-900 dark:text-rose-200 flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    <span>Yanıt eşleşmedi. Sahnedeki görsel ipucunu inceleyip tekrar dene.</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleNewSeed}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Farklı değerlerle soru üret
                  </button>
                </div>
              </form>
            )}

            {/* 3-Layer Visual Scaffolding Hints */}
            {activeHints && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Kademeli Görsel İpucu ({hintLevel}/3)
                  </span>
                  <button
                    type="button"
                    onClick={() => setHintLevel((h) => (h < 3 ? ((h + 1) as 1 | 2 | 3) : 0))}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 hover:bg-amber-100 dark:hover:bg-amber-900/40 whitespace-nowrap cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    {hintLevel === 0 ? 'İpucu Göster' : hintLevel < 3 ? 'Sonraki İpucu' : 'İpucunu Gizle'}
                  </button>
                </div>

                {hintLevel > 0 && (
                  <div className="p-3.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/70 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                    <div className="font-semibold text-amber-900 dark:text-amber-300 mb-1">
                      Seviye {hintLevel}:{' '}
                      {hintLevel === 1 ? 'Görsel Odaklama' : hintLevel === 2 ? 'Strateji ve Bağıntı' : 'Adım Adım Çözüm'}
                    </div>
                    <MathText text={activeHints[hintLevel - 1].promptLatex} />
                  </div>
                )}
              </div>
            )}

            {/* Official MEB Historical / Cultural Note */}
            {step.culturalNote && (
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs leading-relaxed">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  <BookOpen className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400 shrink-0" />
                  <span>{step.culturalNote.title}</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  {step.culturalNote.context}
                </div>
                <p className="text-slate-700 dark:text-slate-300">
                  <MathText text={step.culturalNote.summary} />
                </p>
              </div>
            )}

            {/* Footer Navigation */}
            <div className="mt-auto pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Önceki Adım
              </button>
              <button
                type="button"
                onClick={handleNextStep}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isStepSolved
                    ? 'bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {stepIdx < kazanim.steps.length - 1 ? 'Sonraki Adım' : 'Kazanımı Tamamla'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
