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
  elLRz: number;
  handLRx: number;
  shRRx: number;
  shRRy: number;
  shRRz: number;
  elRRx: number;
  elRRz: number;
  handRRx: number;
  hipLRx: number;
  hipLRz: number;
  kneeLRx: number;
  footLRx: number;
  footLRy: number;
  footLRz: number;
  hipRRx: number;
  hipRRz: number;
  kneeRRx: number;
  footRRx: number;
  footRRy: number;
  footRRz: number;
}

// Pre-allocated zero-GC scratch vectors for analytical foot-planting IK grounding
const _footWorldL = new THREE.Vector3();
const _footWorldR = new THREE.Vector3();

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
  elLRz: 0,
  handLRx: 0,
  shRRx: -0.9,
  shRRy: 0,
  shRRz: -0.25,
  elRRx: -1.4,
  elRRz: 0,
  handRRx: 0,
  hipLRx: -0.2,
  hipLRz: 0.08,
  kneeLRx: 0.35,
  footLRx: 0,
  footLRy: 0,
  footLRz: 0,
  hipRRx: 0.15,
  hipRRz: -0.08,
  kneeRRx: 0.3,
  footRRx: 0,
  footRRy: 0,
  footRRz: 0,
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
  p.elLRz = 0;
  p.handLRx = 0;
  p.shRRx = -0.8;
  p.shRRy = 0;
  p.shRRz = -0.22;
  p.elRRx = -1.35;
  p.elRRz = 0;
  p.handRRx = 0;
  p.hipLRx = -0.18;
  p.hipLRz = 0.06;
  p.kneeLRx = 0.32;
  p.footLRx = 0;
  p.footLRy = 0;
  p.footLRz = 0;
  p.hipRRx = 0.15;
  p.hipRRz = -0.06;
  p.kneeRRx = 0.28;
  p.footRRx = 0;
  p.footRRy = 0;
  p.footRRz = 0;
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

function computeStrikePhase(
  variant: string,
  prog: number
): { windup: number; hip: number; core: number; active: number } {
  const spec = STRIKE_TIMINGS[variant as StrikeVariant];
  const sEnd = spec ? spec.startupEnd : 0.28;
  const aEnd = spec ? spec.activeEnd : 0.58;
  const p = THREE.MathUtils.clamp(prog, 0, 1);

  if (p < sEnd) {
    // Wind-up / chamber phase: ease out into athletic coil while hips begin loading
    const t = p / Math.max(0.01, sEnd);
    const w = Math.sin(t * Math.PI * 0.5);
    const hipLead = t > 0.65 ? ((t - 0.65) / 0.35) * 0.28 : 0;
    return { windup: w, hip: hipLead, core: hipLead * 0.45, active: 0 };
  }
  if (p < aEnd) {
    // Active snap phase: kinetic chain fires hips -> torso/chest -> limb!
    const t = (p - sEnd) / Math.max(0.01, aEnd - sEnd);
    const hipSnap = 1 - Math.pow(1 - Math.min(1, t * 1.38), 2.2);
    const coreSnap = 1 - Math.pow(1 - Math.min(1, Math.max(0, t - 0.08) * 1.28), 2.3);
    const limbSnap = 1 - Math.pow(1 - Math.min(1, Math.max(0, t - 0.14) * 1.22), 2.6);
    return {
      windup: Math.max(0, 1 - t * 1.25),
      hip: 0.28 + hipSnap * 0.72,
      core: 0.12 + coreSnap * 0.88,
      active: 0.18 + limbSnap * 0.82,
    };
  }
  // Recovery phase: limb retracts quickly into guard while hips/core settle naturally
  const t = (p - aEnd) / Math.max(0.01, 1 - aEnd);
  const limbRec = Math.pow(1 - t, 1.85);
  const coreRec = Math.pow(1 - t, 1.48);
  const hipRec = Math.pow(1 - t, 1.28);
  return { windup: 0, hip: hipRec, core: coreRec, active: limbRec };
}

function applyStrikePose(p: PoseTargets, strike: string, prog: number) {
  const { windup, hip, core, active } = computeStrikePhase(strike, prog);
  const snap = active;

  switch (strike) {
    case 'jab':
      // Crisp lead-hand snap: front step, chin tuck, hip pop before arm, rear glove glued to cheek
      p.hipsY += -0.028 * hip;
      p.hipsZ += 0.07 * hip;
      p.hipsRy += -0.1 * windup + 0.22 * hip;
      p.torsoRy += 0.12 * windup - 0.38 * core;
      p.chestRy += -0.3 * core;
      p.torsoRx += 0.14 * core;
      p.headRx += 0.11 * core;
      p.headRy += 0.38 * core;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.68, snap);
      p.shLRz = THREE.MathUtils.lerp(p.shLRz, 0.02, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -0.04, snap);
      p.handLRx = -0.14 * snap;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.52, Math.max(windup, snap));
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.12, Math.max(windup, snap));
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -2.12, Math.max(windup, snap));
      p.hipLRx -= 0.2 * hip;
      p.kneeLRx += 0.12 * hip;
      p.footLRy += 0.14 * hip;
      p.footRRx += 0.3 * hip;
      break;
    case 'cross':
      // Rear-hand power straight: rear heel pivot, violent hip rotation leading chest & fist, weight transfer onto lead knee
      p.hipsY += -0.048 * windup - 0.032 * hip;
      p.hipsZ += -0.04 * windup + 0.16 * hip;
      p.hipsX += -0.04 * hip;
      p.hipsRy += -0.34 * windup + 0.58 * hip;
      p.torsoRy += -0.26 * windup + 0.56 * core;
      p.chestRy += 0.38 * core;
      p.torsoRx += 0.26 * core;
      p.headRx += 0.14 * core;
      p.headRy += -0.48 * core;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, windup > snap ? -1.26 : -1.72, Math.max(windup * 0.5, snap));
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.02, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, windup > snap ? -1.96 : -0.03, Math.max(windup * 0.5, snap));
      p.handRRx = -0.15 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.48, Math.max(windup * 0.6, snap));
      p.shLRz = THREE.MathUtils.lerp(p.shLRz, 0.12, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.14, Math.max(windup * 0.6, snap));
      p.hipLRx -= 0.22 * hip;
      p.kneeLRx += 0.16 * hip;
      p.hipRRx += 0.24 * hip;
      p.footRRx += 0.56 * hip;
      p.footRRy += 0.52 * hip;
      break;
    case 'left_hook':
      // Chamber lead shoulder open then whip wide horizontal arc with full hip-first torque & lead-foot pivot
      p.hipsY += -0.045 * windup - 0.02 * hip;
      p.hipsZ += 0.08 * hip;
      p.hipsRy += 0.36 * windup - 0.68 * hip;
      p.torsoRy += 0.38 * windup - 0.78 * core;
      p.chestRy += -0.26 * core;
      p.torsoRz += -0.12 * windup + 0.14 * core;
      p.headRy += 0.56 * core;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.52, Math.max(windup * 0.6, snap));
      p.shLRy = THREE.MathUtils.lerp(p.shLRy, -1.02 * windup + 0.32 * snap, Math.max(windup, snap));
      p.shLRz = THREE.MathUtils.lerp(p.shLRz, 0.8 * windup + 0.38 * snap, Math.max(windup, snap));
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -1.42, Math.max(windup, snap));
      p.elLRz = 0.28 * snap;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.5, Math.max(windup, snap));
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -2.12, Math.max(windup, snap));
      p.footLRx += 0.42 * hip;
      p.footLRy += -0.62 * hip;
      break;
    case 'right_hook':
      // Chamber rear side then drive sweeping right hook pivoting ball of rear foot
      p.hipsY += -0.045 * windup - 0.02 * hip;
      p.hipsZ += 0.09 * hip;
      p.hipsRy += -0.38 * windup + 0.72 * hip;
      p.torsoRy += -0.4 * windup + 0.82 * core;
      p.chestRy += 0.28 * core;
      p.torsoRz += 0.12 * windup - 0.14 * core;
      p.headRy += -0.56 * core;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.54, Math.max(windup * 0.6, snap));
      p.shRRy = THREE.MathUtils.lerp(p.shRRy, 1.02 * windup - 0.32 * snap, Math.max(windup, snap));
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.8 * windup - 0.38 * snap, Math.max(windup, snap));
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -1.42, Math.max(windup, snap));
      p.elRRz = -0.28 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.5, Math.max(windup, snap));
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.12, Math.max(windup, snap));
      p.footRRx += 0.58 * hip;
      p.footRRy += 0.66 * hip;
      break;
    case 'uppercut':
      // Deep loaded squat on windup, explode upward driving fist sharply under chin with hip extension
      p.hipsY += -0.2 * windup + 0.13 * hip;
      p.hipsZ += 0.09 * hip;
      p.kneeLRx += 0.48 * windup;
      p.kneeRRx += 0.48 * windup;
      p.hipsRy += -0.26 * windup + 0.38 * hip;
      p.torsoRx += 0.34 * windup - 0.38 * core;
      p.torsoRy += -0.32 * windup + 0.5 * core;
      p.chestRx += -0.2 * core;
      p.headRx += 0.18 * core;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, windup > snap ? -0.26 : -2.36, Math.max(windup, snap));
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.1, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -1.46, Math.max(windup, snap));
      p.handRRx = 0.22 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.52, Math.max(windup, snap));
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.1, Math.max(windup, snap));
      p.footRRx += 0.48 * hip;
      p.footRRy += 0.38 * hip;
      break;
    case 'body_shot':
      // Level change low and dig lead hook squarely into opponent's ribs/liver
      p.hipsY += -0.22 * windup - 0.17 * hip;
      p.hipsZ += 0.09 * hip;
      p.kneeLRx += 0.44 * Math.max(windup, hip);
      p.kneeRRx += 0.42 * Math.max(windup, hip);
      p.torsoRx += 0.3 * windup + 0.28 * core;
      p.torsoRy += 0.38 * windup - 0.66 * core;
      p.chestRy += -0.22 * core;
      p.torsoRz += 0.18 * core;
      p.headRy += 0.42 * core;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.14, Math.max(windup * 0.6, snap));
      p.shLRy = THREE.MathUtils.lerp(p.shLRy, -0.84 * windup + 0.28 * snap, Math.max(windup, snap));
      p.shLRz = THREE.MathUtils.lerp(p.shLRz, 0.58 * windup + 0.34 * snap, Math.max(windup, snap));
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -1.4, Math.max(windup, snap));
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.54, Math.max(windup, snap));
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -2.12, Math.max(windup, snap));
      p.footLRx += 0.36 * hip;
      p.footLRy += -0.48 * hip;
      break;
    case 'back_fist':
      p.hipsRy += 0.26 * windup - 0.48 * hip;
      p.torsoRy += 0.42 * windup - 0.64 * core;
      p.headRy += 0.28 * core;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.58, Math.max(windup * 0.6, snap));
      p.shLRy = THREE.MathUtils.lerp(p.shLRy, 0.9 * windup - 0.72 * snap, Math.max(windup, snap));
      p.shLRz = THREE.MathUtils.lerp(p.shLRz, -0.34 * windup + 0.78 * snap, Math.max(windup, snap));
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, windup > snap ? -2.0 : -0.08, Math.max(windup, snap));
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.48, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -2.1, snap);
      break;
    case 'spinning_back_fist':
      p.hipsRy = (1 - Math.pow(1 - Math.min(1, prog), 1.45)) * Math.PI * 2;
      p.torsoRy = 0.6 * core;
      p.torsoRx += 0.18 * core;
      p.hipsZ += 0.18 * hip;
      p.kneeLRx += 0.14 * hip;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.62, Math.max(windup * 0.4, snap));
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.9 * snap, Math.max(windup * 0.4, snap));
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, windup > snap ? -1.8 : -0.05, Math.max(windup, snap));
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.35, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -1.94, snap);
      p.footLRx += 0.36 * hip;
      p.footLRy += -0.85 * hip;
      break;
    case 'power_straight':
      p.hipsY += -0.11 * windup - 0.055 * hip;
      p.hipsZ += -0.1 * windup + 0.24 * hip;
      p.hipsRy += -0.48 * windup + 0.72 * hip;
      p.torsoRy += -0.42 * windup + 0.7 * core;
      p.chestRy += 0.44 * core;
      p.torsoRx += 0.34 * core;
      p.headRy += -0.54 * core;
      p.headRx += 0.18 * core;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, windup > snap ? -1.14 : -1.72, Math.max(windup, snap));
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.02, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, windup > snap ? -2.12 : -0.02, Math.max(windup, snap));
      p.handRRx = -0.18 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.48, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.14, snap);
      p.hipLRx -= 0.3 * hip;
      p.kneeLRx += 0.2 * hip;
      p.hipRRx += 0.26 * hip;
      p.footRRx += 0.64 * hip;
      p.footRRy += 0.68 * hip;
      break;
    case 'palm_strike':
      p.hipsZ += 0.09 * hip;
      p.hipsRy += -0.24 * windup + 0.42 * hip;
      p.torsoRy += -0.2 * windup + 0.48 * core;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.62, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -0.12, snap);
      p.handRRx = -0.64 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -0.72, snap);
      p.footRRx += 0.4 * hip;
      p.footRRy += 0.38 * hip;
      break;
    case 'karate_chop':
      p.hipsRy += -0.26 * windup + 0.48 * hip;
      p.torsoRy += -0.28 * windup + 0.58 * core;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, windup > snap ? -2.42 : -1.22, Math.max(windup, snap));
      p.shRRy = THREE.MathUtils.lerp(p.shRRy, 0.78 * snap, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -0.18, snap);
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.32, snap);
      break;
    case 'elbow':
      p.hipsZ += 0.12 * hip;
      p.hipsRy += -0.3 * windup + 0.78 * hip;
      p.torsoRy += -0.32 * windup + 0.82 * core;
      p.chestRy += 0.24 * core;
      p.torsoRx += 0.18 * core;
      p.headRy += -0.48 * core;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.72, Math.max(windup * 0.45, snap));
      p.shRRy = THREE.MathUtils.lerp(p.shRRy, 0.72 * snap, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -2.38, Math.max(windup, snap));
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.52, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.12, snap);
      p.footRRx += 0.48 * hip;
      p.footRRy += 0.52 * hip;
      break;
    case 'knee':
    case 'clinch_knee':
      p.hipsY += 0.09 * hip;
      p.torsoRx += -0.26 * core;
      p.hipsRy += 0.22 * hip;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.68, snap);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -1.68, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -0.78, snap);
      p.elRRx = THREE.MathUtils.lerp(p.elRRx, -0.78, snap);
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -2.02 * snap, Math.max(windup * 0.55, snap));
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 2.18, Math.max(windup, snap));
      p.footRRx = 0.72 * Math.max(windup, snap);
      p.footLRx = 0.24 * hip;
      break;
    case 'front_kick':
    case 'teep_kick': {
      // Push Kick / Teep: unmistakable HIGH KNEE CHAMBER FIRST, then explosive hip thrust driving heel forward!
      const isChamber = prog < 0.34;
      const chamberT = THREE.MathUtils.clamp(prog / 0.32, 0, 1);
      const extendT = THREE.MathUtils.clamp((prog - 0.3) / 0.24, 0, 1);
      const retractT = THREE.MathUtils.clamp((prog - 0.62) / 0.38, 0, 1);
      const chamberEase = Math.sin(chamberT * Math.PI * 0.5);
      const thrust = isChamber ? 0 : Math.sin(extendT * Math.PI * 0.5) * (1 - Math.pow(retractT, 1.4));
      const lift = chamberEase * (1 - Math.pow(retractT, 1.6));
      p.hipsY += 0.04 * lift;
      p.hipsZ += 0.14 * thrust;
      p.hipsRx += -0.14 * thrust;
      p.torsoRx += -0.1 * lift - 0.44 * thrust;
      p.chestRx += -0.12 * thrust;
      p.headRx += 0.22 * thrust;
      // Planted standing leg stays balanced with subtle external foot turnout
      p.hipLRx = THREE.MathUtils.lerp(p.hipLRx, -0.06, lift);
      p.kneeLRx = THREE.MathUtils.lerp(p.kneeLRx, 0.16, lift);
      p.footLRx = -0.12 * lift;
      p.footLRy = -0.26 * lift;
      // Kicking leg: fold knee straight up first, then push heel through target!
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.62 * lift - 0.22 * thrust, lift);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 2.08 * (1 - thrust * 0.96) + 0.04, lift);
      p.footRRx = thrust > 0.25 ? -0.58 * thrust : 0.42 * lift;
      // Classic Muay Thai balance whip arms
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.38, lift);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -1.9, lift);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, 0.28, thrust);
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.48, thrust);
      break;
    }
    case 'low_kick':
    case 'sanda_sweep': {
      // Crisp diagonal chop into opponent's thigh with supporting-foot step/pivot
      const k = Math.min(1, windup * 0.65 + hip);
      p.hipsY += -0.06 * hip;
      p.hipsRy += -0.26 * windup + 0.96 * hip;
      p.hipsRz += -0.28 * hip;
      p.torsoRx += 0.12 * core;
      p.torsoRy += -0.42 * core;
      p.headRy += -0.36 * core;
      p.hipLRx = THREE.MathUtils.lerp(p.hipLRx, -0.16, k);
      p.kneeLRx = THREE.MathUtils.lerp(p.kneeLRx, 0.3, k);
      p.footLRx = -0.14 * k;
      p.footLRy = -0.92 * hip;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.04 * snap, k);
      p.hipRRz = THREE.MathUtils.lerp(p.hipRRz, -0.84 * snap, k);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.48 : 0.1, k);
      p.footRRx = 0.68 * snap;
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -0.05, snap);
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.68, snap);
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.5, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.05, snap);
      break;
    }
    case 'roundhouse_kick': {
      // Distinct BODY KICK: mid-level horizontal hip turnover, ~75° standing-foot pivot, sharp knee whip & counterbalance arm!
      const k = Math.min(1, windup * 0.6 + hip);
      const extend = THREE.MathUtils.clamp((prog - 0.24) / 0.24, 0, 1);
      const extCurve = Math.sin(extend * Math.PI * 0.5) * snap;
      p.hipsY += 0.025 * hip;
      p.hipsRy += -0.34 * windup + 1.3 * hip;
      p.hipsRz += -0.52 * hip;
      p.torsoRz += -0.26 * core;
      p.torsoRy += -0.46 * core;
      p.chestRy += -0.2 * core;
      p.headRy += -0.62 * core;
      // Supporting foot pivots smoothly ~70 degrees open on ball of foot
      p.hipLRx = THREE.MathUtils.lerp(p.hipLRx, -0.1, k);
      p.kneeLRx = THREE.MathUtils.lerp(p.kneeLRx, 0.2, k);
      p.footLRx = -0.12 * k;
      p.footLRy = -1.18 * hip;
      // Chamber tight across hip, then whip shin horizontally at ribcage height
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.52 * k, k);
      p.hipRRz = THREE.MathUtils.lerp(p.hipRRz, -0.82 * Math.max(0.25, extCurve), k);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > extCurve ? 1.82 : 0.06, k);
      p.footRRx = 0.76 * k;
      // Right arm swings down/back to whip hips over, left hand guards chin
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, 0.14, snap);
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.78, snap);
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.52, snap);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.06, snap);
      break;
    }
    case 'high_kick': {
      // Authentic MMA HEAD KICK: full ~90° hip/waist/shoulder/supporting-foot rotation, chamber high, whip leg cleanly to head level!
      const k = Math.min(1, windup * 0.58 + hip);
      const chamberT = THREE.MathUtils.clamp(prog / 0.3, 0, 1);
      const whipT = THREE.MathUtils.clamp((prog - 0.24) / 0.26, 0, 1);
      const recT = THREE.MathUtils.clamp((prog - 0.6) / 0.4, 0, 1);
      const whip = Math.sin(whipT * Math.PI * 0.5) * (1 - Math.pow(recT, 1.5));
      const chamber = Math.sin(chamberT * Math.PI * 0.5) * (1 - Math.pow(recT, 1.35));
      // Raise slightly on ball of standing foot with natural lean counterbalance
      p.hipsY += 0.055 * hip;
      p.hipsRy += -0.3 * windup + 1.54 * hip; // ~88–90° full hip rotation!
      p.hipsRz += -0.74 * hip; // tilts pelvis to let kicking leg rise to head height cleanly
      p.torsoRz += -0.38 * core;
      p.torsoRy += -0.44 * core;
      p.chestRy += -0.22 * core;
      p.headRy += -0.82 * core; // eyes stay locked squarely on opponent's head!
      p.headRz += 0.28 * core;
      // Supporting foot rotates ~88° open so knee/ankle track safely
      p.hipLRx = THREE.MathUtils.lerp(p.hipLRx, -0.06, k);
      p.kneeLRx = THREE.MathUtils.lerp(p.kneeLRx, 0.14, k);
      p.footLRx = -0.14 * k;
      p.footLRy = -1.48 * hip;
      // Chamber knee high FIRST, then whip foot up to full HEAD LEVEL with pointed instep
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.78 * chamber - 0.62 * whip, k); // peaks ~ -2.40 rad!
      p.hipRRz = THREE.MathUtils.lerp(p.hipRRz, -0.58 * whip, k);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, prog < 0.34 ? 1.88 : 0.04, k);
      p.footRRx = 0.84 * k;
      // Kicking-side arm whips down as dynamic counterbalance; guard hand protects temple/jaw
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, 0.22, whip);
      p.shRRz = THREE.MathUtils.lerp(p.shRRz, -0.88, whip);
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.56, k);
      p.shLRz = THREE.MathUtils.lerp(p.shLRz, 0.16, k);
      p.elLRx = THREE.MathUtils.lerp(p.elLRx, -2.08, k);
      break;
    }
    case 'side_kick': {
      const k = Math.min(1, windup * 0.7 + hip);
      p.hipsRy = THREE.MathUtils.lerp(p.hipsRy, -1.57, k); // true 90° blade profile
      p.hipsRz = THREE.MathUtils.lerp(p.hipsRz, -0.6, hip);
      p.torsoRz = THREE.MathUtils.lerp(p.torsoRz, -0.32, core);
      p.headRy = THREE.MathUtils.lerp(p.headRy, 1.32, k);
      p.footLRy = -1.35 * hip;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.72 * k, k);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.98 : 0.05, k);
      p.footRRx = -0.46 * snap;
      p.footRRz = 0.32 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -1.38, snap);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -0.96, snap);
      break;
    }
    case 'back_kick': {
      const k = Math.min(1, windup * 0.74 + hip);
      p.hipsRy = THREE.MathUtils.lerp(p.hipsRy, 2.75 * Math.min(1, prog * 1.55), k);
      p.torsoRx += 0.46 * core;
      p.headRy = THREE.MathUtils.lerp(p.headRy, -1.34, core);
      p.footLRy = -1.2 * hip;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, windup > snap ? -1.0 : -1.62, k);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.98 : 0.04, k);
      p.footRRx = -0.5 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -0.92, snap);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -0.92, snap);
      break;
    }
    case 'spinning_kick': {
      // Hips lead the 360° spin while torso/chest whip cleanly behind and head spots target early
      const spinEase = 1 - Math.pow(1 - Math.min(1, prog), 1.4);
      p.hipsRy = spinEase * Math.PI * 2;
      p.torsoRy = -0.34 * Math.sin(Math.min(1, prog) * Math.PI);
      p.headRy = 0.45 * Math.sin(Math.min(1, prog) * Math.PI);
      p.hipsRz = -0.52 * hip;
      p.torsoRz = -0.28 * core;
      p.footLRy = -1.25 * hip;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.78, snap);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.65 : 0.06, Math.max(windup * 0.5, snap));
      p.footRRx = 0.72 * snap;
      p.shRRz = -0.72 * snap;
      break;
    }
    case 'spinning_back_kick': {
      p.hipsRy = Math.min(1, prog * 1.45) * Math.PI * 2;
      p.torsoRy = -0.28 * Math.sin(Math.min(1, prog) * Math.PI);
      p.torsoRx += 0.48 * core;
      p.headRy = THREE.MathUtils.lerp(p.headRy, -1.0, core);
      p.footLRy = -1.1 * hip;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, windup > snap ? -0.94 : -1.76, Math.max(windup, snap));
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 2.02 : 0.04, Math.max(windup, snap));
      p.footRRx = -0.48 * snap;
      p.shLRx = THREE.MathUtils.lerp(p.shLRx, -0.95, snap);
      p.shRRx = THREE.MathUtils.lerp(p.shRRx, -0.95, snap);
      break;
    }
    case 'turning_kick_180': {
      p.hipsRy = Math.sin(Math.min(1, prog) * Math.PI) * Math.PI;
      p.hipsRz = -0.58 * hip;
      p.torsoRz = -0.28 * core;
      p.footLRy = -1.3 * hip;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.86, Math.max(windup * 0.5, snap));
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, windup > snap ? 1.72 : 0.05, Math.max(windup * 0.5, snap));
      p.footRRx = 0.74 * snap;
      p.shRRz = -0.72 * snap;
      break;
    }
    case 'spinning_kick_360': {
      const ease = 1 - Math.pow(1 - Math.min(1, prog), 1.42);
      p.hipsRy = ease * Math.PI * 2;
      p.torsoRy = -0.32 * Math.sin(Math.min(1, prog) * Math.PI);
      p.hipsY += Math.sin(Math.min(1, prog) * Math.PI) * 0.28;
      p.hipsRz = -0.62 * hip;
      p.torsoRz = -0.3 * core;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -2.14, snap);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 0.05, snap);
      p.footRRx = 0.76 * snap;
      p.hipLRx = -0.58 * snap;
      p.kneeLRx = 0.9 * snap;
      break;
    }
    case 'jump_kick': {
      const arc = Math.sin(Math.min(1, prog) * Math.PI);
      p.hipsY += arc * 0.72;
      p.torsoRx += -0.28 * core;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.86, snap);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 0.05, snap);
      p.footRRx = -0.4 * snap;
      p.hipLRx = THREE.MathUtils.lerp(p.hipLRx, -1.1, arc);
      p.kneeLRx = THREE.MathUtils.lerp(p.kneeLRx, 1.5, arc);
      p.footLRx = 0.46 * arc;
      break;
    }
    case 'flying_kick': {
      const arc = Math.sin(Math.min(1, prog) * Math.PI);
      p.hipsY += arc * 0.88;
      p.hipsRx += -0.46 * arc;
      p.torsoRx += 0.22 * core;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -1.84, Math.max(arc * 0.6, snap));
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 0.05, snap);
      p.footRRx = -0.38 * snap;
      p.hipLRx = THREE.MathUtils.lerp(p.hipLRx, -1.26, arc);
      p.kneeLRx = THREE.MathUtils.lerp(p.kneeLRx, 1.84, arc);
      p.footLRx = 0.56 * arc;
      p.shLRx = -0.7;
      p.shRRx = -2.25;
      break;
    }
    case 'aerial_turning_kick': {
      const arc = Math.sin(Math.min(1, prog) * Math.PI);
      p.hipsY += arc * 0.94;
      p.hipsRy = prog * Math.PI * 2;
      p.torsoRy = -0.3 * arc;
      p.hipsRz = -0.6 * hip;
      p.torsoRz = -0.26 * core;
      p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -2.06, snap);
      p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 0.05, snap);
      p.footRRx = 0.74 * snap;
      p.hipLRx = -1.0 * arc;
      p.kneeLRx = 1.66 * arc;
      break;
    }
    case 'axe_kick': {
      p.torsoRx += -0.38 * Math.max(windup, snap * 0.6);
      if (prog < 0.45) {
        const up = prog / 0.45;
        p.hipRRx = THREE.MathUtils.lerp(p.hipRRx, -2.62, up);
        p.kneeRRx = THREE.MathUtils.lerp(p.kneeRRx, 0.08, up);
        p.footRRx = 0.64 * up;
      } else {
        const chop = (prog - 0.45) / 0.55;
        p.hipRRx = THREE.MathUtils.lerp(-2.62, -0.32, Math.min(1, chop * 1.4));
        p.kneeRRx = 0.05;
        p.footRRx = -0.4 * Math.min(1, chop * 1.4);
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
    // Natural lateral stance weight transfer between lead & rear feet
    _pose.hipsX += sway * 0.026;
    _pose.hipsRz += -sway * 0.022;
    _pose.torsoRz += sway * 0.055;
    _pose.torsoRx += bob * 0.035;
    _pose.chestRy += sway * 0.065;
    _pose.headRz += -sway * 0.068;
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
    const heelCycle = Math.cos(state.walkPhase);
    const liftL = Math.max(0, -cycle);
    const liftR = Math.max(0, cycle);
    const stride = isRun ? 0.78 : 0.52;
    const kneeAmp = isRun ? 0.78 : 0.48;
    const dirSign = fwd >= -0.1 ? 1 : -1;

    _pose.hipsY -= Math.abs(cycle) * (isRun ? 0.058 : 0.034) * blend;
    _pose.hipsRy += cycle * (isRun ? 0.11 : 0.055) * blend;
    _pose.torsoRy -= cycle * (isRun ? 0.14 : 0.065) * blend;
    _pose.torsoRx += (isRun ? 0.2 : 0.09 * Math.sign(fwd || 1)) * blend;
    _pose.torsoRz += -strafe * 0.14 * blend;
    _pose.hipsX += strafe * 0.032 * blend;

    // Forward/backward stride component with natural heel-to-toe ankle roll
    const fwdWeight = Math.min(1, Math.abs(fwd) + 0.25);
    _pose.hipLRx += cycle * stride * fwdWeight * dirSign * blend;
    _pose.hipRRx -= cycle * stride * fwdWeight * dirSign * blend;
    _pose.kneeLRx += liftL * kneeAmp * blend;
    _pose.kneeRRx += liftR * kneeAmp * blend;
    _pose.footLRx += (-heelCycle * 0.22 + liftL * 0.28) * blend;
    _pose.footRRx += (heelCycle * 0.22 + liftR * 0.28) * blend;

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
      // Distinct impact-matched reactions: head kick/hooks whip neck sideways, push kick blasts torso backward, body folds inward, low kick buckles knee!
      const heavy = state.stateDuration >= 0.3 ? 1.28 : 0.9;
      const snap = Math.sin(prog * Math.PI);
      const hr = state.hitReaction;
      if (hr === 'push') {
        // Push kick / Teep: hips pushed back, shoulders violently arched away, arms flair to regain balance
        _pose.hipsY -= 0.09 * snap;
        _pose.hipsZ = -0.28 * heavy * snap;
        _pose.torsoRx = -0.52 * heavy * snap;
        _pose.headRx = 0.24 * snap;
        _pose.hipLRx -= 0.14 * snap;
        _pose.hipRRx += 0.22 * snap;
        _pose.kneeLRx += 0.28 * snap;
        _pose.kneeRRx += 0.22 * snap;
        _pose.shLRx = -0.32;
        _pose.shLRz = 0.56 * snap;
        _pose.shRRx = -0.32;
        _pose.shRRz = -0.56 * snap;
      } else if (hr === 'body') {
        // Body kick / liver shot: crisp crunch forward guarding ribs
        _pose.hipsY -= 0.14 * heavy * snap;
        _pose.hipsZ = -0.14 * snap;
        _pose.torsoRx = 0.58 * heavy * snap;
        _pose.torsoRz = 0.22 * snap;
        _pose.headRx = -0.22 * snap;
        _pose.kneeLRx += 0.36 * snap;
        _pose.kneeRRx += 0.36 * snap;
        _pose.shLRx = -1.18;
        _pose.elLRx = -1.75;
        _pose.shRRx = -1.18;
        _pose.elRRx = -1.75;
      } else if (hr === 'leg') {
        // Low kick impact: lead knee buckles sharply inward while arms check balance
        _pose.hipsY -= 0.16 * snap;
        _pose.hipsRz = -0.24 * snap;
        _pose.torsoRz = 0.26 * snap;
        _pose.hipLRx = -0.45 * snap;
        _pose.hipLRz = -0.22 * snap;
        _pose.kneeLRx += 0.68 * snap;
        _pose.kneeRRx += 0.24 * snap;
        _pose.shLRz = 0.42 * snap;
        _pose.shRRz = -0.42 * snap;
      } else {
        // Directional head impact (head_left / head_right / head_back)
        const dirSign =
          hr === 'head_left'
            ? -1
            : hr === 'head_right'
            ? 1
            : Math.sin(state.animSeed * 19.3 + state.stateDuration * 37.7) >= 0
            ? 1
            : -1;
        const sideMult = hr === 'head_back' ? 0.32 : 1.0;
        _pose.hipsY -= 0.08 * heavy * snap;
        _pose.hipsZ = -0.16 * heavy * snap;
        _pose.torsoRx = -0.46 * heavy * snap;
        _pose.torsoRy = 0.34 * dirSign * sideMult * heavy * snap;
        _pose.torsoRz = -0.18 * dirSign * sideMult * snap;
        _pose.chestRy = 0.26 * dirSign * sideMult * snap;
        _pose.headRx = -0.52 * heavy * snap;
        _pose.headRy = 0.56 * dirSign * sideMult * heavy * snap;
        _pose.headRz = -0.28 * dirSign * sideMult * snap;
        _pose.kneeLRx += 0.26 * heavy * snap;
        _pose.kneeRRx += 0.2 * heavy * snap;
        _pose.shLRx = -0.42 - 0.16 * (1 - snap);
        _pose.shLRz = 0.42 * snap;
        _pose.shRRx = -0.38 - 0.16 * (1 - snap);
        _pose.shRRz = -0.42 * snap;
      }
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

  // Grounding: keep feet flat on the floor during stance, walk, block, dodge, and crouch
  if (
    state.state === 'idle' ||
    state.state === 'move' ||
    state.state === 'block' ||
    state.state === 'dodge' ||
    state.state === 'crouch'
  ) {
    const flatL = THREE.MathUtils.clamp(-(_pose.hipsRx + _pose.hipLRx + _pose.kneeLRx), -0.55, 0.55);
    const flatR = THREE.MathUtils.clamp(-(_pose.hipsRx + _pose.hipRRx + _pose.kneeRRx), -0.55, 0.55);
    _pose.footLRx = THREE.MathUtils.lerp(flatL, _pose.footLRx, 0.25);
    _pose.footRRx = THREE.MathUtils.lerp(flatR, _pose.footRRx, 0.25);
    _pose.footLRz = THREE.MathUtils.clamp(-(_pose.hipsRz + _pose.hipLRz) * 0.65, -0.32, 0.32);
    _pose.footRRz = THREE.MathUtils.clamp(-(_pose.hipsRz + _pose.hipRRz) * 0.65, -0.32, 0.32);
  }

  // Subtle landing recovery compression right after touching down from a jump
  if (state.landingTimer > 0 && (state.state === 'idle' || state.state === 'move')) {
    const land = Math.min(1, state.landingTimer / 0.16);
    _pose.hipsY -= 0.12 * land;
    _pose.torsoRx += 0.18 * land;
    _pose.kneeLRx += 0.42 * land;
    _pose.kneeRRx += 0.42 * land;
    _pose.footLRx -= 0.26 * land;
    _pose.footRRx -= 0.26 * land;
  }

  // Layered exponential damping: crisp snap on strikes/hands, athletic core torque, fluid head/feet follow-through
  const isActionFast =
    state.state === 'strike' ||
    state.state === 'weapon_strike' ||
    state.state === 'hitstun' ||
    state.state === 'dodge';
  const limbLambda = isActionFast ? 32 : state.state === 'move' ? 20 : 15;
  const coreLambda = isActionFast ? 24 : state.state === 'move' ? 17 : 13;
  const headLambda = isActionFast ? 19 : 12;
  const footLambda = isActionFast ? 28 : 18;

  const dampLimb = (cur: number, target: number) => THREE.MathUtils.damp(cur, target, limbLambda, dt);
  const dampCore = (cur: number, target: number) => THREE.MathUtils.damp(cur, target, coreLambda, dt);
  const dampHead = (cur: number, target: number) => THREE.MathUtils.damp(cur, target, headLambda, dt);
  const dampFoot = (cur: number, target: number) => THREE.MathUtils.damp(cur, target, footLambda, dt);

  rig.root.position.set(state.x, state.y, state.z);
  rig.root.rotation.y = state.yaw;

  // Keep contact shadow flush to floor even when jumping
  rig.contactShadow.position.y = Math.max(0.02, -state.y + 0.02);
  const shadowScale = THREE.MathUtils.clamp(1 - state.y * 0.25, 0.55, 1.05);
  rig.contactShadow.scale.setScalar(shadowScale);

  rig.hips.position.set(
    dampCore(rig.hips.position.x, _pose.hipsX),
    dampCore(rig.hips.position.y, _pose.hipsY),
    dampCore(rig.hips.position.z, _pose.hipsZ)
  );
  rig.hips.rotation.set(
    dampCore(rig.hips.rotation.x, _pose.hipsRx),
    dampCore(rig.hips.rotation.y, _pose.hipsRy),
    dampCore(rig.hips.rotation.z, _pose.hipsRz)
  );

  rig.torso.rotation.set(
    dampCore(rig.torso.rotation.x, _pose.torsoRx),
    dampCore(rig.torso.rotation.y, _pose.torsoRy),
    dampCore(rig.torso.rotation.z, _pose.torsoRz)
  );
  rig.chest.rotation.set(
    dampCore(rig.chest.rotation.x, _pose.chestRx),
    dampCore(rig.chest.rotation.y, _pose.chestRy),
    dampCore(rig.chest.rotation.z, _pose.chestRz)
  );
  rig.head.rotation.set(
    dampHead(rig.head.rotation.x, _pose.headRx),
    dampHead(rig.head.rotation.y, _pose.headRy),
    dampHead(rig.head.rotation.z, _pose.headRz)
  );

  rig.shoulderL.rotation.set(
    dampLimb(rig.shoulderL.rotation.x, _pose.shLRx),
    dampLimb(rig.shoulderL.rotation.y, _pose.shLRy),
    dampLimb(rig.shoulderL.rotation.z, _pose.shLRz)
  );
  rig.elbowL.rotation.set(
    dampLimb(rig.elbowL.rotation.x, _pose.elLRx),
    0,
    dampLimb(rig.elbowL.rotation.z, _pose.elLRz)
  );
  rig.handL.rotation.x = dampLimb(rig.handL.rotation.x, _pose.handLRx);

  rig.shoulderR.rotation.set(
    dampLimb(rig.shoulderR.rotation.x, _pose.shRRx),
    dampLimb(rig.shoulderR.rotation.y, _pose.shRRy),
    dampLimb(rig.shoulderR.rotation.z, _pose.shRRz)
  );
  rig.elbowR.rotation.set(
    dampLimb(rig.elbowR.rotation.x, _pose.elRRx),
    0,
    dampLimb(rig.elbowR.rotation.z, _pose.elRRz)
  );
  rig.handR.rotation.x = dampLimb(rig.handR.rotation.x, _pose.handRRx);

  rig.hipL.rotation.set(
    dampLimb(rig.hipL.rotation.x, _pose.hipLRx),
    0,
    dampLimb(rig.hipL.rotation.z, _pose.hipLRz)
  );
  rig.kneeL.rotation.x = dampLimb(rig.kneeL.rotation.x, _pose.kneeLRx);
  rig.footL.rotation.set(
    dampFoot(rig.footL.rotation.x, _pose.footLRx),
    dampFoot(rig.footL.rotation.y, _pose.footLRy),
    dampFoot(rig.footL.rotation.z, _pose.footLRz)
  );

  rig.hipR.rotation.set(
    dampLimb(rig.hipR.rotation.x, _pose.hipRRx),
    0,
    dampLimb(rig.hipR.rotation.z, _pose.hipRRz)
  );
  rig.kneeR.rotation.x = dampLimb(rig.kneeR.rotation.x, _pose.kneeRRx);
  rig.footR.rotation.set(
    dampFoot(rig.footR.rotation.x, _pose.footRRx),
    dampFoot(rig.footR.rotation.y, _pose.footRRy),
    dampFoot(rig.footR.rotation.z, _pose.footRRz)
  );

  // Zero-GC analytical foot-planting floor clamp: keeps planted sole flush to the mat (eliminates floating/sinking!)
  const isAerialStrike =
    state.activeStrike === 'jump_kick' ||
    state.activeStrike === 'flying_kick' ||
    state.activeStrike === 'aerial_turning_kick' ||
    state.activeStrike === 'spinning_kick_360';
  const shouldClampFeet =
    state.isGrounded &&
    !isAerialStrike &&
    (state.state === 'idle' ||
      state.state === 'move' ||
      state.state === 'block' ||
      state.state === 'dodge' ||
      state.state === 'crouch' ||
      state.state === 'strike' ||
      state.state === 'hitstun');
  if (shouldClampFeet) {
    rig.root.updateMatrixWorld(true);
    rig.footL.getWorldPosition(_footWorldL);
    rig.footR.getWorldPosition(_footWorldR);
    const lowestAnkleY = Math.min(_footWorldL.y, _footWorldR.y);
    const targetAnkleY = state.y + 0.056; // ankle height above canvas floor
    const deltaY = targetAnkleY - lowestAnkleY;
    if (Math.abs(deltaY) < 0.28) {
      rig.hips.position.y += deltaY;
    }
  }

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
  rig.elbowL.rotation.set(damp(rig.elbowL.rotation.x, _pose.elLRx), 0, 0);
  rig.handL.rotation.x = damp(rig.handL.rotation.x, 0);
  rig.shoulderR.rotation.set(
    damp(rig.shoulderR.rotation.x, _pose.shRRx),
    damp(rig.shoulderR.rotation.y, _pose.shRRy),
    damp(rig.shoulderR.rotation.z, _pose.shRRz)
  );
  rig.elbowR.rotation.set(damp(rig.elbowR.rotation.x, _pose.elRRx), 0, 0);
  rig.handR.rotation.x = damp(rig.handR.rotation.x, 0);
  rig.hipL.rotation.set(damp(rig.hipL.rotation.x, _pose.hipLRx), 0, damp(rig.hipL.rotation.z, _pose.hipLRz));
  rig.kneeL.rotation.x = damp(rig.kneeL.rotation.x, _pose.kneeLRx);
  rig.footL.rotation.set(damp(rig.footL.rotation.x, -(_pose.hipLRx + _pose.kneeLRx)), 0, 0);
  rig.hipR.rotation.set(damp(rig.hipR.rotation.x, _pose.hipRRx), 0, damp(rig.hipR.rotation.z, _pose.hipRRz));
  rig.kneeR.rotation.x = damp(rig.kneeR.rotation.x, _pose.kneeRRx);
  rig.footR.rotation.set(damp(rig.footR.rotation.x, -(_pose.hipRRx + _pose.kneeRRx)), 0, 0);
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
