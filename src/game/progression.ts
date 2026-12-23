import { CHARACTER_ROSTER, STARTER_FIGHTER_IDS } from './roster';
import { FighterId, PlayerProgression } from './types';

const PROGRESSION_KEY = 'isf_mma_progression_v1';

const DEFAULT_PROGRESSION: PlayerProgression = {
  credits: 150,
  wins: 0,
  matchesPlayed: 0,
  unlockedIds: [...STARTER_FIGHTER_IDS],
};

export function loadProgression(): PlayerProgression {
  try {
    const raw = localStorage.getItem(PROGRESSION_KEY);
    if (!raw) return { ...DEFAULT_PROGRESSION, unlockedIds: [...STARTER_FIGHTER_IDS] };
    const parsed = JSON.parse(raw) as Partial<PlayerProgression>;
    const mergedSet = new Set<FighterId>([
      ...STARTER_FIGHTER_IDS,
      ...((parsed.unlockedIds ?? []).filter((id) => id in CHARACTER_ROSTER) as FighterId[]),
    ]);
    return {
      credits: typeof parsed.credits === 'number' ? Math.max(0, parsed.credits) : 150,
      wins: typeof parsed.wins === 'number' ? Math.max(0, parsed.wins) : 0,
      matchesPlayed: typeof parsed.matchesPlayed === 'number' ? Math.max(0, parsed.matchesPlayed) : 0,
      unlockedIds: Array.from(mergedSet),
    };
  } catch {
    return { ...DEFAULT_PROGRESSION, unlockedIds: [...STARTER_FIGHTER_IDS] };
  }
}

export function saveProgression(prog: PlayerProgression) {
  try {
    localStorage.setItem(PROGRESSION_KEY, JSON.stringify(prog));
  } catch {
    // ignore storage errors
  }
}

export function isFighterUnlocked(id: FighterId, prog: PlayerProgression): boolean {
  const spec = CHARACTER_ROSTER[id];
  if (spec.unlockType === 'starter') return true;
  if (spec.unlockType === 'premium') return false; // reserved for future optional content
  return prog.unlockedIds.includes(id);
}

export function unlockFighter(
  id: FighterId,
  prog: PlayerProgression
): { next: PlayerProgression; ok: boolean } {
  const spec = CHARACTER_ROSTER[id];
  if (spec.unlockType !== 'unlockable') return { next: prog, ok: false };
  if (prog.unlockedIds.includes(id)) return { next: prog, ok: true };
  if (prog.credits < spec.unlockCost) return { next: prog, ok: false };

  const next: PlayerProgression = {
    ...prog,
    credits: prog.credits - spec.unlockCost,
    unlockedIds: [...prog.unlockedIds, id],
  };
  saveProgression(next);
  return { next, ok: true };
}
