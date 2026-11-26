import { useCallback, useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { findKazanimByCode, getUnitsByGrade } from './data/curriculumMap';
import {
  createDefaultState,
  loadProgressState,
  parseImportedProgress,
  recordStepCompletion,
  saveProgressState,
} from './store/progressStore';
import type { UserProgressState } from './types/geometry';
import { CurriculumDashboard } from './components/CurriculumDashboard';
import { LessonPlayer } from './components/LessonPlayer';
import { FreeSandbox } from './components/FreeSandbox';

type ActiveRoute =
  | { view: 'curriculum'; grade: 9 | 10 | 11 | 12 }
  | { view: 'lesson'; kazanimCode: string }
  | { view: 'sandbox' };

export default function App() {
  const [progressState, setProgressState] = useState<UserProgressState>(() => loadProgressState());
  const [route, setRoute] = useState<ActiveRoute>({ view: 'curriculum', grade: 9 });

  // Sync Tailwind v4 dark class & localStorage whenever state updates
  useEffect(() => {
    document.documentElement.classList.toggle('dark', progressState.theme === 'dark');
    saveProgressState(progressState);
  }, [progressState]);

  const toggleTheme = () => {
    setProgressState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleStepComplete = useCallback(
    (kazanimCode: string, stepId: string, totalSteps: number, options?: { isVerify?: boolean; usedHeavyHint?: boolean }) => {
      setProgressState((prev) => recordStepCompletion(prev, kazanimCode, stepId, totalSteps, options));
    },
    []
  );

  const handleExportProgress = () => {
    const blob = new Blob([JSON.stringify(progressState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `geolab-tr-ilerleme-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportProgress = (jsonText: string): boolean => {
    const parsed = parseImportedProgress(jsonText);
    if (!parsed) return false;
    setProgressState(parsed);
    return true;
  };

  const handleResetProgress = () => {
    setProgressState((prev) => ({
      ...createDefaultState(),
      theme: prev.theme,
    }));
  };

  const activeLesson = route.view === 'lesson' ? findKazanimByCode(route.kazanimCode) : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setRoute({ view: 'curriculum', grade: 9 })}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            GeoLab TR
          </button>

          {/* Zone 2: 5 Concise Single-Line Text Navigation Links */}
          <nav aria-label="Sınıf ve sahne gezintisi" className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
            {([9, 10, 11, 12] as const).map((g) => {
              const active =
                (route.view === 'curriculum' && route.grade === g) ||
                (route.view === 'lesson' && activeLesson?.unit.grade === g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setRoute({ view: 'curriculum', grade: g })}
                  className={`py-1 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-700 dark:border-sky-400 text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {g}. Sınıf
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setRoute({ view: 'sandbox' })}
              className={`py-1 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                route.view === 'sandbox'
                  ? 'border-blue-700 dark:border-sky-400 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Serbest Sahne
            </button>
          </nav>

          {/* Zone 3: Single Primary Action (Theme Switch) */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={progressState.theme === 'dark' ? 'Aydınlık temaya geç' : 'Koyu temaya geç'}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {progressState.theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline">Aydınlık</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-600" />
                  <span className="hidden sm:inline">Koyu Tema</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {route.view === 'curriculum' && (
          <CurriculumDashboard
            grade={route.grade}
            units={getUnitsByGrade(route.grade)}
            progressState={progressState}
            onStartKazanim={(code) => setRoute({ view: 'lesson', kazanimCode: code })}
            onOpenSandbox={() => setRoute({ view: 'sandbox' })}
            onExportProgress={handleExportProgress}
            onImportProgress={handleImportProgress}
            onResetProgress={handleResetProgress}
          />
        )}

        {route.view === 'lesson' && activeLesson && (
          <LessonPlayer
            unit={activeLesson.unit}
            kazanim={activeLesson.kazanim}
            progress={progressState.kazanimProgress[activeLesson.kazanim.code]}
            onBack={() => setRoute({ view: 'curriculum', grade: activeLesson.unit.grade })}
            onStepComplete={(stepId, opts) =>
              handleStepComplete(
                activeLesson.kazanim.code,
                stepId,
                activeLesson.kazanim.steps.length,
                opts
              )
            }
            onSelectKazanim={(code) => setRoute({ view: 'lesson', kazanimCode: code })}
          />
        )}

        {route.view === 'sandbox' && <FreeSandbox />}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 mt-12">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>GeoLab TR · Türkiye MEB 2018 Ortaöğretim Matematik Geometri Programı ile uyumludur.</span>
          <span>İlerleme verileri yalnızca tarayıcınızda yerel olarak saklanır.</span>
        </div>
      </footer>
    </div>
  );
}
