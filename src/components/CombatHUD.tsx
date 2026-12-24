import { Camera, Pause, Settings, Volume2, VolumeX } from 'lucide-react';
import { DIFFICULTY_SPECS, FIGHTING_STYLES, WEAPONS } from '../game/constants';
import { HudSnapshot } from '../game/types';
import { FullscreenButton } from './FullscreenButton';

interface CombatHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onSwitchCamera: () => void;
  onPause: () => void;
  onOpenSettings: () => void;
  onEscapeMash: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function CombatHUD({
  hud,
  muted,
  onToggleMute,
  onSwitchCamera,
  onPause,
  onOpenSettings,
  onEscapeMash,
  isFullscreen,
  onToggleFullscreen,
}: CombatHUDProps) {
  const p1Pct = Math.max(0, Math.min(100, (hud.playerHealth / hud.playerMaxHealth) * 100));
  const p2Pct = Math.max(0, Math.min(100, (hud.opponentHealth / hud.opponentMaxHealth) * 100));
  const p1En = Math.max(0, Math.min(100, (hud.playerEnergy / hud.playerMaxEnergy) * 100));
  const p2En = Math.max(0, Math.min(100, (hud.opponentEnergy / hud.opponentMaxEnergy) * 100));

  const formatTime = (secs: number) => {
    const s = Math.max(0, Math.ceil(secs));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return hud.mode === 'practice' ? 'FREE' : `${m}:${rem.toString().padStart(2, '0')}`;
  };

  const stateDescriptor = hud.submission
    ? `SUBMISSION · ${hud.submission.label}`
    : hud.groundPosition
    ? `GROUND · ${hud.groundPosition.replace('_', ' ').toUpperCase()} (${hud.playerIsTop ? 'TOP' : 'BOTTOM'})`
    : hud.playerState === 'clinch_hold' || hud.playerState === 'clinch_strike'
    ? 'CLINCH GRAPPLE'
    : 'STANDING';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between"
      style={{
        paddingLeft: 'max(8px, env(safe-area-inset-left))',
        paddingRight: 'max(8px, env(safe-area-inset-right))',
        paddingTop: 'max(6px, env(safe-area-inset-top))',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top Broadcast Fighter Bars (zero backdrop-filter!) */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Player 1 */}
        <div className="w-[38%] max-w-md rounded-md bg-zinc-950/78 p-1.5 sm:p-2 border border-white/12">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate font-display text-sm sm:text-lg font-bold tracking-wide text-white">
              {hud.playerName}
              {hud.phase === 'intro' && hud.playerRoundHpDelta < 0 && (
                <span className="ml-1.5 font-mono-tab text-[10px] font-bold text-rose-400">
                  {hud.playerRoundHpDelta}%
                </span>
              )}
            </span>
            <span className="font-mono-tab text-xs font-bold text-amber-400">
              {hud.playerHealth}%
            </span>
          </div>
          <div className="mt-1 h-2.5 w-full overflow-hidden rounded-sm bg-zinc-800">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-orange-400 transition-[width] duration-200 ease-out"
              style={{ width: `${p1Pct}%` }}
            />
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-zinc-800/90">
            <div
              className={`h-full transition-[width] duration-150 ease-out ${
                hud.playerEnergy <= 24
                  ? 'bg-rose-500'
                  : hud.playerEnergy < 50
                  ? 'bg-amber-400'
                  : 'bg-sky-400'
              }`}
              style={{ width: `${p1En}%` }}
            />
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-400">
            <span className="truncate">
              {FIGHTING_STYLES[hud.playerStyle].name}
              {hud.playerWeapon !== 'none' ? ` · ${WEAPONS[hud.playerWeapon].name}` : ''}
            </span>
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              {hud.playerExhausted ? (
                <span className="font-bold text-rose-400 animate-pulse">EXHAUSTED</span>
              ) : (
                <span className="font-mono-tab text-sky-300/90">ST {hud.playerEnergy}%</span>
              )}
              <span className="font-mono-tab font-semibold text-amber-400">
                W {hud.playerRoundWins}
              </span>
            </span>
          </div>
        </div>

        {/* Center Timer, Round (X / Total) & Difficulty */}
        <div className="flex flex-col items-center rounded-md border border-white/15 bg-zinc-950/88 px-2.5 py-1 sm:px-4 sm:py-1.5">
          <div className="font-mono-tab text-base sm:text-2xl font-bold leading-none text-white">
            {formatTime(hud.timerSeconds)}
          </div>
          <div className="mt-0.5 text-[9px] sm:text-[10px] font-semibold tracking-wider text-amber-400 whitespace-nowrap">
            R{hud.roundNumber}/{hud.totalRounds} · {hud.arena === 'octagon' ? 'OCTAGON' : 'STREET'}
            {hud.mode !== 'practice' ? ` · ${DIFFICULTY_SPECS[hud.difficulty].name.toUpperCase()}` : ''}
          </div>
        </div>

        {/* Opponent */}
        <div className="w-[38%] max-w-md rounded-md bg-zinc-950/78 p-1.5 sm:p-2 border border-white/12">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono-tab text-xs font-bold text-sky-400">
              {hud.opponentHealth}%
            </span>
            <span className="truncate font-display text-sm sm:text-lg font-bold tracking-wide text-white text-right">
              {hud.phase === 'intro' && hud.opponentRoundHpDelta < 0 && (
                <span className="mr-1.5 font-mono-tab text-[10px] font-bold text-rose-400">
                  {hud.opponentRoundHpDelta}%
                </span>
              )}
              {hud.opponentName}
            </span>
          </div>
          <div className="mt-1 flex h-2.5 w-full justify-end overflow-hidden rounded-sm bg-zinc-800">
            <div
              className="h-full bg-gradient-to-l from-sky-500 to-cyan-300 transition-[width] duration-200 ease-out"
              style={{ width: `${p2Pct}%` }}
            />
          </div>
          <div className="mt-1 flex h-1.5 w-full justify-end overflow-hidden rounded-sm bg-zinc-800/90">
            <div
              className={`h-full transition-[width] duration-150 ease-out ${
                hud.opponentEnergy <= 24
                  ? 'bg-rose-500'
                  : hud.opponentEnergy < 50
                  ? 'bg-amber-400'
                  : 'bg-amber-300'
              }`}
              style={{ width: `${p2En}%` }}
            />
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-400">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="font-mono-tab font-semibold text-sky-400">
                W {hud.opponentRoundWins}
              </span>
              {hud.opponentExhausted ? (
                <span className="font-bold text-rose-400 animate-pulse">EXHAUSTED</span>
              ) : (
                <span className="font-mono-tab text-amber-300/90">ST {hud.opponentEnergy}%</span>
              )}
            </span>
            <span className="truncate">{FIGHTING_STYLES[hud.opponentStyle].name}</span>
          </div>
        </div>
      </div>

      {/* Compact Utility Bar (Camera Switch, Mute, Pause) + Combat State Readout */}
      <div className="pointer-events-none mt-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-medium text-zinc-200">
          <span className="rounded bg-zinc-950/82 px-2 py-0.5 border border-white/10">
            {stateDescriptor}
          </span>
          {hud.comboCount >= 2 && (
            <span className="font-display text-sm font-bold text-amber-400 drop-shadow">
              {hud.comboCount} HIT COMBO
            </span>
          )}
          {hud.lastMoveLabel && (
            <span className="hidden sm:inline text-zinc-300/90 drop-shadow">
              · {hud.lastMoveLabel}
            </span>
          )}
        </div>

        <div
          className="pointer-events-auto relative z-10 flex items-center gap-1.5"
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onSwitchCamera();
            }}
            className="flex min-h-[30px] cursor-pointer items-center gap-1 rounded border border-white/15 bg-zinc-950/88 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-800 active:scale-95 transition-colors touch-manipulation"
            title="Switch Camera (V)"
            aria-label="Switch Camera"
          >
            <Camera className="h-3.5 w-3.5 text-amber-400" />
            <span>{hud.cameraMode === 'side' ? 'SIDE' : hud.cameraMode === 'fpp' ? 'FPP' : 'TPP'}</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            className="flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded border border-white/15 bg-zinc-950/88 text-zinc-200 hover:bg-zinc-800 active:scale-95 transition-colors touch-manipulation"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onOpenSettings();
            }}
            className="flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded border border-white/15 bg-zinc-950/88 text-zinc-200 hover:bg-zinc-800 active:scale-95 transition-colors touch-manipulation"
            aria-label="Settings"
            title="Settings"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onPause();
            }}
            className="flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded border border-white/15 bg-zinc-950/88 text-zinc-200 hover:bg-zinc-800 active:scale-95 transition-colors touch-manipulation"
            aria-label="Pause"
            title="Pause"
          >
            <Pause className="h-3.5 w-3.5" />
          </button>
          <FullscreenButton
            isFullscreen={isFullscreen}
            onToggle={onToggleFullscreen}
            className="h-[30px] w-[30px] cursor-pointer touch-manipulation"
          />
        </div>
      </div>

      {/* Crowd, player & referee reactions are now played as real audible Bengali voiceovers (no subtitle clutter). */}

      {/* Center Match Banner (ROUND 1 / FIGHT / ESCAPED / KO) */}
      <div className="flex flex-1 flex-col items-center justify-center">
        {hud.bannerText && hud.phase !== 'victory' && (
          <div className="banner-pop text-center drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]">
            <div className="font-display text-5xl sm:text-7xl font-extrabold tracking-wider text-amber-400">
              {hud.bannerText}
            </div>
            {hud.bannerSubtext && (
              <div className="mt-1 text-sm sm:text-base font-semibold text-white">
                {hud.bannerSubtext}
              </div>
            )}
          </div>
        )}

        {hud.refereeCallout && !hud.bannerText && (
          <div className="rounded bg-zinc-950/82 px-3 py-1 text-xs font-semibold text-amber-300 border border-amber-400/30">
            Referee: {hud.refereeCallout}
          </div>
        )}
      </div>

      {/* Exact 1.0-Second Instant Takedown Escape Prompt */}
      {hud.takedownEscape?.active && hud.takedownEscape.defenderIsPlayer && (
        <div className="pointer-events-auto mx-auto mb-1 sm:mb-3 [@media(max-height:520px)]:p-2 w-full max-w-[235px] sm:max-w-[270px] md:max-w-sm rounded-md border-2 border-amber-400 bg-zinc-950/94 p-2.5 sm:p-3 shadow-2xl">
          <div className="flex items-center justify-between text-xs font-extrabold tracking-wide">
            <span className="text-amber-400">TAKEDOWN INCOMING!</span>
            <span className="font-mono-tab text-white">
              {hud.takedownEscape.timeRemaining.toFixed(2)}s
            </span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-sm bg-zinc-800">
            <div
              className="h-full bg-amber-400 transition-[width] duration-75"
              style={{
                width: `${Math.max(
                  0,
                  Math.min(100, (hud.takedownEscape.timeRemaining / Math.max(0.01, hud.takedownEscape.duration)) * 100)
                )}%`,
              }}
            />
          </div>
          <button
            type="button"
            onClick={onEscapeMash}
            className="mt-2 w-full rounded bg-amber-500 py-2 text-xs font-extrabold tracking-wide text-zinc-950 active:scale-[0.98]"
          >
            PRESS E / TAP NOW TO ESCAPE!
          </button>
        </div>
      )}

      {/* Ground Mount Escape Progress Bar (shown for defender while mounted, outside submissions) */}
      {hud.groundEscapeActive && !hud.submission && !hud.takedownEscape?.active && (
        <div className="pointer-events-auto mx-auto mb-1 sm:mb-3 [@media(max-height:520px)]:p-2 w-full max-w-[235px] sm:max-w-[270px] md:max-w-sm rounded-md border border-emerald-400/60 bg-zinc-950/92 p-2.5 sm:p-3 shadow-2xl">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-emerald-400">GROUND ESCAPE BAR</span>
            <span className="font-mono-tab text-white">{hud.groundEscapeProgress}%</span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-sm bg-zinc-800">
            <div
              className="h-full bg-emerald-400 transition-all duration-75"
              style={{ width: `${hud.groundEscapeProgress}%` }}
            />
          </div>
          <button
            type="button"
            onClick={onEscapeMash}
            className="mt-2 w-full rounded bg-emerald-500 py-1.5 text-xs font-extrabold text-zinc-950 active:scale-[0.98]"
          >
            TAP E TO ESCAPE · HOLD L TO DEFEND
          </button>
        </div>
      )}

      {/* Opposing Submission vs Escape Progress Bars (Tug-of-War, zero auto-fill!) */}
      {hud.submission && (() => {
        const subVal = hud.submission.progress;
        const escVal = hud.submission.escapeMeter;
        const total = Math.max(1, subVal + escVal);
        const subShare = (subVal / total) * 100;
        return (
          <div className="pointer-events-auto mx-auto mb-1 sm:mb-3 [@media(max-height:520px)]:p-2 w-full max-w-[248px] sm:max-w-[300px] md:max-w-md rounded-md border border-amber-500/60 bg-zinc-950/94 p-2.5 sm:p-3.5 shadow-2xl">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-amber-400">{hud.submission.label}</span>
              <span className="font-mono-tab text-white">
                {hud.submission.timeRemaining.toFixed(1)}s
              </span>
            </div>

            {/* Combined Opposing Tug-of-War Bar */}
            <div className="mt-2 flex h-3 overflow-hidden rounded-sm border border-white/15 bg-zinc-800">
              <div
                className="h-full bg-rose-500 transition-all duration-75"
                style={{ width: `${subShare}%` }}
              />
              <div className="h-full flex-1 bg-emerald-400 transition-all duration-75" />
            </div>

            <div className="mt-2 grid grid-cols-2 gap-3">
              <div>
                <div className="mb-0.5 flex justify-between text-[10px] font-semibold text-rose-300">
                  <span>SUBMISSION BAR</span>
                  <span className="font-mono-tab">{subVal}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-sm bg-zinc-800">
                  <div
                    className="h-full bg-rose-500 transition-all duration-75"
                    style={{ width: `${subVal}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-0.5 flex justify-between text-[10px] font-semibold text-emerald-300">
                  <span>ESCAPE BAR</span>
                  <span className="font-mono-tab">{escVal}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-sm bg-zinc-800">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-75"
                    style={{ width: `${escVal}%` }}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onEscapeMash}
              className="mt-2.5 w-full rounded bg-amber-500 py-2 text-xs font-extrabold tracking-wide text-zinc-950 active:scale-[0.98] transition-transform"
            >
              {hud.submission.playerIsAttacker
                ? 'TAP G / CLICK TO PUSH SUBMISSION!'
                : 'TAP E / CLICK QUICKLY TO ESCAPE!'}
            </button>
          </div>
        );
      })()}

      {/* Quiet Desktop Bottom Key Hint (hidden on small touch / short landscape screens) */}
      <div className="hidden lg:flex [@media(max-height:520px)]:hidden items-center justify-center">
        <div className="rounded bg-zinc-950/72 px-3 py-1 text-[11px] text-zinc-300 border border-white/10">
          Dir + J/K (Punches &amp; 12 Kicks) · S+A/D Spin · L Block · G Clinch/Submit · T Takedown · E Escape (1s TD / Ground / Sub)
          {hud.weaponsAllowed ? ' · F Weapon' : ''} · V Camera
        </div>
      </div>
    </div>
  );
}
