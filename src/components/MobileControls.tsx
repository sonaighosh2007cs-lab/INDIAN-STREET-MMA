import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, Flame, Footprints, Hand, ShieldAlert } from 'lucide-react';
import { ControlAction, HudSnapshot } from '../game/types';

interface MobileControlsProps {
  hud: HudSnapshot;
  visible: boolean;
  onJoystick: (x: number, y: number) => void;
  onAction: (action: ControlAction) => void;
  onMobileAttack: (kind: 'punch' | 'kick', joyX: number, joyY: number) => string;
  onDirectionalDash: (dir: 'forward' | 'backward' | 'left' | 'right') => void;
  onDefenseAction: (joyX: number, joyY: number) => string;
  onDefenseHold: (held: boolean) => void;
  onCameraDrag: (dx: number, dy: number) => void;
}

type DashDir = 'forward' | 'backward' | 'left' | 'right';

// Configurable double-flick joystick gesture thresholds
const FLICK_DISPLACEMENT = 0.68;
const NEUTRAL_RESET = 0.34;
const DOUBLE_FLICK_WINDOW_MS = 380;
const DASH_COOLDOWN_MS = 600;

function resolveStickCardinal(x: number, y: number): DashDir | null {
  if (Math.hypot(x, y) < FLICK_DISPLACEMENT) return null;
  if (Math.abs(x) >= Math.abs(y)) return x > 0 ? 'right' : 'left';
  return y < 0 ? 'forward' : 'backward';
}

export function MobileControls({
  hud,
  visible,
  onJoystick,
  onAction,
  onMobileAttack,
  onDirectionalDash,
  onDefenseAction,
  onDefenseHold,
  onCameraDrag,
}: MobileControlsProps) {
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const camPointerIdRef = useRef<number | null>(null);
  const defPointerIdRef = useRef<number | null>(null);
  const joyVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Double-flick gesture detector state (isolated per touch session)
  const flickStateRef = useRef<{
    armed: boolean;
    lastDir: DashDir | null;
    lastPeakTime: number;
    lastDashTime: number;
    activePeakDir: DashDir | null;
  }>({
    armed: true,
    lastDir: null,
    lastPeakTime: 0,
    lastDashTime: 0,
    activePeakDir: null,
  });

  const hintTimerRef = useRef<number>(0);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [moveHint, setMoveHint] = useState('');
  const [defenseHeld, setDefenseHeld] = useState(false);
  const [pressedBtn, setPressedBtn] = useState<'punch' | 'kick' | 'takedown' | 'escape' | 'weapon' | null>(null);

  const isPlaying = visible && hud.phase === 'playing';

  const flashHint = (text: string, ms = 680) => {
    if (!text) return;
    setMoveHint(text);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setMoveHint(''), ms);
  };

  useEffect(() => {
    if (!isPlaying) {
      joyPointerIdRef.current = null;
      camPointerIdRef.current = null;
      defPointerIdRef.current = null;
      joyVecRef.current = { x: 0, y: 0 };
      setKnob({ x: 0, y: 0 });
      setJoyActive(false);
      setDefenseHeld(false);
      setMoveHint('');
      setPressedBtn(null);
      flickStateRef.current.armed = true;
      flickStateRef.current.activePeakDir = null;
      onJoystick(0, 0);
      onDefenseHold(false);
    }
  }, [isPlaying, onJoystick, onDefenseHold]);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
      onJoystick(0, 0);
      onDefenseHold(false);
    };
  }, [onJoystick, onDefenseHold]);

  if (!isPlaying) return null;

  const isStunLocked =
    hud.playerState === 'hitstun' ||
    hud.playerState === 'knockdown' ||
    hud.playerState === 'get_up' ||
    hud.playerState === 'ko' ||
    hud.playerState === 'victory' ||
    hud.playerState === 'defeat';

  const isGroundTop = hud.playerState === 'ground_top' || hud.playerState === 'ground_strike';
  const isGroundBottom = hud.playerState === 'ground_bottom' || hud.playerState === 'ground_defense';
  const isClinch = hud.playerState === 'clinch_hold' || hud.playerState === 'clinch_strike';
  const isSubAtk = Boolean(hud.submission?.active && hud.submission.playerIsAttacker);
  const isSubDef = Boolean(hud.submission?.active && !hud.submission.playerIsAttacker);
  const isTdEscape = Boolean(hud.takedownEscape?.active && hud.takedownEscape.defenderIsPlayer);
  const isStanding = !isGroundTop && !isGroundBottom && !isClinch && !isSubAtk && !isSubDef && !isTdEscape;

  const detectDoubleFlick = (nx: number, ny: number) => {
    if (!isStanding || isStunLocked) return;
    const now = performance.now();
    const mag = Math.hypot(nx, ny);
    const fs = flickStateRef.current;

    if (mag < NEUTRAL_RESET) {
      fs.armed = true;
      fs.activePeakDir = null;
      return;
    }

    const dir = resolveStickCardinal(nx, ny);
    if (!dir) return;

    if (fs.armed && fs.activePeakDir !== dir) {
      fs.armed = false;
      fs.activePeakDir = dir;
      if (
        fs.lastDir === dir &&
        now - fs.lastPeakTime <= DOUBLE_FLICK_WINDOW_MS &&
        now - fs.lastDashTime >= DASH_COOLDOWN_MS
      ) {
        fs.lastDashTime = now;
        fs.lastDir = null;
        fs.lastPeakTime = 0;
        onDirectionalDash(dir);
        flashHint(`DASH ${dir.toUpperCase()}!`);
      } else {
        fs.lastDir = dir;
        fs.lastPeakTime = now;
      }
    }
  };

  const updateJoyFromPoint = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(26, rect.width * 0.38);
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    const nx = dx / maxR;
    const ny = dy / maxR;
    joyVecRef.current = { x: nx, y: ny };
    setKnob({ x: dx, y: dy });
    onJoystick(nx, ny);
    detectDoubleFlick(nx, ny);
  };

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    joyPointerIdRef.current = e.pointerId;
    setJoyActive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if browser refuses capture
    }
    updateJoyFromPoint(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateJoyFromPoint(e.clientX, e.clientY);
  };

  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    joyPointerIdRef.current = null;
    joyVecRef.current = { x: 0, y: 0 };
    setJoyActive(false);
    setKnob({ x: 0, y: 0 });
    flickStateRef.current.armed = true;
    flickStateRef.current.activePeakDir = null;
    onJoystick(0, 0);
  };

  const triggerBtnFeedback = (id: 'punch' | 'kick' | 'takedown' | 'escape' | 'weapon') => {
    setPressedBtn(id);
    window.setTimeout(() => {
      setPressedBtn((prev) => (prev === id ? null : prev));
    }, 110);
  };

  // Determine exact contextual state for all 4 main buttons (Punch & Kick kept untouched!)
  const punchDisabled = isStunLocked || isGroundBottom || isSubDef || isTdEscape;
  const kickDisabled = isStunLocked || isGroundBottom || isSubDef || isTdEscape;
  const kickIsSubmission = isGroundTop || isSubAtk;

  // Button 3 (Takedown slot): TAKEDOWN -> SUBMISSION (on top) / ESCAPE! (taken down / under pressure)
  const takedownIsSubmission = isGroundTop || isSubAtk;
  const takedownIsEscape = isTdEscape || isGroundBottom || isSubDef;
  const takedownDisabled = isStunLocked && !takedownIsEscape;

  // Button 4 (old Escape slot): always active DEFENSE (head movement, slip, roll, guard, escape)
  const defenseDisabled = isStunLocked;

  const punchLabel = isGroundTop ? 'GROUND PUNCH' : 'PUNCH';
  const kickLabel = kickIsSubmission ? 'SUBMISSION' : isClinch ? 'KNEE' : 'KICK';
  const takedownLabel = takedownIsEscape
    ? isGroundBottom
      ? `ESCAPE ${hud.groundEscapeProgress}%`
      : 'ESCAPE!'
    : takedownIsSubmission
    ? 'SUBMISSION'
    : 'TAKEDOWN';
  const defenseLabel = defenseHeld && isStanding ? 'GUARD' : 'DEFENSE';

  const handlePunchDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (punchDisabled) return;
    triggerBtnFeedback('punch');
    const label = onMobileAttack('punch', joyVecRef.current.x, joyVecRef.current.y);
    if (label) flashHint(label);
  };

  const handleKickDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (kickDisabled) return;
    triggerBtnFeedback('kick');
    if (kickIsSubmission) {
      onAction('grapple');
      flashHint('SUBMISSION!');
      return;
    }
    const label = onMobileAttack('kick', joyVecRef.current.x, joyVecRef.current.y);
    if (label) flashHint(label);
  };

  const handleTakedownDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (takedownIsEscape) {
      triggerBtnFeedback('takedown');
      onAction('escape');
      flashHint(isGroundBottom ? `ESCAPE ${hud.groundEscapeProgress}%` : 'ESCAPED!');
      return;
    }
    if (takedownIsSubmission) {
      triggerBtnFeedback('takedown');
      onAction('grapple');
      flashHint('SUBMISSION!');
      return;
    }
    if (takedownDisabled) return;
    triggerBtnFeedback('takedown');
    onAction('takedown');
    flashHint('TAKEDOWN');
  };

  const handleDefenseDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (defenseDisabled) return;
    defPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if browser refuses capture
    }
    setDefenseHeld(true);
    triggerBtnFeedback('escape');
    const hint = onDefenseAction(joyVecRef.current.x, joyVecRef.current.y);
    onDefenseHold(true);
    if (hint) flashHint(hint);
  };

  const handleDefenseEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (defPointerIdRef.current !== null && defPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    defPointerIdRef.current = null;
    setDefenseHeld(false);
    onDefenseHold(false);
  };

  const baseBtnCls =
    'relative flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 font-display font-extrabold uppercase tracking-wide select-none touch-none transition-transform duration-75 shadow-lg';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-end"
      style={{
        paddingLeft: 'max(14px, env(safe-area-inset-left))',
        paddingRight: 'max(14px, env(safe-area-inset-right))',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        paddingTop: 'max(8px, env(safe-area-inset-top))',
      }}
    >
      {/* Touch-drag camera orbit/look zone for TPP & FPP modes (kept strictly below top HUD & above thumb controls) */}
      {(hud.cameraMode === 'tpp' || hud.cameraMode === 'fpp') && (
        <div
          className="pointer-events-auto fixed right-2 top-[132px] h-24 w-36 touch-none"
          onPointerDown={(e) => {
            if (camPointerIdRef.current !== null) return;
            camPointerIdRef.current = e.pointerId;
            dragRef.current = { x: e.clientX, y: e.clientY };
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
          }}
          onPointerMove={(e) => {
            if (camPointerIdRef.current !== e.pointerId) return;
            onCameraDrag(e.clientX - dragRef.current.x, e.clientY - dragRef.current.y);
            dragRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            if (camPointerIdRef.current === e.pointerId) camPointerIdRef.current = null;
          }}
          onPointerCancel={(e) => {
            if (camPointerIdRef.current === e.pointerId) camPointerIdRef.current = null;
          }}
        />
      )}

      <div className="flex items-end justify-between gap-3">
        {/* LEFT SIDE: Responsive Virtual Movement Joystick (with Double-Flick Dash!) */}
        <div className="flex flex-col items-start gap-1">
          <div
            ref={joyBaseRef}
            onPointerDown={handleJoyStart}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyEnd}
            onPointerCancel={handleJoyEnd}
            onLostPointerCapture={handleJoyEnd}
            className={`pointer-events-auto relative flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full border-2 bg-zinc-950/58 select-none touch-none ${
              joyActive ? 'border-amber-400/95 shadow-[0_0_20px_rgba(251,191,36,0.28)]' : 'border-white/25'
            }`}
            aria-label="Movement joystick"
          >
            <span className="pointer-events-none absolute top-1.5 text-[10px] font-bold text-white/40">▲</span>
            <span className="pointer-events-none absolute bottom-1.5 text-[10px] font-bold text-white/40">▼</span>
            <span className="pointer-events-none absolute left-1.5 text-[10px] font-bold text-white/40">◀</span>
            <span className="pointer-events-none absolute right-1.5 text-[10px] font-bold text-white/40">▶</span>
            <div className="pointer-events-none absolute inset-4 rounded-full border border-white/10" />
            <div
              className={`pointer-events-none h-11 w-11 sm:h-12 sm:w-12 rounded-full border-2 ${
                joyActive
                  ? 'border-amber-100 bg-amber-400/92 shadow-[0_0_16px_rgba(251,191,36,0.55)]'
                  : 'border-amber-300/80 bg-amber-500/78'
              }`}
              style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
            />
          </div>
          <span className="pointer-events-none ml-1 text-[9px] font-semibold tracking-wider text-zinc-400/80 uppercase">
            2× Flick Dash
          </span>
        </div>

        {/* RIGHT SIDE: EXACTLY FOUR Contextual Main Action Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5 min-h-[22px]">
            {moveHint && (
              <div className="rounded border border-amber-400/60 bg-zinc-950/90 px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wider text-amber-300">
                {moveHint}
              </div>
            )}
            {hud.weaponsAllowed && hud.playerWeapon !== 'none' && isStanding && !isStunLocked && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  triggerBtnFeedback('weapon');
                  onAction('weapon_attack');
                  flashHint('WEAPON SWING');
                }}
                className={`rounded-md border border-orange-300/70 bg-orange-600/85 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white touch-none select-none ${
                  pressedBtn === 'weapon' ? 'scale-95' : ''
                }`}
              >
                Weapon
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            {/* 1. PUNCH */}
            <button
              type="button"
              disabled={punchDisabled}
              onPointerDown={handlePunchDown}
              className={`${baseBtnCls} h-14 w-[76px] sm:h-15 sm:w-[86px] ${
                punchDisabled
                  ? 'border-white/10 bg-zinc-950/45 text-zinc-500'
                  : 'border-amber-400/85 bg-amber-500/28 text-amber-100 active:bg-amber-400 active:text-zinc-950'
              } ${pressedBtn === 'punch' ? 'scale-90 bg-amber-400 text-zinc-950' : ''}`}
            >
              <Hand className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="px-1 text-center text-[10px] sm:text-[11px] leading-none">{punchLabel}</span>
            </button>

            {/* 2. KICK -> SUBMISSION in player mount / submission attack */}
            <button
              type="button"
              disabled={kickDisabled}
              onPointerDown={handleKickDown}
              className={`${baseBtnCls} h-14 w-[76px] sm:h-15 sm:w-[86px] ${
                kickDisabled
                  ? 'border-white/10 bg-zinc-950/45 text-zinc-500'
                  : kickIsSubmission
                  ? 'border-rose-300 bg-rose-600/90 text-white shadow-[0_0_14px_rgba(244,63,94,0.45)]'
                  : 'border-sky-400/85 bg-sky-500/28 text-sky-100 active:bg-sky-400 active:text-zinc-950'
              } ${pressedBtn === 'kick' ? 'scale-90' : ''}`}
            >
              {kickIsSubmission ? (
                <Flame className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : (
                <Footprints className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
              <span className="text-[10px] sm:text-[11px] leading-none">{kickLabel}</span>
            </button>

            {/* 3. TAKEDOWN -> SUBMISSION (on top) / ESCAPE! (taken down / under pressure) */}
            <button
              type="button"
              disabled={takedownDisabled}
              onPointerDown={handleTakedownDown}
              className={`${baseBtnCls} h-14 w-[76px] sm:h-15 sm:w-[86px] ${
                takedownIsEscape
                  ? 'border-amber-100 bg-amber-500 text-zinc-950 animate-pulse shadow-[0_0_18px_rgba(245,158,11,0.75)]'
                  : takedownIsSubmission
                  ? 'border-rose-300 bg-rose-600/90 text-white shadow-[0_0_14px_rgba(244,63,94,0.45)]'
                  : takedownDisabled
                  ? 'border-white/10 bg-zinc-950/45 text-zinc-500'
                  : 'border-orange-400/85 bg-orange-500/28 text-orange-100 active:bg-orange-400 active:text-zinc-950'
              } ${pressedBtn === 'takedown' ? 'scale-90' : ''}`}
            >
              {takedownIsEscape ? (
                <ShieldAlert className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : takedownIsSubmission ? (
                <Flame className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : (
                <ArrowDownToLine className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
              <span className="text-[10px] sm:text-[11px] leading-none text-center">
                {takedownLabel}
                {isTdEscape && hud.takedownEscape
                  ? ` ${hud.takedownEscape.timeRemaining.toFixed(1)}s`
                  : ''}
              </span>
            </button>

            {/* 4. DEFENSE (head movement, slipping, rolling, guard & applicable escape mechanics) */}
            <button
              type="button"
              disabled={defenseDisabled}
              onPointerDown={handleDefenseDown}
              onPointerUp={handleDefenseEnd}
              onPointerCancel={handleDefenseEnd}
              onLostPointerCapture={handleDefenseEnd}
              className={`${baseBtnCls} h-14 w-[76px] sm:h-15 sm:w-[86px] ${
                defenseDisabled
                  ? 'border-white/12 bg-zinc-950/45 text-zinc-500'
                  : defenseHeld || isTdEscape || isSubDef || isGroundBottom
                  ? 'border-emerald-200 bg-emerald-500 text-zinc-950 shadow-[0_0_16px_rgba(16,185,129,0.55)]'
                  : 'border-emerald-400/80 bg-emerald-500/28 text-emerald-100'
              } ${pressedBtn === 'escape' ? 'scale-90' : ''}`}
            >
              <ShieldAlert className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="text-[10px] sm:text-[11px] leading-none text-center">{defenseLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
