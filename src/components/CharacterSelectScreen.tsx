import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Lock,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  ZoomIn,
  ZoomOut,
  Check,
  Info,
  Swords,
} from 'lucide-react';
import {
  DIFFICULTY_LIST,
  GAME_MODES,
} from '../game/constants';
import { isFighterUnlocked } from '../game/progression';
import { CATEGORY_LABELS, CHARACTER_LIST, CHARACTER_ROSTER } from '../game/roster';
import {
  AIDifficulty,
  ArenaId,
  CameraMode,
  FighterCategory,
  FighterId,
  MatchConfig,
  PlayerProgression,
  RarityTier,
  WeaponId,
} from '../game/types';
import { useSelectGamepad } from '../hooks/useGamepad';
import { CharacterShowcase3D, CharacterShowcaseHandle } from './CharacterShowcase3D';
import { FighterPortrait } from './FighterPortrait';
import { FullscreenButton } from './FullscreenButton';

interface CharacterSelectScreenProps {
  initialConfig: MatchConfig;
  progression: PlayerProgression;
  onUnlockFighter: (id: FighterId) => void;
  onConfirmConfig: (cfg: MatchConfig) => void;
  onStartMatch: (cfg: MatchConfig) => void;
  onBack: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

type SortKey = 'roster' | 'name' | 'strength' | 'speed' | 'grappling' | 'rarity';
type UnlockFilter = 'all' | 'unlocked' | 'locked';

const CATEGORY_ORDER: ('all' | FighterCategory)[] = [
  'all',
  'indian_politics',
  'original_heroes',
];

const RARITY_RANK: Record<RarityTier, number> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

const RARITY_COLOR: Record<RarityTier, string> = {
  common: 'text-zinc-400',
  rare: 'text-sky-400',
  epic: 'text-purple-400',
  legendary: 'text-amber-400',
};

export function CharacterSelectScreen({
  initialConfig,
  progression,
  onUnlockFighter,
  onConfirmConfig,
  onStartMatch,
  onBack,
  isFullscreen,
  onToggleFullscreen,
}: CharacterSelectScreenProps) {
  const showcaseRef = useRef<CharacterShowcaseHandle | null>(null);

  const [config, setConfig] = useState<MatchConfig>({ ...initialConfig });
  const [slotTarget, setSlotTarget] = useState<'player' | 'opponent'>('player');
  const [focusedId, setFocusedId] = useState<FighterId>(initialConfig.playerFighter);

  const [category, setCategory] = useState<'all' | FighterCategory>('all');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('roster');
  const [unlockFilter, setUnlockFilter] = useState<UnlockFilter>('all');
  const [showBioDrawer, setShowBioDrawer] = useState(false);

  const focusedSpec = CHARACTER_ROSTER[focusedId];
  const focusedUnlocked = isFighterUnlocked(focusedId, progression);

  const activeCostumeIdx =
    slotTarget === 'player' ? config.playerCostume : config.opponentCostume;
  const activeStyle =
    slotTarget === 'player' ? config.playerStyle : config.opponentStyle;

  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = CHARACTER_LIST.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      const unlocked = isFighterUnlocked(c.id, progression);
      if (unlockFilter === 'unlocked' && !unlocked) return false;
      if (unlockFilter === 'locked' && unlocked) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.characterClass.toLowerCase().includes(q) &&
        !c.archetype.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'strength':
          return b.stats.strength - a.stats.strength;
        case 'speed':
          return b.stats.speed - a.stats.speed;
        case 'grappling':
          return b.stats.grappling - a.stats.grappling;
        case 'rarity':
          return RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
        case 'roster':
        default:
          return parseInt(a.rosterNumber, 10) - parseInt(b.rosterNumber, 10);
      }
    });
  }, [category, search, sortKey, unlockFilter, progression]);

  const selectCharacter = (id: FighterId) => {
    setFocusedId(id);
    const spec = CHARACTER_ROSTER[id];
    if (isFighterUnlocked(id, progression)) {
      setConfig((prev) => {
        const nextStyle = spec.defaultStyle;
        const allowW = GAME_MODES[prev.mode].allowWeapons;
        const nextWeapon: WeaponId = allowW ? spec.defaultWeapon : 'none';
        if (slotTarget === 'player') {
          return {
            ...prev,
            playerFighter: id,
            playerCostume: 0,
            playerStyle: nextStyle,
            playerWeapon: nextWeapon,
          };
        }
        return {
          ...prev,
          opponentFighter: id,
          opponentCostume: 0,
          opponentStyle: nextStyle,
          opponentWeapon: nextWeapon,
        };
      });
    }
  };

  const handleConfirmFighter = () => {
    if (!focusedUnlocked) return;
    const spec = CHARACTER_ROSTER[focusedId];
    const nextCfg: MatchConfig =
      slotTarget === 'player'
        ? {
            ...config,
            playerFighter: focusedId,
            playerStyle: config.playerStyle || spec.defaultStyle,
          }
        : {
            ...config,
            opponentFighter: focusedId,
            opponentStyle: config.opponentStyle || spec.defaultStyle,
          };
    setConfig(nextCfg);
    onConfirmConfig(nextCfg);
    if (slotTarget === 'player') {
      setSlotTarget('opponent');
      setFocusedId(nextCfg.opponentFighter);
    }
  };

  const navigateGrid = (dx: number, dy: number) => {
    if (filteredRoster.length === 0) return;
    const idx = Math.max(
      0,
      filteredRoster.findIndex((c) => c.id === focusedId)
    );
    const cols = window.innerWidth >= 1024 ? 2 : 3;
    const nextIdx = Math.max(0, Math.min(filteredRoster.length - 1, idx + dx + dy * cols));
    selectCharacter(filteredRoster[nextIdx].id);
  };

  const cycleCategory = (dir: -1 | 1) => {
    const i = CATEGORY_ORDER.indexOf(category);
    const next = CATEGORY_ORDER[(i + dir + CATEGORY_ORDER.length) % CATEGORY_ORDER.length];
    setCategory(next);
  };

  // Game Controller support for character select!
  useSelectGamepad(true, {
    onNavigate: navigateGrid,
    onRotateRightStick: (rx) => showcaseRef.current?.rotateBy(rx * 0.08),
    onConfirm: handleConfirmFighter,
    onBack,
    onPrevCategory: () => cycleCategory(-1),
    onNextCategory: () => cycleCategory(1),
  });

  const statItems = [
    { label: 'Speed', value: focusedSpec.stats.speed, color: 'bg-sky-400' },
    { label: 'Strength', value: focusedSpec.stats.strength, color: 'bg-amber-500' },
    { label: 'Defense', value: focusedSpec.stats.defense, color: 'bg-emerald-400' },
    { label: 'Stamina', value: focusedSpec.stats.stamina, color: 'bg-cyan-400' },
    { label: 'Agility', value: focusedSpec.stats.agility, color: 'bg-purple-400' },
    { label: 'Grappling', value: focusedSpec.stats.grappling, color: 'bg-rose-400' },
  ];

  const canStart =
    isFighterUnlocked(config.playerFighter, progression) &&
    isFighterUnlocked(config.opponentFighter, progression);

  return (
    <div className="fixed inset-0 z-40 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#090b10] text-zinc-100">
      {/* Top Category & Filter Strip */}
      <header
        className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-white/10 bg-[#0d1017] px-2.5 py-1.5 sm:px-5 sm:py-2.5 lg:gap-2 [@media(max-height:540px)_and_(max-width:1023px)]:flex-nowrap [@media(max-height:540px)_and_(max-width:1023px)]:py-1"
        style={{
          paddingLeft: 'max(10px, env(safe-area-inset-left))',
          paddingRight: 'max(10px, env(safe-area-inset-right))',
          paddingTop: 'max(6px, env(safe-area-inset-top))',
        }}
      >
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 rounded-md border border-white/15 bg-zinc-900 px-2 py-1 sm:px-2.5 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-zinc-200 hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
          <span className="font-display text-base sm:text-xl font-extrabold tracking-wide text-white whitespace-nowrap shrink-0">
            Fighter Select
          </span>
          <span className="hidden md:inline text-xs text-zinc-400 whitespace-nowrap shrink-0">
            · {progression.unlockedIds.length}/6 Unlocked ·{' '}
            <strong className="text-amber-400 font-mono-tab">{progression.credits} CR</strong>
          </span>
        </div>

        {/* Mobile Fullscreen shortcut keeps top-right corner reachable even when filters scroll */}
        <div className="flex lg:hidden items-center gap-1 shrink-0 order-2 [@media(max-height:540px)_and_(max-width:1023px)]:order-3">
          <FullscreenButton
            isFullscreen={isFullscreen}
            onToggle={onToggleFullscreen}
          />
        </div>

        {/* Category Filter Tabs */}
        <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto touch-pan-x lg:order-none lg:w-auto [@media(max-height:540px)_and_(max-width:1023px)]:order-2 [@media(max-height:540px)_and_(max-width:1023px)]:w-auto [@media(max-height:540px)_and_(max-width:1023px)]:min-w-0 [@media(max-height:540px)_and_(max-width:1023px)]:flex-1">
          {CATEGORY_ORDER.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-sm px-2 py-1 sm:px-2.5 sm:py-1.5 text-[10px] sm:text-[11px] font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </nav>

        {/* Search / Sort / Unlock Filters */}
        <div className="order-4 flex w-full items-center gap-1.5 overflow-x-auto touch-pan-x lg:order-none lg:w-auto [@media(max-height:540px)_and_(max-width:1023px)]:hidden">
          <div className="relative shrink-0">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search fighter..."
              className="w-28 sm:w-36 rounded border border-white/12 bg-zinc-900 pl-7 pr-2 py-1 text-[11px] text-white placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <select
            aria-label="Sort fighters"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="shrink-0 rounded border border-white/12 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-200"
          >
            <option value="roster">Order: #01–06</option>
            <option value="name">Name</option>
            <option value="strength">Strength</option>
            <option value="speed">Speed</option>
            <option value="grappling">Grappling</option>
            <option value="rarity">Rarity</option>
          </select>
          <select
            aria-label="Filter unlock status"
            value={unlockFilter}
            onChange={(e) => setUnlockFilter(e.target.value as UnlockFilter)}
            className="shrink-0 rounded border border-white/12 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-200"
          >
            <option value="all">All</option>
            <option value="unlocked">Unlocked</option>
            <option value="locked">Locked</option>
          </select>
          <div className="hidden lg:flex shrink-0">
            <FullscreenButton
              isFullscreen={isFullscreen}
              onToggle={onToggleFullscreen}
            />
          </div>
        </div>
      </header>

      {/* Main 3-Column Fighting-Game Selection Stage (Desktop unchanged; mobile portrait stacks cleanly; mobile landscape uses 2 columns side-by-side) */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden [@media(max-height:540px)_and_(max-width:1023px)]:grid [@media(max-height:540px)_and_(max-width:1023px)]:grid-cols-[248px_1fr] lg:grid lg:grid-cols-[290px_1fr_290px]">
        {/* LEFT PANEL: 6-Character Roster Grid */}
        <aside className="modal-scroll flex shrink-0 flex-col border-b border-white/10 bg-[#0d1017]/90 [@media(max-height:540px)_and_(max-width:1023px)]:min-h-0 [@media(max-height:540px)_and_(max-width:1023px)]:border-b-0 [@media(max-height:540px)_and_(max-width:1023px)]:border-r lg:min-h-0 lg:border-b-0 lg:border-r lg:overflow-y-auto">
          <div
            className="flex items-center justify-between gap-1 border-b border-white/10 px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] shrink-0"
            style={{ paddingLeft: 'max(10px, env(safe-area-inset-left))' }}
          >
            <span className="font-semibold text-zinc-400 truncate [@media(max-height:540px)_and_(max-width:1023px)]:hidden">
              Showing {filteredRoster.length} fighters
            </span>
            <div className="flex gap-1 shrink-0 [@media(max-height:540px)_and_(max-width:1023px)]:w-full [@media(max-height:540px)_and_(max-width:1023px)]:justify-between">
              <button
                type="button"
                onClick={() => {
                  setSlotTarget('player');
                  setFocusedId(config.playerFighter);
                }}
                className={`rounded px-1.5 py-0.5 sm:px-2 text-[10px] font-bold whitespace-nowrap ${
                  slotTarget === 'player'
                    ? 'bg-amber-500 text-zinc-950'
                    : 'bg-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                P1: {CHARACTER_ROSTER[config.playerFighter].shortName}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSlotTarget('opponent');
                  setFocusedId(config.opponentFighter);
                }}
                className={`rounded px-1.5 py-0.5 sm:px-2 text-[10px] font-bold whitespace-nowrap ${
                  slotTarget === 'opponent'
                    ? 'bg-sky-500 text-zinc-950'
                    : 'bg-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                CPU: {CHARACTER_ROSTER[config.opponentFighter].shortName}
              </button>
            </div>
          </div>

          <div
            className="modal-scroll grid max-h-[146px] grid-cols-2 gap-1.5 overflow-y-auto touch-pan-y p-2 sm:grid-cols-3 sm:p-2.5 [@media(max-height:540px)_and_(max-width:1023px)]:max-h-none [@media(max-height:540px)_and_(max-width:1023px)]:min-h-0 [@media(max-height:540px)_and_(max-width:1023px)]:flex-1 [@media(max-height:540px)_and_(max-width:1023px)]:grid-cols-2 lg:max-h-none lg:grid-cols-2"
            style={{ paddingLeft: 'max(8px, env(safe-area-inset-left))' }}
          >
            {filteredRoster.map((c) => {
              const unlocked = isFighterUnlocked(c.id, progression);
              const isFocused = focusedId === c.id;
              const isP1 = config.playerFighter === c.id;
              const isCpu = config.opponentFighter === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectCharacter(c.id)}
                  className={`group relative flex items-center gap-2 rounded-md border p-1.5 text-left transition-colors ${
                    isFocused
                      ? 'border-amber-500 bg-amber-500/14 text-white'
                      : isP1
                      ? 'border-amber-500/50 bg-zinc-900/90 text-zinc-100'
                      : isCpu
                      ? 'border-sky-500/50 bg-zinc-900/90 text-zinc-100'
                      : 'border-white/8 bg-zinc-900/55 text-zinc-300 hover:border-white/25'
                  }`}
                >
                  <div className="relative">
                    <FighterPortrait spec={c} size={42} />
                    {!unlocked && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-[4px] bg-black/65">
                        <Lock className="h-3.5 w-3.5 text-zinc-300" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono-tab text-[9px] text-zinc-500">
                        {c.rosterNumber}
                      </span>
                      <span className={`text-[9px] font-bold uppercase ${RARITY_COLOR[c.rarity]}`}>
                        {c.rarity.slice(0, 3)}
                      </span>
                    </div>
                    <div className="truncate text-[11px] font-bold leading-tight">
                      {c.shortName}
                    </div>
                    <div className="truncate text-[9px] text-zinc-400">
                      {c.unlockType === 'starter'
                        ? 'Starter'
                        : c.unlockType === 'premium'
                        ? 'Premium'
                        : unlocked
                        ? 'Unlocked'
                        : `${c.unlockCost} CR`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* CENTER PANEL: Dominant Real-Time 3D Character Showcase */}
        <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0b0d12]">
          <CharacterShowcase3D
            ref={showcaseRef}
            fighterId={focusedId}
            costumeIndex={activeCostumeIdx}
            weapon="none"
            style={activeStyle}
            previewAnim="idle"
            locked={!focusedUnlocked}
          />

          {/* Top-center subtle character title over 3D viewport */}
          <div className="pointer-events-none absolute inset-x-0 top-1.5 sm:top-3 flex flex-col items-center px-10 text-center">
            <div className="flex items-center gap-1.5 sm:gap-2 text-[9px] sm:text-[10px] font-bold tracking-widest text-amber-400">
              <span>#{focusedSpec.rosterNumber}</span>
              <span>·</span>
              <span>{CATEGORY_LABELS[focusedSpec.category].toUpperCase()}</span>
              <span>·</span>
              <span className={RARITY_COLOR[focusedSpec.rarity]}>
                {focusedSpec.rarity.toUpperCase()}
              </span>
            </div>
            <h1 className="font-display text-xl sm:text-4xl [@media(max-height:540px)_and_(max-width:1023px)]:text-xl font-extrabold leading-tight tracking-wide text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]">
              {focusedSpec.name}
            </h1>
          </div>

          {/* Locked / Unlock Overlay Banner (non-blocking — still rotate & zoom 3D!) */}
          {!focusedUnlocked && (
            <div className="pointer-events-auto absolute left-1/2 top-20 -translate-x-1/2 flex flex-col items-center gap-1.5 rounded-md border border-amber-500/40 bg-zinc-950/90 px-4 py-2 text-center shadow-xl">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                <Lock className="h-3.5 w-3.5" />
                <span>
                  {focusedSpec.unlockType === 'premium'
                    ? 'Reserved Future Content'
                    : `Locked · ${focusedSpec.unlockRequirement}`}
                </span>
              </div>
              {focusedSpec.unlockType === 'unlockable' && (
                <button
                  type="button"
                  disabled={progression.credits < focusedSpec.unlockCost}
                  onClick={() => onUnlockFighter(focusedId)}
                  className={`rounded px-3.5 py-1 text-[11px] font-bold transition-colors ${
                    progression.credits >= focusedSpec.unlockCost
                      ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                      : 'cursor-not-allowed bg-zinc-800 text-zinc-500'
                  }`}
                >
                  Unlock for {focusedSpec.unlockCost} CR (You have {progression.credits})
                </button>
              )}
            </div>
          )}

          {/* Camera Zoom & Reset micro-controls (top-right inside viewport) */}
          <div className="absolute right-3 top-3 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => showcaseRef.current?.zoomBy(-0.4)}
              className="rounded border border-white/15 bg-zinc-950/80 p-1.5 text-zinc-200 hover:bg-zinc-800"
              title="Zoom In"
              aria-label="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => showcaseRef.current?.zoomBy(0.4)}
              className="rounded border border-white/15 bg-zinc-950/80 p-1.5 text-zinc-200 hover:bg-zinc-800"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => showcaseRef.current?.resetView()}
              className="rounded border border-white/15 bg-zinc-950/80 p-1.5 text-zinc-200 hover:bg-zinc-800"
              title="Reset Rotation"
              aria-label="Reset Rotation"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Subtle control hint along bottom edge of 3D stage */}
          <div className="pointer-events-none absolute inset-x-0 bottom-1.5 sm:bottom-2.5 flex flex-col items-center px-2">
            <p className="rounded bg-zinc-950/75 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[9px] sm:text-[10px] text-zinc-400 text-center">
              <span className="lg:hidden">Drag to rotate · Pinch to zoom</span>
              <span className="hidden lg:inline">Drag/Swipe to rotate · Scroll/Pinch to zoom · Controller: Stick rotate, LB/RB roster, A select</span>
            </p>
          </div>
        </main>

        {/* RIGHT PANEL: Stats, Class & Bio */}
        <aside className="modal-scroll hidden lg:flex flex-col gap-4 overflow-y-auto border-l border-white/10 bg-[#0d1017]/90 p-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wider text-amber-400">
                {focusedSpec.characterClass}
              </span>
              <span className={`text-[10px] font-bold uppercase ${RARITY_COLOR[focusedSpec.rarity]}`}>
                {focusedSpec.rarity}
              </span>
            </div>
            <h2 className="mt-0.5 font-display text-2xl font-bold text-white leading-tight">
              {focusedSpec.name}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-300">
              {focusedSpec.tagline}
            </p>
            {focusedSpec.inspiredLabel && (
              <p className="mt-1.5 rounded border border-white/10 bg-zinc-900/70 px-2.5 py-1.5 text-[10px] text-zinc-400">
                {focusedSpec.inspiredLabel}
              </p>
            )}
          </div>

          {/* 6 Fictional Stat Bars */}
          <div className="space-y-2.5 border-t border-white/10 pt-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-300">
              <span>Fighter Attributes</span>
              <span className="text-[9px] text-zinc-500">Fictional values</span>
            </div>
            {statItems.map((st) => (
              <div key={st.label}>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-zinc-300">{st.label}</span>
                  <span className="font-mono-tab font-bold text-white">{st.value}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-sm bg-zinc-800">
                  <div
                    className={`h-full transition-all duration-200 ${st.color}`}
                    style={{ width: `${st.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Fighter Bio */}
          <div className="border-t border-white/10 pt-3.5">
            <h3 className="text-[11px] font-semibold text-zinc-300">Profile</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
              {focusedSpec.bio}
            </p>
          </div>

          {/* Selected Matchup Preview */}
          <div className="mt-auto rounded-md border border-white/10 bg-zinc-900/60 p-3 text-xs">
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>Current Matchup</span>
              <Swords className="h-3.5 w-3.5 text-amber-400" />
            </div>
            <div className="mt-1.5 flex items-center justify-between font-semibold">
              <span className="text-amber-400 truncate max-w-[44%]">
                {CHARACTER_ROSTER[config.playerFighter].shortName}
              </span>
              <span className="text-zinc-500 text-[10px]">vs</span>
              <span className="text-sky-400 truncate max-w-[44%] text-right">
                {CHARACTER_ROSTER[config.opponentFighter].shortName}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Bio Drawer for mobile / narrow screens */}
      {showBioDrawer && (
        <div className="modal-scroll fixed inset-x-3 bottom-20 z-50 max-h-[60dvh] overflow-y-auto touch-pan-y rounded-lg border border-white/15 bg-[#12141a] p-3.5 sm:p-4 shadow-2xl lg:hidden">
          <div className="flex items-center justify-between">
            <strong className="font-display text-lg text-white">{focusedSpec.name}</strong>
            <button
              type="button"
              onClick={() => setShowBioDrawer(false)}
              className="text-xs text-amber-400"
            >
              Close
            </button>
          </div>
          <p className="mt-1 text-xs text-zinc-300">{focusedSpec.bio}</p>
          <div className="mt-2 grid grid-cols-3 gap-2 text-[10px] text-zinc-300">
            {statItems.map((s) => (
              <div key={s.label} className="rounded bg-zinc-900 px-2 py-1">
                {s.label}: <strong className="text-white">{s.value}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BOTTOM PANEL: Clean Fighter Options (Costume, Arena, Camera, Difficulty, Rounds & Start Match) */}
      <footer
        className="flex shrink-0 flex-col gap-1.5 border-t border-white/10 bg-[#0d1017] px-2.5 py-2 sm:px-5 sm:py-2.5 [@media(max-height:540px)_and_(max-width:1023px)]:flex-row [@media(max-height:540px)_and_(max-width:1023px)]:items-center [@media(max-height:540px)_and_(max-width:1023px)]:justify-between [@media(max-height:540px)_and_(max-width:1023px)]:py-1.5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-2"
        style={{
          paddingLeft: 'max(10px, env(safe-area-inset-left))',
          paddingRight: 'max(10px, env(safe-area-inset-right))',
          paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
        }}
      >
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2 overflow-x-auto touch-pan-x pb-0.5 lg:flex-initial lg:overflow-visible lg:flex-wrap lg:pb-0">
          {/* Costume Swatch Picker */}
          <div className="flex shrink-0 items-center gap-1.5 text-[11px] text-zinc-400">
            <span className="hidden sm:inline">Costume:</span>
            {focusedSpec.costumes.map((cos, idx) => (
              <button
                key={cos.id}
                type="button"
                title={cos.name}
                onClick={() =>
                  setConfig((prev) =>
                    slotTarget === 'player'
                      ? { ...prev, playerCostume: idx }
                      : { ...prev, opponentCostume: idx }
                  )
                }
                className={`h-6 w-6 shrink-0 rounded-sm border-2 transition-transform ${
                  activeCostumeIdx === idx
                    ? 'scale-110 border-amber-400'
                    : 'border-white/20 hover:border-white/60'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${cos.primary} 55%, ${cos.secondary} 55%)`,
                }}
                aria-label={cos.name}
              />
            ))}
          </div>

          <select
            aria-label="Arena"
            value={config.arena}
            onChange={(e) => setConfig({ ...config, arena: e.target.value as ArenaId })}
            className="shrink-0 rounded border border-white/15 bg-zinc-900 px-2 py-1 sm:py-1.5 text-[11px] text-zinc-200"
          >
            <option value="octagon">MMA Octagon</option>
            <option value="street">Indian Street</option>
          </select>

          <div className="flex shrink-0 items-center rounded border border-white/15 bg-zinc-900 p-0.5" role="group" aria-label="Camera mode">
            {(['tpp', 'side', 'fpp'] as CameraMode[]).map((cm) => (
              <button
                key={cm}
                type="button"
                onClick={() => setConfig({ ...config, cameraMode: cm })}
                className={`rounded-sm px-2 py-1 text-[10px] sm:px-2.5 sm:text-[11px] font-bold uppercase tracking-wide transition-colors ${
                  config.cameraMode === cm
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {cm}
              </button>
            ))}
          </div>

          <select
            aria-label="AI difficulty"
            value={config.difficulty}
            onChange={(e) => setConfig({ ...config, difficulty: e.target.value as AIDifficulty })}
            className="shrink-0 rounded border border-white/15 bg-zinc-900 px-2 py-1 sm:py-1.5 text-[11px] font-semibold text-amber-300"
          >
            {DIFFICULTY_LIST.map((d) => (
              <option key={d.id} value={d.id}>
                AI: {d.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Match rounds"
            value={config.roundCount}
            onChange={(e) => setConfig({ ...config, roundCount: Number(e.target.value) as 3 | 5 | 10 })}
            className="shrink-0 rounded border border-white/15 bg-zinc-900 px-2 py-1 sm:py-1.5 text-[11px] font-semibold text-sky-300"
          >
            <option value={3}>3 Rds (3:00)</option>
            <option value={5}>5 Rds (3:00)</option>
            <option value={10}>10 Rds (3:00)</option>
          </select>

          <button
            type="button"
            onClick={() => setShowBioDrawer((v) => !v)}
            className="flex shrink-0 lg:hidden items-center gap-1 rounded border border-white/15 bg-zinc-900 px-2 py-1 sm:py-1.5 text-[11px] text-zinc-200"
          >
            <Info className="h-3.5 w-3.5" />
            <span>Info</span>
          </button>
        </div>

        {/* Confirm & Start Match CTAs — always visible & unclipped on all mobile screen sizes */}
        <div className="flex shrink-0 items-center justify-end gap-2">
          <button
            type="button"
            disabled={!focusedUnlocked}
            onClick={handleConfirmFighter}
            className="flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-md border border-amber-500/60 bg-zinc-900 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-bold text-amber-400 hover:bg-amber-500/15 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span>{slotTarget === 'player' ? 'Select P1' : 'Select CPU'}</span>
          </button>

          <button
            type="button"
            disabled={!canStart}
            onClick={() => onStartMatch(config)}
            className="flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-md bg-amber-500 px-4 py-1.5 sm:px-5 sm:py-2 text-xs font-extrabold tracking-wide text-zinc-950 hover:bg-amber-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            {canStart ? <Play className="h-3.5 w-3.5 shrink-0 fill-current" /> : <Sparkles className="h-3.5 w-3.5 shrink-0" />}
            <span>Start Match</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
