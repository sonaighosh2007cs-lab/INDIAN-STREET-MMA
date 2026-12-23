import { useState } from 'react';
import { RotateCw, Maximize2 } from 'lucide-react';

interface RotateDeviceOverlayProps {
  visible: boolean;
}

export function RotateDeviceOverlay({ visible }: RotateDeviceOverlayProps) {
  const [dismissed, setDismissed] = useState(false);

  if (!visible || dismissed) return null;

  const handleRequestLandscape = async () => {
    try {
      const root = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (!document.fullscreenElement) {
        if (root.requestFullscreen) await root.requestFullscreen();
        else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      if (orientation && typeof orientation.lock === 'function') {
        await orientation.lock('landscape');
      }
    } catch {
      // Many mobile browsers restrict orientation lock outside fullscreen/PWA; keep friendly guidance visible
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#090b10]/96 p-6 text-center text-zinc-100">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/12 text-amber-400">
        <RotateCw className="h-10 w-10 animate-spin" style={{ animationDuration: '5s' }} />
      </div>
      <h2 className="mt-5 font-display text-3xl font-extrabold tracking-wide text-white">
        Rotate for 16:9 Landscape
      </h2>
      <p className="mt-2 max-w-xs text-sm text-zinc-300 leading-relaxed">
        Turn your phone sideways for the best widescreen arena view, clear health bars, and comfortable thumb controls.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleRequestLandscape}
          className="flex items-center gap-2 rounded-md bg-amber-500 px-5 py-2.5 text-sm font-bold text-zinc-950 active:scale-95 transition-transform"
        >
          <Maximize2 className="h-4 w-4" />
          <span>Switch to Landscape</span>
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded-md border border-white/20 bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white"
        >
          Continue in Portrait
        </button>
      </div>
    </div>
  );
}
