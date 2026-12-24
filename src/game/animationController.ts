import * as THREE from 'three';
import { STRIKE_TIMINGS } from './constants';
import { FighterRig, RefereeRig } from './characterModel';
import { FighterRuntimeState, FightingStyleId, PreviewAnimationId, StrikeVariant } from './types';

interface PoseTargets {
  hipsY: number;
  hipsX: number;
  hipsZ: number;
  hipsRx: number;
  hipsRy: number;
  hipsRz: number;
  torsoRx: number;
  torsoRy: number;
  torsoRz: number;
  chestRx: number;
  chestRy: number;
  chestRz: number;
  headRx: number;
  headRy: number;
  headRz: number;
  shLRx: number;
  shLRy: number;
  shLRz: number;
  elLRx: number;
  shRRx: number;
  shRRy: number;
  shRRz: number;
  elRRx: number;
  hipLRx: number;
  hipLRz: number;
  kneeLRx: number;
  hipRRx: number;
  hipRRz: number;
  kneeRRx: number;
}

const _pose: PoseTargets = {
  hipsY: 0.94,
  hipsX: 0,
  hipsZ: 0,
  hipsRx: 0,
  hipsRy: 0,
  hipsRz: 0,
  torsoRx: 0,
  torsoRy: 0,
  torsoRz: 0,
  chestRx: 0,
  chestRy: 0,
  chestRz: 0,
  headRx: 0,
  headRy: 0,
  headRz: 0,
  shLRx: -0.9,
  shLRy: 0,
  shLRz: 0.25,
  elLRx: -1.4,
  shRRx: -0.9,
  shRRy: 0,
  shRRz: -0.25,
  elRRx: -1.4,
  hipLRx: -0.2,
  hipLRz: 0.08,
  kneeLRx: 0.35,
  hipRRx: 0.15,
  hipRRz: -0.08,
  kneeRRx: 0.3,
};

function resetPose(p: PoseTargets) {
  p.hipsY = 0.94;
  p.hipsX = 0;
  p.hipsZ = 0;
  p.hipsRx = 0;
  p.hipsRy = 0;
  p.hipsRz = 0;
  p.torsoRx = 0;
  p.torsoRy = 0;
  p.torsoRz = 0;
  p.chestRx = 0;
  p.chestRy = 0;
  p.chestRz = 0;
  p.headRx = 0;
  p.headRy = 0;
  p.headRz = 0;
  p.shLRx = -0.8;
  p.shLRy = 0;
  p.shLRz = 0.22;
  p.elLRx = -1.35;
  p.shRRx = -0.8;
  p.shRRy = 0;
  p.shRRz = -0.22;
  p.elRRx = -1.35;
  p.hipLRx = -0.18;
  p.hipLRz = 0.06;
  p.kneeLRx = 0.32;
  p.hipRRx = 0.15;
  p.hipRRz = -0.06;
  p.kneeRRx = 0.28;
}

function applyStyleStance(p: PoseTargets, style: FightingStyleId, t: number) {
  const b = Math.sin(t * 4.2);
  const bFast = Math.sin(t * 6.5);

  switch (style) {
    case 'boxing':
      p.hipsY = 0.9 + bFast * 0.025;
      p.hipsRy = -0.32;
      p.torsoRx = 0.16;
      p.torsoRy = Math.sin(t * 3.1) * 0.12;
      p.shLRx = -1.35;
      p.shLRz = 0.14;
      p.elLRx = -1.9;
      p.shRRx = -1.28;
      p.shRRz = -0.14;
      p.elRRx = -1.95;
      p.headRx = -0.08;
      p.headRy = 0.26;
      p.hipLRx = -0.26;
      p.kneeLRx = 0.44;
      p.hipRRx = 0.24;
      p.kneeRRx = 0.38;
      break;
    case 'kickboxing':
      p.hipsY = 0.93 + Math.abs(bFast) * 0.032;
      p.hipsRy = -0.28;
      p.torsoRx = 0.08;
      p.shLRx = -1.15;
      p.elLRx = -1.55;
      p.shRRx = -1.08;
      p.elRRx = -1.62;
      p.hipLRx = -0.22;
      p.kneeLRx = 0.34;
      p.hipRRx = 0.2;
      p.kneeRRx = 0.26;
      break;
    case 'muay_thai':
      p.hipsY = 0.95 + b * 0.028;
      p.hipsRy = -0.16;
      p.torsoRx = -0.03;
      p.shLRx = -1.48;
      p.shLRz = 0.28;
      p.elLRx = -1.05;
      p.shRRx = -1.32;
      p.shRRz = -0.24;
      p.elRRx = -1.42;
      p.hipLRx = -0.3 + Math.max(0, b) * -0.16;
      p.kneeLRx = 0.44 + Math.max(0, b) * 0.2;
      p.hipRRx = 0.14;
      p.kneeRRx = 0.22;
      break;
    case 'judo':
      p.hipsY = 0.89 + b * 0.015;
      p.hipsRy = -0.2;
      p.torsoRx = 0.14;
      p.shLRx = -1.12;
      p.shLRz = 0.34;
      p.elLRx = -0.92;
      p.shRRx = -1.04;
      p.shRRz = -0.32;
      p.elRRx = -1.02;
      p.hipLRx = -0.32;
      p.kneeLRx = 0.56;
      p.hipRRx = 0.22;
      p.kneeRRx = 0.44;
      break;
    case 'wrestling':
      p.hipsY = 0.8 + b * 0.02;
      p.hipsRy = -0.24;
      p.torsoRx = 0.42;
      p.headRx = -0.34;
      p.shLRx = -1.05;
      p.shLRz = 0.4;
      p.elLRx = -0.82;
      p.shRRx = -0.98;
      p.shRRz = -0.38;
      p.elRRx = -0.88;
      p.hipLRx = -0.58;
      p.kneeLRx = 0.96;
      p.hipRRx = 0.28;
      p.kneeRRx = 0.78;
      break;
    case 'bjj':
      p.hipsY = 0.84 + b * 0.018;
      p.hipsRy = -0.28;
      p.torsoRx = 0.26;
      p.headRx = -0.18;
      p.shLRx = -1.18;
      p.elLRx = -1.12;
      p.shRRx = -1.05;
      p.elRRx = -1.2;
      p.hipLRx = -0.44;
      p.kneeLRx = 0.78;
      p.hipRRx = 0.22;
      p.kneeRRx = 0.64;
      break;
    case 'taekwondo':
      p.hipsY = 0.92 + Math.abs(bFast) * 0.04;
      p.hipsRy = -0.82;
      p.torsoRy = 0.2;
      p.headRy = 0.56;
      p.shLRx = -0.78;
      p.elLRx = -1.42;
      p.shRRx = -0.68;
      p.elRRx = -1.52;
      p.hipLRx = -0.32;
      p.kneeLRx = 0.42;
      p.hipRRx = 0.28;
      p.kneeRRx = 0.36;
      break;
    case 'karate':
      p.hipsY = 0.86 + b * 0.014;
      p.hipsRy = -0.44;
      p.torsoRx = 0.1;
      p.shLRx = -0.95;
      p.shLRz = 0.26;
      p.elLRx = -1.25;
      p.shRRx = 0.35;
      p.shRRz = -0.32;
      p.elRRx = -1.65;
      p.headRy = 0.36;
      p.hipLRx = -0.42;
      p.kneeLRx = 0.72;
      p.hipRRx = 0.34;
      p.kneeRRx = 0.48;
      break;
    case 'kung_fu':
      p.hipsY = 0.88 + Math.sin(t * 2.8) * 0.025;
      p.hipsRy = -0.5;
      p.torsoRx = 0.08;
      p.torsoRy = Math.sin(t * 2.2) * 0.1;
      p.shLRx = -1.45;
      p.shLRz = 0.55;
      p.elLRx = -0.55;
      p.shRRx = -0.72;
      p.shRRz = -0.42;
      p.elRRx = -1.2;
      p.headRy = 0.42;
      p.hipLRx = -0.36;
      p.kneeLRx = 0.58;
      p.hipRRx = 0.3;
      p.kneeRRx = 0.42;
      break;
    case 'sanda':
      p.hipsY = 0.89 + Math.abs(bFast) * 0.03;
      p.hipsRy = -0.38;
      p.torsoRx = 0.14;
      p.shLRx = -1.24;
      p.elLRx = -1.3;
      p.shRRx = -1.04;
      p.elRRx = -1.45;
      p.hipLRx = -0.3;
      p.kneeLRx = 0.5;
      p.hipRRx = 0.24;
      p.kneeRRx = 0.42;
      break;
    case 'mma':
    default:
      p.hipsY = 0.89 + bFast * 0.022;
      p.hipsRy = -0.3;
      p.torsoRx = 0.15;
      p.shLRx = -1.18;
      p.shLRz = 0.2;
      p.elLRx = -1.5;
      p.shRRx = -1.1;
      p.shRRz = -0.22;
      p.elRRx = -1.55;
      p.headRx = -0.08;
      p.headRy = 0.24;
      p.hipLRx = -0.28;
      p.kneeLRx = 0.48;
      p.hipRRx = 0.22;
      p.kneeRRx = 0.4;
      break;
  }
}

function computeStrikePhase(variant: string, prog: number): { windup: number; active: number } {
  const spec = STRIKE_TIMINGS[variant as StrikeVariant];
  const sEnd = spec ? spec.startupEnd : 0.28;
  const aEnd = spec ? spec.activeEnd : 0.58;
  const p = THREE.MathUtils.clamp(prog, 0, 1);

  if (p < sEnd) {
    // Wind-up / chamber phase: ease out into coil
    const t = p / Math.max(0.01, sEnd);
    return { windup: Math.sin(t * Math.PI * 0.5), active: 0 };
  }
  if (p < aEnd) {
    // Active snap phase: explosive extension to full peak
    const t = (p - sEnd) / Math.max(0.01, aEnd - sEnd);
    const snap = 1 - Math.pow(1 - t, 2.4);
    return { windup: 1 - t, active: 0.25 + snap * 0.75 };
  }
  // Recovery phase: smooth controlled retraction back to fighting guard
  const t = (p - aEnd) / Math.max(0.01, 1 - aEnd);
  const rec = Math.pow(1 - t, 1.55);
  return { windup: 0, active: rec };
}

function applyStrikePose(p: PoseTargets, strike: string, prog: number) {
  const { windup, active } = computeStrikePhase(strike, prog);
  const snap = active;

  switch (strike) {
    case 'jab':
      // Crisp lead-hand snap while rear hand protects chin
      p.hipsRy += (-0.12 * windup + 0.14 * snap);
      p.torsoRy += (0.14 * windup - 0.34 * snap);
      p.chestRy += -0.22 * snap;
      p.torsoRx += 0.12 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.66, snap);
      p.shLRz = THREE.MathUtils.lerp(p.shLRz, 0.04, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -0.06, snap);
      // Rear hand stays tight to cheek
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.42, Math.max(windup, snap));
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -2.05, Math.max(windup, snap));
      p.hipLRx -= 0.14 * snap;
      break;
    case 'cross':
      // Rear-hand power straight with strong hip rotation and step
      p.hipsRy += (-0.28 * windup + 0.44 * snap);
      p.torsoRy += (-0.24 * windup + 0.48 * snap);
      p.chestRy += 0.28 * snap;
      p.torsoRx += 0.22 * snap;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.68, snap);
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.04, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -0.04, snap);
      // Pull lead hand back to chin
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.36, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.05, snap);
      p.hipsZ += 0.1 * snap;
      break;
    case 'left_hook':
      // Chamber lead shoulder open then whip wide horizontal arc
      p.hipsRy += (0.28 * windup - 0.56 * snap);
      p.torsoRy += (0.34 * windup - 0.68 * snap);
      p.torsoRz += 0.08 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.5, Math.max(windup * 0.5, snap));
      p.shLRy = THREE.MathUtils.lerp(p.shLRy, -0.92 * windup + 0.25 * snap, Math.max(windup, snap));
      p.shLRz = THREE.MathUtils.lerp(p.shLRz, 0.72 * windup + 0.36 * snap, Math.max(windup, snap));
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -1.38, Math.max(windup, snap));
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.42, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -2.05, snap);
      break;
    case 'right_hook':
      // Chamber rear side then drive sweeping right hook
      p.hipsRy += (-0.3 * windup + 0.58 * snap);
      p.torsoRy += (-0.36 * windup + 0.72 * snap);
      p.torsoRz += -0.08 * snap;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.52, Math.max(windup * 0.5, snap));
      p.shRRy = THREE.MathUtils.lerp(p.shRRy, 0.92 * windup - 0.25 * snap, Math.max(windup, snap));
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.72 * windup - 0.36 * snap, Math.max(windup, snap));
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -1.38, Math.max(windup, snap));
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.42, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.05, snap);
      break;
    case 'uppercut':
      // Drop hips low on windup, explode upward driving rear fist under chin
      p.hipsY += (-0.14 * windup + 0.11 * snap);
      p.kneeLRx += 0.38 * windup;
      p.kneeRRx += 0.38 * windup;
      p.torsoRx += (0.28 * windup - 0.32 * snap);
      p.torsoRy += (-0.28 * windup + 0.42 * snap);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, windup > snap ? -0.35 : -2.25, Math.max(windup, snap));
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.14, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -1.42, Math.max(windup, snap));
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.45, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.0, snap);
      break;
    case 'body_shot':
      // Level change low and dig lead hook squarely into opponent's midsection/ribs
      p.hipsY += (-0.18 * windup - 0.14 * snap);
      p.kneeLRx += 0.34 * Math.max(windup, snap);
      p.kneeRRx += 0.34 * Math.max(windup, snap);
      p.torsoRx += (0.26 * windup + 0.24 * snap);
      p.torsoRy += (0.34 * windup - 0.56 * snap);
      p.torsoRz += 0.14 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.18, Math.max(windup * 0.6, snap));
      p.shLRy = THREE.MathUtils.lerp(p.shLRy, -0.78 * windup + 0.24 * snap, Math.max(windup, snap));
      p.shLRz = THREE.MathUtils.lerp(p.shLRz, 0.56 * windup + 0.32 * snap, Math.max(windup, snap));
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -1.36, Math.max(windup, snap));
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.48, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -2.05, snap);
      break;
    case 'back_fist':
      // Whip lead forearm back across chest then snap outward with back of fist
      p.hipsRy += (0.22 * windup - 0.42 * snap);
      p.torsoRy += (0.38 * windup - 0.56 * snap);
      p.headRy += (0.18 * snap);
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.55, Math.max(windup * 0.6, snap));
      p.shLRy = THREE.MathUtils.lerp(p.shLRy, 0.85 * windup - 0.65 * snap, Math.max(windup, snap));
      p.shLRz = THREE.MathUtils.lerp(p.shLRz, -0.32 * windup + 0.72 * snap, Math.max(windup, snap));
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, windup > snap ? -1.95 : -0.12, Math.max(windup, snap));
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.4, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -2.0, snap);
      break;
    case 'spinning_back_fist':
      // Full explosive 360-degree pivot spin delivering sweeping rear back-fist
      p.hipsRy = prog * Math.PI * 2;
      p.torsoRy = 0.52 * snap;
      p.torsoRx += 0.16 * snap;
      p.hipsZ += 0.14 * snap;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.58, Math.max(windup * 0.4, snap));
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.82 * snap, Math.max(windup * 0.4, snap));
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, windup > snap ? -1.75 : -0.06, Math.max(windup, snap));
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.25, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -1.85, snap);
      break;
    case 'power_straight':
      // Deep loaded coil followed by devastating committed straight punch
      p.hipsY += (-0.08 * windup - 0.04 * snap);
      p.hipsZ += (-0.08 * windup + 0.18 * snap);
      p.hipsRy += (-0.42 * windup + 0.58 * snap);
      p.torsoRy += (-0.38 * windup + 0.62 * snap);
      p.chestRy += 0.36 * snap;
      p.torsoRx += 0.3 * snap;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, windup > snap ? -1.18 : -1.72, Math.max(windup, snap));
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.02, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, windup > snap ? -2.05 : -0.02, Math.max(windup, snap));
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.4, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.1, snap);
      p.hipLRx -= 0.24 * snap;
      p.hipRRx += 0.2 * snap;
      break;
    case 'palm_strike':
      p.hipsRy += (-0.2 * windup + 0.34 * snap);
      p.torsoRy += (-0.18 * windup + 0.42 * snap);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.6, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -0.14, snap);
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -0.58, snap);
      break;
    case 'karate_chop':
      p.hipsRy += (-0.22 * windup + 0.42 * snap);
      p.torsoRy += (-0.25 * windup + 0.52 * snap);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, windup > snap ? -2.35 : -1.2, Math.max(windup, snap));
      p.shRRy = THREE.MathUtils.lerp(p.shRRy, 0.72 * snap, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -0.22, snap);
      break;
    case 'elbow':
      // Tight Muay Thai slicing elbow
      p.hipsRy += (-0.25 * windup + 0.65 * snap);
      p.torsoRy += (-0.28 * windup + 0.74 * snap);
      p.torsoRx += 0.14 * snap;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.7, Math.max(windup * 0.4, snap));
      p.shRRy = THREE.MathUtils.lerp(p.shRRy, 0.62 * snap, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -2.32, Math.max(windup, snap));
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.48, snap);
      break;
    case 'knee':
    case 'clinch_knee':
      // Pull hands down as rear knee spears up
      p.hipsY += 0.08 * snap;
      p.torsoRx += -0.2 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.62, snap);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.62, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -0.78, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -0.78, snap);
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.9 * snap, Math.max(windup * 0.5, snap));
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 2.05, Math.max(windup, snap));
      break;
    case 'front_kick':
    case 'teep_kick': {
      // Chamber knee high during windup, extend straight heel forward during active
      const chamber = windup * 0.9;
      p.torsoRx += (-0.08 * chamber - 0.34 * snap);
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.35 * chamber - 1.68 * snap, Math.min(1, chamber + snap));
      p.kneeRRx = THREE.MathUtils.lerp(
        p.kneeRRx,
        chamber > snap ? 1.85 : 0.08,
        Math.min(1, chamber + snap)
      );
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -0.72, snap);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -0.62, snap);
      break;
    }
    case 'low_kick':
    case 'sanda_sweep': {
      const k = Math.min(1, windup * 0.65 + snap);
      p.hipsY += -0.05 * snap;
      p.hipsRy += (-0.2 * windup + 0.72 * snap);
      p.hipsRz += -0.22 * snap;
      p.torsoRx += 0.08 * snap;
      p.torsoRy += -0.28 * snap;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -0.92 * snap, k);
      p.hipRRz = THREE.MathUtils.lerp(p.hipRRz, -0.78 * snap, k);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.35 : 0.14, k);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -0.35, snap);
      break;
    }
    case 'roundhouse_kick': {
      const k = Math.min(1, windup * 0.6 + snap);
      p.hipsRy += (-0.28 * windup + 1.08 * snap);
      p.hipsRz += -0.44 * snap;
      p.torsoRz += -0.24 * snap;
      p.torsoRy += -0.35 * snap;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.42 * k, k);
      p.hipRRz = THREE.MathUtils.lerp(p.hipRRz, -0.7 * snap, k);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.65 : 0.1, k);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -0.25, snap);
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.55, snap);
      break;
    }
    case 'high_kick': {
      const k = Math.min(1, windup * 0.6 + snap);
      p.hipsRy += (-0.25 * windup + 1.15 * snap);
      p.hipsRz += -0.62 * snap;
      p.torsoRz += -0.32 * snap;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -2.18 * k, k);
      p.hipRRz = THREE.MathUtils.lerp(p.hipRRz, -0.5 * snap, k);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.75 : 0.06, k);
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.65, snap);
      break;
    }
    case 'side_kick': {
      const k = Math.min(1, windup * 0.7 + snap);
      p.hipsRy = THREE.MathUtils.lerp(p.hipsRy, -1.52, k);
      p.hipsRz = THREE.MathUtils.lerp(p.hipsRz, -0.54, snap);
      p.torsoRz = THREE.MathUtils.lerp(p.torsoRz, -0.28, snap);
      p.headRy = THREE.MathUtils.lerp(p.headRy, 1.15, k);
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.62 * k, k);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.85 : 0.08, k);
      break;
    }
    case 'back_kick': {
      // Turn back slightly, lean torso forward, mule-thrust heel sharply behind/into target
      const k = Math.min(1, windup * 0.75 + snap);
      p.hipsRy = THREE.MathUtils.lerp(p.hipsRy, 2.55 * Math.min(1, prog * 1.6), k);
      p.torsoRx += 0.42 * snap;
      p.headRy = THREE.MathUtils.lerp(p.headRy, -1.2, snap);
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, windup > snap ? -0.95 : -1.52, k);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.9 : 0.06, k);
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -0.85, snap);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -0.85, snap);
      break;
    }
    case 'spinning_kick': {
      p.hipsRy = prog * Math.PI * 2;
      p.hipsRz = -0.46 * snap;
      p.torsoRz = -0.22 * snap;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.62, snap);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 0.1, snap);
      break;
    }
    case 'spinning_back_kick': {
      // Full 360-back pivot firing a sharp linear heel thrust straight into the chest
      p.hipsRy = Math.min(1, prog * 1.45) * Math.PI * 2;
      p.torsoRx += 0.44 * snap;
      p.headRy = THREE.MathUtils.lerp(p.headRy, -0.85, snap);
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, windup > snap ? -0.9 : -1.66, Math.max(windup, snap));
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.95 : 0.06, Math.max(windup, snap));
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -0.95, snap);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -0.95, snap);
      break;
    }
    case 'turning_kick_180': {
      // Crisp 180-degree step-turn whipping side/roundhouse arc
      p.hipsRy = Math.sin(Math.min(1, prog) * Math.PI) * Math.PI;
      p.hipsRz = -0.52 * snap;
      p.torsoRz = -0.24 * snap;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.72, Math.max(windup * 0.5, snap));
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.65 : 0.08, Math.max(windup * 0.5, snap));
      p.shRRz = -0.62 * snap;
      break;
    }
    case 'spinning_kick_360': {
      // Full 360-degree tornado spinning crescent kick with dramatic coil & recovery
      const ease = 1 - Math.pow(1 - Math.min(1, prog), 1.4);
      p.hipsRy = ease * Math.PI * 2;
      p.hipsY += Math.sin(Math.min(1, prog) * Math.PI) * 0.24;
      p.hipsRz = -0.58 * snap;
      p.torsoRz = -0.28 * snap;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -2.02, snap);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 0.08, snap);
      p.hipLRx = -0.55 * snap;
      p.kneeLRx = 0.85 * snap;
      break;
    }
    case 'jump_kick': {
      const arc = Math.sin(Math.min(1, prog) * Math.PI);
      p.hipsY += arc * 0.68;
      p.torsoRx += -0.25 * snap;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.8, snap);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 0.08, snap);
      p.hipLRx = THREE.MathUtils.lerp(p.hipLRx, -1.05, arc);
      p.kneeLRx = THREE.MathUtils.lerp(p.kneeLRx, 1.45, arc);
      break;
    }
    case 'flying_kick': {
      // High horizontal airborne spear kick lunging powerfully forward
      const arc = Math.sin(Math.min(1, prog) * Math.PI);
      p.hipsY += arc * 0.86;
      p.hipsRx += -0.45 * arc;
      p.torsoRx += 0.2 * snap;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.78, Math.max(arc * 0.6, snap));
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 0.05, snap);
      p.hipLRx = THREE.MathUtils.lerp(p.hipLRx, -1.2, arc);
      p.kneeLRx = THREE.MathUtils.lerp(p.kneeLRx, 1.8, arc);
      p.shLRx = -0.7;
      p.shRRx = -2.2;
      break;
    }
    case 'aerial_turning_kick': {
      // Mid-air 360-degree spinning tornado kick
      const arc = Math.sin(Math.min(1, prog) * Math.PI);
      p.hipsY += arc * 0.92;
      p.hipsRy = prog * Math.PI * 2;
      p.hipsRz = -0.56 * snap;
      p.torsoRz = -0.22 * snap;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.96, snap);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 0.06, snap);
      p.hipLRx = -0.95 * arc;
      p.kneeLRx = 1.6 * arc;
      break;
    }
    case 'axe_kick': {
      // Lift leg sky-high on windup then chop straight downward on active
      p.torsoRx += -0.34 * Math.max(windup, snap * 0.6);
      if (prog < 0.45) {
        const up = prog / 0.45;
        p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -2.55, up);
        p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 0.1, up);
      } else {
        const chop = (prog - 0.45) / 0.55;
        p.hipRRx = THREE.MathUtils.lerp(-2.55, -0.35, Math.min(1, chop * 1.4));
        p.kneeRRx = 0.08;
      }
      break;
    }
    case 'weapon_swing': {
      const swing = Math.min(1, prog < 0.3 ? 0 : (prog - 0.3) / 0.45);
      p.torsoRy += THREE.MathUtils.lerp(-0.92 * Math.max(windup, 0.4), 0.98, swing);
      p.shRRx = THREE.MathUtils.lerp(-2.35, -0.95, swing);
      p.shRRz = THREE.MathUtils.lerp(-0.78, 0.52, swing);
      p.elRRx = THREE.MathUtils.lerp(-0.55, -0.25, swing);
      break;
    }
    case 'ground_pound':
    case 'ground_pound_right': {
      // Full mount right-hand ground strike straight down
      p.hipsY = 0.52;
      p.torsoRx = 0.42 + 0.24 * snap;
      p.torsoRy = 0.28 * windup - 0.32 * snap;
      p.hipLRx = -1.25;
      p.hipLRz = 0.58;
      p.kneeLRx = 1.78;
      p.hipRRx = -1.25;
      p.hipRRz = -0.58;
      p.kneeRRx = 1.78;
      p.shRRx = THREE.MathUtils.lerp(-2.28, -0.72, snap);
      p.elRRx = THREE.MathUtils.lerp(-1.35, -0.18, snap);
      p.shLRx = -1.15;
      break;
    }
    case 'ground_pound_left': {
      // Alternating mount left-hand ground punch
      p.hipsY = 0.52;
      p.torsoRx = 0.42 + 0.24 * snap;
      p.torsoRy = -0.28 * windup + 0.32 * snap;
      p.hipLRx = -1.25;
      p.hipLRz = 0.58;
      p.kneeLRx = 1.78;
      p.hipRRx = -1.25;
      p.hipRRz = -0.58;
      p.kneeRRx = 1.78;
      p.shLRx = THREE.MathUtils.lerp(-2.28, -0.72, snap);
      p.elLRx = THREE.MathUtils.lerp(-1.35, -0.18, snap);
      p.shRRx = -1.15;
      break;
    }
    case 'ground_hammerfist': {
      // Heavy overhead coiled hammerfist slam from mount
      p.hipsY = 0.58 - 0.08 * snap;
      p.torsoRx = 0.28 + 0.38 * snap;
      p.hipLRx = -1.25;
      p.hipLRz = 0.58;
      p.kneeLRx = 1.78;
      p.hipRRx = -1.25;
      p.hipRRz = -0.58;
      p.kneeRRx = 1.78;
      p.shRRx = THREE.MathUtils.lerp(-2.85, -0.62, snap);
      p.shRRz = THREE.MathUtils.lerp(-0.45, 0.05, snap);
      p.elRRx = THREE.MathUtils.lerp(-0.95, -0.55, snap);
      p.shLRx = -1.2;
      break;
    }
    default:
      break;
  }
}

export function updateFighterRigAnimation(
  rig: FighterRig,
  state: FighterRuntimeState,
  elapsedTime: number,
  dt: number
) {
  resetPose(_pose);
  const t = elapsedTime + state.animSeed;
  const moveSpeed = Math.hypot(state.vx, state.vz);
  const prog = state.stateDuration > 0 ? THREE.MathUtils.clamp(state.stateTime / state.stateDuration, 0, 1) : 0;

  // 1. Base stance + organic upper-body head movement, breathing & subtle slip rhythm
  applyStyleStance(_pose, state.style, t);
  if (state.state === 'idle' || state.state === 'move') {
    const bob = Math.sin(t * 2.9);
    const sway = Math.cos(t * 1.9);
    _pose.torsoRz += sway * 0.055;
    _pose.torsoRx += bob * 0.035;
    _pose.chestRy += sway * 0.06;
    _pose.headRz += -sway * 0.065;
    _pose.headRx += bob * 0.045;
    // Lean slightly backward when retreating defensively
    if (state.moveLocalZ < -0.25) {
      _pose.torsoRx -= 0.14 * Math.min(1, Math.abs(state.moveLocalZ));
      _pose.headRx += 0.08;
    }
  }

  // Subtle animation variation flavor
  if (state.animationVariation === 'athletic') {
    _pose.hipsY += 0.02;
    _pose.torsoRx += 0.04;
  } else if (state.animationVariation === 'technical') {
    _pose.shLRx -= 0.1;
    _pose.shRRx -= 0.1;
  }

  const applyLocomotionLegs = (blend: number, isGuarded: boolean) => {
    const fwd = state.moveLocalZ; // +1 forward, -1 backward
    const strafe = state.moveLocalX; // +1 right, -1 left
    const isRun = !isGuarded && blend > 0.72 && Math.abs(fwd) > 0.45;
    const cycle = Math.sin(state.walkPhase);
    const liftL = Math.max(0, -cycle);
    const liftR = Math.max(0, cycle);
    const stride = isRun ? 0.78 : 0.52;
    const kneeAmp = isRun ? 0.78 : 0.48;
    const dirSign = fwd >= -0.1 ? 1 : -1;

    _pose.hipsY -= Math.abs(cycle) * (isRun ? 0.055 : 0.032) * blend;
    _pose.torsoRx += (isRun ? 0.2 : 0.09 * Math.sign(fwd || 1)) * blend;
    _pose.torsoRz += -strafe * 0.14 * blend;
    _pose.hipsX += strafe * 0.03 * blend;

    // Forward/backward stride component
    const fwdWeight = Math.min(1, Math.abs(fwd) + 0.25);
    _pose.hipLRx += cycle * stride * fwdWeight * dirSign * blend;
    _pose.hipRRx -= cycle * stride * fwdWeight * dirSign * blend;
    _pose.kneeLRx += liftL * kneeAmp * blend;
    _pose.kneeRRx += liftR * kneeAmp * blend;

    // Lateral strafe shuffle component
    if (Math.abs(strafe) > 0.15) {
      const shuf = Math.sin(state.walkPhase) * strafe;
      _pose.hipLRz += (0.08 + Math.max(0, shuf) * 0.28) * blend;
      _pose.hipRRz += (-0.08 - Math.max(0, -shuf) * 0.28) * blend;
    }

    // Subtle guard arm pump when not locked in high block
    if (!isGuarded) {
      const pump = isRun ? 0.34 : 0.16;
      _pose.shLRx += -cycle * pump * blend;
      _pose.shRRx += cycle * pump * blend;
    }
  };

  // 2. State-machine overrides
  switch (state.state) {
    case 'move': {
      applyLocomotionLegs(Math.max(0.28, Math.min(1, state.moveBlend || moveSpeed / 3.2)), false);
      break;
    }
    case 'jump': {
      const rising = state.vy > 0.5;
      _pose.hipsY = rising ? 1.04 : 0.96;
      _pose.hipLRx = rising ? -0.68 : -0.35;
      _pose.kneeLRx = rising ? 1.02 : 0.62;
      _pose.hipRRx = rising ? -0.38 : -0.25;
      _pose.kneeRRx = rising ? 0.72 : 0.52;
      _pose.shLRx = -1.65;
      _pose.shRRx = -1.65;
      break;
    }
    case 'crouch':
      _pose.hipsY = 0.62;
      _pose.torsoRx = 0.45;
      _pose.headRx = -0.32;
      _pose.hipLRx = -0.95;
      _pose.kneeLRx = 1.55;
      _pose.hipRRx = -0.78;
      _pose.kneeRRx = 1.38;
      break;
    case 'block': {
      const weave = Math.sin(t * 4.2);
      _pose.hipsY -= 0.06 + Math.abs(weave) * 0.02;
      _pose.torsoRx = 0.26;
      _pose.torsoRz = weave * 0.08;
      _pose.headRx = 0.14 + Math.cos(t * 4.2) * 0.05;
      _pose.headRz = -weave * 0.12;
      _pose.headRy = weave * 0.1;
      _pose.shLRx = -1.72;
      _pose.shLRz = -0.2;
      _pose.elLRx = -1.8;
      _pose.shRRx = -1.72;
      _pose.shRRz = 0.2;
      _pose.elRRx = -1.8;
      if (moveSpeed > 0.25) {
        applyLocomotionLegs(Math.min(0.65, moveSpeed / 3.2), true);
      }
      break;
    }
    case 'dodge': {
      const slip = Math.sin(prog * Math.PI);
      const s = state.dodgeSign >= 0 ? 1 : -1;
      const dm = state.defenseMove ?? 'dash';
      if (dm === 'slip_left' || dm === 'slip_right') {
        // Sharp boxing head slip: snaps head & upper torso sideways off centerline with tight high guard
        _pose.hipsY -= 0.14 * slip;
        _pose.hipsX = 0.16 * s * slip;
        _pose.torsoRz = 0.56 * s * slip;
        _pose.torsoRy = -0.32 * s * slip;
        _pose.torsoRx = 0.26 * slip;
        _pose.headRz = 0.42 * s * slip;
        _pose.headRy = -0.26 * s * slip;
        _pose.headRx = 0.16 * slip;
        _pose.kneeLRx += 0.28 * slip;
        _pose.kneeRRx += 0.28 * slip;
        _pose.shLRx = -1.68;
        _pose.elLRx = -1.82;
        _pose.shRRx = -1.68;
        _pose.elRRx = -1.82;
      } else if (dm === 'roll') {
        // Semicircular bob-and-weave head roll underneath hooks & high kicks
        const arc = Math.cos(prog * Math.PI); // +1 -> -1 weave across centerline
        _pose.hipsY -= 0.34 * slip;
        _pose.hipsX = -arc * 0.2 * s * slip;
        _pose.torsoRx = 0.54 * slip;
        _pose.torsoRz = arc * 0.48 * s * slip;
        _pose.torsoRy = arc * 0.3 * s * slip;
        _pose.headRx = -0.24 * slip;
        _pose.headRz = -arc * 0.22 * s * slip;
        _pose.kneeLRx += 0.62 * slip;
        _pose.kneeRRx += 0.62 * slip;
        _pose.hipLRx -= 0.34 * slip;
        _pose.hipRRx -= 0.34 * slip;
        _pose.shLRx = -1.62;
        _pose.elLRx = -1.78;
        _pose.shRRx = -1.62;
        _pose.elRRx = -1.78;
      } else if (dm === 'duck') {
        // Tight defensive duck / pull-back
        _pose.hipsY -= 0.36 * slip;
        _pose.hipsZ = -0.14 * slip;
        _pose.torsoRx = 0.5 * slip;
        _pose.headRx = -0.28 * slip;
        _pose.kneeLRx += 0.68 * slip;
        _pose.kneeRRx += 0.68 * slip;
        _pose.hipLRx -= 0.36 * slip;
        _pose.hipRRx -= 0.36 * slip;
        _pose.shLRx = -1.75;
        _pose.elLRx = -1.85;
        _pose.shRRx = -1.75;
        _pose.elRRx = -1.85;
      } else {
        _pose.hipsY -= 0.18 * slip;
        _pose.torsoRz = 0.48 * s * slip;
        _pose.torsoRx = 0.3 * slip;
        _pose.hipsX = 0.2 * s * slip;
        _pose.kneeLRx += 0.34 * slip;
        _pose.kneeRRx += 0.34 * slip;
        _pose.shLRx = -1.35;
        _pose.shRRx = -1.35;
      }
      break;
    }
    case 'strike':
    case 'weapon_strike':
    case 'clinch_strike':
      if (state.activeStrike) applyStrikePose(_pose, state.activeStrike, prog);
      break;
    case 'hitstun': {
      const snap = Math.sin(prog * Math.PI);
      _pose.torsoRx = -0.45 * snap;
      _pose.headRx = -0.52 * snap;
      _pose.shLRx = -0.5;
      _pose.shRRx = -0.45;
      _pose.hipsZ = -0.12 * snap;
      break;
    }
    case 'clinch_entry':
    case 'clinch_hold':
      _pose.hipsY = 0.87 + Math.sin(t * 5) * 0.015;
      _pose.torsoRx = 0.26;
      _pose.headRx = -0.14;
      _pose.shLRx = -1.42;
      _pose.shLRz = 0.12;
      _pose.elLRx = -0.9;
      _pose.shRRx = -1.42;
      _pose.shRRz = -0.12;
      _pose.elRRx = -0.9;
      _pose.hipLRx = -0.38;
      _pose.kneeLRx = 0.62;
      _pose.hipRRx = 0.25;
      _pose.kneeRRx = 0.46;
      break;
    case 'takedown_atk': {
      const clampedProg = Math.min(1, Math.max(0, prog));
      const arc = Math.sin(clampedProg * Math.PI);
      const settle = THREE.MathUtils.smoothstep(clampedProg, 0, 0.22);
      if (state.takedownType === 'judo_throw') {
        _pose.hipsY = 0.88 - 0.1 * arc;
        _pose.hipsRy = 1.35 * arc;
        _pose.torsoRx = 0.58 * arc;
        _pose.shLRx = -1.65;
        _pose.shRRx = -1.55;
        _pose.elLRx = -0.65;
        _pose.elRRx = -0.65;
      } else {
        // Controlled single-leg / double-leg / level-change shoot staying tightly connected
        _pose.hipsY = THREE.MathUtils.lerp(0.88, 0.58, settle);
        _pose.torsoRx = THREE.MathUtils.lerp(0.15, 0.62, settle);
        _pose.headRx = -0.4;
        _pose.shLRx = -1.25;
        _pose.shRRx = -1.25;
        _pose.elLRx = -0.58;
        _pose.elRRx = -0.58;
        _pose.hipLRx = -1.05 * settle;
        _pose.kneeLRx = 1.35 * settle;
        _pose.hipRRx = 0.45 * settle;
        _pose.kneeRRx = 1.2 * settle;
      }
      break;
    }
    case 'takedown_def': {
      // Controlled sprawl / close-range hip-throw arc (never floats far away)
      const clampedProg = Math.min(1, Math.max(0, prog));
      const arc = Math.sin(clampedProg * Math.PI);
      const drop = THREE.MathUtils.smoothstep(clampedProg, 0.55, 1.0);
      if (state.takedownType === 'judo_throw') {
        _pose.hipsY = THREE.MathUtils.lerp(0.88 + arc * 0.26, 0.28, drop);
        _pose.hipsRx = -clampedProg * 1.35;
      } else {
        _pose.hipsY = THREE.MathUtils.lerp(0.84, 0.6, arc * 0.8 + drop * 0.2);
        _pose.hipsRx = -0.35 * arc;
      }
      _pose.shLRx = -0.5;
      _pose.shRRx = -0.5;
      _pose.elLRx = -0.8;
      _pose.elRRx = -0.8;
      _pose.hipLRx = 0.35 * arc;
      _pose.hipRRx = 0.35 * arc;
      break;
    }
    case 'takedown_escape': {
      // Smooth sprawl push-back straight back into standing fighting guard
      const sp = Math.sin(Math.min(1, Math.max(0, prog)) * Math.PI);
      _pose.hipsY = 0.68 + (1 - sp) * 0.22;
      _pose.torsoRx = 0.48 * sp;
      _pose.shLRx = -1.35;
      _pose.shRRx = -1.35;
      _pose.elLRx = -0.5;
      _pose.elRRx = -0.5;
      _pose.hipLRx = 0.5 * sp;
      _pose.hipRRx = 0.42 * sp;
      _pose.kneeLRx = 0.38;
      _pose.kneeRRx = 0.38;
      break;
    }
    case 'ground_top': {
      // Mount / Guard / Side control top grappling postures with wide straddle preventing clipping
      _pose.hipsY = state.groundPos === 'mount' ? 0.54 : 0.44;
      _pose.torsoRx = state.groundPos === 'mount' ? 0.32 : 0.72;
      _pose.headRx = -0.28;
      _pose.hipLRx = -1.25;
      _pose.hipLRz = state.groundPos === 'mount' ? 0.58 : 0.45;
      _pose.kneeLRx = 1.78;
      _pose.hipRRx = -1.22;
      _pose.hipRRz = state.groundPos === 'mount' ? -0.58 : -0.45;
      _pose.kneeRRx = 1.78;
      _pose.shLRx = -1.1;
      _pose.shRRx = -1.1;
      _pose.elLRx = -1.1;
      _pose.elRRx = -1.1;
      if (state.groundPos === 'side_control') {
        _pose.hipsRy = 0.85;
        _pose.torsoRx = 0.92;
      }
      break;
    }
    case 'ground_strike': {
      if (state.activeStrike) {
        applyStrikePose(_pose, state.activeStrike, prog);
      }
      break;
    }
    case 'ground_bottom': {
      // Defensive guard/mount lying flush on mat
      _pose.hipsY = 0.19;
      _pose.hipsRx = -1.5;
      _pose.torsoRx = 0.22;
      _pose.headRx = 0.3;
      _pose.shLRx = -1.55;
      _pose.elLRx = -1.35;
      _pose.shRRx = -1.55;
      _pose.elRRx = -1.35;
      _pose.hipLRx = state.groundPos === 'guard' ? -1.45 : -0.55;
      _pose.kneeLRx = state.groundPos === 'guard' ? 1.55 : 0.8;
      _pose.hipRRx = state.groundPos === 'guard' ? -1.45 : -0.48;
      _pose.kneeRRx = state.groundPos === 'guard' ? 1.55 : 0.72;
      break;
    }
    case 'ground_defense': {
      // Tight forearm shell protecting face underneath mount
      _pose.hipsY = 0.19;
      _pose.hipsRx = -1.5;
      _pose.torsoRx = 0.28;
      _pose.headRx = 0.38;
      _pose.shLRx = -1.85;
      _pose.shLRz = -0.25;
      _pose.elLRx = -2.0;
      _pose.shRRx = -1.85;
      _pose.shRRz = 0.25;
      _pose.elRRx = -2.0;
      _pose.hipLRx = -0.6;
      _pose.kneeLRx = 0.9;
      _pose.hipRRx = -0.55;
      _pose.kneeRRx = 0.85;
      break;
    }
    case 'ground_escape': {
      // Hip-bridge buck pushing mounted fighter away!
      const bridge = Math.sin(prog * Math.PI);
      _pose.hipsY = 0.28 + bridge * 0.28;
      _pose.hipsRx = -1.38 + bridge * 0.92;
      _pose.shLRx = -1.65;
      _pose.shRRx = -1.65;
      _pose.elLRx = -0.45;
      _pose.elRRx = -0.45;
      _pose.hipLRx = -0.95;
      _pose.kneeLRx = 1.6;
      _pose.hipRRx = -0.95;
      _pose.kneeRRx = 1.6;
      break;
    }
    case 'ground_recovery': {
      // Smooth post-escape scramble rising safely to guard stance
      const rise = Math.sin(Math.min(1, prog) * Math.PI * 0.5);
      _pose.hipsY = THREE.MathUtils.lerp(0.32, 0.9, rise);
      _pose.hipsRx = THREE.MathUtils.lerp(-0.95, 0, rise);
      _pose.torsoRx = THREE.MathUtils.lerp(0.5, 0.14, rise);
      _pose.shLRx = -1.25;
      _pose.shRRx = -1.2;
      break;
    }
    case 'submission_atk': {
      const wiggle = Math.sin(t * 9) * 0.05;
      if (state.submissionType === 'rear_control') {
        _pose.hipsY = 0.44;
        _pose.torsoRx = 0.12 + wiggle;
        _pose.shLRx = -1.7;
        _pose.shRRx = -1.7;
        _pose.elLRx = -1.85;
        _pose.elRRx = -1.85;
      } else if (state.submissionType === 'triangle_style') {
        _pose.hipsY = 0.28;
        _pose.hipsRx = -1.38;
        _pose.hipLRx = -1.75;
        _pose.kneeLRx = 1.7;
        _pose.hipRRx = -1.65;
        _pose.kneeRRx = 1.45;
        _pose.shLRx = -1.5;
        _pose.shRRx = -1.5;
      } else if (state.submissionType === 'leg_lock_style') {
        _pose.hipsY = 0.3;
        _pose.hipsRx = -0.95;
        _pose.torsoRx = 0.35 + wiggle;
        _pose.shLRx = -1.5;
        _pose.shRRx = -1.5;
        _pose.elLRx = -1.4;
        _pose.elRRx = -1.4;
      } else {
        // Armbar-style / shoulder-lock-style stylized seated lock
        _pose.hipsY = 0.32;
        _pose.hipsRx = -1.1 + wiggle;
        _pose.torsoRx = 0.25;
        _pose.shLRx = -1.35;
        _pose.shRRx = -1.35;
        _pose.elLRx = -1.3;
        _pose.elRRx = -1.3;
        _pose.hipLRx = -1.45;
        _pose.hipRRx = -1.45;
        _pose.kneeLRx = 1.0;
        _pose.kneeRRx = 1.0;
      }
      break;
    }
    case 'submission_def': {
      // Non-graphic animated struggle & tap cue
      const struggle = Math.sin(t * 14) * 0.14;
      _pose.hipsY = 0.24;
      _pose.hipsRx = -1.46;
      _pose.torsoRz = struggle;
      _pose.headRy = struggle * 1.4;
      _pose.shLRx = -1.5 + Math.sin(t * 16) * 0.32;
      _pose.shRRx = -1.3 + Math.cos(t * 15) * 0.32;
      _pose.elLRx = -1.2;
      _pose.elRRx = -1.2;
      _pose.hipLRx = -0.6 + struggle;
      _pose.kneeLRx = 0.7;
      _pose.hipRRx = -0.5 - struggle;
      _pose.kneeRRx = 0.65;
      break;
    }
    case 'standup':
    case 'get_up': {
      // Smooth athletic stand-up: push up onto knee/hands then rise cleanly to fighting stance
      const rise = prog < 0.45 ? prog / 0.45 : 1;
      const stand = prog < 0.45 ? 0 : (prog - 0.45) / 0.55;
      _pose.hipsY = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.18, 0.48, rise),
        0.92,
        stand
      );
      _pose.hipsRx = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(-1.5, -0.45, rise),
        0,
        stand
      );
      _pose.torsoRx = THREE.MathUtils.lerp(0.55, 0.12, stand);
      _pose.shLRx = THREE.MathUtils.lerp(-0.4, -1.18, stand);
      _pose.shRRx = THREE.MathUtils.lerp(-0.4, -1.12, stand);
      _pose.kneeLRx = THREE.MathUtils.lerp(1.45, 0.42, stand);
      _pose.kneeRRx = THREE.MathUtils.lerp(1.15, 0.35, stand);
      break;
    }
    case 'knockdown':
    case 'ko': {
      // Smooth collapse onto the canvas; defeated KO stays flat on the mat
      const fallT = state.state === 'ko' ? Math.min(1, state.stateTime * 2.1) : Math.min(1, prog * 1.45);
      const ease = 1 - Math.pow(1 - fallT, 2.2);
      _pose.hipsY = THREE.MathUtils.lerp(0.88, 0.15, ease);
      _pose.hipsRx = THREE.MathUtils.lerp(0, -1.55, ease);
      _pose.headRx = THREE.MathUtils.lerp(0, -0.18, ease);
      _pose.shLRz = 0.85 * ease;
      _pose.shRRz = -0.85 * ease;
      _pose.shLRx = -0.18;
      _pose.shRRx = -0.18;
      _pose.elLRx = -0.35;
      _pose.elRRx = -0.35;
      _pose.hipLRz = 0.24 * ease;
      _pose.hipRRz = -0.24 * ease;
      _pose.kneeLRx = 0.22 * ease;
      _pose.kneeRRx = 0.18 * ease;
      break;
    }
    case 'defeat': {
      // Distinct weary kneeling / head-down defeat posture (separate from flat KO)
      const breath = Math.sin(t * 2.2) * 0.03;
      _pose.hipsY = 0.54 + breath;
      _pose.torsoRx = 0.52;
      _pose.headRx = 0.36;
      _pose.shLRx = -0.55;
      _pose.shLRz = 0.22;
      _pose.elLRx = -0.75;
      _pose.shRRx = -0.55;
      _pose.shRRz = -0.22;
      _pose.elRRx = -0.75;
      _pose.hipLRx = -1.18;
      _pose.kneeLRx = 1.68;
      _pose.hipRRx = -0.95;
      _pose.kneeRRx = 1.52;
      break;
    }
    case 'victory': {
      const variant = state.celebrationVariant ?? 'arms_raised';
      if (variant === 'fist_pump') {
        const pump = Math.sin(t * 7.2);
        _pose.hipsY = 0.94 + Math.max(0, pump) * 0.06;
        _pose.torsoRx = -0.08;
        _pose.torsoRy = pump * 0.14;
        _pose.shRRx = -2.65 + pump * 0.45;
        _pose.shRRz = -0.22;
        _pose.elRRx = -0.85 + pump * 0.3;
        _pose.shLRx = -1.45 - pump * 0.25;
        _pose.elLRx = -1.25;
        _pose.headRx = -0.18;
      } else if (variant === 'bow_salute') {
        const cycle = Math.max(0, Math.sin(t * 2.2));
        _pose.hipsY = 0.92;
        _pose.torsoRx = 0.45 * cycle - 0.05;
        _pose.headRx = 0.25 * cycle - 0.1;
        _pose.shLRx = -1.15;
        _pose.shLRz = -0.35;
        _pose.elLRx = -1.75;
        _pose.shRRx = -1.15;
        _pose.shRRz = 0.35;
        _pose.elRRx = -1.75;
      } else if (variant === 'champion_bounce') {
        const hop = Math.abs(Math.sin(t * 5.8));
        const sway = Math.sin(t * 2.9);
        _pose.hipsY = 0.92 + hop * 0.1;
        _pose.torsoRz = sway * 0.12;
        _pose.torsoRx = -0.1;
        _pose.shLRx = -2.55;
        _pose.shLRz = 0.55;
        _pose.elLRx = -0.95;
        _pose.shRRx = -2.55;
        _pose.shRRz = -0.55;
        _pose.elRRx = -0.95;
        _pose.kneeLRx = 0.32 + (1 - hop) * 0.18;
        _pose.kneeRRx = 0.32 + (1 - hop) * 0.18;
      } else {
        // arms_raised
        const pump = Math.sin(t * 5.2) * 0.12;
        _pose.hipsY = 0.95 + Math.max(0, pump) * 0.08;
        _pose.hipsRy = 0;
        _pose.torsoRx = -0.06;
        _pose.shLRx = -2.85 + pump;
        _pose.shLRz = 0.26;
        _pose.elLRx = -0.35;
        _pose.shRRx = -2.85 - pump;
        _pose.shRRz = -0.26;
        _pose.elRRx = -0.35;
        _pose.headRx = -0.15;
      }
      break;
    }
    case 'idle':
    default:
      break;
  }

  // Subtle landing recovery compression right after touching down from a jump
  if (state.landingTimer > 0 && (state.state === 'idle' || state.state === 'move')) {
    const land = Math.min(1, state.landingTimer / 0.16);
    _pose.hipsY -= 0.12 * land;
    _pose.torsoRx += 0.18 * land;
    _pose.kneeLRx += 0.42 * land;
    _pose.kneeRRx += 0.42 * land;
  }

  // Smooth exponential damping across all joints
  const lambda =
    state.state === 'strike' ||
    state.state === 'weapon_strike' ||
    state.state === 'hitstun' ||
    state.state === 'dodge'
      ? 28
      : state.state === 'move'
      ? 18
      : 15;
  const damp = (cur: number, target: number) => THREE.MathUtils.damp(cur, target, lambda, dt);

  rig.root.position.set(state.x, state.y, state.z);
  rig.root.rotation.y = state.yaw;

  // Keep contact shadow flush to floor even when jumping
  rig.contactShadow.position.y = Math.max(0.02, -state.y + 0.02);
  const shadowScale = THREE.MathUtils.clamp(1 - state.y * 0.25, 0.55, 1.05);
  rig.contactShadow.scale.setScalar(shadowScale);

  rig.hips.position.set(
    damp(rig.hips.position.x, _pose.hipsX),
    damp(rig.hips.position.y, _pose.hipsY),
    damp(rig.hips.position.z, _pose.hipsZ)
  );
  rig.hips.rotation.set(
    damp(rig.hips.rotation.x, _pose.hipsRx),
    damp(rig.hips.rotation.y, _pose.hipsRy),
    damp(rig.hips.rotation.z, _pose.hipsRz)
  );

  rig.torso.rotation.set(
    damp(rig.torso.rotation.x, _pose.torsoRx),
    damp(rig.torso.rotation.y, _pose.torsoRy),
    damp(rig.torso.rotation.z, _pose.torsoRz)
  );
  rig.chest.rotation.set(
    damp(rig.chest.rotation.x, _pose.chestRx),
    damp(rig.chest.rotation.y, _pose.chestRy),
    damp(rig.chest.rotation.z, _pose.chestRz)
  );
  rig.head.rotation.set(
    damp(rig.head.rotation.x, _pose.headRx),
    damp(rig.head.rotation.y, _pose.headRy),
    damp(rig.head.rotation.z, _pose.headRz)
  );

  rig.shoulderL.rotation.set(
    damp(rig.shoulderL.rotation.x, _pose.shLRx),
    damp(rig.shoulderL.rotation.y, _pose.shLRy),
    damp(rig.shoulderL.rotation.z, _pose.shLRz)
  );
  rig.elbowL.rotation.x = damp(rig.elbowL.rotation.x, _pose.elLRx);

  rig.shoulderR.rotation.set(
    damp(rig.shoulderR.rotation.x, _pose.shRRx),
    damp(rig.shoulderR.rotation.y, _pose.shRRy),
    damp(rig.shoulderR.rotation.z, _pose.shRRz)
  );
  rig.elbowR.rotation.x = damp(rig.elbowR.rotation.x, _pose.elRRx);

  rig.hipL.rotation.set(damp(rig.hipL.rotation.x, _pose.hipLRx), 0, damp(rig.hipL.rotation.z, _pose.hipLRz));
  rig.kneeL.rotation.x = damp(rig.kneeL.rotation.x, _pose.kneeLRx);

  rig.hipR.rotation.set(damp(rig.hipR.rotation.x, _pose.hipRRx), 0, damp(rig.hipR.rotation.z, _pose.hipRRz));
  rig.kneeR.rotation.x = damp(rig.kneeR.rotation.x, _pose.kneeRRx);

  rig.setHitFlash(state.hitFlash);
  rig.updateEffects(elapsedTime);
}

export function updateShowcaseRigAnimation(
  rig: FighterRig,
  previewAnim: PreviewAnimationId,
  style: FightingStyleId,
  hasWeapon: boolean,
  elapsedTime: number,
  dt: number
) {
  resetPose(_pose);
  const t = elapsedTime;
  const breath = Math.sin(t * 2.1);

  switch (previewAnim) {
    case 'boxing':
      applyStyleStance(_pose, 'boxing', t);
      _pose.shLRx += Math.sin(t * 2.8) * 0.14;
      _pose.shRRx += Math.cos(t * 2.8) * 0.1;
      break;
    case 'kickboxing':
      applyStyleStance(_pose, 'kickboxing', t);
      _pose.hipRRx += Math.max(0, Math.sin(t * 2.4)) * -0.45;
      _pose.kneeRRx += Math.max(0, Math.sin(t * 2.4)) * 0.35;
      break;
    case 'muay_thai':
      applyStyleStance(_pose, 'muay_thai', t);
      break;
    case 'grappling':
      applyStyleStance(_pose, 'wrestling', t);
      _pose.torsoRx += 0.08 + breath * 0.04;
      _pose.shLRx = -1.25;
      _pose.shRRx = -1.18;
      break;
    case 'weapon':
      applyStyleStance(_pose, style, t);
      if (hasWeapon) {
        _pose.shRRx = -1.28 + Math.sin(t * 1.9) * 0.06;
        _pose.shRRz = -0.35;
        _pose.elRRx = -0.52;
        _pose.shLRx = -1.05;
        _pose.elLRx = -0.95;
      }
      break;
    case 'victory': {
      const pump = Math.sin(t * 4.5) * 0.14;
      _pose.hipsY = 0.95 + Math.max(0, pump) * 0.05;
      _pose.hipsRy = Math.sin(t * 1.5) * 0.14;
      _pose.torsoRx = -0.08;
      _pose.shLRx = -2.85 + pump;
      _pose.shLRz = 0.28;
      _pose.elLRx = -0.35;
      _pose.shRRx = -2.85 - pump;
      _pose.shRRz = -0.28;
      _pose.elRRx = -0.35;
      _pose.headRx = -0.14;
      break;
    }
    case 'idle':
    default:
      applyStyleStance(_pose, style, t * 0.85);
      _pose.hipsY = 0.93 + breath * 0.012;
      _pose.chestRx = breath * 0.025;
      _pose.headRy += Math.sin(t * 0.7) * 0.16;
      break;
  }

  const damp = (cur: number, target: number) => THREE.MathUtils.damp(cur, target, 10, dt);

  rig.hips.position.set(
    damp(rig.hips.position.x, _pose.hipsX),
    damp(rig.hips.position.y, _pose.hipsY),
    damp(rig.hips.position.z, _pose.hipsZ)
  );
  rig.hips.rotation.set(
    damp(rig.hips.rotation.x, _pose.hipsRx),
    damp(rig.hips.rotation.y, _pose.hipsRy),
    damp(rig.hips.rotation.z, _pose.hipsRz)
  );
  rig.torso.rotation.set(
    damp(rig.torso.rotation.x, _pose.torsoRx),
    damp(rig.torso.rotation.y, _pose.torsoRy),
    damp(rig.torso.rotation.z, _pose.torsoRz)
  );
  rig.chest.rotation.set(
    damp(rig.chest.rotation.x, _pose.chestRx),
    damp(rig.chest.rotation.y, _pose.chestRy),
    damp(rig.chest.rotation.z, _pose.chestRz)
  );
  rig.head.rotation.set(
    damp(rig.head.rotation.x, _pose.headRx),
    damp(rig.head.rotation.y, _pose.headRy),
    damp(rig.head.rotation.z, _pose.headRz)
  );
  rig.shoulderL.rotation.set(
    damp(rig.shoulderL.rotation.x, _pose.shLRx),
    damp(rig.shoulderL.rotation.y, _pose.shLRy),
    damp(rig.shoulderL.rotation.z, _pose.shLRz)
  );
  rig.elbowL.rotation.x = damp(rig.elbowL.rotation.x, _pose.elLRx);
  rig.shoulderR.rotation.set(
    damp(rig.shoulderR.rotation.x, _pose.shRRx),
    damp(rig.shoulderR.rotation.y, _pose.shRRy),
    damp(rig.shoulderR.rotation.z, _pose.shRRz)
  );
  rig.elbowR.rotation.x = damp(rig.elbowR.rotation.x, _pose.elRRx);
  rig.hipL.rotation.set(damp(rig.hipL.rotation.x, _pose.hipLRx), 0, damp(rig.hipL.rotation.z, _pose.hipLRz));
  rig.kneeL.rotation.x = damp(rig.kneeL.rotation.x, _pose.kneeLRx);
  rig.hipR.rotation.set(damp(rig.hipR.rotation.x, _pose.hipRRx), 0, damp(rig.hipR.rotation.z, _pose.hipRRz));
  rig.kneeR.rotation.x = damp(rig.kneeR.rotation.x, _pose.kneeRRx);
  rig.updateEffects(elapsedTime);
}

export function updateRefereeAnimation(
  ref: RefereeRig,
  p1: FighterRuntimeState,
  p2: FighterRuntimeState,
  floorY: number,
  elapsedTime: number,
  signal: 'idle' | 'start' | 'watch_ground' | 'stop' | 'hit_react',
  dt: number
) {
  const midX = (p1.x + p2.x) * 0.5;
  const midZ = (p1.z + p2.z) * 0.5;
  // Bias referee to back hemisphere (-Z) so they never obstruct side-view camera!
  const angle = Math.atan2(p2.z - p1.z, p2.x - p1.x) - Math.PI * 0.5;
  const dist = signal === 'watch_ground' ? 2.1 : signal === 'hit_react' ? 3.05 : 3.25;
  let tx = midX + Math.cos(angle) * dist;
  let tz = midZ + Math.min(-0.8, Math.sin(angle) * dist);
  const r = Math.hypot(tx, tz);
  if (r > 4.6) {
    tx = (tx / r) * 4.6;
    tz = (tz / r) * 4.6;
  }

  ref.root.position.x = THREE.MathUtils.damp(ref.root.position.x, tx, 3.2, dt);
  ref.root.position.z = THREE.MathUtils.damp(ref.root.position.z, tz, 3.2, dt);
  ref.root.position.y = floorY;

  const targetYaw = Math.atan2(midX - ref.root.position.x, midZ - ref.root.position.z);
  ref.root.rotation.y = targetYaw;

  const lean = signal === 'watch_ground' ? 0.42 : signal === 'hit_react' ? -0.34 : 0.08;
  ref.torso.rotation.x = THREE.MathUtils.damp(ref.torso.rotation.x, lean, 9, dt);

  if (signal === 'hit_react') {
    const shake = Math.sin(elapsedTime * 18) * 0.25;
    ref.armL.rotation.z = THREE.MathUtils.damp(ref.armL.rotation.z, 1.55 + shake, 16, dt);
    ref.armR.rotation.z = THREE.MathUtils.damp(ref.armR.rotation.z, -1.55 - shake, 16, dt);
    ref.armL.rotation.x = THREE.MathUtils.damp(ref.armL.rotation.x, -1.9, 14, dt);
    ref.armR.rotation.x = THREE.MathUtils.lerp(ref.armR.rotation.x, -1.9, 0.25);
  } else if (signal === 'start') {
    ref.armR.rotation.x = THREE.MathUtils.damp(ref.armR.rotation.x, -1.6, 12, dt);
    ref.armL.rotation.x = THREE.MathUtils.damp(ref.armL.rotation.x, -0.4, 10, dt);
  } else if (signal === 'stop') {
    const wave = Math.sin(elapsedTime * 14) * 0.5;
    ref.armL.rotation.z = THREE.MathUtils.damp(ref.armL.rotation.z, 1.8 + wave, 14, dt);
    ref.armR.rotation.z = THREE.MathUtils.damp(ref.armR.rotation.z, -1.8 - wave, 14, dt);
    ref.armL.rotation.x = THREE.MathUtils.damp(ref.armL.rotation.x, -1.1, 10, dt);
    ref.armR.rotation.x = THREE.MathUtils.damp(ref.armR.rotation.x, -1.1, 10, dt);
  } else {
    ref.armL.rotation.x = THREE.MathUtils.damp(ref.armL.rotation.x, -0.3 + Math.sin(elapsedTime * 2) * 0.05, 6, dt);
    ref.armR.rotation.x = THREE.MathUtils.damp(ref.armR.rotation.x, -0.3 - Math.sin(elapsedTime * 2) * 0.05, 6, dt);
    ref.armL.rotation.z = THREE.MathUtils.damp(ref.armL.rotation.z, 0.14, 6, dt);
    ref.armR.rotation.z = THREE.MathUtils.damp(ref.armR.rotation.z, -0.14, 6, dt);
  }
}
