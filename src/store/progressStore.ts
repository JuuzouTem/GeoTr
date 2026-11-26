import type { KazanimProgress, MasteryStatus, UserProgressState } from '../types/geometry';

export const STORAGE_KEY = 'geolab_tr_state_v1';

export function createDefaultState(): UserProgressState {
  return {
    version: 1,
    theme: 'light',
    kazanimProgress: {},
  };
}

export function loadProgressState(): UserProgressState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;
    if (parsed.version !== 1 || typeof parsed.kazanimProgress !== 'object') {
      return createDefaultState();
    }
    return {
      version: 1,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      kazanimProgress: parsed.kazanimProgress ?? {},
    };
  } catch {
    return createDefaultState();
  }
}

export function saveProgressState(state: UserProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private browsing restriction ignored safely
  }
}

export function computeMasteryStatus(
  progress: KazanimProgress | undefined,
  totalSteps: number
): MasteryStatus {
  if (!progress || progress.completedStepIds.length === 0) {
    return 'not_started';
  }
  const allDone = progress.completedStepIds.length >= totalSteps && totalSteps > 0;
  if (allDone && progress.verifyCorrectCount >= 1 && progress.hintsUsed <= 1) {
    return 'mastered';
  }
  if (allDone) {
    return 'practiced';
  }
  return 'exploring';
}

export function recordStepCompletion(
  state: UserProgressState,
  kazanimCode: string,
  stepId: string,
  totalSteps: number,
  options?: { isVerify?: boolean; usedHeavyHint?: boolean }
): UserProgressState {
  const existing: KazanimProgress = state.kazanimProgress[kazanimCode] ?? {
    status: 'exploring',
    completedStepIds: [],
    attempts: 0,
    hintsUsed: 0,
    verifyCorrectCount: 0,
    lastVisitedAt: new Date().toISOString(),
  };

  const completedSet = new Set(existing.completedStepIds);
  completedSet.add(stepId);

  const updated: KazanimProgress = {
    ...existing,
    completedStepIds: Array.from(completedSet),
    attempts: existing.attempts + 1,
    hintsUsed: existing.hintsUsed + (options?.usedHeavyHint ? 1 : 0),
    verifyCorrectCount: existing.verifyCorrectCount + (options?.isVerify ? 1 : 0),
    lastVisitedAt: new Date().toISOString(),
  };
  updated.status = computeMasteryStatus(updated, totalSteps);

  return {
    ...state,
    kazanimProgress: {
      ...state.kazanimProgress,
      [kazanimCode]: updated,
    },
  };
}

export function parseImportedProgress(jsonText: string): UserProgressState | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<UserProgressState>;
    if (parsed.version !== 1 || !parsed.kazanimProgress || typeof parsed.kazanimProgress !== 'object') {
      return null;
    }
    return {
      version: 1,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      kazanimProgress: parsed.kazanimProgress,
    };
  } catch {
    return null;
  }
}
