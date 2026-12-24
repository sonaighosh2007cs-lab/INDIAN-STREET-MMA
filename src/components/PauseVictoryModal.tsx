import { FIGHTING_STYLE_LIST, WEAPON_LIST } from '../game/constants';
import { FightingStyleId, HudSnapshot, WeaponId } from '../game/types';

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onSwitchCamera: () => void;
  onSwitchStyle: (style: FightingStyleId) => void;
  onSwitchWeapon: (weapon: WeaponId) => void;
  onOpenControls: () => void;
  onOpenSettings: () => void;
  onRematch: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  hud,
  onResume,
  onSwitchCamera,
  onSwitchStyle,
  onSwitchWeapon,
  onOpenControls,
  onOpenSettings,
  onRematch,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4">
      <div className="w-full max-w-md rounded-lg border border-white/15 bg-[#12141a] p-5 text-zinc-100 shadow-2xl">
        <h2 className="font-display text-3xl font-extrabold tracking-wide text-white">
          Match Paused
        </h2>
        <p className="mt-0.5 text-xs text-zinc-400">
          {hud.arena === 'octagon' ? 'MMA Octagon' : 'Indian Street Arena'} · Round {hud.roundNumber}/{hud.totalRounds}
        </p>

        {/* Live Style & Weapon Switch */}
        <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-zinc-300">
              Switch Fighting Style (Live)
            </label>
            <select
              value={hud.playerStyle}
              onChange={(e) => onSwitchStyle(e.target.value as FightingStyleId)}
              className="w-full rounded border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white"
            >
              {FIGHTING_STYLE_LIST.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.category})
                </option>
              ))}
            </select>
          </div>

          {hud.weaponsAllowed && (
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-zinc-300">
                Weapon Inventory
              </label>
              <select
                value={hud.playerWeapon}
                onChange={(e) => onSwitchWeapon(e.target.value as WeaponId)}
                className="w-full rounded border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white"
              >
                {WEAPON_LIST.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onResume}
            className="col-span-2 rounded-md bg-amber-500 py-2.5 text-sm font-bold text-zinc-950 hover:bg-amber-400"
          >
            Resume Fight
          </button>
          <button
            type="button"
            onClick={onSwitchCamera}
            className="rounded-md border border-white/15 bg-zinc-900 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            Camera: {hud.cameraMode === 'side' ? 'SIDE' : hud.cameraMode === 'fpp' ? 'FPP' : 'TPP'}
          </button>
          <button
            type="button"
            onClick={onOpenControls}
            className="rounded-md border border-white/15 bg-zinc-900 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            Controls
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded-md border border-white/15 bg-zinc-900 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            Settings
          </button>
          <button
            type="button"
            onClick={onRematch}
            className="rounded-md border border-white/15 bg-zinc-900 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            Restart Match
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="col-span-2 rounded-md border border-white/10 py-2 text-xs font-medium text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  hud: HudSnapshot;
  onRematch: () => void;
  onNextStage: () => void;
  onReturnTitle: () => void;
}

export function VictoryModal({ hud, onRematch, onNextStage, onReturnTitle }: VictoryModalProps) {
  const s = hud.victorySummary;
  if (!s) return null;
  const playerWon = s.winner === 'player';
  const hasNext =
    playerWon && (hud.mode === 'tournament' || hud.mode === 'survival');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4">
      <div className="w-full max-w-md rounded-lg border border-amber-500/40 bg-[#12141a] p-6 text-zinc-100 shadow-2xl">
        <p className="text-xs font-semibold tracking-wider text-amber-400">
          {hud.arena === 'octagon' ? 'Official Decision · MMA Octagon' : 'Street Champion · Final Bell'}
        </p>
        <h2 className="mt-1 font-display text-5xl font-extrabold tracking-wide text-white">
          {playerWon ? 'VICTORY' : s.winner === 'draw' ? 'DRAW' : 'DEFEAT'}
        </h2>
        <p className="mt-1 text-sm text-zinc-300">
          {s.winnerName} wins by <strong className="text-amber-400">{s.method}</strong>
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2 border-y border-white/10 py-3.5 text-center">
          <div>
            <div className="font-mono-tab text-xl font-bold text-white">{s.strikesLanded}</div>
            <div className="text-[10px] text-zinc-400">Strikes</div>
          </div>
          <div>
            <div className="font-mono-tab text-xl font-bold text-white">{s.takedownsLanded}</div>
            <div className="text-[10px] text-zinc-400">Takedowns</div>
          </div>
          <div>
            <div className="font-mono-tab text-xl font-bold text-white">{s.maxCombo}x</div>
            <div className="text-[10px] text-zinc-400">Best Combo</div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-zinc-400">
          <span>Rounds: <strong className="text-zinc-200">{s.roundsWonPlayer}–{s.roundsWonOpponent}</strong> ({s.totalRounds})</span>
          <span>Subs: <strong className="text-zinc-200">{s.submissionsAttempted}</strong> · Esc: <strong className="text-zinc-200">{s.escapesCompleted}</strong></span>
          <span className="text-amber-400 font-semibold">+{s.creditsEarned} CR</span>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          {hasNext && (
            <button
              type="button"
              onClick={onNextStage}
              className="rounded-md bg-amber-500 py-2.5 text-sm font-bold text-zinc-950 hover:bg-amber-400"
            >
              {hud.mode === 'tournament' ? `Next Bout (Stage ${(s.tournamentStage ?? 1) + 1})` : 'Next Survival Wave'}
            </button>
          )}
          <button
            type="button"
            onClick={onRematch}
            className={`rounded-md py-2.5 text-sm font-bold ${
              hasNext
                ? 'border border-white/20 bg-zinc-900 text-white hover:bg-zinc-800'
                : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
            }`}
          >
            Rematch
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="rounded-md border border-white/10 py-2 text-xs font-medium text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}
