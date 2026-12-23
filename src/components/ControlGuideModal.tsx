import { X } from 'lucide-react';
import { formatKeyCode } from '../game/constants';
import { KeyBindings } from '../game/types';

interface ControlGuideModalProps {
  bindings: KeyBindings;
  onContinue: () => void;
  continueLabel?: string;
}

export function ControlGuideModal({
  bindings,
  onContinue,
  continueLabel = 'Got It — Enter Fight',
}: ControlGuideModalProps) {
  const f = formatKeyCode(bindings.forward);
  const b = formatKeyCode(bindings.backward);
  const l = formatKeyCode(bindings.left);
  const r = formatKeyCode(bindings.right);
  const p = formatKeyCode(bindings.punch);
  const k = formatKeyCode(bindings.kick);

  const rows = [
    {
      group: 'Directional Punches (8 Attacks)',
      items: [
        { key: `${f} + ${p}`, label: 'Jab' },
        { key: `${f} ${f} + ${p}`, label: 'Cross (Double-Tap Forward)' },
        { key: `${l} + ${p}`, label: 'Left Hook' },
        { key: `${r} + ${p}`, label: 'Right Hook' },
        { key: `${formatKeyCode(bindings.crouch)} + ${p}`, label: 'Uppercut' },
        { key: `${b} + ${p}`, label: 'Back Fist' },
        { key: `${b} + ${l}/${r} + ${p}`, label: 'Spinning Back Fist' },
        { key: `Up / ${f}+Up + ${p}`, label: 'Power Straight Punch' },
      ],
    },
    {
      group: 'Directional Kicks (12 Attacks)',
      items: [
        { key: `${f} + ${k}`, label: 'Front Kick' },
        { key: `${l}/${r} + ${k}`, label: 'Roundhouse / 180° Turning Kick' },
        { key: `${formatKeyCode(bindings.crouch)} + ${k}`, label: 'Low Kick' },
        { key: `${b} + ${k}`, label: 'Back Kick' },
        { key: `${f} + ${l}/${r} + ${k}`, label: 'Side Kick' },
        { key: `${b} + ${l}/${r} + ${k}`, label: 'Spin Back / 180° / 360° Kick' },
        { key: `Jump / Air + ${k}`, label: 'Jump / Flying / Aerial Turning Kick' },
        { key: `Up+${f} + ${k}`, label: 'High Kick' },
      ],
    },
    {
      group: 'Defense, Movement & Camera',
      items: [
        { key: `${f}/${b}/${l}/${r}`, label: 'Move fighter (smooth footwork)' },
        { key: formatKeyCode(bindings.block), label: 'Hold to block / mount defense' },
        { key: formatKeyCode(bindings.jump), label: 'Jump' },
        { key: formatKeyCode(bindings.crouch), label: 'Slip / dodge' },
        { key: formatKeyCode(bindings.weapon_attack), label: 'Weapon swing (Street / Weapon Fight)' },
        { key: formatKeyCode(bindings.switch_camera), label: 'Switch TPP / Side-View' },
      ],
    },
    {
      group: 'Takedown (1.0s Escape), Mount & Submission Duel',
      items: [
        { key: formatKeyCode(bindings.takedown), label: 'Initiate takedown into full mount' },
        { key: formatKeyCode(bindings.escape), label: 'Press within 1.0s to sprawl takedown!' },
        { key: `${p} (Mounted)`, label: 'Alternating L/R ground punches & hammerfist' },
        { key: `${formatKeyCode(bindings.escape)} (Bottom)`, label: 'Tap repeatedly to fill Ground Escape Bar' },
        { key: formatKeyCode(bindings.grapple), label: 'Clinch / Submit & push Submission Bar' },
        { key: 'Octagon Ref', label: 'Keep strikes off the referee to avoid warnings!' },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-white/15 bg-[#12141a] text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              Control Guide
            </h2>
            <p className="text-xs text-zinc-400">
              3-minute rounds (3, 5, or 10 selectable). Swipe Punch/Kick on mobile without conflicting with movement!
            </p>
          </div>
          <button
            type="button"
            onClick={onContinue}
            className="rounded p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
            aria-label="Close control guide"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="modal-scroll flex-1 space-y-4 overflow-y-auto p-5">
          {rows.map((section) => (
            <div key={section.group}>
              <h3 className="mb-2 text-xs font-semibold text-amber-400">{section.group}</h3>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {section.items.map((item) => (
                  <div
                    key={`${section.group}-${item.label}`}
                    className="flex items-center justify-between gap-3 rounded border border-white/10 bg-zinc-900/60 px-3 py-2 text-xs"
                  >
                    <span className="text-zinc-300">{item.label}</span>
                    <span className="font-mono-tab shrink-0 rounded border border-white/15 bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-white">
                      {item.key}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <p className="text-[11px] text-zinc-400">
            Touchscreens: left joystick handles movement independently; tap or swipe the Punch and Kick buttons in any direction to fire specific attacks.
          </p>
        </div>

        <div className="flex justify-end border-t border-white/10 bg-zinc-950/70 px-5 py-3.5">
          <button
            type="button"
            onClick={onContinue}
            className="rounded-md bg-amber-500 px-6 py-2.5 text-xs font-bold text-zinc-950 hover:bg-amber-400"
          >
            {continueLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
