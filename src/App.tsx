/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { CombatHUD } from './components/CombatHUD';
import { ControlGuideModal } from './components/ControlGuideModal';
import { MobileControls } from './components/MobileControls';
import { PauseModal, VictoryModal } from './components/PauseVictoryModal';
import { RotateDeviceOverlay } from './components/RotateDeviceOverlay';
import { SettingsModal } from './components/SettingsModal';
import { SetupModal } from './components/SetupModal';
import { TitleOverlay } from './components/TitleOverlay';
import { FightingGameEngine } from './game/combatEngine';
import { DEFAULT_KEY_BINDINGS, DEFAULT_MATCH_CONFIG } from './game/constants';
import { loadProgression, saveProgression, unlockFighter } from './game/progression';
import { useFullscreen } from './hooks/useFullscreen';
import {
  ArenaId,
  ControlAction,
  FighterId,
  FightingStyleId,
  GameSettings,
  HudSnapshot,
  MatchConfig,
  PlayerProgression,
  VictorySummary,
  WeaponId,
} from './game/types';

const SETTINGS_KEY = 'isf_mma_settings_v1';
const GUIDE_SEEN_KEY = 'isf_mma_guide_seen_v1';

const DEFAULT_SETTINGS: GameSettings = {
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
  cameraSensitivity: 1.0,
  muted: false,
  masterVolume: 0.72,
  crowdVolume: 0.62,
  playerVoiceVolume: 0.85,
  refereeVolume: 0.9,
  sfxVolume: 0.82,
  musicVolume: 0.35,
  voicesEnabled: true,
  showMobileControls: 'auto',
};

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      keyBindings: {
        ...DEFAULT_KEY_BINDINGS,
        ...(parsed.keyBindings ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FightingGameEngine | null>(null);
  const pendingMatchRef = useRef<MatchConfig | null>(null);
  const lastRewardedSummaryRef = useRef<VictorySummary | null>(null);
  const wasPausedBeforeSettingsRef = useRef<boolean>(false);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [progression, setProgression] = useState<PlayerProgression>(() => loadProgression());
  const [matchConfig, setMatchConfig] = useState<MatchConfig>({ ...DEFAULT_MATCH_CONFIG });
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  const [charSelectOpen, setCharSelectOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const { isFullscreen, toggleFullscreen } = useFullscreen();

  useEffect(() => {
    const updateViewportFlags = () => {
      const touch =
        window.matchMedia('(pointer: coarse)').matches ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth < 860;
      setIsTouchDevice(touch);
      setIsPortraitMobile(touch && window.innerHeight > window.innerWidth && window.innerWidth < 920);
    };
    updateViewportFlags();
    window.addEventListener('resize', updateViewportFlags);
    window.addEventListener('orientationchange', updateViewportFlags);
    return () => {
      window.removeEventListener('resize', updateViewportFlags);
      window.removeEventListener('orientationchange', updateViewportFlags);
    };
  }, []);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    const engine = new FightingGameEngine(host, settings, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally initialize WebGL engine once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Grant progression rewards exactly once per completed match summary
  useEffect(() => {
    const summary = hud?.phase === 'victory' ? hud.victorySummary : null;
    if (!summary) {
      lastRewardedSummaryRef.current = null;
      return;
    }
    if (lastRewardedSummaryRef.current === summary) return;
    lastRewardedSummaryRef.current = summary;

    setProgression((prev) => {
      const next: PlayerProgression = {
        ...prev,
        credits: prev.credits + (summary.creditsEarned ?? 0),
        matchesPlayed: prev.matchesPlayed + 1,
        wins: prev.wins + (summary.winner === 'player' ? 1 : 0),
      };
      saveProgression(next);
      return next;
    });
  }, [hud?.phase, hud?.victorySummary]);

  const handleUnlockFighter = useCallback((id: FighterId) => {
    setProgression((prev) => {
      const result = unlockFighter(id, prev);
      return result.next;
    });
  }, []);

  const handleSaveSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    engineRef.current?.updateSettings(next);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, muted: !prev.muted };
      engineRef.current?.updateSettings(next);
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleOpenSettingsFromHud = useCallback(() => {
    if (hud?.phase === 'paused') {
      wasPausedBeforeSettingsRef.current = true;
    } else if (hud?.phase === 'playing' || hud?.phase === 'intro') {
      wasPausedBeforeSettingsRef.current = false;
      engineRef.current?.setPaused(true);
    } else {
      wasPausedBeforeSettingsRef.current = false;
    }
    setSettingsOpen(true);
  }, [hud?.phase]);

  const handleOpenSettingsFromPause = useCallback(() => {
    wasPausedBeforeSettingsRef.current = true;
    setSettingsOpen(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
    if (!wasPausedBeforeSettingsRef.current && hud?.phase === 'paused') {
      engineRef.current?.setPaused(false);
    }
    wasPausedBeforeSettingsRef.current = false;
  }, [hud?.phase]);

  const launchMatchWithGuideCheck = useCallback((cfg: MatchConfig) => {
    setMatchConfig(cfg);
    setSetupOpen(false);
    setCharSelectOpen(false);
    // Attempt automatic landscape lock on mobile browsers that support it
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      if (isTouchDevice && orientation && typeof orientation.lock === 'function') {
        void orientation.lock('landscape').catch(() => {});
      }
    } catch {
      // ignore unsupported browsers
    }
    let seen = false;
    try {
      seen = localStorage.getItem(GUIDE_SEEN_KEY) === '1';
    } catch {
      seen = true;
    }
    if (!seen) {
      pendingMatchRef.current = cfg;
      setControlsOpen(true);
    } else {
      engineRef.current?.startMatch(cfg);
    }
  }, [isTouchDevice]);

  useEffect(() => {
    if (hud?.phase !== 'title' || charSelectOpen || setupOpen || settingsOpen || controlsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        launchMatchWithGuideCheck(matchConfig);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud?.phase, charSelectOpen, setupOpen, settingsOpen, controlsOpen, matchConfig, launchMatchWithGuideCheck]);

  const handleControlsContinue = useCallback(() => {
    setControlsOpen(false);
    try {
      localStorage.setItem(GUIDE_SEEN_KEY, '1');
    } catch {
      // ignore
    }
    if (pendingMatchRef.current) {
      const pending = pendingMatchRef.current;
      pendingMatchRef.current = null;
      engineRef.current?.startMatch(pending);
    }
  }, []);

  const handlePreviewArena = useCallback((arena: ArenaId) => {
    setMatchConfig((prev) => ({ ...prev, arena }));
    engineRef.current?.previewArena(arena);
  }, []);

  const handleSwitchCamera = useCallback(() => {
    const mode = engineRef.current?.toggleCameraMode();
    if (mode) setMatchConfig((prev) => ({ ...prev, cameraMode: mode }));
  }, []);

  const handleSwitchStyle = useCallback((style: FightingStyleId) => {
    setMatchConfig((prev) => ({ ...prev, playerStyle: style }));
    engineRef.current?.switchPlayerStyleLive(style);
  }, []);

  const handleSwitchWeapon = useCallback((weapon: WeaponId) => {
    setMatchConfig((prev) => ({ ...prev, playerWeapon: weapon }));
    engineRef.current?.switchPlayerWeaponLive(weapon);
  }, []);

  const handleAction = useCallback((action: ControlAction) => {
    engineRef.current?.triggerAction(action);
  }, []);

  const handleMobileAttack = useCallback(
    (kind: 'punch' | 'kick', joyX: number, joyY: number): string => {
      return engineRef.current?.triggerMobileAttack(kind, joyX, joyY) ?? '';
    },
    []
  );

  const handleDirectionalDash = useCallback(
    (dir: 'forward' | 'backward' | 'left' | 'right') => {
      engineRef.current?.triggerDirectionalDash(dir);
    },
    []
  );

  const handleDefenseAction = useCallback((joyX: number, joyY: number): string => {
    return engineRef.current?.triggerDefenseAction(joyX, joyY) ?? '';
  }, []);

  const handleDefenseHold = useCallback((held: boolean) => {
    engineRef.current?.setBlockHeld(held);
  }, []);

  const handleJoystick = useCallback((x: number, y: number) => {
    engineRef.current?.setVirtualJoystick(x, y);
  }, []);

  const handleCameraDrag = useCallback((dx: number, dy: number) => {
    engineRef.current?.rotateCameraByDrag(dx, dy);
  }, []);

  const showMobile =
    settings.showMobileControls === 'always' ||
    (settings.showMobileControls === 'auto' && isTouchDevice);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0e0f12]">
      {/* Isolated WebGL canvas host — never re-mounted by React HUD state */}
      <div ref={canvasHostRef} className="fixed inset-0 h-full w-full" />

      {/* Title Screen */}
      {hud?.phase === 'title' && !charSelectOpen && !setupOpen && !settingsOpen && !controlsOpen && (
        <TitleOverlay
          activeArena={hud.arena}
          onQuickFight={() => launchMatchWithGuideCheck(matchConfig)}
          onOpenCharacterSelect={() => setCharSelectOpen(true)}
          onOpenSetup={() => setSetupOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenControls={() => {
            pendingMatchRef.current = null;
            setControlsOpen(true);
          }}
          onPreviewArena={handlePreviewArena}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />
      )}

      {/* AAA 3D Character Selection Screen */}
      {charSelectOpen && (
        <CharacterSelectScreen
          initialConfig={matchConfig}
          progression={progression}
          onUnlockFighter={handleUnlockFighter}
          onConfirmConfig={(cfg) => setMatchConfig(cfg)}
          onStartMatch={(cfg) => launchMatchWithGuideCheck(cfg)}
          onBack={() => setCharSelectOpen(false)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud && hud.phase !== 'title' && !charSelectOpen && (
        <CombatHUD
          hud={hud}
          muted={settings.muted}
          onToggleMute={handleToggleMute}
          onSwitchCamera={handleSwitchCamera}
          onPause={() => engineRef.current?.setPaused(true)}
          onOpenSettings={handleOpenSettingsFromHud}
          onEscapeMash={() =>
            engineRef.current?.triggerAction(
              hud.submission?.playerIsAttacker ? 'grapple' : 'escape'
            )
          }
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />
      )}

      {/* Responsive Touch Controls */}
      {hud && !charSelectOpen && (
        <MobileControls
          hud={hud}
          visible={showMobile}
          onJoystick={handleJoystick}
          onAction={handleAction}
          onMobileAttack={handleMobileAttack}
          onDirectionalDash={handleDirectionalDash}
          onDefenseAction={handleDefenseAction}
          onDefenseHold={handleDefenseHold}
          onCameraDrag={handleCameraDrag}
        />
      )}

      {/* Mobile Portrait 16:9 Rotate Prompt */}
      <RotateDeviceOverlay visible={isPortraitMobile} />

      {/* Modals */}
      {setupOpen && (
        <SetupModal
          initialConfig={matchConfig}
          onClose={() => setSetupOpen(false)}
          onStart={launchMatchWithGuideCheck}
          onOpenControls={() => {
            pendingMatchRef.current = null;
            setControlsOpen(true);
          }}
          onOpenCharacterSelect={() => {
            setSetupOpen(false);
            setCharSelectOpen(true);
          }}
        />
      )}

      {hud?.phase === 'paused' && !charSelectOpen && !settingsOpen && !controlsOpen && (
        <PauseModal
          hud={hud}
          onResume={() => engineRef.current?.setPaused(false)}
          onSwitchCamera={handleSwitchCamera}
          onSwitchStyle={handleSwitchStyle}
          onSwitchWeapon={handleSwitchWeapon}
          onOpenControls={() => {
            pendingMatchRef.current = null;
            setControlsOpen(true);
          }}
          onOpenSettings={handleOpenSettingsFromPause}
          onRematch={() => engineRef.current?.rematch()}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {hud?.phase === 'victory' && !charSelectOpen && (
        <VictoryModal
          hud={hud}
          onRematch={() => engineRef.current?.rematch()}
          onNextStage={() => engineRef.current?.nextStage()}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onSave={handleSaveSettings}
          onClose={handleCloseSettings}
        />
      )}

      {controlsOpen && (
        <ControlGuideModal
          bindings={settings.keyBindings}
          onContinue={handleControlsContinue}
          continueLabel={pendingMatchRef.current ? 'Got It — Enter Fight' : 'Close Guide'}
        />
      )}
    </div>
  );
}
