import { useState } from 'react';
import { X, Play, Camera, Shield, Swords } from 'lucide-react';
import {
  CHARACTERS,
  DIFFICULTY_LIST,
  FIGHTING_STYLES,
  FIGHTING_STYLE_LIST,
  GAME_MODES,
  GAME_MODE_LIST,
  ROUND_COUNT_OPTIONS,
  WEAPON_LIST,
} from '../game/constants';
import { CHARACTER_LIST } from '../game/roster';
import {
  AIDifficulty,
  ArenaId,
  CameraMode,
  FighterId,
  FightingStyleId,
  GameModeId,
  MatchConfig,
  WeaponId,
} from '../game/types';

interface SetupModalProps {
  initialConfig: MatchConfig;
  onClose: () => void;
  onStart: (config: MatchConfig) => void;
  onOpenControls: () => void;
  onOpenCharacterSelect: () => void;
}

type TabId = 'match' | 'styles' | 'fighters';

export function SetupModal({
  initialConfig,
  onClose,
  onStart,
  onOpenControls,
  onOpenCharacterSelect,
}: SetupModalProps) {
  const [config, setConfig] = useState<MatchConfig>({ ...initialConfig });
  const [tab, setTab] = useState<TabId>('match');

  const modeSpec = GAME_MODES[config.mode];
  const selectedStyle = FIGHTING_STYLES[config.playerStyle];

  const handleModeChange = (mode: GameModeId) => {
    const spec = GAME_MODES[mode];
    setConfig((prev) => ({
      ...prev,
      mode,
      arena: spec.defaultArena,
      playerWeapon: spec.allowWeapons ? (prev.playerWeapon === 'none' ? CHARACTERS[prev.playerFighter].defaultWeapon : prev.playerWeapon) : 'none',
      opponentWeapon: spec.allowWeapons ? (prev.opponentWeapon === 'none' ? CHARACTERS[prev.opponentFighter].defaultWeapon : prev.opponentWeapon) : 'none',
    }));
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-3 sm:p-6">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-white/15 bg-[#12141a] text-zinc-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              Match Setup &amp; Fighting Styles
            </h2>
            <p className="text-xs text-zinc-400">
              Select mode, arena, fighters, camera view, weapons, and preferred martial arts style.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close setup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-white/10 px-5 py-2.5">
          {[
            { id: 'match' as TabId, label: '1. Mode, Arena & Camera' },
            { id: 'fighters' as TabId, label: '2. Fighters & Weapons' },
            { id: 'styles' as TabId, label: '3. Fighting Style (11)' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="modal-scroll flex-1 overflow-y-auto p-5">
          {tab === 'match' && (
            <div className="space-y-6">
              {/* Arena & Camera independent selectors */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-semibold text-zinc-300">
                    Arena Selection
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { id: 'octagon', title: 'MMA Octagon', desc: 'Eight-sided cage, referee, stadium' },
                      { id: 'street', title: 'Indian Street', desc: 'Kolkata-Delhi street, tea stall, crowd' },
                    ] as { id: ArenaId; title: string; desc: string }[]).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setConfig({ ...config, arena: a.id })}
                        className={`rounded-md border p-3 text-left transition-colors ${
                          config.arena === a.id
                            ? 'border-amber-500 bg-amber-500/14 text-white'
                            : 'border-white/10 bg-zinc-900/70 text-zinc-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-sm font-semibold">{a.title}</div>
                        <div className="mt-0.5 text-[11px] text-zinc-400">{a.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                    <Camera className="h-3.5 w-3.5 text-amber-400" />
                    <span>Camera Mode (Switchable Live with V)</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { id: 'tpp', title: 'TPP', desc: 'Third-person orbit camera' },
                      { id: 'side', title: 'SIDE', desc: 'Classic side-view framing' },
                      { id: 'fpp', title: 'FPP', desc: 'First-person eye view' },
                    ] as { id: CameraMode; title: string; desc: string }[]).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setConfig({ ...config, cameraMode: c.id })}
                        className={`rounded-md border p-2.5 text-left transition-colors ${
                          config.cameraMode === c.id
                            ? 'border-amber-500 bg-amber-500/14 text-white'
                            : 'border-white/10 bg-zinc-900/70 text-zinc-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-sm font-bold tracking-wide">{c.title}</div>
                        <div className="mt-0.5 text-[10px] leading-snug text-zinc-400">{c.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* AI Difficulty & Round Count Selection */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr]">
                <div>
                  <label className="mb-2 block text-xs font-semibold text-zinc-300">
                    AI Difficulty
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {DIFFICULTY_LIST.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setConfig({ ...config, difficulty: d.id as AIDifficulty })}
                        className={`rounded-md border p-3 text-left transition-colors ${
                          config.difficulty === d.id
                            ? 'border-amber-500 bg-amber-500/14 text-white'
                            : 'border-white/10 bg-zinc-900/70 text-zinc-300 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold">{d.name}</span>
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: d.accentColor }}
                          />
                        </div>
                        <div className="mt-1 text-[10px] leading-snug text-zinc-400">
                          {d.shortDesc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-zinc-300">
                    Rounds (3:00 Each)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {ROUND_COUNT_OPTIONS.map((rc) => (
                      <button
                        key={rc}
                        type="button"
                        onClick={() => setConfig({ ...config, roundCount: rc })}
                        className={`rounded-md border p-3 text-center transition-colors ${
                          config.roundCount === rc
                            ? 'border-amber-500 bg-amber-500/14 text-white'
                            : 'border-white/10 bg-zinc-900/70 text-zinc-300 hover:border-white/25'
                        }`}
                      >
                        <div className="font-mono-tab text-base font-extrabold">{rc}</div>
                        <div className="text-[10px] text-zinc-400">Rounds</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* All 8 Game Modes */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-zinc-300">
                  Game Mode
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {GAME_MODE_LIST.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleModeChange(m.id)}
                      className={`flex flex-col rounded-md border p-3 text-left transition-colors ${
                        config.mode === m.id
                          ? 'border-amber-500 bg-amber-500/14 text-white'
                          : 'border-white/10 bg-zinc-900/60 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <span className="text-sm font-semibold leading-snug">{m.name}</span>
                      <span className="mt-1 text-[11px] leading-relaxed text-zinc-400">{m.shortDesc}</span>
                      <span className="mt-auto pt-2 text-[10px] font-medium text-amber-400/90">
                        {m.allowWeapons ? 'Weapons On' : 'Unarmed'} · {m.allowSubmissions ? 'Subs On' : 'No Subs'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'fighters' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-500/35 bg-amber-500/10 p-3.5">
                <div>
                  <div className="text-sm font-bold text-white">6-Character 3D Roster Showcase</div>
                  <div className="text-xs text-zinc-300">
                    Inspect all 6 fighters (4 political satire + 2 original superhero alternatives) with real-time 3D rotation, costumes, and weapons.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenCharacterSelect}
                  className="rounded-md bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400"
                >
                  Open Fighter Select
                </button>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Player Fighter */}
                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                    <Shield className="h-3.5 w-3.5 text-amber-400" />
                    <span>Your Fighter</span>
                  </label>
                  <div className="space-y-2">
                    {CHARACTER_LIST.map((c) => {
                      const fid = c.id as FighterId;
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setConfig({ ...config, playerFighter: fid })}
                          className={`w-full rounded-md border p-2.5 text-left transition-colors ${
                            config.playerFighter === fid
                              ? 'border-amber-500 bg-amber-500/14 text-white'
                              : 'border-white/10 bg-zinc-900/60 text-zinc-300 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold">{c.name}</span>
                            <span className="text-[10px] text-zinc-400">
                              SPD {c.stats.speed} · STR {c.stats.strength}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-zinc-400">{c.archetype}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Opponent Fighter */}
                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                    <Swords className="h-3.5 w-3.5 text-sky-400" />
                    <span>Opponent</span>
                  </label>
                  <div className="space-y-2">
                    {CHARACTER_LIST.map((c) => {
                      const fid = c.id as FighterId;
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setConfig({ ...config, opponentFighter: fid })}
                          className={`w-full rounded-md border p-2.5 text-left transition-colors ${
                            config.opponentFighter === fid
                              ? 'border-sky-400 bg-sky-500/14 text-white'
                              : 'border-white/10 bg-zinc-900/60 text-zinc-300 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold">{c.name}</span>
                            <span className="text-[10px] text-zinc-400">
                              {FIGHTING_STYLES[c.defaultStyle].name}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-zinc-400">{c.archetype}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Weapon Inventory */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-300">
                    Weapon Inventory ({modeSpec.allowWeapons ? 'Permitted in this mode' : 'Disabled in MMA modes — switch to Street / Weapon Fight'})
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {WEAPON_LIST.map((w) => {
                    const disabled = !modeSpec.allowWeapons && w.id !== 'none';
                    return (
                      <button
                        key={w.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => setConfig({ ...config, playerWeapon: w.id as WeaponId })}
                        className={`rounded-md border p-3 text-left transition-colors ${
                          disabled
                            ? 'cursor-not-allowed border-white/5 bg-zinc-900/30 text-zinc-600'
                            : config.playerWeapon === w.id
                            ? 'border-amber-500 bg-amber-500/14 text-white'
                            : 'border-white/10 bg-zinc-900/60 text-zinc-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-semibold">{w.name}</div>
                        <div className="mt-0.5 text-[10px] text-zinc-400">{w.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'styles' && (
            <div className="space-y-5">
              {/* All 11 unlocked martial arts styles */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {FIGHTING_STYLE_LIST.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setConfig({ ...config, playerStyle: st.id as FightingStyleId })}
                    className={`rounded-md border p-3 text-left transition-colors ${
                      config.playerStyle === st.id
                        ? 'border-amber-500 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-zinc-900/60 text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-semibold">{st.name}</span>
                      <span className="text-[10px] text-zinc-400">{st.category}</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-amber-400/90">{st.primaryStance}</div>
                    <p className="mt-1 text-[10px] leading-snug text-zinc-400">{st.shortDesc}</p>
                  </button>
                ))}
              </div>

              {/* Stance / Movement / Animation Variation */}
              <div className="grid grid-cols-1 gap-4 rounded-md border border-white/10 bg-zinc-900/50 p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                    Movement Preset
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['balanced', 'aggressive', 'evasive'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setConfig({ ...config, movementPreset: p })}
                        className={`rounded py-1.5 text-xs font-medium capitalize transition-colors ${
                          config.movementPreset === p
                            ? 'bg-amber-500 text-zinc-950'
                            : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                    Animation Variation
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['classic', 'athletic', 'technical'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setConfig({ ...config, animationVariation: v })}
                        className={`rounded py-1.5 text-xs font-medium capitalize transition-colors ${
                          config.animationVariation === v
                            ? 'bg-amber-500 text-zinc-950'
                            : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <span>
                  Active Preset: <strong className="text-white">{selectedStyle.name}</strong> ({selectedStyle.origin}) · Preferred Takedown: {selectedStyle.preferredTakedown.replace('_', ' ')} · Opponent Style: {FIGHTING_STYLES[config.opponentStyle].name}
                </span>
                <select
                  aria-label="Opponent fighting style"
                  value={config.opponentStyle}
                  onChange={(e) => setConfig({ ...config, opponentStyle: e.target.value as FightingStyleId })}
                  className="rounded border border-white/15 bg-zinc-900 px-2.5 py-1 text-xs text-white"
                >
                  {FIGHTING_STYLE_LIST.map((st) => (
                    <option key={st.id} value={st.id}>
                      Opponent: {st.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-zinc-950/70 px-5 py-3.5">
          <div className="flex items-center gap-3 text-xs text-zinc-400">
            <span>
              {modeSpec.name} · {config.arena === 'octagon' ? 'MMA Octagon' : 'Indian Street'} ·{' '}
              {config.cameraMode === 'side' ? 'SIDE' : config.cameraMode === 'fpp' ? 'FPP' : 'TPP'}
            </span>
            <button
              type="button"
              onClick={onOpenControls}
              className="text-amber-400 hover:text-amber-300 underline underline-offset-2"
            >
              Control Guide
            </button>
          </div>
          <button
            type="button"
            onClick={() => onStart(config)}
            className="flex items-center gap-2 rounded-md bg-amber-500 px-6 py-2.5 text-sm font-bold text-zinc-950 hover:bg-amber-400 active:scale-[0.98] transition-all"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Enter Match</span>
          </button>
        </div>
      </div>
    </div>
  );
}
