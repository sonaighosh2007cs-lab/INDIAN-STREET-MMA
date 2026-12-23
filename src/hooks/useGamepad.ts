import { useEffect, useRef } from 'react';

export interface GamepadSelectCallbacks {
  onNavigate: (dx: number, dy: number) => void;
  onRotateRightStick: (rx: number) => void;
  onConfirm: () => void;
  onBack: () => void;
  onPrevCategory: () => void;
  onNextCategory: () => void;
}

export function useSelectGamepad(active: boolean, callbacks: GamepadSelectCallbacks) {
  const cbRef = useRef(callbacks);
  cbRef.current = callbacks;

  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !navigator.getGamepads) return;
    let rafId = 0;
    let lastNav = 0;
    let lastBtn = new Array<boolean>(16).fill(false);

    const poll = () => {
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      const now = performance.now();

      if (pad) {
        const lx = Math.abs(pad.axes[0] ?? 0) > 0.35 ? Math.sign(pad.axes[0]) : 0;
        const ly = Math.abs(pad.axes[1] ?? 0) > 0.35 ? Math.sign(pad.axes[1]) : 0;
        const dx = (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0) || lx;
        const dy = (pad.buttons[13]?.pressed ? 1 : 0) - (pad.buttons[12]?.pressed ? 1 : 0) || ly;

        if ((dx !== 0 || dy !== 0) && now - lastNav > 190) {
          cbRef.current.onNavigate(dx, dy);
          lastNav = now;
        }

        const rx = pad.axes[2] ?? 0;
        if (Math.abs(rx) > 0.14) {
          cbRef.current.onRotateRightStick(rx);
        }

        const justPressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed && !lastBtn[idx]);
        if (justPressed(0)) cbRef.current.onConfirm(); // A / Cross
        if (justPressed(1)) cbRef.current.onBack(); // B / Circle
        if (justPressed(4)) cbRef.current.onPrevCategory(); // LB / L1
        if (justPressed(5)) cbRef.current.onNextCategory(); // RB / R1

        for (let i = 0; i < 16; i++) {
          lastBtn[i] = Boolean(pad.buttons[i]?.pressed);
        }
      }
      rafId = requestAnimationFrame(poll);
    };

    rafId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(rafId);
  }, [active]);
}
