import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  srgb = true,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTextureSet {
  streetRoad: THREE.CanvasTexture;
  streetRoadBump: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  facadeWarm: THREE.CanvasTexture;
  facadeTerracotta: THREE.CanvasTexture;
  facadeMint: THREE.CanvasTexture;
  chaiSign: THREE.CanvasTexture;
  shopShutter: THREE.CanvasTexture;
  octagonMat: THREE.CanvasTexture;
  cageMesh: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // 1. Indian Street Road Asphalt (weathered, dusty shoulders, faded lane dashes)
  const [roadC, roadCtx] = makeCanvas(512, 512);
  roadCtx.fillStyle = '#313338';
  roadCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 38 + Math.floor(Math.random() * 34);
    roadCtx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    roadCtx.fillRect(x, y, 2, 2);
  }
  // Dusty warm patches
  for (let i = 0; i < 18; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    const gr = 30 + Math.random() * 75;
    const grad = roadCtx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    grad.addColorStop(0, 'rgba(130, 108, 82, 0.24)');
    grad.addColorStop(1, 'rgba(130, 108, 82, 0)');
    roadCtx.fillStyle = grad;
    roadCtx.beginPath();
    roadCtx.arc(gx, gy, gr, 0, Math.PI * 2);
    roadCtx.fill();
  }
  // Faded center dashed markings
  roadCtx.fillStyle = 'rgba(235, 224, 198, 0.42)';
  for (let y = 16; y < 512; y += 96) {
    roadCtx.fillRect(250, y, 12, 54);
  }
  // Cracks
  roadCtx.strokeStyle = 'rgba(18, 19, 22, 0.65)';
  roadCtx.lineWidth = 1.6;
  for (let i = 0; i < 10; i++) {
    let cx = Math.random() * 512;
    let cy = Math.random() * 512;
    roadCtx.beginPath();
    roadCtx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 48;
      cy += (Math.random() - 0.5) * 48;
      roadCtx.lineTo(cx, cy);
    }
    roadCtx.stroke();
  }
  const streetRoad = finalizeTexture(roadC, maxAniso, true, 4, 4);

  // Road bump
  const [bumpC, bumpCtx] = makeCanvas(256, 256);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5500; i++) {
    const v = 90 + Math.floor(Math.random() * 90);
    bumpCtx.fillStyle = `rgb(${v},${v},${v})`;
    bumpCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const streetRoadBump = finalizeTexture(bumpC, maxAniso, false, 4, 4);

  // 2. Sidewalk tiles
  const [swC, swCtx] = makeCanvas(256, 256);
  swCtx.fillStyle = '#7e766b';
  swCtx.fillRect(0, 0, 256, 256);
  swCtx.strokeStyle = '#524b43';
  swCtx.lineWidth = 3;
  for (let x = 0; x <= 256; x += 64) {
    swCtx.beginPath();
    swCtx.moveTo(x, 0);
    swCtx.lineTo(x, 256);
    swCtx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    swCtx.beginPath();
    swCtx.moveTo(0, y);
    swCtx.lineTo(256, y);
    swCtx.stroke();
  }
  for (let i = 0; i < 1200; i++) {
    const v = 95 + Math.floor(Math.random() * 45);
    swCtx.fillStyle = `rgba(${v},${v - 8},${v - 16},0.25)`;
    swCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const sidewalk = finalizeTexture(swC, maxAniso, true, 6, 1.5);

  // 3. Building Facades (Kolkata/Delhi heritage stucco palettes)
  const makeFacade = (baseHex: string, trimHex: string, shutterColor: string, signText: string) => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    // Subtle plaster weathering
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.045)' : 'rgba(255,248,230,0.045)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 12 + Math.random() * 28, 6 + Math.random() * 14);
    }
    // Horizontal cornice bands
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, 0, 512, 22);
    ctx.fillRect(0, 170, 512, 14);
    ctx.fillRect(0, 336, 512, 16);

    // Upper floor shuttered windows with iron bars
    for (let floorY of [48, 210]) {
      for (let wx of [54, 196, 338]) {
        ctx.fillStyle = '#202226';
        ctx.fillRect(wx, floorY, 96, 98);
        // Wood shutters
        ctx.fillStyle = shutterColor;
        ctx.fillRect(wx - 22, floorY, 22, 98);
        ctx.fillRect(wx + 96, floorY, 22, 98);
        // Warm interior glow in some windows
        if ((wx + floorY) % 3 === 0) {
          ctx.fillStyle = 'rgba(255, 196, 110, 0.42)';
          ctx.fillRect(wx + 8, floorY + 8, 80, 82);
        }
        // Iron window grille
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 3;
        for (let bx = wx + 18; bx < wx + 90; bx += 20) {
          ctx.beginPath();
          ctx.moveTo(bx, floorY);
          ctx.lineTo(bx, floorY + 98);
          ctx.stroke();
        }
        for (let by = floorY + 28; by < floorY + 90; by += 28) {
          ctx.beginPath();
          ctx.moveTo(wx, by);
          ctx.lineTo(wx + 96, by);
          ctx.stroke();
        }
      }
    }

    // Ground floor shop signboard
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(28, 358, 456, 44);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 362, 448, 36);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(signText, 256, 388);

    // Rolled metal shutters
    for (let sx of [42, 272]) {
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(sx, 408, 196, 104);
      ctx.fillStyle = '#374151';
      for (let sy = 414; sy < 512; sy += 10) {
        ctx.fillRect(sx, sy, 196, 4);
      }
    }
    return finalizeTexture(c, maxAniso, true);
  };

  const facadeWarm = makeFacade('#c89d54', '#8f6b2e', '#1e4e5f', 'কলকাতা স্টোর • SWEETS & TEA');
  const facadeTerracotta = makeFacade('#9e4b3a', '#6d3225', '#2a5a42', 'SHARMA BOOK DEPOT • ঢাকা-দিল্লি');
  const facadeMint = makeFacade('#6f9687', '#49665c', '#5b3c28', 'BENGAL RADIO • মেরামত কেন্দ্র');

  // 4. Chai Stall Sign
  const [csC, csCtx] = makeCanvas(512, 160);
  csCtx.fillStyle = '#7c2d12';
  csCtx.fillRect(0, 0, 512, 160);
  csCtx.strokeStyle = '#f59e0b';
  csCtx.lineWidth = 8;
  csCtx.strokeRect(8, 8, 496, 144);
  csCtx.fillStyle = '#fef3c7';
  csCtx.font = 'bold 48px sans-serif';
  csCtx.textAlign = 'center';
  csCtx.fillText('চা দোকান • CHAI', 256, 78);
  csCtx.fillStyle = '#fbbf24';
  csCtx.font = 'bold 26px sans-serif';
  csCtx.fillText('HOT MASALA TEA · BENGALI SNACKS', 256, 122);
  const chaiSign = finalizeTexture(csC, maxAniso, true);

  // 5. Rolled shop shutter
  const [shC, shCtx] = makeCanvas(256, 256);
  shCtx.fillStyle = '#52525b';
  shCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 12) {
    shCtx.fillStyle = '#3f3f46';
    shCtx.fillRect(0, y, 256, 5);
    shCtx.fillStyle = '#71717a';
    shCtx.fillRect(0, y + 5, 256, 2);
  }
  const shopShutter = finalizeTexture(shC, maxAniso, true);

  // 6. Professional MMA Octagon Canvas Mat
  const [matC, matCtx] = makeCanvas(1024, 1024);
  matCtx.fillStyle = '#d4d8de';
  matCtx.fillRect(0, 0, 1024, 1024);
  // Subtle canvas weave
  for (let i = 0; i < 1024; i += 4) {
    matCtx.fillStyle = i % 8 === 0 ? 'rgba(0,0,0,0.024)' : 'rgba(255,255,255,0.03)';
    matCtx.fillRect(0, i, 1024, 2);
    matCtx.fillRect(i, 0, 2, 1024);
  }
  // Subtle scuff marks for authentic realism
  for (let i = 0; i < 24; i++) {
    const gr = matCtx.createRadialGradient(
      260 + Math.random() * 504,
      260 + Math.random() * 504,
      8,
      512,
      512,
      360
    );
    gr.addColorStop(0, 'rgba(90, 96, 108, 0.09)');
    gr.addColorStop(1, 'rgba(90, 96, 108, 0)');
    matCtx.fillStyle = gr;
    matCtx.fillRect(0, 0, 1024, 1024);
  }
  // Outer octagonal warning track
  matCtx.save();
  matCtx.translate(512, 512);
  const drawOct = (r: number, stroke: string, lw: number) => {
    matCtx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) matCtx.moveTo(x, y);
      else matCtx.lineTo(x, y);
    }
    matCtx.closePath();
    matCtx.strokeStyle = stroke;
    matCtx.lineWidth = lw;
    matCtx.stroke();
  };
  drawOct(456, '#1e293b', 42);
  drawOct(420, '#d97706', 8);
  drawOct(310, '#1e293b', 4);

  // Center championship emblem
  matCtx.beginPath();
  matCtx.arc(0, 0, 140, 0, Math.PI * 2);
  matCtx.fillStyle = '#0f172a';
  matCtx.fill();
  matCtx.lineWidth = 10;
  matCtx.strokeStyle = '#d97706';
  matCtx.stroke();

  matCtx.beginPath();
  matCtx.arc(0, 0, 114, 0, Math.PI * 2);
  matCtx.lineWidth = 3;
  matCtx.strokeStyle = '#f8fafc';
  matCtx.stroke();

  matCtx.fillStyle = '#f8fafc';
  matCtx.font = 'bold 54px sans-serif';
  matCtx.textAlign = 'center';
  matCtx.fillText('ISF', 0, -6);
  matCtx.fillStyle = '#f59e0b';
  matCtx.font = 'bold 26px sans-serif';
  matCtx.fillText('MMA OCTAGON', 0, 32);
  matCtx.fillStyle = '#cbd5e1';
  matCtx.font = 'bold 18px sans-serif';
  matCtx.fillText('CHAMPIONSHIP', 0, 62);

  // Starting fighter corner marks
  matCtx.strokeStyle = '#dc2626';
  matCtx.lineWidth = 6;
  matCtx.beginPath();
  matCtx.moveTo(-240, -52);
  matCtx.lineTo(-240, 52);
  matCtx.stroke();

  matCtx.strokeStyle = '#2563eb';
  matCtx.beginPath();
  matCtx.moveTo(240, -52);
  matCtx.lineTo(240, 52);
  matCtx.stroke();

  matCtx.restore();
  const octagonMat = finalizeTexture(matC, maxAniso, true);

  // 7. Chain-link diamond fence mesh (alpha-tested for zero sorting artifacts!)
  const [cgC, cgCtx] = makeCanvas(128, 128);
  cgCtx.clearRect(0, 0, 128, 128);
  cgCtx.strokeStyle = '#18181b';
  cgCtx.lineWidth = 7;
  cgCtx.beginPath();
  cgCtx.moveTo(0, 64);
  cgCtx.lineTo(64, 0);
  cgCtx.lineTo(128, 64);
  cgCtx.lineTo(64, 128);
  cgCtx.closePath();
  cgCtx.stroke();
  cgCtx.strokeStyle = '#3f3f46';
  cgCtx.lineWidth = 2.5;
  cgCtx.stroke();
  const cageMesh = finalizeTexture(cgC, maxAniso, true, 14, 7);

  // 8. Soft radial contact shadow
  const [shdC, shdCtx] = makeCanvas(128, 128);
  const grad = shdCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  shdCtx.fillStyle = grad;
  shdCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(shdC, maxAniso, true);

  return {
    streetRoad,
    streetRoadBump,
    sidewalk,
    facadeWarm,
    facadeTerracotta,
    facadeMint,
    chaiSign,
    shopShutter,
    octagonMat,
    cageMesh,
    contactShadow,
    dispose: () => {
      streetRoad.dispose();
      streetRoadBump.dispose();
      sidewalk.dispose();
      facadeWarm.dispose();
      facadeTerracotta.dispose();
      facadeMint.dispose();
      chaiSign.dispose();
      shopShutter.dispose();
      octagonMat.dispose();
      cageMesh.dispose();
      contactShadow.dispose();
    },
  };
}
