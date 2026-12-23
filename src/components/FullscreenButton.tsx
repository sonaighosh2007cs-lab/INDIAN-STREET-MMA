import { Maximize, Minimize } from 'lucide-react';

interface FullscreenButtonProps {
  isFullscreen: boolean;
  onToggle: () => void;
  className?: string;
}

export function FullscreenButton({
  isFullscreen,
  onToggle,
  className = '',
}: FullscreenButtonProps) {
  const label = isFullscreen ? 'Exit Fullscreen' : 'Fullscreen';
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={label}
      title={label}
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border border-white/15 bg-zinc-950/85 text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-amber-400 active:scale-95 touch-none ${className}`}
    >
      {isFullscreen ? (
        <Minimize className="h-3.5 w-3.5" />
      ) : (
        <Maximize className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
