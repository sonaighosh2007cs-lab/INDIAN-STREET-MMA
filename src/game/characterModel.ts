import * as THREE from 'three';
import { CHARACTER_ROSTER } from './roster';
import { CharacterCostume, CharacterSpec, FighterId, WeaponId } from './types';

export interface FighterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  shoulderL: THREE.Group;
  elbowL: THREE.Group;
  handL: THREE.Group;
  shoulderR: THREE.Group;
  elbowR: THREE.Group;
  handR: THREE.Group;
  hipL: THREE.Group;
  kneeL: THREE.Group;
  footL: THREE.Group;
  hipR: THREE.Group;
  kneeR: THREE.Group;
  footR: THREE.Group;
  weaponMount: THREE.Group;
  weaponMountL: THREE.Group;
  electricAuraGroup: THREE.Group | null;
  phoenixWingsGroup: THREE.Group | null;
  contactShadow: THREE.Mesh;
  flashMaterials: THREE.MeshStandardMaterial[];
  primaryMaterials: THREE.MeshStandardMaterial[];
  secondaryMaterials: THREE.MeshStandardMaterial[];
  accentMaterials: THREE.MeshStandardMaterial[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  baseColors: number[];
  setWeapon: (weapon: WeaponId) => void;
  setCostume: (costumeIndex: number) => void;
  setHitFlash: (amount: number) => void;
  updateEffects: (time: number) => void;
  dispose: () => void;
}

// Shared procedural skin/fabric/leather micro-texture cache so all rigs feel tactile & fast
let _skinTex: THREE.CanvasTexture | null = null;
let _skinBumpTex: THREE.CanvasTexture | null = null;
let _fabricTex: THREE.CanvasTexture | null = null;
let _fabricBumpTex: THREE.CanvasTexture | null = null;
let _leatherBumpTex: THREE.CanvasTexture | null = null;
let _armorBumpTex: THREE.CanvasTexture | null = null;
let _skullMaskTex: THREE.CanvasTexture | null = null;

function getMicroTextures() {
  if (
    _skinTex &&
    _skinBumpTex &&
    _fabricTex &&
    _fabricBumpTex &&
    _leatherBumpTex &&
    _armorBumpTex &&
    _skullMaskTex
  ) {
    return {
      skin: _skinTex,
      skinBump: _skinBumpTex,
      fabric: _fabricTex,
      fabricBump: _fabricBumpTex,
      leatherBump: _leatherBumpTex,
      armorBump: _armorBumpTex,
      skullMask: _skullMaskTex,
    };
  }

  // Deterministic pseudo-random helper for clean, repeatable textures
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 256x256 Skin micro-pore albedo & subtle warm undertone variation
  const sc = document.createElement('canvas');
  sc.width = 256;
  sc.height = 256;
  const sctx = sc.getContext('2d')!;
  sctx.fillStyle = '#efe9e3';
  sctx.fillRect(0, 0, 256, 256);
  // Subtle blotchy warm/cool subsurface variation
  for (let i = 0; i < 160; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 10 + rand() * 26;
    const warm = rand() > 0.45;
    sctx.fillStyle = warm ? 'rgba(218, 175, 152, 0.065)' : 'rgba(242, 232, 224, 0.06)';
    sctx.beginPath();
    sctx.arc(x, y, r, 0, Math.PI * 2);
    sctx.fill();
  }
  // Fine micro-pores
  for (let i = 0; i < 4200; i++) {
    const v = 212 + Math.floor(rand() * 34);
    sctx.fillStyle = `rgba(${v},${v - 8},${v - 12},0.55)`;
    sctx.fillRect(rand() * 256, rand() * 256, 1.5, 1.5);
  }
  _skinTex = new THREE.CanvasTexture(sc);
  _skinTex.colorSpace = THREE.SRGBColorSpace;
  _skinTex.wrapS = _skinTex.wrapT = THREE.RepeatWrapping;
  _skinTex.repeat.set(2, 2);

  // 256x256 Skin pore bump map
  const sbc = document.createElement('canvas');
  sbc.width = 256;
  sbc.height = 256;
  const sbctx = sbc.getContext('2d')!;
  sbctx.fillStyle = '#808080';
  sbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4600; i++) {
    const v = rand() > 0.35 ? 105 + Math.floor(rand() * 25) : 138 + Math.floor(rand() * 20);
    sbctx.fillStyle = `rgb(${v},${v},${v})`;
    sbctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  _skinBumpTex = new THREE.CanvasTexture(sbc);
  _skinBumpTex.colorSpace = THREE.NoColorSpace;
  _skinBumpTex.wrapS = _skinBumpTex.wrapT = THREE.RepeatWrapping;
  _skinBumpTex.repeat.set(2, 2);

  // 256x256 Woven fabric albedo texture
  const fc = document.createElement('canvas');
  fc.width = 256;
  fc.height = 256;
  const fctx = fc.getContext('2d')!;
  fctx.fillStyle = '#eaecef';
  fctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    fctx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.065)' : 'rgba(255,255,255,0.09)';
    fctx.fillRect(0, y, 256, 2);
    fctx.fillRect(y, 0, 2, 256);
  }
  // Subtle diagonal twill sheen
  fctx.strokeStyle = 'rgba(0,0,0,0.03)';
  fctx.lineWidth = 1.5;
  for (let i = -256; i < 512; i += 8) {
    fctx.beginPath();
    fctx.moveTo(i, 0);
    fctx.lineTo(i + 256, 256);
    fctx.stroke();
  }
  _fabricTex = new THREE.CanvasTexture(fc);
  _fabricTex.colorSpace = THREE.SRGBColorSpace;
  _fabricTex.wrapS = _fabricTex.wrapT = THREE.RepeatWrapping;
  _fabricTex.repeat.set(3, 3);

  // Fabric weave bump map
  const fbc = document.createElement('canvas');
  fbc.width = 256;
  fbc.height = 256;
  const fbctx = fbc.getContext('2d')!;
  fbctx.fillStyle = '#7c7c7c';
  fbctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      fbctx.fillStyle = checker ? '#9e9e9e' : '#5e5e5e';
      fbctx.fillRect(x, y, 3, 3);
    }
  }
  _fabricBumpTex = new THREE.CanvasTexture(fbc);
  _fabricBumpTex.colorSpace = THREE.NoColorSpace;
  _fabricBumpTex.wrapS = _fabricBumpTex.wrapT = THREE.RepeatWrapping;
  _fabricBumpTex.repeat.set(3, 3);

  // Leather grain bump (gloves, belts, boots)
  const lbc = document.createElement('canvas');
  lbc.width = 128;
  lbc.height = 128;
  const lbctx = lbc.getContext('2d')!;
  lbctx.fillStyle = '#7a7a7a';
  lbctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1400; i++) {
    const v = 90 + Math.floor(rand() * 75);
    lbctx.fillStyle = `rgb(${v},${v},${v})`;
    lbctx.beginPath();
    lbctx.arc(rand() * 128, rand() * 128, 1.2 + rand() * 1.8, 0, Math.PI * 2);
    lbctx.fill();
  }
  _leatherBumpTex = new THREE.CanvasTexture(lbc);
  _leatherBumpTex.colorSpace = THREE.NoColorSpace;
  _leatherBumpTex.wrapS = _leatherBumpTex.wrapT = THREE.RepeatWrapping;

  // Armor brushed bump map
  const ac = document.createElement('canvas');
  ac.width = 256;
  ac.height = 256;
  const actx = ac.getContext('2d')!;
  actx.fillStyle = '#808080';
  actx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const v = 104 + Math.floor(rand() * 48);
    actx.fillStyle = `rgb(${v},${v},${v})`;
    actx.fillRect(0, y, 256, 1.5);
  }
  _armorBumpTex = new THREE.CanvasTexture(ac);
  _armorBumpTex.colorSpace = THREE.NoColorSpace;
  _armorBumpTex.wrapS = _armorBumpTex.wrapT = THREE.RepeatWrapping;

  // Stylized skull-motif mask canvas
  const mc = document.createElement('canvas');
  mc.width = 128;
  mc.height = 128;
  const mctx = mc.getContext('2d')!;
  mctx.fillStyle = '#18181b';
  mctx.fillRect(0, 0, 128, 128);
  mctx.fillStyle = '#e5e7eb';
  mctx.beginPath();
  mctx.ellipse(64, 58, 38, 42, 0, 0, Math.PI * 2);
  mctx.fill();
  mctx.fillStyle = '#18181b';
  mctx.beginPath();
  mctx.moveTo(64, 48);
  mctx.lineTo(54, 68);
  mctx.lineTo(74, 68);
  mctx.closePath();
  mctx.fill();
  for (let x = 44; x <= 84; x += 8) {
    mctx.fillRect(x, 78, 3, 24);
  }
  mctx.fillRect(36, 90, 56, 3);
  _skullMaskTex = new THREE.CanvasTexture(mc);
  _skullMaskTex.colorSpace = THREE.SRGBColorSpace;

  return {
    skin: _skinTex,
    skinBump: _skinBumpTex,
    fabric: _fabricTex,
    fabricBump: _fabricBumpTex,
    leatherBump: _leatherBumpTex,
    armorBump: _armorBumpTex,
    skullMask: _skullMaskTex,
  };
}

function buildWeaponMesh(weapon: WeaponId, offHand = false): THREE.Group | null {
  if (weapon === 'none') return null;
  if (offHand && weapon !== 'dual_swords' && weapon !== 'daggers') return null;

  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1f2329, metalness: 0.72, roughness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd99b26, metalness: 0.88, roughness: 0.22 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.75, metalness: 0.05 });

  switch (weapon) {
    case 'chai_kettle': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.21, 14), gold);
      body.position.set(0, 0.07, 0.16);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), gold);
      lid.position.set(0, 0.19, 0.16);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.03, 0.16, 8), gold);
      spout.position.set(0, 0.12, 0.3);
      spout.rotation.x = Math.PI * 0.32;
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.015, 8, 14, Math.PI), darkMetal);
      handle.position.set(0, 0.2, 0.16);
      g.add(body, lid, spout, handle);
      break;
    }
    case 'bamboo': {
      const bambooMat = new THREE.MeshStandardMaterial({ color: 0xa4803e, roughness: 0.72, metalness: 0.05 });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.38, 10), bambooMat);
      pole.position.set(0, 0.56, 0.06);
      pole.rotation.x = Math.PI * 0.1;
      g.add(pole);
      for (let i = -2; i <= 2; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.007, 6, 10), wood);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, 0.56 + i * 0.25, 0.06 + i * 0.075);
        g.add(ring);
      }
      break;
    }
    case 'mic_stand': {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.15, 10), steel);
      rod.position.set(0, 0.45, 0.05);
      const mic = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 8), darkMetal);
      mic.position.set(0, 1.05, 0.05);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 12), darkMetal);
      base.position.set(0, -0.1, 0.05);
      g.add(rod, mic, base);
      break;
    }
    case 'umbrella': {
      const fabric = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65, metalness: 0.05 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.92, 8), wood);
      shaft.position.set(0, 0.36, 0.05);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.62, 12), fabric);
      canopy.position.set(0, 0.48, 0.05);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.12, 6), wood);
      tip.position.set(0, 0.84, 0.05);
      g.add(shaft, canopy, tip);
      break;
    }
    case 'chappal': {
      const sole = new THREE.MeshStandardMaterial({ color: 0xf4f4f5, roughness: 0.82, metalness: 0.02 });
      const strap = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55, metalness: 0.05 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.32), sole);
      base.position.set(0, 0.08, 0.14);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 10, Math.PI), strap);
      band.position.set(0, 0.095, 0.18);
      g.add(base, band);
      break;
    }
    case 'katana': {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.02, 0.28, 8), darkMetal);
      grip.position.set(0, -0.02, 0.06);
      const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.016, 16), gold);
      guard.position.set(0, 0.12, 0.06);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 1.06, 0.044), steel);
      blade.position.set(0, 0.65, 0.08);
      blade.rotation.x = 0.05;
      g.add(grip, guard, blade);
      break;
    }
    case 'long_sword': {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.26, 8), wood);
      grip.position.set(0, -0.02, 0.05);
      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), gold);
      pommel.position.set(0, -0.16, 0.05);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.04), gold);
      cross.position.set(0, 0.12, 0.05);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 1.08, 0.068), steel);
      blade.position.set(0, 0.66, 0.05);
      g.add(grip, pommel, cross, blade);
      break;
    }
    case 'dual_swords': {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), darkMetal);
      grip.position.set(0, 0.0, 0.05);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.032), gold);
      guard.position.set(0, 0.11, 0.05);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.72, 0.048), steel);
      blade.position.set(0, 0.48, 0.06);
      g.add(grip, guard, blade);
      break;
    }
    case 'nunchaku': {
      const chainMat = steel;
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 10), wood);
      b1.position.set(0, 0.12, 0.08);
      const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.035, 10), gold);
      cap1.position.set(0, 0.28, 0.08);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.18, 6), chainMat);
      chain.position.set(0.05, 0.34, 0.11);
      chain.rotation.z = -0.65;
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 10), wood);
      b2.position.set(0.16, 0.24, 0.15);
      b2.rotation.z = 0.65;
      g.add(b1, cap1, chain, b2);
      break;
    }
    case 'staff': {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.72, 10), wood);
      pole.position.set(0, 0.32, 0.06);
      const bandTop = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 10), gold);
      bandTop.position.set(0, 1.12, 0.06);
      const bandBot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 10), gold);
      bandBot.position.set(0, -0.48, 0.06);
      g.add(pole, bandTop, bandBot);
      break;
    }
    case 'spear': {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 1.75, 10), wood);
      shaft.position.set(0, 0.42, 0.06);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.1, 10), gold);
      collar.position.set(0, 1.28, 0.06);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 4), steel);
      tip.scale.set(0.45, 1, 1);
      tip.position.set(0, 1.48, 0.06);
      g.add(shaft, collar, tip);
      break;
    }
    case 'daggers': {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8), darkMetal);
      grip.position.set(0, 0.0, 0.06);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.025), darkMetal);
      guard.position.set(0, 0.08, 0.06);
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.36, 4), steel);
      blade.scale.set(0.35, 1, 1);
      blade.position.set(0, 0.26, 0.06);
      g.add(grip, guard, blade);
      break;
    }
    case 'axe': {
      const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.96, 8), wood);
      haft.position.set(0, 0.38, 0.06);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.08), darkMetal);
      collar.position.set(0, 0.78, 0.06);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.28, 0.28), steel);
      blade.position.set(0, 0.78, 0.21);
      const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.024, 12, 1, false, -0.7, 1.4), steel);
      edge.rotation.z = Math.PI / 2;
      edge.position.set(0, 0.78, 0.24);
      g.add(haft, collar, blade, edge);
      break;
    }
    case 'heavy_sword': {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.38, 8), darkMetal);
      grip.position.set(0, -0.02, 0.06);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.07), darkMetal);
      cross.position.set(0, 0.17, 0.06);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.24, 0.145), steel);
      blade.position.set(0, 0.8, 0.06);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, 0.035), gold);
      ridge.position.set(0, 0.72, 0.06);
      g.add(grip, cross, blade, ridge);
      break;
    }
    case 'energy_blade': {
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.28, 10), darkMetal);
      hilt.position.set(0, 0.0, 0.06);
      const emitter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.06), steel);
      emitter.position.set(0, 0.15, 0.06);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x0ea5e9),
        emissiveIntensity: 1.4,
        roughness: 0.12,
        metalness: 0.2,
      });
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.98, 0.072), coreMat);
      blade.position.set(0, 0.65, 0.06);
      g.add(hilt, emitter, blade);
      break;
    }
    default:
      return null;
  }

  g.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return g;
}

export function createFighterRig(
  fighterId: FighterId,
  contactShadowTex: THREE.CanvasTexture,
  costumeIndex = 0
): FighterRig {
  const spec: CharacterSpec = CHARACTER_ROSTER[fighterId];
  const micro = getMicroTextures();
  const root = new THREE.Group();

  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const primaryMaterials: THREE.MeshStandardMaterial[] = [];
  const secondaryMaterials: THREE.MeshStandardMaterial[] = [];
  const accentMaterials: THREE.MeshStandardMaterial[] = [];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const baseColors: number[] = [];

  const reg = (
    mat: THREE.MeshStandardMaterial,
    group?: 'primary' | 'secondary' | 'accent' | 'emissive'
  ) => {
    flashMaterials.push(mat);
    baseColors.push(mat.color.getHex());
    if (group === 'primary') primaryMaterials.push(mat);
    if (group === 'secondary') secondaryMaterials.push(mat);
    if (group === 'accent') accentMaterials.push(mat);
    if (group === 'emissive') emissiveMaterials.push(mat);
    return mat;
  };

  const isArmored = spec.buildType === 'armored' || spec.buildType === 'robotic';
  const isRobot = spec.buildType === 'robotic';
  const isHeavy = spec.buildType === 'heavy' || isRobot;
  const isFemale = spec.buildType === 'female_athletic' || spec.id === 'mamata';

  const skinMat = reg(
    new THREE.MeshPhysicalMaterial({
      color: spec.skinTone,
      map: isRobot ? undefined : micro.skin,
      bumpMap: isRobot ? undefined : micro.skinBump,
      bumpScale: isRobot ? 0 : 0.012,
      roughness: isRobot ? 0.26 : 0.48,
      metalness: isRobot ? 0.88 : 0.02,
      clearcoat: isRobot ? 0.62 : 0.22,
      clearcoatRoughness: isRobot ? 0.16 : 0.4,
      sheen: isRobot ? 0 : 0.32,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0xffc9ab),
    })
  );
  const hairMat = new THREE.MeshStandardMaterial({
    color: spec.hairColor,
    bumpMap: micro.fabricBump,
    bumpScale: 0.016,
    roughness: 0.72,
    metalness: 0.12,
  });
  const primaryMat = reg(
    new THREE.MeshStandardMaterial({
      color: spec.primaryColor,
      map: isArmored ? undefined : micro.fabric,
      bumpMap: isArmored ? micro.armorBump : micro.fabricBump,
      bumpScale: isArmored ? 0.026 : 0.018,
      roughness: isArmored ? 0.28 : 0.86,
      metalness: isArmored ? 0.84 : 0.03,
    }),
    'primary'
  );
  const secondaryMat = reg(
    new THREE.MeshStandardMaterial({
      color: spec.secondaryColor,
      map: isArmored ? undefined : micro.fabric,
      bumpMap: isArmored ? micro.armorBump : micro.fabricBump,
      bumpScale: isArmored ? 0.02 : 0.015,
      roughness: isArmored ? 0.32 : 0.84,
      metalness: isArmored ? 0.72 : 0.04,
    }),
    'secondary'
  );
  const accentMat = reg(
    new THREE.MeshStandardMaterial({
      color: spec.accentColor,
      bumpMap: isArmored ? micro.armorBump : micro.leatherBump,
      bumpScale: 0.018,
      roughness: isArmored ? 0.22 : 0.32,
      metalness: isArmored ? 0.84 : 0.36,
    }),
    'accent'
  );
  const emissiveHex = spec.emissiveColor || spec.accentColor;
  const emissiveMat = reg(
    new THREE.MeshStandardMaterial({
      color: emissiveHex,
      emissive: new THREE.Color(emissiveHex),
      emissiveIntensity: spec.emissiveColor ? 1.35 : 0.15,
      roughness: 0.16,
      metalness: 0.42,
    }),
    'emissive'
  );
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    bumpMap: micro.leatherBump,
    bumpScale: 0.016,
    roughness: 0.32,
    metalness: 0.3,
  });
  const metalFrameMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.2,
    metalness: 0.92,
  });
  const leatherGloveMat = new THREE.MeshPhysicalMaterial({
    color: spec.outfitKind === 'mma_shorts' || isArmored ? spec.accentColor : 0x1e222a,
    bumpMap: micro.leatherBump,
    bumpScale: 0.02,
    roughness: 0.28,
    metalness: isArmored ? 0.68 : 0.14,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
  });
  reg(leatherGloveMat, spec.outfitKind === 'mma_shorts' || isArmored ? 'accent' : undefined);
  const wrapTapeMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    bumpMap: micro.fabricBump,
    bumpScale: 0.01,
    roughness: 0.86,
    metalness: 0.02,
  });

  // Soft contact shadow directly beneath actor
  const shadowGeo = new THREE.PlaneGeometry(1.5 * spec.shoulderScale, 1.5 * spec.shoulderScale);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.56,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // Body hierarchy scaled uniquely per character
  const bodyScale = new THREE.Group();
  bodyScale.scale.set(
    THREE.MathUtils.lerp(1, spec.shoulderScale, 0.25),
    spec.heightScale,
    THREE.MathUtils.lerp(1, spec.torsoScale, 0.25)
  );
  root.add(bodyScale);

  // Hips / pelvis
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  bodyScale.add(hips);

  const pelvisW = 0.34 * (isHeavy ? 1.18 : isFemale ? 1.04 : 1.0);
  const pelvisD = 0.22 * spec.torsoScale;
  const pelvisMat =
    spec.outfitKind === 'mma_shorts' || spec.outfitKind === 'nehru_kurta' ? primaryMat : secondaryMat;
  const pelvisMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 16, 12),
    pelvisMat
  );
  pelvisMesh.scale.set((pelvisW * 0.54) / 0.165, 0.58, (pelvisD * 0.58) / 0.165);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hips.add(pelvisMesh);
  // Subtle rounded glute contour for realistic rear silhouette
  for (const s of [-1, 1]) {
    const glute = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), pelvisMat);
    glute.scale.set(0.95, 0.92, 0.78);
    glute.position.set(s * pelvisW * 0.22, -0.025, -pelvisD * 0.24);
    hips.add(glute);
  }

  // Outfit lower drapery / belt / tassets
  if (spec.outfitKind === 'nehru_kurta' || spec.outfitKind === 'white_kurta') {
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.225, 0.3, 14), secondaryMat);
    hem.position.y = -0.14;
    hem.castShadow = true;
    hips.add(hem);
  } else if (spec.outfitKind === 'saree') {
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.62, 14), primaryMat);
    drape.position.y = -0.28;
    drape.castShadow = true;
    const border = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.265, 0.075, 14), secondaryMat);
    border.position.y = -0.56;
    hips.add(drape, border);
  } else if (spec.outfitKind === 'saffron_robe' || spec.outfitKind === 'monk_robe') {
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 0.56, 14), primaryMat);
    robe.position.y = -0.26;
    robe.castShadow = true;
    const sashBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.06, 14), accentMat);
    sashBelt.position.y = 0.04;
    hips.add(robe, sashBelt);
  } else if (spec.outfitKind === 'mma_shorts') {
    // Athletic waistband + gold/accent fight stripe
    const band = new THREE.Mesh(new THREE.CylinderGeometry(pelvisW * 0.56, pelvisW * 0.58, 0.07, 14), accentMat);
    band.position.y = 0.06;
    hips.add(band);
  } else if (spec.outfitKind === 'samurai_armor' || spec.outfitKind === 'rajput_armor') {
    // Armored tasset skirts (kusazuri / lamellar)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.045), i % 2 === 0 ? primaryMat : accentMat);
      plate.position.set(Math.sin(a) * 0.16, -0.18, Math.cos(a) * 0.15);
      plate.rotation.y = a;
      plate.rotation.x = 0.12;
      plate.castShadow = true;
      hips.add(plate);
    }
  } else if (spec.outfitKind === 'hunter_coat') {
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.29, 0.64, 14, 1, true), primaryMat);
    coat.position.y = -0.3;
    coat.material.side = THREE.DoubleSide;
    hips.add(coat);
  } else if (spec.outfitKind === 'tactical_gear' || spec.outfitKind === 'shadow_armor') {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(pelvisW + 0.04, 0.07, 0.26), darkMat);
    belt.position.y = 0.04;
    hips.add(belt);
    for (const px of [-0.14, 0.14]) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.06), accentMat);
      pouch.position.set(px, 0.02, 0.13);
      hips.add(pouch);
    }
  }

  // Torso (tapered athletic waist & oblique definition)
  const torso = new THREE.Group();
  torso.position.y = 0.1;
  hips.add(torso);

  const upperBodyMat = spec.outfitKind === 'mma_shorts' ? skinMat : primaryMat;
  const waistTopR = 0.185 * spec.shoulderScale * (isFemale ? 0.86 : 1);
  const waistBotR = 0.158 * spec.torsoScale * (isFemale ? 0.84 : 1);
  const waist = new THREE.Mesh(
    new THREE.CylinderGeometry(waistTopR, waistBotR, 0.25, 18),
    upperBodyMat
  );
  waist.scale.set(1.04, 1, 0.74);
  waist.position.y = 0.115;
  waist.castShadow = true;
  waist.receiveShadow = true;
  torso.add(waist);

  // Subtle sculpted abs/obliques for bare-chested MMA fighters
  if (spec.outfitKind === 'mma_shorts') {
    for (const s of [-1, 1]) {
      const obliq = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.14, 4, 8), skinMat);
      obliq.position.set(s * 0.115, 0.12, 0.068);
      obliq.rotation.z = s * -0.14;
      torso.add(obliq);
    }
    for (let row = 0; row < 2; row++) {
      for (const s of [-1, 1]) {
        const ab = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), skinMat);
        ab.scale.set(1.05, 0.72, 0.55);
        ab.position.set(s * 0.04, 0.09 + row * 0.068, 0.112);
        torso.add(ab);
      }
    }
  }

  // Chest (sculpted athletic ribcage, broad back/lats, curved pectorals & trapezius slope)
  const chest = new THREE.Group();
  chest.position.y = 0.22;
  torso.add(chest);

  const chestW = (isHeavy ? 0.48 : isFemale ? 0.35 : 0.42) * spec.shoulderScale;
  const chestD = (isHeavy ? 0.29 : 0.245) * spec.torsoScale;

  // Tapered upper torso core (athletic V-taper)
  const chestCore = new THREE.Mesh(
    new THREE.CylinderGeometry(chestW * 0.51, waistTopR * 1.02, 0.31, 18),
    upperBodyMat
  );
  chestCore.scale.set(1.0, 1, (chestD * 0.54) / (chestW * 0.51));
  chestCore.position.y = 0.155;
  chestCore.castShadow = true;
  chestCore.receiveShadow = true;
  chest.add(chestCore);

  // Rounded upper ribcage / clavicle cap
  const upperCap = new THREE.Mesh(new THREE.SphereGeometry(chestW * 0.48, 16, 12), upperBodyMat);
  upperCap.scale.set(1.04, 0.34, (chestD * 0.52) / (chestW * 0.48));
  upperCap.position.y = 0.295;
  upperCap.castShadow = true;
  chest.add(upperCap);

  // Sculpted trapezius collar slopes blending chest seamlessly into neck
  for (const s of [-1, 1]) {
    const trap = new THREE.Mesh(new THREE.CapsuleGeometry(0.052 * spec.shoulderScale, 0.11, 5, 10), upperBodyMat);
    trap.position.set(s * chestW * 0.22, 0.32, -0.015);
    trap.rotation.z = s * 1.18;
    chest.add(trap);
  }

  // Sculpted rounded pectoral contour / armor breastplate
  const pecMat = spec.outfitKind === 'mma_shorts' ? skinMat : isArmored ? accentMat : primaryMat;
  for (const s of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(chestW * 0.215, 12, 10), pecMat);
    pec.scale.set(1.08, 0.82, 0.46);
    pec.position.set(s * chestW * 0.215, 0.2, chestD * 0.43);
    pec.rotation.y = s * -0.18;
    pec.castShadow = true;
    chest.add(pec);
  }
  // Subtle rounded lat / upper back scapulae
  for (const s of [-1, 1]) {
    const lat = new THREE.Mesh(new THREE.SphereGeometry(chestW * 0.22, 10, 8), upperBodyMat);
    lat.scale.set(1.02, 1.05, 0.44);
    lat.position.set(s * chestW * 0.21, 0.21, -chestD * 0.39);
    chest.add(lat);
  }

  // Bespoke chest detailing per outfit
  if (spec.outfitKind === 'nehru_kurta') {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.07, 14), primaryMat);
    collar.position.y = 0.33;
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.02), secondaryMat);
    placket.position.set(0, 0.15, chestD * 0.54);
    const pocketSq = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.02), secondaryMat);
    pocketSq.position.set(0.11, 0.21, chestD * 0.54);
    chest.add(collar, placket, pocketSq);
  } else if (spec.outfitKind === 'saree') {
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, chestD + 0.03), primaryMat);
    sash.position.set(-0.02, 0.15, 0);
    sash.rotation.z = 0.48;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.45, chestD + 0.04), secondaryMat);
    edge.position.set(0.04, 0.15, 0);
    edge.rotation.z = 0.48;
    chest.add(sash, edge);
  } else if (spec.outfitKind === 'saffron_robe' || spec.outfitKind === 'monk_robe') {
    // Diagonal draped shawl + prayer bead mala
    const shawl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, chestD + 0.04), secondaryMat);
    shawl.position.set(0.02, 0.16, 0);
    shawl.rotation.z = -0.45;
    const mala = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.014, 6, 18), new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.7 }));
    mala.rotation.x = 0.75;
    mala.position.set(0, 0.22, chestD * 0.35);
    chest.add(shawl, mala);
  } else if (spec.outfitKind === 'electric_gi') {
    // Open martial arts collar with glowing storm trim
    const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.03), emissiveMat);
    trimL.position.set(-0.06, 0.16, chestD * 0.54);
    trimL.rotation.z = -0.32;
    const trimR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.03), emissiveMat);
    trimR.position.set(0.06, 0.16, chestD * 0.54);
    trimR.rotation.z = 0.32;
    chest.add(trimL, trimR);
  } else if (spec.outfitKind === 'tactical_gear') {
    const carrier = new THREE.Mesh(new THREE.BoxGeometry(chestW * 0.88, 0.28, chestD + 0.05), secondaryMat);
    carrier.position.y = 0.16;
    const mag1 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.045), darkMat);
    mag1.position.set(-0.09, 0.11, chestD * 0.58);
    const mag2 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.045), darkMat);
    mag2.position.set(0.0, 0.11, chestD * 0.58);
    const mag3 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.045), darkMat);
    mag3.position.set(0.09, 0.11, chestD * 0.58);
    chest.add(carrier, mag1, mag2, mag3);
  } else if (spec.outfitKind === 'robot_titan' || spec.outfitKind === 'cyber_suit' || spec.outfitKind === 'phoenix_suit') {
    // Glowing chest energy core
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 8, 16), darkMat);
    coreRing.position.set(0, 0.19, chestD * 0.55);
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.064, 16), emissiveMat);
    core.position.set(0, 0.19, chestD * 0.555);
    chest.add(coreRing, core);
  } else if (spec.outfitKind === 'samurai_armor' || spec.outfitKind === 'rajput_armor') {
    // Broad ornate shoulder pauldrons
    for (const s of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.26), primaryMat);
      pauldron.position.set(s * (chestW * 0.54), 0.29, 0);
      pauldron.rotation.z = s * -0.35;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.03, 0.27), accentMat);
      trim.position.set(s * (chestW * 0.55), 0.22, 0);
      trim.rotation.z = s * -0.35;
      chest.add(pauldron, trim);
    }
  } else if (spec.outfitKind === 'solar_armor') {
    // Original hexagonal solar-core armor chest harness & twin shoulder fins
    const coreRing = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.032, 6), accentMat);
    coreRing.rotation.x = Math.PI / 2;
    coreRing.position.set(0, 0.19, chestD * 0.55);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.038, 6), emissiveMat);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0.19, chestD * 0.56);
    chest.add(coreRing, core);
    for (const s of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.24), secondaryMat);
      fin.position.set(s * (chestW * 0.54), 0.29, 0);
      fin.rotation.z = s * -0.42;
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.024, 0.25), emissiveMat);
      glow.position.set(s * (chestW * 0.54), 0.24, 0);
      glow.rotation.z = s * -0.42;
      chest.add(fin, glow);
    }
  } else if (spec.outfitKind === 'silk_suit') {
    // Original twin-chevron athletic emblem & diagonal shoulder striping
    const chevL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.04), secondaryMat);
    chevL.position.set(-0.06, 0.2, chestD * 0.54);
    chevL.rotation.z = 0.52;
    const chevR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.04), secondaryMat);
    chevR.position.set(0.06, 0.2, chestD * 0.54);
    chevR.rotation.z = -0.52;
    const innerDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), emissiveMat);
    innerDiamond.position.set(0, 0.18, chestD * 0.56);
    chest.add(chevL, chevR, innerDiamond);
  } else if (spec.outfitKind === 'shadow_armor' || spec.outfitKind === 'panther_suit') {
    // Sleek angled carbon chest strips
    const vTrim = new THREE.Mesh(new THREE.BoxGeometry(chestW * 0.72, 0.04, 0.04), emissiveMat);
    vTrim.position.set(0, 0.21, chestD * 0.54);
    chest.add(vTrim);
  }

  // Optional Phoenix wing stabilizers
  let phoenixWingsGroup: THREE.Group | null = null;
  if (spec.hasPhoenixWings) {
    phoenixWingsGroup = new THREE.Group();
    phoenixWingsGroup.position.set(0, 0.24, -chestD * 0.62);
    for (const side of [-1, 1]) {
      for (let f = 0; f < 4; f++) {
        const feather = new THREE.Mesh(
          new THREE.BoxGeometry(0.46 - f * 0.06, 0.06, 0.025),
          f % 2 === 0 ? accentMat : emissiveMat
        );
        feather.position.set(side * (0.28 + f * 0.08), 0.14 - f * 0.09, -0.05 * f);
        feather.rotation.z = side * (0.38 - f * 0.18);
        feather.rotation.y = side * -0.22;
        phoenixWingsGroup.add(feather);
      }
    }
    chest.add(phoenixWingsGroup);
  }

  // Head & Realistic Sculpted Facial Geometry
  const head = new THREE.Group();
  head.position.y = 0.36;
  chest.add(head);

  // Tapered muscular neck with natural base flare
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.064 * (isHeavy ? 1.24 : isFemale ? 0.9 : 1), 0.086 * (isHeavy ? 1.22 : isFemale ? 0.92 : 1), 0.125, 14),
    skinMat
  );
  neck.position.set(0, 0.032, -0.005);
  neck.castShadow = true;
  head.add(neck);

  // Subtle collarbone / clavicle ridge & neck sternocleidomastoid tendons for organic head-to-torso join
  for (const s of [-1, 1]) {
    const scm = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.095, 4, 6), skinMat);
    scm.position.set(s * 0.036, 0.035, 0.038);
    scm.rotation.set(0.24, 0, s * 0.28);
    head.add(scm);
    const clavicle = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.095, 4, 6), upperBodyMat);
    clavicle.rotation.z = Math.PI / 2 + s * -0.14;
    clavicle.position.set(s * 0.088, -0.028, 0.068);
    head.add(clavicle);
  }

  // Cranium (anatomical proportions)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.142, 22, 18), skinMat);
  cranium.scale.set(isFemale ? 0.9 : 0.95, 1.07, 0.99);
  cranium.position.set(0, 0.195, -0.004);
  cranium.castShadow = true;
  head.add(cranium);

  // Sculpted rounded jaw & chin (eliminates blocky box jaw)
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.098, 16, 12), skinMat);
  jaw.scale.set(isHeavy ? 1.08 : isFemale ? 0.82 : 0.94, 0.84, 0.96);
  jaw.position.set(0, 0.128, 0.042);
  jaw.castShadow = true;
  head.add(jaw);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), skinMat);
  chin.scale.set(isHeavy ? 1.15 : 0.92, 0.72, 0.85);
  chin.position.set(0, 0.096, 0.105);
  head.add(chin);

  // Subtle cheekbone contour & brow ridge
  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), skinMat);
    cheek.scale.set(0.95, 0.65, 0.78);
    cheek.position.set(s * 0.068, 0.172, 0.098);
    head.add(cheek);
  }
  const browRidge = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.11, 4, 8), skinMat);
  browRidge.rotation.z = Math.PI / 2;
  browRidge.position.set(0, 0.232, 0.118);
  head.add(browRidge);

  // Expressive sculpted eyebrows
  for (const s of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0078, 0.046, 4, 6), hairMat);
    brow.rotation.z = Math.PI / 2 + s * -0.11;
    brow.position.set(s * 0.048, 0.234, 0.133);
    head.add(brow);
  }

  // Refined ears with slight outer helix sweep
  const earGeo = new THREE.SphereGeometry(0.032, 10, 8);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.48, 1.18, 0.82);
    ear.position.set(s * 0.136, 0.188, -0.008);
    ear.rotation.y = s * -0.22;
    head.add(ear);
  }

  // Sculpted nose bridge + tip + subtle nostril wings
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.042, 4, 8), skinMat);
  noseBridge.rotation.x = 0.24;
  noseBridge.position.set(0, 0.194, 0.138);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), skinMat);
  noseTip.scale.set(1.05, 0.78, 1.0);
  noseTip.position.set(0, 0.172, 0.152);
  head.add(noseBridge, noseTip);
  for (const s of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), skinMat);
    nostril.scale.set(1.05, 0.72, 0.85);
    nostril.position.set(s * 0.014, 0.168, 0.145);
    head.add(nostril);
  }

  // Subtle sculpted upper/lower lips
  const lipMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0x9f3f4a : 0x8b4c42,
    roughness: 0.5,
    metalness: 0.02,
  });
  const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(0.0068, 0.046, 4, 8), lipMat);
  mouth.rotation.z = Math.PI / 2;
  mouth.scale.set(1, 0.74, 0.65);
  mouth.position.set(0, 0.134, 0.132);
  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0062, 0.036, 4, 6), lipMat);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.scale.set(1, 0.78, 0.65);
  lowerLip.position.set(0, 0.125, 0.13);
  head.add(mouth, lowerLip);

  // Detailed Realistic Eyes (glossy sclera + iris + dark pupil + sculpted eyelids for intense fighter gaze)
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.08,
    clearcoat: 0.8,
    clearcoatRoughness: 0.05,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: spec.emissiveColor && isArmored ? emissiveHex : 0x3b2618,
    emissive: spec.emissiveColor && isArmored ? new THREE.Color(emissiveHex) : new THREE.Color(0x000000),
    emissiveIntensity: spec.emissiveColor && isArmored ? 0.95 : 0,
    roughness: 0.12,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0185, 10, 8), scleraMat);
    eye.position.set(s * 0.047, 0.209, 0.121);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0102, 8, 8), irisMat);
    iris.position.set(s * 0.047, 0.209, 0.136);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), pupilMat);
    pupil.position.set(s * 0.047, 0.209, 0.143);
    const upperLid = new THREE.Mesh(new THREE.SphereGeometry(0.0205, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.44), skinMat);
    upperLid.position.set(s * 0.047, 0.212, 0.122);
    upperLid.rotation.x = 0.22;
    const lowerLid = new THREE.Mesh(new THREE.SphereGeometry(0.0195, 8, 5, 0, Math.PI * 2, Math.PI * 0.65, Math.PI * 0.35), skinMat);
    lowerLid.position.set(s * 0.047, 0.207, 0.121);
    lowerLid.rotation.x = -0.18;
    head.add(eye, iris, pupil, upperLid, lowerLid);
  }

  // Face details / masks / glasses / beards
  switch (spec.faceDetail) {
    case 'glasses_beard': {
      const fL = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.005, 6, 16), metalFrameMat);
      fL.position.set(-0.05, 0.21, 0.14);
      const fR = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.005, 6, 16), metalFrameMat);
      fR.position.set(0.05, 0.21, 0.14);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.006, 0.008), metalFrameMat);
      bridge.position.set(0, 0.212, 0.142);
      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), hairMat);
      beard.scale.set(0.96, 1.0, 0.92);
      beard.position.set(0, 0.13, 0.05);
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.068, 4, 8), hairMat);
      stache.rotation.z = Math.PI / 2;
      stache.scale.set(1, 1.0, 0.72);
      stache.position.set(0, 0.148, 0.14);
      head.add(fL, fR, bridge, beard, stache);
      break;
    }
    case 'glasses_bindi': {
      const fL = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.005, 6, 16), metalFrameMat);
      fL.position.set(-0.05, 0.21, 0.14);
      const fR = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.005, 6, 16), metalFrameMat);
      fR.position.set(0.05, 0.21, 0.14);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.006, 0.008), metalFrameMat);
      bridge.position.set(0, 0.212, 0.142);
      const bindi = new THREE.Mesh(new THREE.CircleGeometry(0.011, 10), new THREE.MeshBasicMaterial({ color: 0xb91c1c }));
      bindi.position.set(0, 0.252, 0.14);
      head.add(fL, fR, bridge, bindi);
      break;
    }
    case 'monk_tilak': {
      const tilak = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.048, 0.01), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
      tilak.position.set(0, 0.245, 0.14);
      head.add(tilak);
      break;
    }
    case 'full_beard': {
      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), hairMat);
      beard.position.set(0, 0.132, 0.05);
      beard.scale.set(0.95, 0.96, 0.92);
      head.add(beard);
      break;
    }
    case 'stubble': {
      const stubble = new THREE.Mesh(
        new THREE.SphereGeometry(0.104, 14, 10, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.54),
        new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.92, transparent: true, opacity: 0.52 })
      );
      stubble.scale.set(0.95, 0.88, 0.95);
      stubble.position.set(0, 0.13, 0.044);
      head.add(stubble);
      break;
    }
    case 'mustache_warrior': {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.088, 4, 8), hairMat);
      stache.rotation.z = Math.PI / 2;
      stache.position.set(0, 0.144, 0.14);
      const curlL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), hairMat);
      curlL.position.set(-0.072, 0.15, 0.134);
      const curlR = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), hairMat);
      curlR.position.set(0.072, 0.15, 0.134);
      head.add(stache, curlL, curlR);
      break;
    }
    case 'mask_shinobi':
    case 'mask_hunter': {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.13, 0.17), primaryMat);
      mask.position.set(0, 0.135, 0.068);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.026, 0.02), emissiveMat);
      slit.position.set(0, 0.21, 0.142);
      head.add(mask, slit);
      break;
    }
    case 'mask_skull': {
      const skullMat = new THREE.MeshStandardMaterial({ map: micro.skullMask, roughness: 0.65 });
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.155, 0.16), skullMat);
      mask.position.set(0, 0.14, 0.074);
      head.add(mask);
      break;
    }
    case 'mask_samurai': {
      const mempo = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.125, 0.16), secondaryMat);
      mempo.position.set(0, 0.125, 0.065);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.024, 0.165), accentMat);
      trim.position.set(0, 0.165, 0.068);
      head.add(mempo, trim);
      break;
    }
    case 'visor_tactical':
    case 'visor_phoenix': {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.068, 0.08), emissiveMat);
      visor.position.set(0, 0.212, 0.12);
      head.add(visor);
      break;
    }
    case 'mask_cyber': {
      const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.23, 0.16), primaryMat);
      faceplate.position.set(0, 0.18, 0.065);
      const eyeBar = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.036, 0.04), emissiveMat);
      eyeBar.position.set(0, 0.212, 0.142);
      head.add(faceplate, eyeBar);
      break;
    }
    case 'mask_silk': {
      const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.156, 16, 14), primaryMat);
      cowl.scale.set(0.95, 1.05, 1.0);
      cowl.position.set(0, 0.195, 0.004);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.18, 0.16), secondaryMat);
      stripe.position.set(0, 0.255, 0.025);
      head.add(cowl, stripe);
      for (const s of [-1, 1]) {
        const optic = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.032, 0.04), emissiveMat);
        optic.position.set(s * 0.052, 0.205, 0.138);
        optic.rotation.z = s * 0.28;
        head.add(optic);
      }
      break;
    }
    default:
      break;
  }

  // Distinct Hairstyles / Helmets / Turban / Hood
  switch (spec.hairStyle) {
    case 'short_white':
    case 'short_dark':
    case 'short_brown':
    case 'buzz': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.148, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      cap.position.set(0, 0.205, -0.01);
      if (spec.hairStyle === 'buzz') cap.scale.setScalar(0.985);
      head.add(cap);
      break;
    }
    case 'bun_dark': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      cap.position.set(0, 0.2, -0.014);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), hairMat);
      bun.position.set(0, 0.16, -0.145);
      head.add(cap, bun);
      break;
    }
    case 'ponytail': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.149, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      cap.position.set(0, 0.2, -0.01);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.22, 6, 8), hairMat);
      tail.position.set(0, 0.16, -0.18);
      tail.rotation.x = 0.55;
      head.add(cap, tail);
      break;
    }
    case 'long_dark': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
      cap.position.set(0, 0.2, -0.012);
      const flow = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.12), hairMat);
      flow.position.set(0, 0.06, -0.12);
      head.add(cap, flow);
      break;
    }
    case 'spiky_dark': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat);
      cap.position.set(0, 0.205, -0.01);
      head.add(cap);
      for (let i = 0; i < 6; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.17, 6), hairMat);
        const angle = (i - 2.5) * 0.42;
        spike.position.set(Math.sin(angle) * 0.09, 0.35, -0.02 - Math.abs(angle) * 0.05);
        spike.rotation.z = -angle * 0.72;
        spike.rotation.x = -0.35;
        head.add(spike);
      }
      break;
    }
    case 'hood': {
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), primaryMat);
      hood.position.set(0, 0.205, -0.025);
      hood.castShadow = true;
      head.add(hood);
      break;
    }
    case 'helmet_samurai': {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), primaryMat);
      dome.position.set(0, 0.215, 0);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.08, 14, 1, true), secondaryMat);
      brim.position.set(0, 0.19, -0.02);
      // Iconic horned crest
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.22, 6), accentMat);
      hornL.position.set(-0.08, 0.38, 0.1);
      hornL.rotation.z = 0.58;
      const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.22, 6), accentMat);
      hornR.position.set(0.08, 0.38, 0.1);
      hornR.rotation.z = -0.58;
      head.add(dome, brim, hornL, hornR);
      break;
    }
    case 'helmet_tactical': {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), primaryMat);
      helm.position.set(0, 0.21, -0.01);
      const nvg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.07), darkMat);
      nvg.position.set(0, 0.29, 0.13);
      head.add(helm, nvg);
      break;
    }
    case 'helmet_cyber': {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.172, 16, 14), primaryMat);
      helm.scale.set(0.95, 1.06, 1.02);
      helm.position.set(0, 0.2, 0);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.26), emissiveMat);
      crest.position.set(0, 0.34, 0);
      head.add(helm, crest);
      break;
    }
    case 'helmet_silk': {
      const cowlCap = new THREE.Mesh(new THREE.SphereGeometry(0.162, 16, 14), primaryMat);
      cowlCap.scale.set(0.96, 1.04, 1.0);
      cowlCap.position.set(0, 0.2, -0.005);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.065, 0.24), secondaryMat);
      fin.position.set(0, 0.345, -0.03);
      head.add(cowlCap, fin);
      break;
    }
    case 'turban': {
      const pagri = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.072, 10, 18), primaryMat);
      pagri.rotation.x = Math.PI / 2 - 0.15;
      pagri.position.set(0, 0.28, -0.01);
      const kalgi = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 8), accentMat);
      kalgi.position.set(0, 0.39, 0.11);
      head.add(pagri, kalgi);
      break;
    }
    default:
      break;
  }

  // Arms helper (deltoids, tapered biceps/forearms, elbow/wrist joints, sculpted gloved hands with fingers & thumb)
  const armMat =
    spec.outfitKind === 'mma_shorts' || spec.outfitKind === 'nehru_kurta' ? skinMat : primaryMat;

  const makeArm = (side: -1 | 1) => {
    const uR = isHeavy ? 0.072 : isFemale ? 0.049 : 0.058;
    const fR = isHeavy ? 0.06 : isFemale ? 0.041 : 0.048;

    const shoulder = new THREE.Group();
    shoulder.position.set(side * (chestW * 0.54), 0.265, 0);
    chest.add(shoulder);

    const upperMat = spec.outfitKind === 'nehru_kurta' ? secondaryMat : armMat;
    const lowerMat = isArmored ? secondaryMat : skinMat;

    // Rounded deltoid shoulder cap (prevents armpit/shoulder gaps on high kicks & overhead punches)
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(uR * 1.18, 12, 10), upperMat);
    deltoid.scale.set(1.02, 1.08, 0.96);
    deltoid.position.set(0, -0.01, 0);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    // Tapered muscular upper arm (bicep/tricep fullness)
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(uR * 1.02, uR * 0.78, 0.26, 12), upperMat);
    upper.position.y = -0.135;
    upper.castShadow = true;
    shoulder.add(upper);

    const bicep = new THREE.Mesh(new THREE.SphereGeometry(uR * 0.92, 10, 8), upperMat);
    bicep.scale.set(0.86, 1.25, 1.02);
    bicep.position.set(0, -0.13, uR * 0.16);
    shoulder.add(bicep);

    // Subtle tricep horseshoe sweep on rear upper arm
    const tricep = new THREE.Mesh(new THREE.SphereGeometry(uR * 0.84, 8, 6), upperMat);
    tricep.scale.set(0.84, 1.28, 0.9);
    tricep.position.set(0, -0.12, -uR * 0.14);
    shoulder.add(tricep);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    // Elbow joint cap sphere (zero seam gaps at sharp hooks/blocks/elbows)
    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(uR * 0.76, 10, 8), lowerMat);
    elbowCap.castShadow = true;
    elbow.add(elbowCap);

    // Tapered athletic forearm (full brachioradialis tapering to lean wrist)
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(fR * 1.02, fR * 0.64, 0.23, 12), lowerMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    const forearmSwell = new THREE.Mesh(new THREE.SphereGeometry(fR * 0.94, 8, 6), lowerMat);
    forearmSwell.scale.set(0.92, 1.45, 0.96);
    forearmSwell.position.set(side * fR * 0.08, -0.075, fR * 0.08);
    elbow.add(forearmSwell);

    const hand = new THREE.Group();
    hand.position.y = -0.245;
    elbow.add(hand);

    // Wrist joint + taped MMA cuff
    const wristBand = new THREE.Mesh(
      new THREE.CylinderGeometry(fR * 0.7, fR * 0.74, 0.048, 12),
      spec.outfitKind === 'mma_shorts' ? wrapTapeMat : leatherGloveMat
    );
    wristBand.position.y = -0.006;
    hand.add(wristBand);

    // Sculpted palm / padded MMA metacarpal shell + knuckle padding bar
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), leatherGloveMat);
    palm.scale.set(0.86, 1.04, 0.98);
    palm.position.set(0, -0.048, 0.014);
    palm.castShadow = true;
    hand.add(palm);

    const knucklePad = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.044, 4, 8), leatherGloveMat);
    knucklePad.rotation.z = Math.PI / 2;
    knucklePad.position.set(0, -0.074, 0.036);
    hand.add(knucklePad);

    // 4 staggered curled fingers across knuckle line (index/middle longer than ring/pinky)
    const fingerMat = spec.outfitKind === 'mma_shorts' ? skinMat : leatherGloveMat;
    const fingerLens = [0.031, 0.036, 0.033, 0.027];
    for (let i = 0; i < 4; i++) {
      const fy = -0.088 + Math.abs(i - 1.2) * 0.004;
      const fx = (i - 1.5) * 0.019 * -side;
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0102, fingerLens[i], 4, 6), fingerMat);
      finger.position.set(fx, fy, 0.035);
      finger.rotation.x = 1.18;
      finger.castShadow = true;
      hand.add(finger);
    }

    // Tucked thumb along inner edge
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0125, 0.03, 4, 6), fingerMat);
    thumb.position.set(-side * 0.036, -0.056, 0.04);
    thumb.rotation.set(0.65, 0, side * 0.55);
    hand.add(thumb);

    return { shoulder, elbow, hand };
  };

  const armL = makeArm(-1);
  const armR = makeArm(1);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.04, 0.045);
  armR.hand.add(weaponMount);

  const weaponMountL = new THREE.Group();
  weaponMountL.position.set(0, -0.04, 0.045);
  armL.hand.add(weaponMountL);

  // Optional crackling electric forearm rings for Thunder Jin
  let electricAuraGroup: THREE.Group | null = null;
  if (spec.hasElectricAura) {
    electricAuraGroup = new THREE.Group();
    const arcGeo = new THREE.TorusGeometry(0.095, 0.01, 6, 12);
    const arcL = new THREE.Mesh(arcGeo, emissiveMat);
    arcL.rotation.x = Math.PI / 2;
    arcL.position.y = -0.12;
    armL.elbow.add(arcL);
    const arcR = new THREE.Mesh(arcGeo, emissiveMat);
    arcR.rotation.x = Math.PI / 2;
    arcR.position.y = -0.12;
    armR.elbow.add(arcR);
    electricAuraGroup.add(arcL.clone(), arcR.clone());
    electricAuraGroup.visible = false;
    chest.add(electricAuraGroup);
  }

  // Legs helper (hip cap, tapered quadriceps, patella knee sphere, sculpted calf, ankle joint, anatomical foot/shoe)
  const legMat =
    spec.outfitKind === 'mma_shorts'
      ? skinMat
      : spec.outfitKind === 'nehru_kurta' || spec.outfitKind === 'white_kurta'
      ? secondaryMat
      : primaryMat;

  const makeLeg = (side: -1 | 1) => {
    const tR = isHeavy ? 0.098 : isFemale ? 0.072 : 0.082;
    const sR = isHeavy ? 0.076 : isFemale ? 0.056 : 0.064;
    const thighLen = 0.42;
    const shinLen = 0.41;

    const hip = new THREE.Group();
    hip.position.set(side * (pelvisW * 0.34), -0.045, 0);
    hips.add(hip);

    const thighMat = spec.outfitKind === 'mma_shorts' ? primaryMat : legMat;
    const shinMat = isArmored ? secondaryMat : skinMat;
    const isBarefoot = spec.outfitKind === 'mma_shorts' || spec.outfitKind === 'monk_robe';
    const footMat = isBarefoot ? skinMat : darkMat;

    // Hip joint sphere (clean transition into pelvis during high kicks & ground guard)
    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(tR * 1.04, 12, 10), thighMat);
    hipCap.castShadow = true;
    hip.add(hipCap);

    // Tapered athletic thigh (quad fullness tapering toward knee)
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(tR * 1.02, tR * 0.72, thighLen * 0.96, 14),
      thighMat
    );
    thigh.scale.set(0.96, 1, 1.04);
    thigh.position.y = -thighLen * 0.49;
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    // Subtle bare leg below shorts hem + quadriceps sweep for MMA fighters
    if (spec.outfitKind === 'mma_shorts') {
      const lowerQuad = new THREE.Mesh(
        new THREE.CylinderGeometry(tR * 0.85, tR * 0.7, 0.16, 12),
        skinMat
      );
      lowerQuad.position.y = -thighLen * 0.78;
      lowerQuad.castShadow = true;
      hip.add(lowerQuad);
      const quadSweep = new THREE.Mesh(new THREE.SphereGeometry(tR * 0.78, 8, 6), skinMat);
      quadSweep.scale.set(0.88, 1.4, 0.92);
      quadSweep.position.set(side * tR * 0.12, -thighLen * 0.72, tR * 0.16);
      hip.add(quadSweep);
    }

    const knee = new THREE.Group();
    knee.position.y = -thighLen;
    hip.add(knee);

    // Knee / patella joint sphere (prevents shin separation on deep squats & chambers)
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(sR * 0.96, 12, 10), shinMat);
    kneeCap.castShadow = true;
    knee.add(kneeCap);

    // Tapered lower leg tapering to lean ankle
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(sR * 0.94, sR * 0.62, shinLen * 0.94, 14),
      shinMat
    );
    shin.position.y = -shinLen * 0.49;
    shin.castShadow = true;
    shin.receiveShadow = true;
    knee.add(shin);

    // Sculpted rear calf muscle (gastrocnemius) + slender Achilles tendon taper
    const calf = new THREE.Mesh(new THREE.SphereGeometry(sR * 0.92, 10, 8), shinMat);
    calf.scale.set(0.84, 1.38, 0.92);
    calf.position.set(0, -shinLen * 0.34, -sR * 0.28);
    knee.add(calf);
    const achilles = new THREE.Mesh(new THREE.CapsuleGeometry(sR * 0.3, 0.12, 4, 6), shinMat);
    achilles.position.set(0, -shinLen * 0.82, -sR * 0.36);
    knee.add(achilles);

    const foot = new THREE.Group();
    foot.position.y = -shinLen;
    knee.add(foot);

    // Ankle joint cap + tape wrap for barefoot MMA fighters
    const ankle = new THREE.Mesh(
      new THREE.SphereGeometry(sR * 0.66, 10, 8),
      isBarefoot ? wrapTapeMat : footMat
    );
    foot.add(ankle);

    // Anatomical sculpted foot / shoe: rounded heel + arch + forefoot + toes
    const heel = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), footMat);
    heel.scale.set(0.95, 0.72, 1.15);
    heel.position.set(0, -0.02, -0.022);
    heel.castShadow = true;
    foot.add(heel);

    const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.115, 6, 10), footMat);
    bridge.rotation.x = Math.PI / 2 - 0.14;
    bridge.scale.set(1.06, 1, 0.68);
    bridge.position.set(0, -0.026, 0.055);
    bridge.castShadow = true;
    foot.add(bridge);

    const forefoot = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), footMat);
    forefoot.scale.set(1.04, 0.52, 1.05);
    forefoot.position.set(0, -0.036, 0.12);
    forefoot.castShadow = true;
    foot.add(forefoot);

    if (isBarefoot) {
      for (let i = 0; i < 4; i++) {
        const toe = new THREE.Mesh(
          new THREE.SphereGeometry(0.0155 - i * 0.0014, 6, 6),
          skinMat
        );
        toe.scale.set(0.88, 0.72, 1.25);
        toe.position.set(side * (0.034 - i * 0.022), -0.042, 0.168 - i * 0.006);
        foot.add(toe);
      }
    } else {
      // Rounded athletic rubber sole rim
      const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.115, 4, 8), darkMat);
      sole.rotation.x = Math.PI / 2;
      sole.scale.set(1.06, 1, 0.24);
      sole.position.set(0, -0.049, 0.052);
      foot.add(sole);
    }

    return { hip, knee, foot };
  };

  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  let weaponObjR: THREE.Group | null = null;
  let weaponObjL: THREE.Group | null = null;

  const disposeGroup = (grp: THREE.Group | null) => {
    if (!grp) return;
    grp.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material.dispose();
      }
    });
  };

  const setWeapon = (weapon: WeaponId) => {
    if (weaponObjR) {
      weaponMount.remove(weaponObjR);
      disposeGroup(weaponObjR);
      weaponObjR = null;
    }
    if (weaponObjL) {
      weaponMountL.remove(weaponObjL);
      disposeGroup(weaponObjL);
      weaponObjL = null;
    }
    const builtR = buildWeaponMesh(weapon, false);
    if (builtR) {
      weaponObjR = builtR;
      weaponMount.add(builtR);
    }
    const builtL = buildWeaponMesh(weapon, true);
    if (builtL) {
      weaponObjL = builtL;
      weaponMountL.add(builtL);
    }
  };

  const setCostume = (idx: number) => {
    const costume: CharacterCostume = spec.costumes[idx] ?? spec.costumes[0];
    if (!costume) return;
    primaryMaterials.forEach((m) => m.color.set(costume.primary));
    secondaryMaterials.forEach((m) => m.color.set(costume.secondary));
    accentMaterials.forEach((m) => m.color.set(costume.accent));
    if (costume.emissive) {
      emissiveMaterials.forEach((m) => {
        m.color.set(costume.emissive!);
        m.emissive.set(costume.emissive!);
      });
    }
  };

  const setHitFlash = (amount: number) => {
    const a = THREE.MathUtils.clamp(amount, 0, 1);
    for (let i = 0; i < flashMaterials.length; i++) {
      const mat = flashMaterials[i];
      if (emissiveMaterials.includes(mat) && a <= 0.01) continue;
      mat.emissive.setRGB(a * 0.85, a * 0.28, a * 0.14);
      mat.emissiveIntensity = a * 1.1;
    }
  };

  const updateEffects = (time: number) => {
    if (phoenixWingsGroup) {
      phoenixWingsGroup.rotation.x = Math.sin(time * 2.2) * 0.08;
    }
    if (emissiveMaterials.length && spec.emissiveColor) {
      const pulse = 1.0 + Math.sin(time * 4.5) * 0.35;
      emissiveMaterials.forEach((m) => {
        m.emissiveIntensity = pulse;
      });
    }
  };

  const dispose = () => {
    setWeapon('none');
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material.dispose();
      }
    });
  };

  setCostume(costumeIndex);

  return {
    root,
    hips,
    torso,
    chest,
    head,
    shoulderL: armL.shoulder,
    elbowL: armL.elbow,
    handL: armL.hand,
    shoulderR: armR.shoulder,
    elbowR: armR.elbow,
    handR: armR.hand,
    hipL: legL.hip,
    kneeL: legL.knee,
    footL: legL.foot,
    hipR: legR.hip,
    kneeR: legR.knee,
    footR: legR.foot,
    weaponMount,
    weaponMountL,
    electricAuraGroup,
    phoenixWingsGroup,
    contactShadow,
    flashMaterials,
    primaryMaterials,
    secondaryMaterials,
    accentMaterials,
    emissiveMaterials,
    baseColors,
    setWeapon,
    setCostume,
    setHitFlash,
    updateEffects,
    dispose,
  };
}

export interface RefereeRig {
  root: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  torso: THREE.Group;
  dispose: () => void;
}

export function createRefereeRig(contactShadowTex: THREE.CanvasTexture): RefereeRig {
  const micro = getMicroTextures();
  const root = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0x202329,
    map: micro.fabric,
    bumpMap: micro.fabricBump,
    bumpScale: 0.012,
    roughness: 0.78,
    metalness: 0.06,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x111318, bumpMap: micro.fabricBump, bumpScale: 0.01, roughness: 0.84 });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8926d,
    map: micro.skin,
    bumpMap: micro.skinBump,
    bumpScale: 0.008,
    roughness: 0.58,
    clearcoat: 0.08,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x12141a,
    bumpMap: micro.leatherBump,
    bumpScale: 0.012,
    roughness: 0.36,
    metalness: 0.14,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Sculpted tapered legs + knees + shoes
  for (const s of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.062, 0.42, 12), pantsMat);
    thigh.position.set(s * 0.105, 0.68, 0);
    thigh.castShadow = true;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), pantsMat);
    knee.position.set(s * 0.105, 0.46, 0);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.044, 0.4, 12), pantsMat);
    shin.position.set(s * 0.105, 0.25, 0);
    shin.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.13, 6, 8), gloveMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(1.05, 1, 0.68);
    shoe.position.set(s * 0.105, 0.04, 0.05);
    shoe.castShadow = true;
    root.add(thigh, knee, shin, shoe);
  }

  const torso = new THREE.Group();
  torso.position.y = 0.9;
  root.add(torso);

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10), pantsMat);
  pelvis.scale.set(1.05, 0.58, 0.72);
  torso.add(pelvis);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.158, 0.48, 14), shirtMat);
  chest.scale.set(1.05, 1, 0.65);
  chest.position.y = 0.26;
  chest.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.06, 12), shirtMat);
  collar.position.y = 0.5;
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.02), stripeMat);
  badge.position.set(0.095, 0.36, 0.125);
  torso.add(chest, collar, badge);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.1, 10), skinMat);
  neck.position.y = 0.54;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 14), skinMat);
  head.scale.set(0.94, 1.06, 0.98);
  head.position.y = 0.68;
  head.castShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), skinMat);
  nose.position.set(0, 0.665, 0.132);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.138, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), hairMat);
  cap.position.y = 0.705;
  const refJaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 8), skinMat);
  refJaw.scale.set(0.92, 0.82, 0.94);
  refJaw.position.set(0, 0.618, 0.038);
  torso.add(neck, head, refJaw, nose, cap);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), new THREE.MeshBasicMaterial({ color: 0x18181b }));
    eye.position.set(s * 0.042, 0.695, 0.118);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.036, 4, 6), hairMat);
    brow.rotation.z = Math.PI / 2 + s * -0.08;
    brow.position.set(s * 0.042, 0.718, 0.125);
    torso.add(eye, brow);
  }

  const buildRefArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.235, 0.44, 0);
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), shirtMat);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.16, 10), shirtMat);
    sleeve.position.y = -0.09;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.14, 10), skinMat);
    upper.position.y = -0.2;
    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skinMat);
    elbowCap.position.y = -0.26;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.22, 10), skinMat);
    forearm.position.y = -0.37;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), gloveMat);
    hand.scale.set(0.85, 1.05, 0.95);
    hand.position.y = -0.49;
    arm.add(deltoid, sleeve, upper, elbowCap, forearm, hand);
    torso.add(arm);
    return arm;
  };
  const armL = buildRefArm(-1);
  const armR = buildRefArm(1);

  return {
    root,
    armL,
    armR,
    torso,
    dispose: () => {
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
    },
  };
}
