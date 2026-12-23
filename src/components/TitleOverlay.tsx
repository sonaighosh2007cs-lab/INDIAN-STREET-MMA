import { ArrowRight, Settings, SlidersHorizontal, BookOpen, Users } from 'lucide-react';
import { ArenaId } from '../game/types';
import { FullscreenButton } from './FullscreenButton';

interface TitleOverlayProps {
  activeArena: ArenaId;
  onQuickFight: () => void;
  onOpenCharacterSelect: () => void;
  onOpenSetup: () => void;
  onOpenSettings: () => void;
  onOpenControls: () => void;
  onPreviewArena: (arena: ArenaId) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function TitleOverlay({
  activeArena,
  onQuickFight,
  onOpenCharacterSelect,
  onOpenSetup,
  onOpenSettings,
  onOpenControls,
  onPreviewArena,
  isFullscreen,
  onToggleFullscreen,
}: TitleOverlayProps) {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 lg:p-10"
      style={{
        paddingLeft: 'max(16px, env(safe-area-inset-left))',
        paddingRight: 'max(16px, env(safe-area-inset-right))',
        paddingTop: 'max(16px, env(safe-area-inset-top))',
        paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top gradient scrim for legibility without covering the 3D live world */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-44 bg-gradient-to-b from-black/75 via-black/35 to-transparent" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

      {/* Top row: Arena preview toggle + utility actions */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-1 rounded-md bg-zinc-950/80 p-1 border border-white/15">
          <button
            type="button"
            onClick={() => onPreviewArena('octagon')}
            className={`px-3 py-1.5 text-xs font-semibold tracking-wide transition-colors rounded-sm whitespace-nowrap shrink-0 ${
              activeArena === 'octagon'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            MMA Octagon
          </button>
          <button
            type="button"
            onClick={() => onPreviewArena('street')}
            className={`px-3 py-1.5 text-xs font-semibold tracking-wide transition-colors rounded-sm whitespace-nowrap shrink-0 ${
              activeArena === 'street'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            Indian Street
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenControls}
            className="flex items-center gap-1.5 rounded-md border border-white/15 bg-zinc-950/80 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-900 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Controls</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 rounded-md border border-white/15 bg-zinc-950/80 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-900 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Settings</span>
          </button>
          <FullscreenButton
            isFullscreen={isFullscreen}
            onToggle={onToggleFullscreen}
            className="h-8 w-8 rounded-md"
          />
        </div>
      </div>

      {/* Bottom Title Lockup & Primary CTAs over live 3D arena showcase */}
      <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <p className="text-xs font-medium tracking-wider text-amber-400">
            6-Fighter 3D MMA Edition · 3-Min Rounds · Street &amp; Octagon
          </p>
          {/* Bespoke inline SVG Title Lockup */}
          <svg
            viewBox="0 0 640 120"
            className="mt-1.5 h-auto w-full max-w-[490px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
            aria-label="Indian Street Fighters"
          >
            <defs>
              <linearGradient id="isfGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="55%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            <text
              x="0"
              y="56"
              fill="#f8fafc"
              fontFamily="Barlow Condensed, sans-serif"
              fontWeight="800"
              fontSize="60"
              letterSpacing="2"
            >
              INDIAN STREET
            </text>
            <text
              x="0"
              y="108"
              fill="url(#isfGold)"
              fontFamily="Barlow Condensed, sans-serif"
              fontWeight="800"
              fontSize="58"
              letterSpacing="3"
            >
              FIGHTERS
            </text>
            <line x1="255" y1="90" x2="560" y2="90" stroke="#f59e0b" strokeWidth="3" strokeOpacity="0.6" />
            <text
              x="255"
              y="81"
              fill="#cbd5e1"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="600"
              fontSize="16"
              letterSpacing="2.4"
            >
              3D CHARACTER EDITION
            </text>
          </svg>

          <p className="mt-2 text-xs text-zinc-300/90">
            WASD Move · J Punch · K Kick · L Block · G Grapple · T Takedown · E Escape · V Camera · Esc Pause
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCharacterSelect}
            className="flex items-center gap-2 rounded-md bg-amber-500 px-5 py-3 text-sm font-bold tracking-wide text-zinc-950 hover:bg-amber-400 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            <Users className="h-4 w-4" />
            <span>Select Fighter (6)</span>
          </button>
          <button
            type="button"
            onClick={onQuickFight}
            className="flex items-center gap-2 rounded-md border border-amber-400/50 bg-zinc-950/88 px-5 py-3 text-sm font-bold text-amber-400 hover:bg-zinc-900 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            <span>Quick Fight</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenSetup}
            className="flex items-center gap-2 rounded-md border border-white/20 bg-zinc-950/85 px-4 py-3 text-sm font-semibold text-white hover:bg-zinc-900 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Setup</span>
          </button>
        </div>
      </div>
    </div>
  );
}
