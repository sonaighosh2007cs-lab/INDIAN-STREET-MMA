import { CharacterSpec } from '../game/types';

interface FighterPortraitProps {
  spec: CharacterSpec;
  size?: number;
}

// Bespoke vector portrait silhouette differentiated by face/hair/mask/outfit archetype
export function FighterPortrait({ spec, size = 44 }: FighterPortraitProps) {
  const isMasked =
    spec.faceDetail === 'mask_shinobi' ||
    spec.faceDetail === 'mask_skull' ||
    spec.faceDetail === 'mask_samurai' ||
    spec.faceDetail === 'mask_cyber' ||
    spec.faceDetail === 'mask_silk' ||
    spec.faceDetail === 'mask_hunter';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 rounded-[4px] bg-zinc-900"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`bg_${spec.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={spec.primaryColor} stopOpacity="0.48" />
          <stop offset="100%" stopColor="#09090b" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#bg_${spec.id})`} />
      {/* Shoulders silhouette */}
      <path
        d={
          spec.buildType === 'heavy' || spec.buildType === 'robotic'
            ? 'M6 64 C8 46, 20 42, 32 42 C44 42, 56 46, 58 64 Z'
            : 'M11 64 C13 48, 22 44, 32 44 C42 44, 51 48, 53 64 Z'
        }
        fill={spec.primaryColor}
      />
      {/* Head */}
      <ellipse cx="32" cy="28" rx="12" ry="14" fill={spec.buildType === 'robotic' ? '#52525b' : spec.skinTone} />

      {/* Hair / Helm */}
      {spec.hairStyle === 'spiky_dark' && (
        <path d="M18 24 L21 9 L28 18 L32 6 L37 17 L44 10 L46 24 Z" fill={spec.hairColor} />
      )}
      {spec.hairStyle === 'bun_dark' && (
        <>
          <circle cx="32" cy="11" r="6" fill={spec.hairColor} />
          <path d="M20 25 C20 14, 44 14, 44 25 Z" fill={spec.hairColor} />
        </>
      )}
      {spec.hairStyle === 'turban' && (
        <>
          <ellipse cx="32" cy="16" rx="15" ry="9" fill={spec.primaryColor} />
          <path d="M32 4 L35 16 L29 16 Z" fill={spec.accentColor} />
        </>
      )}
      {spec.hairStyle === 'helmet_samurai' && (
        <>
          <path d="M16 25 C16 11, 48 11, 48 25 Z" fill={spec.primaryColor} />
          <path d="M24 14 L18 5 L28 11 M40 14 L46 5 L36 11" stroke={spec.accentColor} strokeWidth="2.5" fill="none" />
        </>
      )}
      {spec.hairStyle === 'hood' && (
        <path d="M15 36 C15 10, 49 10, 49 36 L44 24 C40 16, 24 16, 20 24 Z" fill={spec.primaryColor} />
      )}
      {(spec.hairStyle === 'short_white' ||
        spec.hairStyle === 'short_dark' ||
        spec.hairStyle === 'short_brown' ||
        spec.hairStyle === 'buzz' ||
        spec.hairStyle === 'ponytail' ||
        spec.hairStyle === 'long_dark') && (
        <path d="M19 25 C19 13, 45 13, 45 25 C40 20, 24 20, 19 25 Z" fill={spec.hairColor} />
      )}
      {(spec.hairStyle === 'helmet_cyber' || spec.hairStyle === 'helmet_tactical') && (
        <path d="M18 28 C18 11, 46 11, 46 28 Z" fill={spec.primaryColor} />
      )}
      {spec.hairStyle === 'helmet_silk' && (
        <>
          <path d="M18 32 C18 10, 46 10, 46 32 Z" fill={spec.primaryColor} />
          <rect x="29.5" y="12" width="5" height="14" rx="2" fill={spec.secondaryColor} />
        </>
      )}

      {/* Mask / Visor / Beard / Glasses cues */}
      {isMasked && spec.faceDetail !== 'mask_silk' && (
        <rect
          x="21"
          y="29"
          width="22"
          height="11"
          rx="3"
          fill={spec.faceDetail === 'mask_skull' ? '#e5e7eb' : spec.secondaryColor}
        />
      )}
      {spec.faceDetail === 'mask_silk' ? (
        <>
          <polygon points="21,23 30,27 29,29 21,26" fill={spec.emissiveColor || spec.accentColor} />
          <polygon points="43,23 34,27 35,29 43,26" fill={spec.emissiveColor || spec.accentColor} />
        </>
      ) : spec.faceDetail === 'visor_tactical' || spec.faceDetail === 'visor_phoenix' || spec.faceDetail === 'mask_cyber' ? (
        <rect x="21" y="23" width="22" height="5" rx="1.5" fill={spec.emissiveColor || spec.accentColor} />
      ) : (
        <>
          <circle cx="27" cy="26" r="1.8" fill={spec.emissiveColor && isMasked ? spec.emissiveColor : '#111827'} />
          <circle cx="37" cy="26" r="1.8" fill={spec.emissiveColor && isMasked ? spec.emissiveColor : '#111827'} />
        </>
      )}
      {(spec.faceDetail === 'glasses_beard' || spec.faceDetail === 'glasses_bindi') && (
        <>
          <circle cx="27" cy="26" r="4" stroke="#18181b" strokeWidth="1.4" fill="none" />
          <circle cx="37" cy="26" r="4" stroke="#18181b" strokeWidth="1.4" fill="none" />
          <line x1="31" y1="26" x2="33" y2="26" stroke="#18181b" strokeWidth="1.4" />
        </>
      )}
      {(spec.faceDetail === 'glasses_beard' || spec.faceDetail === 'full_beard') && (
        <path d="M21 31 C21 43, 43 43, 43 31 C39 36, 25 36, 21 31 Z" fill={spec.hairColor} />
      )}
      {spec.faceDetail === 'mustache_warrior' && (
        <path d="M22 33 Q32 29 42 33" stroke={spec.hairColor} strokeWidth="2.8" fill="none" />
      )}
      {spec.faceDetail === 'monk_tilak' && (
        <rect x="30.5" y="18" width="3" height="6" fill="#dc2626" />
      )}
      {/* Bottom accent bar */}
      <rect x="0" y="61" width="64" height="3" fill={spec.portraitAccent} />
    </svg>
  );
}
