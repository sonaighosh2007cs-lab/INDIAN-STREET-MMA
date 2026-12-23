import { useEffect, useState } from 'react';
import { X, RotateCcw } from 'lucide-react';
import {
  CONTROL_ACTION_LABELS,
  DEFAULT_KEY_BINDINGS,
  formatKeyCode,
} from '../game/constants';
import { ControlAction, GameSettings } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onSave: (settings: GameSettings) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState<GameSettings>({
    ...settings,
    keyBindings: { ...settings.keyBindings },
  });
  const [listeningAction, setListeningAction] = useState<ControlAction | null>(null);

  useEffect(() => {
    if (!listeningAction) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDraft((prev) => ({
        ...prev,
        keyBindings: {
          ...prev.keyBindings,
          [listeningAction]: e.code,
        },
      }));
      setListeningAction(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listeningAction]);

  const handleResetKeys = () => {
    setDraft((prev) => ({
      ...prev,
      keyBindings: { ...DEFAULT_KEY_BINDINGS },
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-white/15 bg-[#12141a] text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="font-display text-2xl font-bold tracking-wide text-white">
            Settings &amp; Keybindings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
            aria-label="Close settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="modal-scroll flex-1 space-y-6 overflow-y-auto p-5">
          {/* Audio & Controls Preferences */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-semibold text-zinc-300">
                <span>Master Volume</span>
                <span className="font-mono-tab text-amber-400">
                  {draft.muted ? 'Muted' : `${Math.round(draft.masterVolume * 100)}%`}
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.masterVolume}
                onChange={(e) => setDraft({ ...draft, masterVolume: parseFloat(e.target.value), muted: false })}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-semibold text-zinc-300">
                <span>Crowd Audio Volume</span>
                <span className="font-mono-tab text-amber-400">
                  {Math.round((draft.crowdVolume ?? 0.62) * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.crowdVolume ?? 0.62}
                onChange={(e) => setDraft({ ...draft, crowdVolume: parseFloat(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-semibold text-zinc-300">
                <span>Player Voice Volume</span>
                <span className="font-mono-tab text-amber-400">
                  {Math.round((draft.playerVoiceVolume ?? 0.85) * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.playerVoiceVolume ?? 0.85}
                onChange={(e) => setDraft({ ...draft, playerVoiceVolume: parseFloat(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-semibold text-zinc-300">
                <span>Referee Voice Volume</span>
                <span className="font-mono-tab text-amber-400">
                  {Math.round((draft.refereeVolume ?? 0.9) * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.refereeVolume ?? 0.9}
                onChange={(e) => setDraft({ ...draft, refereeVolume: parseFloat(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-semibold text-zinc-300">
                <span>Combat SFX Volume</span>
                <span className="font-mono-tab text-amber-400">
                  {Math.round((draft.sfxVolume ?? 0.82) * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.sfxVolume ?? 0.82}
                onChange={(e) => setDraft({ ...draft, sfxVolume: parseFloat(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-semibold text-zinc-300">
                <span>Background Music Volume</span>
                <span className="font-mono-tab text-amber-400">
                  {Math.round((draft.musicVolume ?? 0.35) * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.musicVolume ?? 0.35}
                onChange={(e) => setDraft({ ...draft, musicVolume: parseFloat(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-semibold text-zinc-300">
                <span>TPP Camera Sensitivity</span>
                <span className="font-mono-tab text-amber-400">{draft.cameraSensitivity.toFixed(1)}x</span>
              </label>
              <input
                type="range"
                min={0.4}
                max={2.2}
                step={0.1}
                value={draft.cameraSensitivity}
                onChange={(e) => setDraft({ ...draft, cameraSensitivity: parseFloat(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex cursor-pointer items-center gap-2 text-zinc-200">
              <input
                type="checkbox"
                checked={draft.muted}
                onChange={(e) => setDraft({ ...draft, muted: e.target.checked })}
                className="accent-amber-500"
              />
              <span>Mute all audio</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-zinc-200">
              <input
                type="checkbox"
                checked={draft.voicesEnabled}
                onChange={(e) => setDraft({ ...draft, voicesEnabled: e.target.checked })}
                className="accent-amber-500"
              />
              <span>Bengali crowd &amp; referee voice callouts</span>
            </label>
            <div className="flex items-center gap-2">
              <span className="text-zinc-400">Touch Controls:</span>
              <select
                value={draft.showMobileControls}
                onChange={(e) =>
                  setDraft({ ...draft, showMobileControls: e.target.value as GameSettings['showMobileControls'] })
                }
                className="rounded border border-white/15 bg-zinc-900 px-2 py-1 text-xs text-white"
              >
                <option value="auto">Auto-Detect</option>
                <option value="always">Always Show</option>
                <option value="never">Hidden</option>
              </select>
            </div>
          </div>

          {/* Customizable Keyboard Mappings */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-zinc-200">
                Keyboard Mapping (Click any key button to rebind)
              </h3>
              <button
                type="button"
                onClick={handleResetKeys}
                className="flex items-center gap-1 text-[11px] font-medium text-amber-400 hover:text-amber-300"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Defaults</span>
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {(Object.keys(CONTROL_ACTION_LABELS) as ControlAction[]).map((act) => (
                <div
                  key={act}
                  className="flex items-center justify-between rounded border border-white/10 bg-zinc-900/60 px-3 py-2 text-xs"
                >
                  <span className="text-zinc-300">{CONTROL_ACTION_LABELS[act]}</span>
                  <button
                    type="button"
                    onClick={() => setListeningAction(act)}
                    className={`min-w-[68px] rounded px-2 py-1 font-mono-tab text-[11px] font-bold transition-colors ${
                      listeningAction === act
                        ? 'bg-amber-500 text-zinc-950'
                        : 'border border-white/20 bg-zinc-800 text-white hover:border-amber-400'
                    }`}
                  >
                    {listeningAction === act ? 'Press key...' : formatKeyCode(draft.keyBindings[act])}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-white/10 bg-zinc-950/70 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="rounded-md bg-amber-500 px-5 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
