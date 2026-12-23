import * as THREE from 'three';
import { OCTAGON_FLOOR_Y, OCTAGON_RADIUS, STREET_RADIUS } from './constants';
import { ProceduralTextureSet } from './textures';

export interface ArenaHandle {
  group: THREE.Group;
  updateCrowd: (time: number, excitement: number) => void;
  dispose: () => void;
}

interface CrowdInstanceState {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  phase: number;
}

function buildInstancedSpectators(
  positions: CrowdInstanceState[],
  palette: number[]
): { group: THREE.Group; update: (time: number, excitement: number) => void } {
  const group = new THREE.Group();
  const count = positions.length;

  const bodyGeo = new THREE.CapsuleGeometry(0.21, 0.56, 4, 8);
  const headGeo = new THREE.SphereGeometry(0.16, 8, 8);
  const armGeo = new THREE.BoxGeometry(0.11, 0.42, 0.11);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.02 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xc28e69, roughness: 0.78 });
  const armMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });

  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const heads = new THREE.InstancedMesh(headGeo, headMat, count);
  const arms = new THREE.InstancedMesh(armGeo, armMat, count);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const p = positions[i];
    color.setHex(palette[i % palette.length]);
    bodies.setColorAt(i, color);
    arms.setColorAt(i, color);
    const skinTint = i % 3 === 0 ? 0xc8926d : i % 3 === 1 ? 0xa8714f : 0xd5a480;
    color.setHex(skinTint);
    heads.setColorAt(i, color);

    dummy.position.set(p.x, p.y + 0.52 * p.scale, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.setScalar(p.scale);
    dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, p.y + 1.05 * p.scale, p.z);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x + Math.cos(p.rotY) * 0.24 * p.scale, p.y + 0.84 * p.scale, p.z - Math.sin(p.rotY) * 0.24 * p.scale);
    dummy.updateMatrix();
    arms.setMatrixAt(i, dummy.matrix);
  }

  bodies.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  arms.instanceMatrix.needsUpdate = true;
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
  if (arms.instanceColor) arms.instanceColor.needsUpdate = true;
  bodies.frustumCulled = false;
  heads.frustumCulled = false;
  arms.frustumCulled = false;

  group.add(bodies, heads, arms);

  const update = (time: number, excitement: number) => {
    const ex = THREE.MathUtils.clamp(excitement, 0, 1);
    const speed = 3.2 + ex * 6.5;
    const bounceAmp = 0.04 + ex * 0.14;
    for (let i = 0; i < count; i++) {
      const p = positions[i];
      const wave = Math.sin(time * speed + p.phase);
      const lift = Math.max(0, wave) * bounceAmp;

      dummy.position.set(p.x, p.y + 0.52 * p.scale + lift, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 1.05 * p.scale + lift, p.z);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);

      const armRaise = ex > 0.25 ? Math.abs(wave) * 0.34 : Math.max(0, wave) * 0.1;
      dummy.position.set(
        p.x + Math.cos(p.rotY) * 0.25 * p.scale,
        p.y + (0.86 + armRaise) * p.scale + lift,
        p.z - Math.sin(p.rotY) * 0.25 * p.scale
      );
      dummy.rotation.set(0, p.rotY, ex > 0.3 ? -0.35 : 0);
      dummy.updateMatrix();
      arms.setMatrixAt(i, dummy.matrix);
    }
    bodies.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    arms.instanceMatrix.needsUpdate = true;
  };

  return { group, update };
}

export function createStreetArena(textures: ProceduralTextureSet): ArenaHandle {
  const group = new THREE.Group();

  // Wide extending Indian asphalt ground (prevents floating void)
  const groundGeo = new THREE.PlaneGeometry(110, 110);
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.streetRoad,
    bumpMap: textures.streetRoadBump,
    bumpScale: 0.03,
    roughness: 0.9,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Subtle painted street circle marking fight zone
  const ringMark = new THREE.Mesh(
    new THREE.RingGeometry(STREET_RADIUS - 0.18, STREET_RADIUS + 0.06, 48),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  ringMark.rotation.x = -Math.PI / 2;
  ringMark.position.y = 0.025;
  group.add(ringMark);

  // Sidewalks framing Kolkata/Delhi narrow street
  const swMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    roughness: 0.88,
    metalness: 0.02,
  });
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(58, 0.22, 4.4), swMat);
    sw.position.set(0, 0.11, side * 11.4);
    sw.receiveShadow = true;
    group.add(sw);
  }

  // Heritage Kolkata/Delhi buildings lining both sides of the street
  const facades = [textures.facadeWarm, textures.facadeTerracotta, textures.facadeMint];
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b3630, roughness: 0.92 });
  const balconyMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.65, metalness: 0.45 });

  for (let i = -3; i <= 3; i++) {
    for (const side of [-1, 1]) {
      if (i === 0 && side === 1) continue; // open sightline for camera framing
      const bWidth = 7.4;
      const bHeight = 8.4 + ((Math.abs(i * 3 + side) % 3) * 2.2);
      const bDepth = 5.4;
      const tex = facades[(Math.abs(i * 2 + (side > 0 ? 1 : 0))) % facades.length];
      const wallMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.03 });
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bWidth, bHeight, bDepth), wallMat);
      bldg.position.set(i * 8.1, bHeight / 2, side * 15.6);
      bldg.castShadow = true;
      bldg.receiveShadow = true;
      group.add(bldg);

      // Parapet / roof ledge
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(bWidth + 0.3, 0.38, bDepth + 0.3), roofMat);
      parapet.position.set(i * 8.1, bHeight + 0.18, side * 15.6);
      group.add(parapet);

      // Iron balcony on first floor
      const balc = new THREE.Mesh(new THREE.BoxGeometry(bWidth * 0.72, 0.16, 1.0), balconyMat);
      balc.position.set(i * 8.1, 3.8, side * 12.6);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(bWidth * 0.72, 0.75, 0.08), balconyMat);
      rail.position.set(i * 8.1, 4.25, side * 12.15);
      group.add(balc, rail);
    }
  }

  // Iconic Tea Stall ("চা দোকান / CHAI")
  const stallGroup = new THREE.Group();
  stallGroup.position.set(-4.2, 0, -10.8);
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x6b3f1d, roughness: 0.78 });
  const awningMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 1.2), counterMat);
  counter.position.y = 0.52;
  counter.castShadow = true;
  counter.receiveShadow = true;
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 2.0), awningMat);
  awning.position.set(0, 2.55, 0.3);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.95, 0.12),
    new THREE.MeshStandardMaterial({
      map: textures.chaiSign,
      roughness: 0.5,
      emissive: new THREE.Color(0x7c2d12),
      emissiveIntensity: 0.35,
    })
  );
  sign.position.set(0, 3.1, 0.45);
  stallGroup.add(counter, awning, sign);
  for (const px of [-1.55, 1.55]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 8), balconyMat);
    post.position.set(px, 1.25, 0.9);
    stallGroup.add(post);
  }
  // Brass kettle on counter
  const kettle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, 0.26, 12),
    new THREE.MeshStandardMaterial({ color: 0xd99b26, metalness: 0.85, roughness: 0.25 })
  );
  kettle.position.set(-0.6, 1.18, 0.1);
  stallGroup.add(kettle);
  group.add(stallGroup);

  // Classic Auto-Rickshaw silhouette parked along the side
  const autoGroup = new THREE.Group();
  autoGroup.position.set(7.8, 0, -9.8);
  autoGroup.rotation.y = -0.3;
  const greenBody = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45, metalness: 0.22 });
  const yellowTop = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.52, metalness: 0.1 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 1.25), greenBody);
  chassis.position.y = 0.62;
  chassis.castShadow = true;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 1.22), yellowTop);
  canopy.position.set(-0.08, 1.38, 0);
  canopy.castShadow = true;
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const wFront = new THREE.Mesh(wheelGeo, tireMat);
  wFront.position.set(0.88, 0.24, 0);
  const wBL = new THREE.Mesh(wheelGeo, tireMat);
  wBL.position.set(-0.78, 0.24, 0.62);
  const wBR = new THREE.Mesh(wheelGeo, tireMat);
  wBR.position.set(-0.78, 0.24, -0.62);
  autoGroup.add(chassis, canopy, wFront, wBL, wBR);
  group.add(autoGroup);

  // Streetlight poles & sagging overhead electric wires
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2f333a, metalness: 0.65, roughness: 0.48 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a3 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x111215 });

  const polePositions: THREE.Vector3[] = [];
  for (const px of [-12, 0, 12]) {
    for (const side of [-1, 1]) {
      if (px === 0 && side === 1) continue;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 6.8, 8), poleMat);
      pole.position.set(px, 3.4, side * 9.8);
      pole.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.6), poleMat);
      arm.position.set(px, 6.65, side * 9.1);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.55), bulbMat);
      lamp.position.set(px, 6.58, side * 8.45);
      group.add(pole, arm, lamp);
      polePositions.push(new THREE.Vector3(px, 6.1, side * 9.8));
    }
  }

  // Sagging cables across the street
  const wirePairs: [THREE.Vector3, THREE.Vector3][] = [
    [new THREE.Vector3(-12, 6.1, -9.8), new THREE.Vector3(0, 6.1, -9.8)],
    [new THREE.Vector3(0, 6.1, -9.8), new THREE.Vector3(12, 6.1, -9.8)],
    [new THREE.Vector3(-12, 6.1, -9.8), new THREE.Vector3(-12, 6.1, 9.8)],
    [new THREE.Vector3(12, 6.1, -9.8), new THREE.Vector3(12, 6.1, 9.8)],
    [new THREE.Vector3(-12, 5.7, 9.8), new THREE.Vector3(12, 5.7, 9.8)],
  ];
  wirePairs.forEach(([a, b]) => {
    const mid = new THREE.Vector3().lerpVectors(a, b, 0.5);
    mid.y -= 1.05;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.024, 4, false), wireMat);
    group.add(tube);
  });

  // Circular animated Bengali street crowd (leave camera gap clear on +Z)
  const crowdStates: CrowdInstanceState[] = [];
  const count = 34;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    // Slight gap near front camera (+Z) so camera never clips a spectator's back
    if (Math.sin(angle) > 0.78 && Math.abs(Math.cos(angle)) < 0.45) continue;
    const r = STREET_RADIUS + 1.35 + (i % 2) * 0.75;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    crowdStates.push({
      x,
      y: 0,
      z,
      rotY: Math.atan2(-x, -z),
      scale: 0.92 + (i % 5) * 0.04,
      phase: i * 0.73,
    });
  }

  const crowd = buildInstancedSpectators(crowdStates, [
    0xf59e0b, 0x0284c7, 0xdc2626, 0x16a34a, 0xe2e8f0, 0x9333ea, 0xea580c,
  ]);
  group.add(crowd.group);

  return {
    group,
    updateCrowd: crowd.update,
    dispose: () => {
      group.traverse((obj) => {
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

export function createOctagonArena(textures: ProceduralTextureSet): ArenaHandle {
  const group = new THREE.Group();

  // Dark stadium floor surrounding the raised octagon platform
  const floorGeo = new THREE.CircleGeometry(46, 48);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.84,
    metalness: 0.14,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Raised octagonal platform base
  const platformRadius = OCTAGON_RADIUS + 0.85;
  const skirtGeo = new THREE.CylinderGeometry(platformRadius, platformRadius + 0.35, OCTAGON_FLOOR_Y, 8);
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.62,
    metalness: 0.25,
  });
  const skirt = new THREE.Mesh(skirtGeo, skirtMat);
  skirt.rotation.y = Math.PI / 8;
  skirt.position.y = OCTAGON_FLOOR_Y / 2;
  skirt.receiveShadow = true;
  skirt.castShadow = true;
  group.add(skirt);

  // Apron trim ring
  const trimGeo = new THREE.CylinderGeometry(platformRadius + 0.06, platformRadius + 0.06, 0.12, 8);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.36,
    metalness: 0.68,
  });
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.rotation.y = Math.PI / 8;
  trim.position.y = OCTAGON_FLOOR_Y - 0.04;
  group.add(trim);

  // Canvas fighting mat surface
  const matGeo = new THREE.CircleGeometry(platformRadius - 0.04, 8);
  matGeo.rotateZ(Math.PI / 8);
  const matMesh = new THREE.Mesh(
    matGeo,
    new THREE.MeshStandardMaterial({
      map: textures.octagonMat,
      roughness: 0.88,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  matMesh.rotation.x = -Math.PI / 2;
  matMesh.position.y = OCTAGON_FLOOR_Y + 0.005;
  matMesh.receiveShadow = true;
  group.add(matMesh);

  // 8 corner posts, padded corners, top/bottom rails & diamond chain-link fence panels
  const cageHeight = 1.72;
  const fenceRadius = OCTAGON_RADIUS + 0.28;
  const postMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.36, metalness: 0.72 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.3 });
  const fenceMat = new THREE.MeshStandardMaterial({
    map: textures.cageMesh,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.48,
    metalness: 0.62,
  });
  const padColors = [0xdc2626, 0x1e293b, 0x2563eb, 0x1e293b, 0xdc2626, 0x1e293b, 0x2563eb, 0x1e293b];

  const corners: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    corners.push(new THREE.Vector3(Math.cos(a) * fenceRadius, OCTAGON_FLOOR_Y, Math.sin(a) * fenceRadius));
  }

  for (let i = 0; i < 8; i++) {
    const c = corners[i];
    const next = corners[(i + 1) % 8];

    // Corner structural post
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, cageHeight + 0.12, 10), postMat);
    post.position.set(c.x, OCTAGON_FLOOR_Y + cageHeight / 2, c.z);
    post.castShadow = true;
    group.add(post);

    // Padded vertical corner bumper
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.145, cageHeight - 0.18, 10),
      new THREE.MeshStandardMaterial({ color: padColors[i], roughness: 0.56, metalness: 0.08 })
    );
    pad.position.set(c.x * 0.985, OCTAGON_FLOOR_Y + cageHeight / 2, c.z * 0.985);
    group.add(pad);

    // Side panel geometry
    const mid = new THREE.Vector3().lerpVectors(c, next, 0.5);
    const segLen = c.distanceTo(next);
    const yaw = Math.atan2(next.x - c.x, next.z - c.z);

    // Lower & top padded rails
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, segLen, 10), railMat);
    topRail.rotation.z = Math.PI / 2;
    topRail.position.set(mid.x, OCTAGON_FLOOR_Y + cageHeight, mid.z);
    topRail.rotation.y = yaw + Math.PI / 2;
    group.add(topRail);

    const botRail = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, segLen, 8), railMat);
    botRail.rotation.z = Math.PI / 2;
    botRail.position.set(mid.x, OCTAGON_FLOOR_Y + 0.08, mid.z);
    botRail.rotation.y = yaw + Math.PI / 2;
    group.add(botRail);

    // Fence mesh panel
    // Make the front side slightly lower opacity? No, alphaTest keeps the mat crystal clear through the diamonds!
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(segLen, cageHeight - 0.1), fenceMat);
    panel.position.set(mid.x, OCTAGON_FLOOR_Y + cageHeight / 2, mid.z);
    panel.rotation.y = yaw + Math.PI / 2;
    group.add(panel);
  }

  // Overhead octagonal lighting truss rig
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x272a30, metalness: 0.85, roughness: 0.3 });
  const lampGlow = new THREE.MeshBasicMaterial({ color: 0xfff3d6 });
  const trussY = 6.9;
  const trussRing = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.16, 8, 8), trussMat);
  trussRing.rotation.x = Math.PI / 2;
  trussRing.rotation.z = Math.PI / 8;
  trussRing.position.y = trussY;
  group.add(trussRing);

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const lx = Math.cos(a) * 6.4;
    const lz = Math.sin(a) * 6.4;
    const lightPod = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 0.42), trussMat);
    lightPod.position.set(lx, trussY - 0.22, lz);
    lightPod.lookAt(0, OCTAGON_FLOOR_Y, 0);
    const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.28), lampGlow);
    bulb.position.set(0, 0, 0.22);
    lightPod.add(bulb);
    group.add(lightPod);
  }

  // Subtle vertical volumetric light sheen cones overhead
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffefd2,
    transparent: true,
    opacity: 0.045,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mainBeam = new THREE.Mesh(new THREE.ConeGeometry(7.2, 6.2, 24, 1, true), beamMat);
  mainBeam.position.y = 3.9;
  group.add(mainBeam);

  // Tiered stadium seating & animated spectators (168 fans!)
  const tierMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.88, metalness: 0.08 });
  const crowdStates: CrowdInstanceState[] = [];
  for (let tier = 0; tier < 3; tier++) {
    const r = 10.6 + tier * 2.55;
    const y = tier * 1.15;
    const step = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.2, r + 1.2, 0.9 + tier * 1.1, 24, 1, true), tierMat);
    step.position.y = (0.9 + tier * 1.1) / 2;
    group.add(step);

    const seats = 44 + tier * 12;
    for (let s = 0; s < seats; s++) {
      const a = (s / seats) * Math.PI * 2;
      const sx = Math.cos(a) * r;
      const sz = Math.sin(a) * r;
      crowdStates.push({
        x: sx,
        y: y + 0.35,
        z: sz,
        rotY: Math.atan2(-sx, -sz),
        scale: 0.9 + ((s + tier) % 4) * 0.04,
        phase: (s * 0.52 + tier * 1.3),
      });
    }
  }

  const crowd = buildInstancedSpectators(crowdStates, [
    0xe11d48, 0x2563eb, 0xf59e0b, 0x10b981, 0x64748b, 0xf8fafc, 0x9333ea,
  ]);
  group.add(crowd.group);

  // Subtle LED ring banner strip wrapped along outer rim
  const banner = new THREE.Mesh(
    new THREE.CylinderGeometry(9.2, 9.2, 0.38, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide })
  );
  banner.position.y = 0.28;
  group.add(banner);

  return {
    group,
    updateCrowd: crowd.update,
    dispose: () => {
      group.traverse((obj) => {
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
