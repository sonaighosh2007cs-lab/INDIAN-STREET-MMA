import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { updateShowcaseRigAnimation } from '../game/animationController';
import { createFighterRig, FighterRig } from '../game/characterModel';
import { CHARACTER_ROSTER } from '../game/roster';
import { FighterId, FightingStyleId, PreviewAnimationId, WeaponId } from '../game/types';

export interface CharacterShowcaseHandle {
  rotateBy: (deltaYaw: number) => void;
  zoomBy: (deltaZ: number) => void;
  resetView: () => void;
}

interface CharacterShowcase3DProps {
  fighterId: FighterId;
  costumeIndex: number;
  weapon: WeaponId;
  style: FightingStyleId;
  previewAnim: PreviewAnimationId;
  locked: boolean;
}

function makeRadialShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const CharacterShowcase3D = forwardRef<CharacterShowcaseHandle, CharacterShowcase3DProps>(
  function CharacterShowcase3D(
    { fighterId, costumeIndex, weapon, style, previewAnim, locked },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const propsRef = useRef({ fighterId, costumeIndex, weapon, style, previewAnim, locked });
    propsRef.current = { fighterId, costumeIndex, weapon, style, previewAnim, locked };

    const stateRef = useRef({
      yaw: 0.25,
      targetYaw: 0.25,
      zoomDist: 3.35,
      targetZoom: 3.35,
      introProgress: 0,
      currentFighterId: null as FighterId | null,
      rig: null as FighterRig | null,
      scene: null as THREE.Scene | null,
      shadowTex: null as THREE.CanvasTexture | null,
      rimLight: null as THREE.DirectionalLight | null,
      ringMat: null as THREE.MeshStandardMaterial | null,
    });

    useImperativeHandle(ref, () => ({
      rotateBy: (deltaYaw: number) => {
        stateRef.current.targetYaw += deltaYaw;
      },
      zoomBy: (deltaZ: number) => {
        stateRef.current.targetZoom = THREE.MathUtils.clamp(
          stateRef.current.targetZoom + deltaZ,
          1.95,
          4.8
        );
      },
      resetView: () => {
        stateRef.current.targetYaw = 0.22;
        stateRef.current.targetZoom = 3.35;
      },
    }));

    // Mount isolated WebGL turntable once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        try {
          const probe = document.createElement('canvas').getContext('webgl2');
          if (!probe) return true;
          const ext = probe.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
          const gpu = String(probe.getParameter(param));
          probe.getExtension('WEBGL_lose_context')?.loseContext();
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return true;
        }
      })();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: true,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth || 640, container.clientHeight || 480);
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0b0d12);
      scene.fog = new THREE.FogExp2(0x0b0d12, 0.085);

      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(
        38,
        (container.clientWidth || 640) / Math.max(1, container.clientHeight || 480),
        0.1,
        40
      );
      camera.position.set(0, 1.35, 3.6);

      // Cinematic 3-point studio lighting
      const hemi = new THREE.HemisphereLight(0xc8ddff, 0x1a1e28, 0.88);
      scene.add(hemi);

      const key = new THREE.DirectionalLight(0xfff1d6, 2.3);
      key.position.set(2.8, 4.6, 3.6);
      key.castShadow = !isSoftwareGl;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.bias = -0.0004;
      scene.add(key);

      const fill = new THREE.DirectionalLight(0x93c5fd, 0.9);
      fill.position.set(-3.2, 2.4, 2.2);
      scene.add(fill);

      const rim = new THREE.DirectionalLight(0xf59e0b, 1.85);
      rim.position.set(0.4, 2.8, -3.5);
      scene.add(rim);

      // Dark metallic podium turntable
      const stageBase = new THREE.Mesh(
        new THREE.CylinderGeometry(1.45, 1.65, 0.18, 48),
        new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.38, metalness: 0.72 })
      );
      stageBase.position.y = -0.09;
      stageBase.receiveShadow = true;
      scene.add(stageBase);

      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.8,
      });
      const accentRing = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.025, 10, 64), ringMat);
      accentRing.rotation.x = Math.PI / 2;
      accentRing.position.y = 0.005;
      scene.add(accentRing);

      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.0, 48),
        new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.008;
      scene.add(innerRing);

      // Subtle atmospheric backdrop ring halo
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(2.0, 2.08, 48),
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
        })
      );
      halo.position.set(0, 1.4, -2.5);
      scene.add(halo);

      const shadowTex = makeRadialShadowTexture();
      stateRef.current.scene = scene;
      stateRef.current.shadowTex = shadowTex;
      stateRef.current.rimLight = rim;
      stateRef.current.ringMat = ringMat;

      // Drag/touch/pinch interaction
      let dragging = false;
      let lastX = 0;
      let lastPinchDist = 0;

      const dom = renderer.domElement;
      const onPointerDown = (e: PointerEvent) => {
        dragging = true;
        lastX = e.clientX;
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        stateRef.current.targetYaw += dx * 0.011;
      };
      const onPointerUp = () => {
        dragging = false;
      };
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        stateRef.current.targetZoom = THREE.MathUtils.clamp(
          stateRef.current.targetZoom + e.deltaY * 0.0022,
          1.95,
          4.8
        );
      };
      const onTouchMove = (e: TouchEvent) => {
        if (e.touches.length === 2) {
          const d = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          if (lastPinchDist > 0) {
            stateRef.current.targetZoom = THREE.MathUtils.clamp(
              stateRef.current.targetZoom - (d - lastPinchDist) * 0.006,
              1.95,
              4.8
            );
          }
          lastPinchDist = d;
        }
      };
      const onTouchEnd = () => {
        lastPinchDist = 0;
      };
      const onResize = () => {
        const w = container.clientWidth || 640;
        const h = Math.max(1, container.clientHeight || 480);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      dom.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      dom.addEventListener('wheel', onWheel, { passive: false });
      dom.addEventListener('touchmove', onTouchMove, { passive: true });
      dom.addEventListener('touchend', onTouchEnd);
      window.addEventListener('resize', onResize);
      const ro =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(() => onResize())
          : null;
      ro?.observe(container);

      let frameId = 0;
      let disposed = false;
      let lastTime = performance.now();
      let elapsed = 0;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) return;
            const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
            else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      };

      const swapCharacterIfNeeded = () => {
        const cur = propsRef.current;
        if (stateRef.current.currentFighterId === cur.fighterId) return;

        if (stateRef.current.rig) {
          scene.remove(stateRef.current.rig.root);
          stateRef.current.rig.dispose();
          stateRef.current.rig = null;
        }
        const rig = createFighterRig(cur.fighterId, shadowTex, cur.costumeIndex);
        rig.setWeapon(cur.weapon);
        scene.add(rig.root);
        stateRef.current.rig = rig;
        stateRef.current.currentFighterId = cur.fighterId;
        stateRef.current.introProgress = 0;
        stateRef.current.targetYaw = 0.25;

        const accent = new THREE.Color(CHARACTER_ROSTER[cur.fighterId].portraitAccent);
        rim.color.copy(accent);
        ringMat.color.copy(accent);
        ringMat.emissive.copy(accent);
        halo.material.color.copy(accent);
      };

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        elapsed += dt;

        swapCharacterIfNeeded();

        const st = stateRef.current;
        const cur = propsRef.current;
        st.introProgress = Math.min(1, st.introProgress + dt * 2.2);
        const introEase = 1 - Math.pow(1 - st.introProgress, 3);

        st.yaw = THREE.MathUtils.damp(st.yaw, st.targetYaw, 8, dt);
        st.zoomDist = THREE.MathUtils.damp(st.zoomDist, st.targetZoom, 7, dt);

        if (st.rig) {
          st.rig.root.rotation.y = st.yaw;
          st.rig.root.scale.setScalar(0.92 + 0.08 * introEase);
          updateShowcaseRigAnimation(
            st.rig,
            cur.previewAnim,
            cur.style,
            cur.weapon !== 'none',
            elapsed,
            dt
          );
          // Subtle dim look when previewing locked fighter
          ringMat.emissiveIntensity = cur.locked ? 0.25 : 0.85;
        }

        // Smooth camera swoop on fighter change
        const camZ = st.zoomDist + (1 - introEase) * 0.65;
        const camY = THREE.MathUtils.lerp(1.52, 1.18, (st.zoomDist - 1.95) / 2.85);
        camera.position.set(0, camY, camZ);
        camera.lookAt(0, 1.02, 0);

        renderer.render(scene, camera);

        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      };

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        dom.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('wheel', onWheel);
        dom.removeEventListener('touchmove', onTouchMove);
        dom.removeEventListener('touchend', onTouchEnd);
        window.removeEventListener('resize', onResize);
        ro?.disconnect();
        if (stateRef.current.rig) {
          stateRef.current.rig.dispose();
          stateRef.current.rig = null;
        }
        shadowTex.dispose();
        renderer.dispose();
        if (dom.parentNode === container) container.removeChild(dom);
      };
    }, []);

    // Live updates to costume and weapon on the active 3D showcase rig
    useEffect(() => {
      if (stateRef.current.rig && stateRef.current.currentFighterId === fighterId) {
        stateRef.current.rig.setCostume(costumeIndex);
      }
    }, [fighterId, costumeIndex]);

    useEffect(() => {
      if (stateRef.current.rig && stateRef.current.currentFighterId === fighterId) {
        stateRef.current.rig.setWeapon(weapon);
      }
    }, [fighterId, weapon]);

    return (
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing touch-none"
        aria-label={`3D model preview of ${CHARACTER_ROSTER[fighterId].name}`}
      />
    );
  }
);
