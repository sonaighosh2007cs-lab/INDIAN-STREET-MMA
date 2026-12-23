import { useCallback, useEffect, useState } from 'react';

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

function getFullscreenElement(): Element | null {
  const doc = document as FullscreenDoc;
  return (
    document.fullscreenElement ??
    doc.webkitFullscreenElement ??
    doc.msFullscreenElement ??
    null
  );
}

function canUseNativeFullscreen(): boolean {
  const el = document.documentElement as FullscreenEl;
  return Boolean(
    el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen
  );
}

function triggerViewportResize() {
  window.dispatchEvent(new Event('resize'));
  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 120);
  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 320);
}

export function useFullscreen() {
  const [nativeFs, setNativeFs] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(getFullscreenElement()) : false
  );
  const [pseudoFs, setPseudoFs] = useState<boolean>(false);

  const isFullscreen = nativeFs || pseudoFs;

  useEffect(() => {
    const syncNative = () => {
      const active = Boolean(getFullscreenElement());
      setNativeFs(active);
      if (active) {
        setPseudoFs(false);
        document.documentElement.classList.remove('app-pseudo-fullscreen');
      }
      triggerViewportResize();
    };

    document.addEventListener('fullscreenchange', syncNative);
    document.addEventListener('webkitfullscreenchange', syncNative);
    document.addEventListener('MSFullscreenChange', syncNative);
    return () => {
      document.removeEventListener('fullscreenchange', syncNative);
      document.removeEventListener('webkitfullscreenchange', syncNative);
      document.removeEventListener('MSFullscreenChange', syncNative);
    };
  }, []);

  // Fallback Escape key handler when using pseudo-fullscreen (native ESC is handled by the browser)
  useEffect(() => {
    if (!pseudoFs) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        setPseudoFs(false);
        document.documentElement.classList.remove('app-pseudo-fullscreen');
        triggerViewportResize();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pseudoFs]);

  // Clean up pseudo-fullscreen class on unmount without touching game state
  useEffect(() => {
    return () => {
      document.documentElement.classList.remove('app-pseudo-fullscreen');
    };
  }, []);

  const enterFullscreen = useCallback(async () => {
    const el = document.documentElement as FullscreenEl;
    const isTouch =
      window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

    if (canUseNativeFullscreen()) {
      try {
        if (el.requestFullscreen) {
          await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        } else if (el.msRequestFullscreen) {
          await el.msRequestFullscreen();
        }
        // Best-effort landscape lock on supported mobile browsers
        if (isTouch) {
          const orientation = screen.orientation as ScreenOrientation & {
            lock?: (mode: string) => Promise<void>;
          };
          if (orientation && typeof orientation.lock === 'function') {
            void orientation.lock('landscape').catch(() => {});
          }
        }
        triggerViewportResize();
        return;
      } catch {
        // Fall through to pseudo-fullscreen fallback when browser denies or blocks native API
      }
    }

    // Graceful fallback (e.g. iOS Safari or restricted embedded browsers)
    document.documentElement.classList.add('app-pseudo-fullscreen');
    setPseudoFs(true);
    try {
      window.scrollTo(0, 1);
    } catch {
      // ignore
    }
    triggerViewportResize();
  }, []);

  const exitFullscreen = useCallback(async () => {
    const doc = document as FullscreenDoc;
    if (getFullscreenElement()) {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        } else if (doc.msExitFullscreen) {
          await doc.msExitFullscreen();
        }
      } catch {
        // ignore exit errors
      }
    }
    if (pseudoFs) {
      document.documentElement.classList.remove('app-pseudo-fullscreen');
      setPseudoFs(false);
    }
    triggerViewportResize();
  }, [pseudoFs]);

  const toggleFullscreen = useCallback(() => {
    if (getFullscreenElement() || pseudoFs) {
      void exitFullscreen();
    } else {
      void enterFullscreen();
    }
  }, [enterFullscreen, exitFullscreen, pseudoFs]);

  return { isFullscreen, enterFullscreen, exitFullscreen, toggleFullscreen };
}
