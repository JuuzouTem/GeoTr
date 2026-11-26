import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { MasteryStatus, UnitDef, UserProgressState } from '../types/geometry';
import { computeMasteryStatus } from '../store/progressStore';
import { MathText } from './MathText';

interface CurriculumDashboardProps {
  grade: 9 | 10 | 11 | 12;
  units: UnitDef[];
  progressState: UserProgressState;
  onStartKazanim: (code: string) => void;
  onOpenSandbox: () => void;
  onExportProgress: () => void;
  onImportProgress: (jsonText: string) => boolean;
  onResetProgress: () => void;
}

const STATUS_META: Record<MasteryStatus, { label: string; textClass: string }> = {
  not_started: { label: 'Başlanmadı', textClass: 'text-slate-500 dark:text-slate-400' },
  exploring: { label: 'Keşfediliyor', textClass: 'text-amber-700 dark:text-amber-400' },
  practiced: { label: 'Uygulandı', textClass: 'text-blue-700 dark:text-sky-400' },
  mastered: { label: 'Ustalaşıldı', textClass: 'text-emerald-700 dark:text-emerald-400' },
};

const GRADE_DESCRIPTIONS: Record<9 | 10 | 11 | 12, { title: string; subtitle: string }> = {
  9: {
    title: '9. Sınıf — Üçgenler (9.4)',
    subtitle:
      'MEB 2018 resmi işleniş sırasıyla 5 alt konu, 16 kazanım ve 70 ders saatlik etkileşimli keşif programı.',
  },
  10: {
    title: '10. Sınıf — Çokgenler, Dörtgenler ve Uzay Geometri (10.5 & 10.6)',
    subtitle:
      'Dışbükey çokgenler, hiyerarşik özel dörtgenler (Origami/Tangram) ve Three.js 3D prizma-piramit modülü (Faz 2 kapsamı).',
  },
  11: {
    title: '11. Sınıf — Doğrunun Analitiği, Çember/Daire ve Döner Cisimler (11.2, 11.5, 11.6)',
    subtitle:
      'Analitik düzlemde doğru, çemberde açı-teğet-daire ve 3D silindir-koni-küre modülü (Faz 3 kapsamı).',
  },
  12: {
    title: '12. Sınıf — Dönüşüm Geometrisi ve Çemberin Analitiği (12.4 & 12.7)',
    subtitle:
      'Analitik düzlemde öteleme, dönme, simetri bileşkeleri ve çemberin analitik incelenmesi (Faz 4 kapsamı).',
  },
};

export const CurriculumDashboard: React.FC<CurriculumDashboardProps> = ({
  grade,
  units,
  progressState,
  onStartKazanim,
  onOpenSandbox,
  onExportProgress,
  onImportProgress,
  onResetProgress,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const availableKazanimlar = units.flatMap((u) => u.kazanimlar);
  const totalSteps = availableKazanimlar.reduce((acc, k) => acc + k.steps.length, 0);
  const completedSteps = availableKazanimlar.reduce((acc, k) => {
    const kp = progressState.kazanimProgress[k.code];
    return acc + (kp ? Math.min(k.steps.length, kp.completedStepIds.length) : 0);
  }, 0);
  const masteredCount = availableKazanimlar.filter(
    (k) => computeMasteryStatus(progressState.kazanimProgress[k.code], k.steps.length) === 'mastered'
  ).length;
  const completionPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  const nextRecommendedKazanim = availableKazanimlar.find(
    (k) => computeMasteryStatus(progressState.kazanimProgress[k.code], k.steps.length) !== 'mastered'
  ) ?? availableKazanimlar[0];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportProgress(String(reader.result ?? ''));
      setImportNotice(ok ? 'İlerleme yedeği başarıyla yüklendi.' : 'Geçersiz yedek dosyası.');
      setTimeout(() => setImportNotice(null), 3500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const meta = GRADE_DESCRIPTIONS[grade];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Hero Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-2xl">
          <div className="text-xs font-medium text-blue-700 dark:text-sky-400 mb-2">
            MEB 2018 Ortaöğretim Matematik · Geometri Öğrenme Alanı
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mb-2.5">
            {meta.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {meta.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {nextRecommendedKazanim ? (
            <button
              type="button"
              onClick={() => onStartKazanim(nextRecommendedKazanim.code)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>
                {completedSteps > 0 ? 'Kaldığın Yerden Devam Et' : 'İlk Kazanımla Başla'} ({nextRecommendedKazanim.code})
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenSandbox}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Serbest Geometri Sahnesini Aç</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* Progress & Local Storage Controls (Grade 9 active view) */}
      {availableKazanimlar.length > 0 && (
        <section className="py-6 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="grid grid-cols-3 gap-6 sm:gap-10">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Genel İlerleme</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                %{completionPct}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {completedSteps} / {totalSteps} adım
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Ustalaşılan Kazanım</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {masteredCount} / {availableKazanimlar.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">İpucusuz doğrulama</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Doğrulama Motoru</div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 mt-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Deterministik</span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">MEB 2018 denetimli</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportProgress}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Yedeği İndir
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Yedek Yükle
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Sıfırla
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs">
                <span className="text-rose-800 dark:text-rose-200 font-medium">Emin misin?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-2 py-0.5 rounded bg-rose-600 text-white font-medium cursor-pointer"
                >
                  Evet
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-0.5 rounded text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Vazgeç
                </button>
              </div>
            )}
            {importNotice && (
              <span className="text-xs font-medium text-blue-700 dark:text-sky-400">{importNotice}</span>
            )}
          </div>
        </section>
      )}

      {/* Units List in Official MEB 2018 Order */}
      <div className="mt-8 flex flex-col gap-10">
        {units.map((unit) => (
          <section key={unit.id} className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-50">
                  {unit.code}. {unit.title}
                </h2>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {unit.kazanimCodes.length} Kazanım · {unit.hours} Ders Saati ·{' '}
                  {unit.available ? 'Etkileşimli Modül Aktif' : 'Planlanan Sonraki Faz'}
                </div>
              </div>
              {unit.forbiddenNotes[0] && (
                <div className="text-xs text-slate-500 dark:text-slate-400 max-w-md sm:text-right">
                  Müfredat Sınırı: {unit.forbiddenNotes[0]}
                </div>
              )}
            </div>

            {unit.available ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {unit.kazanimlar.map((kaz) => {
                  const kp = progressState.kazanimProgress[kaz.code];
                  const status = computeMasteryStatus(kp, kaz.steps.length);
                  const doneCount = kp ? Math.min(kaz.steps.length, kp.completedStepIds.length) : 0;
                  const metaStatus = STATUS_META[status];

                  return (
                    <button
                      key={kaz.code}
                      type="button"
                      onClick={() => onStartKazanim(kaz.code)}
                      className="group text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-sky-400 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-sky-400"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3 text-xs mb-2">
                          <span className="font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                            {kaz.code} · {kaz.steps.length} Adım
                          </span>
                          <span className={`inline-flex items-center gap-1 font-medium ${metaStatus.textClass}`}>
                            {status === 'mastered' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : status === 'not_started' ? (
                              <Circle className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            {metaStatus.label}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50 group-hover:text-blue-700 dark:group-hover:text-sky-400 transition-colors mb-1.5">
                          {kaz.shortTitle}
                        </h3>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 mb-3">
                          {kaz.summary}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 text-xs">
                        <span className="text-slate-700 dark:text-slate-300 truncate">
                          <MathText text={kaz.symbolsLatex} />
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-blue-700 dark:text-sky-400 whitespace-nowrap shrink-0">
                          {doneCount > 0 ? `Devam (${doneCount}/${kaz.steps.length})` : 'Başla'}
                          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mb-1.5">
                    Kazanımlar: {unit.kazanimCodes.join(' · ')}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {unit.previewSummary}
                  </p>
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                  Yol Haritasında Planlandı
                </div>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};
