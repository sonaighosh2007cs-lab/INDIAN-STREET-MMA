import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArenaHandle, createOctagonArena, createStreetArena } from './arenas';
import { updateFighterRigAnimation, updateRefereeAnimation } from './animationController';
import { SoundEngine } from './audio';
import { createFighterRig, createRefereeRig, FighterRig, RefereeRig } from './characterModel';
import {
  BENGALI_CROWD_CHARACTER,
  BENGALI_CROWD_EVENTS,
  BENGALI_CROWD_NEGATIVE,
  BENGALI_CROWD_POSITIVE,
  BENGALI_PLAYER_DIALOGUE,
  BENGALI_REFEREE_CALLOUTS,
  BENGALI_REFEREE_HIT_COMPLAINT,
  BENGALI_REFEREE_WARNINGS,
  CHARACTERS,
  DEFAULT_MATCH_CONFIG,
  DIFFICULTY_SPECS,
  FEMALE_FIGHTER_IDS,
  FIGHTING_STYLES,
  GAME_MODES,
  OCTAGON_FLOOR_Y,
  OCTAGON_RADIUS,
  STREET_FLOOR_Y,
  STREET_RADIUS,
  STRIKE_TIMINGS,
  SUBMISSION_LABELS,
  TAKEDOWN_ESCAPE_DURATION,
  WEAPONS,
  strikeDisplayName,
} from './constants';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  ArenaId,
  AttackDirection,
  CameraMode,
  ControlAction,
  CrowdBubble,
  FighterId,
  FighterRuntimeState,
  FightingStyleId,
  GamePhase,
  GameSettings,
  HudSnapshot,
  MatchConfig,
  MatchStateSnapshot,
  StrikeVariant,
  SubmissionType,
  VictorySummary,
  WeaponId,
} from './types';

// Module-level pre-allocated vectors to avoid GC churn in the render loop
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _fppHeadWorld = new THREE.Vector3();
const _fppOppWorld = new THREE.Vector3();
const _fppFwd = new THREE.Vector3();
const _fppRight = new THREE.Vector3();
const _limbWorld = new THREE.Vector3();

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export class FightingGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private sound = new SoundEngine();
  private isSoftwareGl = false;

  private keyLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;

  private streetArena: ArenaHandle;
  private octagonArena: ArenaHandle;
  private activeArena: ArenaHandle;
  private referee: RefereeRig;

  private rigCache = new Map<string, FighterRig>();
  private playerRig!: FighterRig;
  private opponentRig!: FighterRig;

  private particles: Particle[] = [];
  private particleGroup = new THREE.Group();

  private config: MatchConfig = { ...DEFAULT_MATCH_CONFIG };
  private settings: GameSettings;
  private phase: GamePhase = 'title';
  private roundNumber = 1;
  private playerRoundWins = 0;
  private opponentRoundWins = 0;
  private lastRoundWinner: 'player' | 'opponent' | 'draw' | null = null;
  private lastAppliedRoundTransition = 1;
  private p1RoundStartHealth = 100;
  private p2RoundStartHealth = 100;
  private p1RoundCarryEnergy = 100;
  private p2RoundCarryEnergy = 100;
  private p1RoundHpDelta = 0;
  private p2RoundHpDelta = 0;
  private timerSeconds = 99;
  private phaseTimer = 0;
  private elapsedTime = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private crowdExcitement = 0.25;
  private lastMoveLabel = '';
  private bannerText = '';
  private bannerSubtext = '';
  private refereeCallout = '';
  private victorySummary: VictorySummary | null = null;
  private tournamentStage = 1;
  private survivalStreak = 0;

  private submissionActive = false;
  private submissionType: SubmissionType = 'armbar_style';
  private submissionAttackerIsPlayer = true;
  private submissionProgress = 18;
  private submissionEscape = 18;
  private submissionTimer = 18;

  // Exact 1.0-second takedown instant escape window (no random chance!)
  private takedownEscapeActive = false;
  private takedownEscapeTimer = 0;
  private takedownEscapeDefenderIsPlayer = false;
  private takedownAttacker: FighterRuntimeState | null = null;
  private takedownDefender: FighterRuntimeState | null = null;
  private takedownAiEscapeDelay = 99;

  // Ground mount escape progress (0..100, knocked back by attacker punches)
  private groundEscapeProgress = 0;

  // Referee hit reaction state (octagon only)
  private refereeHitTimer = 0;

  // Anti-spam fair input rate caps (seconds)
  private readonly MIN_DUEL_TAP_GAP = 0.085;
  private lastSubAtkTapTime = -10;
  private lastSubDefTapTime = -10;
  private lastGroundEscTapTime = -10;
  private crowdPosToggle = 0;
  private kickVarietyCounter = 0;
  private lastCelebrationIdx = -1;
  private lastPlayerDialogueTime = -20;
  private lastDamageVoiceTime = -20;
  private lastKnockbackVoiceTime = -20;
  private lastGetUpVoiceTime = -20;
  private lastRefComplaintTime = -20;
  private playerIdleTimer = 0;
  private lastIdleTauntTime = -20;
  private defenseMoveCycle = 0;
  private lastVoiceTimeByFighter: Record<'player' | 'opponent', number> = {
    player: -20,
    opponent: -20,
  };

  private bubbles: (CrowdBubble & { ttl: number })[] = [];
  private bubbleIdCounter = 1;

  private p1!: FighterRuntimeState;
  private p2!: FighterRuntimeState;

  // Input state (kept strictly separated so devices never overwrite/stick each other)
  private heldKeys = new Set<string>();
  private virtualMoveX = 0;
  private virtualMoveY = 0; // -1 forward, +1 backward in screen coords
  private padMoveX = 0;
  private padMoveY = 0;
  private touchBlockHeld = false;
  private tppYawOffset = 0;
  private tppPitch = 0.26;
  private fppYawOffset = 0;
  private fppPitchOffset = 0;
  private fppRoll = 0;
  private fppActive = false;
  private isPointerDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Directional input recognition buffer (for double-tap forward & back+spin)
  private lastForwardTapTime = -10;
  private lastBackwardTapTime = -10;
  private lastLateralTapTime = -10;
  private lastMoveAxisX = 0;
  private lastMoveAxisZ = 0;
  private matchElapsedSeconds = 0;

  // Mobile directional combo & double-tap gesture state (configurable timing windows)
  private readonly FWD_PUNCH_COMBO_WINDOW = 0.72;
  private readonly BACK_KICK_DOUBLE_WINDOW = 0.5;
  private readonly MIN_MOBILE_ATK_GAP = 0.085;
  private fwdPunchComboStep = 0;
  private lastFwdPunchTime = -10;
  private lastBackKickTime = -10;
  private lastMobileAtkTime = -10;
  private bufferedExplicitVariant: StrikeVariant | null = null;

  // AI state (100% delta-time driven — zero setTimeout!)
  private aiDecisionTimer = 0.25;
  private aiFootworkTimer = 0.7;
  private aiBlockTimer = 0;
  private aiReactDelayTimer = 0;
  private aiPendingDefense = false;
  private aiSubTapTimer = 0.22;
  private aiGroundEscTimer = 0.16;
  private aiGuardPosture: 'high' | 'low' = 'high';
  private aiCounterReadyTimer = 0;
  private aiForceGuardTimer = 0;
  private aiThreatMemoryTimer = 0;
  private aiComboHitPressure = 0;
  private aiPlayerHighCount = 0;
  private aiPlayerLowCount = 0;
  private aiPlayerTakedownCount = 0;
  private aiPatternDecayTimer = 0;
  private aiStyleMode: 'striker' | 'counter' | 'grappler' = 'striker';
  private aiStyleModeTimer = 4.5;
  private aiRecoveringStamina = false;
  private aiRecentMoves: string[] = [];
  private aiComboQueue: Array<{ action: ControlAction; dir?: AttackDirection }> = [];
  private aiLastAction: ControlAction | null = null;
  private aiDesiredRange = 1.7;
  private aiStrafeDir = 1;
  private aiRangeWeave = 0;

  // Loop
  private frameId = 0;
  private disposed = false;
  private lastFrameTime = 0;
  private hudEmitTimer = 0;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  constructor(
    container: HTMLElement,
    settings: GameSettings,
    onHudUpdate: (snapshot: HudSnapshot) => void
  ) {
    this.container = container;
    this.settings = settings;
    this.onHudUpdate = onHudUpdate;

    // Detect software WebGL strictly from renderer string
    this.isSoftwareGl = (() => {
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

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Studio environment reflection map
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.1, 140);
    this.camera.position.set(0, 3.2, 8.8);

    this.textures = createProceduralTextures(this.renderer);

    this.setupLighting();

    this.streetArena = createStreetArena(this.textures);
    this.octagonArena = createOctagonArena(this.textures);
    this.scene.add(this.streetArena.group);
    this.scene.add(this.octagonArena.group);
    this.activeArena = this.octagonArena;

    this.referee = createRefereeRig(this.textures.contactShadow);
    this.scene.add(this.referee.root);

    this.initParticles();
    this.scene.add(this.particleGroup);

    this.p1 = this.createFighterState('player', this.config.playerFighter, this.config.playerStyle, this.config.playerWeapon);
    this.p2 = this.createFighterState('opponent', this.config.opponentFighter, this.config.opponentStyle, this.config.opponentWeapon);
    this.syncFighterRigs();
    this.applyArenaVisuals(this.config.arena);
    this.resetPositionsForRound();

    this.sound.setMuted(settings.muted);
    this.sound.setVolume(settings.masterVolume);
    this.sound.setCrowdVolume(settings.crowdVolume ?? 0.62);
    this.sound.setPlayerVoiceVolume(settings.playerVoiceVolume ?? 0.85);
    this.sound.setRefereeVolume(settings.refereeVolume ?? 0.9);
    this.sound.setSfxVolume(settings.sfxVolume ?? 0.82);
    this.sound.setMusicVolume(settings.musicVolume ?? 0.35);
    this.sound.setVoicesEnabled(settings.voicesEnabled);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHud();

    this.lastFrameTime = performance.now();
    this.scheduleNextFrame();
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xc2dcff, 0x3b3026, 0.88);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff2dc, 2.35);
    this.keyLight.position.set(7, 13, 8);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    const d = 11;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 36;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.018;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0x96c2ff, 0.62);
    this.fillLight.position.set(-8, 6, 5);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0xffd08e, 1.35);
    this.rimLight.position.set(0, 7.5, -10);
    this.scene.add(this.rimLight);
  }

  private initParticles() {
    const geo = new THREE.SphereGeometry(0.065, 6, 6);
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.particleGroup.add(mesh);
      this.particles.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4 });
    }
  }

  private spawnImpactBurst(x: number, y: number, z: number, colorHex: number, count = 10, power = 1) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const pt = this.particles[i];
      if (pt.life <= 0) {
        pt.life = 0.28 + Math.random() * 0.22;
        pt.maxLife = pt.life;
        pt.mesh.visible = true;
        pt.mesh.position.set(x, y, z);
        pt.mesh.scale.setScalar((0.7 + Math.random() * 0.9) * power);
        const mat = pt.mesh.material as THREE.MeshBasicMaterial;
        mat.color.setHex(colorHex);
        mat.opacity = 1;
        const theta = Math.random() * Math.PI * 2;
        const spd = (1.6 + Math.random() * 3.2) * power;
        pt.vx = Math.cos(theta) * spd;
        pt.vy = 1.2 + Math.random() * 3.0 * power;
        pt.vz = Math.sin(theta) * spd;
        spawned++;
      }
    }
  }

  private getOrCreateRig(slot: 'p1' | 'p2', fighterId: FighterId, costumeIndex: number): FighterRig {
    const key = `${slot}_${fighterId}`;
    let rig = this.rigCache.get(key);
    if (!rig) {
      rig = createFighterRig(fighterId, this.textures.contactShadow, costumeIndex);
      this.rigCache.set(key, rig);
      this.scene.add(rig.root);
    } else {
      rig.setCostume(costumeIndex);
    }
    return rig;
  }

  private syncFighterRigs() {
    this.rigCache.forEach((rig) => {
      rig.root.visible = false;
      rig.head.visible = true;
      if (rig.phoenixWingsGroup) rig.phoenixWingsGroup.visible = true;
    });
    this.playerRig = this.getOrCreateRig('p1', this.p1.fighterId, this.p1.costumeIndex);
    this.playerRig.root.visible = true;
    this.playerRig.setWeapon(this.p1.weapon);

    this.opponentRig = this.getOrCreateRig('p2', this.p2.fighterId, this.p2.costumeIndex);
    this.opponentRig.root.visible = true;
    this.opponentRig.setWeapon(this.p2.weapon);

    this.syncFppVisibility(this.isFppCameraActive());
  }

  private isFppCameraActive(): boolean {
    return (
      this.config.cameraMode === 'fpp' &&
      (this.phase === 'playing' || this.phase === 'paused' || this.phase === 'round_end')
    );
  }

  private syncFppVisibility(active: boolean) {
    this.fppActive = active;
    if (this.playerRig) {
      this.playerRig.head.visible = !active;
      if (this.playerRig.phoenixWingsGroup) {
        this.playerRig.phoenixWingsGroup.visible = !active;
      }
    }
    const targetNear = active ? 0.06 : 0.1;
    if (Math.abs(this.camera.near - targetNear) > 0.001) {
      this.camera.near = targetNear;
      this.camera.updateProjectionMatrix();
    }
  }

  private applyArenaVisuals(arena: ArenaId) {
    const isOctagon = arena === 'octagon';
    this.streetArena.group.visible = !isOctagon;
    this.octagonArena.group.visible = isOctagon;
    this.activeArena = isOctagon ? this.octagonArena : this.streetArena;
    this.referee.root.visible = isOctagon;
    this.sound.setArena(arena);

    if (isOctagon) {
      this.scene.background = new THREE.Color(0x0c0e14);
      this.scene.fog = new THREE.FogExp2(0x0c0e14, 0.024);
      this.hemiLight.color.setHex(0xc8ddff);
      this.hemiLight.groundColor.setHex(0x1f2430);
      this.hemiLight.intensity = 0.85;
      this.keyLight.color.setHex(0xfff4df);
      this.keyLight.intensity = 2.45;
      this.keyLight.position.set(5, 14, 7);
      this.rimLight.color.setHex(0x60a5fa);
      this.rimLight.intensity = 1.2;
    } else {
      // Warm late-afternoon Kolkata/Delhi golden hour street atmosphere
      this.scene.background = new THREE.Color(0xd9a774);
      this.scene.fog = new THREE.FogExp2(0xd9a774, 0.022);
      this.hemiLight.color.setHex(0xffe7c2);
      this.hemiLight.groundColor.setHex(0x5b4a3a);
      this.hemiLight.intensity = 1.05;
      this.keyLight.color.setHex(0xffd79e);
      this.keyLight.intensity = 2.25;
      this.keyLight.position.set(9, 12, 10);
      this.rimLight.color.setHex(0x93c5fd);
      this.rimLight.intensity = 0.72;
    }
  }

  private getFloorY(): number {
    return this.config.arena === 'octagon' ? OCTAGON_FLOOR_Y : STREET_FLOOR_Y;
  }

  private getArenaRadius(): number {
    return this.config.arena === 'octagon' ? OCTAGON_RADIUS : STREET_RADIUS;
  }

  private createFighterState(
    id: 'player' | 'opponent',
    fighterId: FighterId,
    style: FightingStyleId,
    weapon: WeaponId,
    costumeIndex = 0
  ): FighterRuntimeState {
    const modeSpec = GAME_MODES[this.config.mode];
    const effectiveWeapon: WeaponId = modeSpec.allowWeapons ? weapon : 'none';
    return {
      id,
      fighterId,
      costumeIndex,
      style,
      weapon: effectiveWeapon,
      x: id === 'player' ? -1.85 : 1.85,
      y: this.getFloorY(),
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: id === 'player' ? Math.PI / 2 : -Math.PI / 2,
      health: 100,
      maxHealth: 100,
      energy: 100,
      maxEnergy: 100,
      state: 'idle',
      stateTime: 0,
      stateDuration: 0,
      activeStrike: null,
      strikeHitApplied: false,
      strikeComboIndex: 0,
      comboWindow: 0,
      takedownType: FIGHTING_STYLES[style].preferredTakedown,
      hitFlash: 0,
      staminaRegenDelay: 0,
      comboCount: 0,
      comboTimer: 0,
      isGrounded: true,
      isCrouching: false,
      blocking: false,
      dodgeCooldown: 0,
      dodgeDirX: 0,
      dodgeDirZ: 0,
      bufferedAction: null,
      bufferTimer: 0,
      animSeed: id === 'player' ? 0 : 2.3,
      strikesLanded: 0,
      takedownsLanded: 0,
      submissionsAttempted: 0,
      escapesCompleted: 0,
      maxCombo: 0,
      groundPos: 'guard',
      isTop: false,
      submissionType: FIGHTING_STYLES[style].preferredSubmission,
      movementPreset: this.config.movementPreset,
      animationVariation: this.config.animationVariation,
      // Future-ready disabled special power slot
      specialPower: {
        enabled: false,
        slotId: 'reserved_future_slot',
        charge: 0,
        cooldownRemaining: 0,
      },
      walkPhase: id === 'player' ? 0 : Math.PI * 0.65,
      moveLocalX: 0,
      moveLocalZ: 0,
      moveBlend: 0,
      landingTimer: 0,
      dodgeSign: 1,
      defenseMove: 'dash',
      prevIsGrounded: true,
      consecutiveHitsTaken: 0,
      accumulatedImpact: 0,
      impactDecayTimer: 0,
      consecutiveAttackBurst: 0,
      lastAttackTime: -10,
      groundPunchIndex: 0,
      celebrationVariant: 'arms_raised',
    };
  }

  private getStaminaPerf(energy: number) {
    const e = THREE.MathUtils.clamp(energy, 0, 100);
    // Smooth piecewise-linear curve matching exact stamina tiers:
    // 100%=1.00, 75%=~0.94, 50%=~0.85, 25%=~0.72, <=10%=Exhausted
    const lerpCurve = (pts: ReadonlyArray<readonly [number, number]>): number => {
      if (e >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
      if (e <= pts[0][0]) return pts[0][1];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        if (e >= x0 && e <= x1) {
          const t = (e - x0) / Math.max(0.0001, x1 - x0);
          return y0 + (y1 - y0) * t;
        }
      }
      return 1;
    };
    return {
      powerMult: lerpCurve([
        [0, 0.56],
        [10, 0.62],
        [25, 0.72],
        [50, 0.85],
        [75, 0.94],
        [100, 1.0],
      ]),
      heavyMult: lerpCurve([
        [0, 0.48],
        [10, 0.54],
        [25, 0.66],
        [50, 0.80],
        [75, 0.92],
        [100, 1.0],
      ]),
      speedMult: lerpCurve([
        [0, 0.76],
        [10, 0.80],
        [25, 0.85],
        [50, 0.91],
        [75, 0.96],
        [100, 1.0],
      ]),
      moveMult: lerpCurve([
        [0, 0.70],
        [10, 0.75],
        [25, 0.81],
        [50, 0.89],
        [75, 0.96],
        [100, 1.0],
      ]),
      isExhausted: e <= 10,
    };
  }

  private spendAttackStamina(actor: FighterRuntimeState, baseCost: number, isHeavy: boolean) {
    if (this.elapsedTime - actor.lastAttackTime < 1.35) {
      actor.consecutiveAttackBurst = Math.min(5, actor.consecutiveAttackBurst + 1);
    } else {
      actor.consecutiveAttackBurst = 0;
    }
    actor.lastAttackTime = this.elapsedTime;
    const repeatMult = 1 + actor.consecutiveAttackBurst * 0.12;
    actor.energy = Math.max(0, actor.energy - baseCost * repeatMult);
    actor.staminaRegenDelay = isHeavy ? 0.68 : 0.45;
  }

  public exportMatchState(): MatchStateSnapshot {
    return {
      roundNumber: this.roundNumber,
      playerRoundWins: this.playerRoundWins,
      opponentRoundWins: this.opponentRoundWins,
      lastRoundWinner: this.lastRoundWinner,
      lastAppliedRoundTransition: this.lastAppliedRoundTransition,
      p1Health: this.p1.health,
      p1Energy: this.p1.energy,
      p1RoundStartHealth: this.p1RoundStartHealth,
      p2Health: this.p2.health,
      p2Energy: this.p2.energy,
      p2RoundStartHealth: this.p2RoundStartHealth,
      timerSeconds: this.timerSeconds,
      matchElapsedSeconds: this.matchElapsedSeconds,
    };
  }

  public restoreMatchState(snap: MatchStateSnapshot) {
    this.roundNumber = Math.max(1, snap.roundNumber);
    this.playerRoundWins = Math.max(0, snap.playerRoundWins);
    this.opponentRoundWins = Math.max(0, snap.opponentRoundWins);
    this.lastRoundWinner = snap.lastRoundWinner;
    this.lastAppliedRoundTransition = Math.max(1, snap.lastAppliedRoundTransition);
    this.p1RoundStartHealth = THREE.MathUtils.clamp(snap.p1RoundStartHealth, 1, 100);
    this.p2RoundStartHealth = THREE.MathUtils.clamp(snap.p2RoundStartHealth, 1, 100);
    this.p1.health = THREE.MathUtils.clamp(snap.p1Health, 0, 100);
    this.p1.energy = THREE.MathUtils.clamp(snap.p1Energy, 0, 100);
    this.p2.health = THREE.MathUtils.clamp(snap.p2Health, 0, 100);
    this.p2.energy = THREE.MathUtils.clamp(snap.p2Energy, 0, 100);
    this.p1RoundCarryEnergy = this.p1.energy;
    this.p2RoundCarryEnergy = this.p2.energy;
    this.timerSeconds = Math.max(0, snap.timerSeconds);
    this.matchElapsedSeconds = Math.max(0, snap.matchElapsedSeconds);
    this.emitHud();
  }

  private resetPositionsForRound(preserveHealth = false, applyRoundCarryover = false) {
    const floorY = this.getFloorY();
    let p1Hp = preserveHealth ? this.p1.health : 100;
    let p2Hp = 100;
    let p1En = 100;
    let p2En = 100;

    if (applyRoundCarryover && this.roundNumber >= 2) {
      // Idempotency guard: NEVER apply the same round reduction twice!
      if (this.lastAppliedRoundTransition < this.roundNumber) {
        const p1Won = this.lastRoundWinner === 'player';
        const p2Won = this.lastRoundWinner === 'opponent';
        const isR2 = this.roundNumber === 2;
        const p1Drop = p1Won ? 5 : p2Won ? (isR2 ? 10 : 20) : 5;
        const p2Drop = p2Won ? 5 : p1Won ? (isR2 ? 10 : 20) : 5;

        this.p1RoundStartHealth = THREE.MathUtils.clamp(this.p1RoundStartHealth - p1Drop, 1, 100);
        this.p2RoundStartHealth = THREE.MathUtils.clamp(this.p2RoundStartHealth - p2Drop, 1, 100);
        this.p1RoundHpDelta = -p1Drop;
        this.p2RoundHpDelta = -p2Drop;
        this.lastAppliedRoundTransition = this.roundNumber;
      }
      p1Hp = this.p1RoundStartHealth;
      p2Hp = this.p2RoundStartHealth;

      // Carry forward stamina with slight between-round recovery (never auto-reset to 100%!)
      const fatigueCap = Math.max(72, 100 - (this.roundNumber - 1) * 5);
      p1En = THREE.MathUtils.clamp(this.p1RoundCarryEnergy + 12, 20, fatigueCap);
      p2En = THREE.MathUtils.clamp(this.p2RoundCarryEnergy + 12, 20, fatigueCap);
    } else if (!preserveHealth) {
      this.p1RoundStartHealth = 100;
      this.p2RoundStartHealth = 100;
      this.p1RoundCarryEnergy = 100;
      this.p2RoundCarryEnergy = 100;
      this.p1RoundHpDelta = 0;
      this.p2RoundHpDelta = 0;
    }

    this.p1.x = -2.0;
    this.p1.y = floorY;
    this.p1.z = 0;
    this.p1.vx = 0;
    this.p1.vy = 0;
    this.p1.vz = 0;
    this.p1.yaw = Math.PI / 2;
    this.p1.health = p1Hp;
    this.p1.energy = p1En;
    this.p1.consecutiveAttackBurst = 0;
    this.p1.lastAttackTime = -10;
    this.p1.state = 'idle';
    this.p1.stateTime = 0;
    this.p1.activeStrike = null;
    this.p1.isGrounded = true;
    this.p1.blocking = false;
    this.p1.comboCount = 0;
    this.p1.hitFlash = 0;

    this.p2.x = 2.0;
    this.p2.y = floorY;
    this.p2.z = 0;
    this.p2.vx = 0;
    this.p2.vy = 0;
    this.p2.vz = 0;
    this.p2.yaw = -Math.PI / 2;
    this.p2.health = p2Hp;
    this.p2.energy = p2En;
    this.p2.consecutiveAttackBurst = 0;
    this.p2.lastAttackTime = -10;
    this.p2.state = 'idle';
    this.p2.stateTime = 0;
    this.p2.activeStrike = null;
    this.p2.isGrounded = true;
    this.p2.blocking = false;
    this.p2.comboCount = 0;
    this.p2.hitFlash = 0;

    this.submissionActive = false;
    this.submissionProgress = 18;
    this.submissionEscape = 18;
    this.takedownEscapeActive = false;
    this.takedownEscapeTimer = 0;
    this.takedownEscapeDefenderIsPlayer = false;
    this.takedownAttacker = null;
    this.takedownDefender = null;
    this.takedownAiEscapeDelay = 99;
    this.groundEscapeProgress = 0;
    this.refereeHitTimer = 0;
    this.playerIdleTimer = 0;
    this.lastSubAtkTapTime = -10;
    this.lastSubDefTapTime = -10;
    this.lastGroundEscTapTime = -10;
    this.tppYawOffset = 0;
    this.fppYawOffset = 0;
    this.fppPitchOffset = 0;
    this.fppRoll = 0;
    this.timerSeconds = GAME_MODES[this.config.mode].roundSeconds;
    this.aiDecisionTimer = 0.24;
    this.aiFootworkTimer = 0.65;
    this.aiBlockTimer = 0;
    this.aiReactDelayTimer = 0;
    this.aiPendingDefense = false;
    this.aiSubTapTimer = 0.22;
    this.aiGroundEscTimer = 0.14;
    this.aiGuardPosture = 'high';
    this.aiCounterReadyTimer = 0;
    this.aiForceGuardTimer = 0;
    this.aiThreatMemoryTimer = 0;
    this.aiComboHitPressure = 0;
    this.aiPlayerHighCount = 0;
    this.aiPlayerLowCount = 0;
    this.aiPlayerTakedownCount = 0;
    this.aiPatternDecayTimer = 0;
    this.aiStyleMode = 'striker';
    this.aiStyleModeTimer = 4.2;
    this.aiRecoveringStamina = false;
    this.aiRecentMoves = [];
    this.aiComboQueue = [];
    this.aiLastAction = null;
    this.lastForwardTapTime = -10;
    this.lastBackwardTapTime = -10;
    this.lastLateralTapTime = -10;
    this.lastMoveAxisX = 0;
    this.lastMoveAxisZ = 0;
    this.touchBlockHeld = false;
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.padMoveX = 0;
    this.padMoveY = 0;
    this.p1.landingTimer = 0;
    this.p1.prevIsGrounded = true;
    this.p1.moveLocalX = 0;
    this.p1.moveLocalZ = 0;
    this.p1.moveBlend = 0;
    this.p1.consecutiveHitsTaken = 0;
    this.p1.accumulatedImpact = 0;
    this.p1.impactDecayTimer = 0;
    this.p1.groundPunchIndex = 0;
    this.p2.landingTimer = 0;
    this.p2.prevIsGrounded = true;
    this.p2.moveLocalX = 0;
    this.p2.moveLocalZ = 0;
    this.p2.moveBlend = 0;
    this.p2.consecutiveHitsTaken = 0;
    this.p2.accumulatedImpact = 0;
    this.p2.impactDecayTimer = 0;
    this.p2.groundPunchIndex = 0;
  }

  public startMatch(config: MatchConfig) {
    this.sound.unlock();
    const safeRoundCount = (config.roundCount === 5 || config.roundCount === 10 ? config.roundCount : 3) as 3 | 5 | 10;
    this.config = { ...config, roundCount: safeRoundCount };
    this.roundNumber = 1;
    this.playerRoundWins = 0;
    this.opponentRoundWins = 0;
    this.lastRoundWinner = null;
    this.lastAppliedRoundTransition = 1;
    this.p1RoundStartHealth = 100;
    this.p2RoundStartHealth = 100;
    this.p1RoundCarryEnergy = 100;
    this.p2RoundCarryEnergy = 100;
    this.p1RoundHpDelta = 0;
    this.p2RoundHpDelta = 0;
    this.lastPlayerDialogueTime = -20;
    this.lastDamageVoiceTime = -20;
    this.lastKnockbackVoiceTime = -20;
    this.lastGetUpVoiceTime = -20;
    this.lastRefComplaintTime = -20;
    this.playerIdleTimer = 0;
    this.lastIdleTauntTime = -20;
    this.lastVoiceTimeByFighter = { player: -20, opponent: -20 };
    this.matchElapsedSeconds = 0;
    this.victorySummary = null;
    this.bubbles = [];
    this.lastMoveLabel = '';
    if (config.mode === 'tournament') this.tournamentStage = 1;
    if (config.mode === 'survival') this.survivalStreak = 0;

    const modeSpec = GAME_MODES[config.mode];
    const p1Weapon = modeSpec.allowWeapons ? config.playerWeapon : 'none';
    const p2Weapon = modeSpec.allowWeapons ? config.opponentWeapon : 'none';

    this.p1 = this.createFighterState(
      'player',
      config.playerFighter,
      config.playerStyle,
      p1Weapon,
      config.playerCostume ?? 0
    );
    this.p2 = this.createFighterState(
      'opponent',
      config.opponentFighter,
      config.opponentStyle,
      p2Weapon,
      config.opponentCostume ?? 0
    );
    this.syncFighterRigs();
    this.applyArenaVisuals(config.arena);
    this.resetPositionsForRound();

    this.phase = 'intro';
    this.phaseTimer = 2.15;
    this.bannerText = `ROUND ${this.roundNumber}`;
    this.bannerSubtext = config.arena === 'octagon' ? 'Official MMA Octagon' : 'Kolkata-Delhi Street Arena';
    this.refereeCallout = '';
    const hasFemale =
      FEMALE_FIGHTER_IDS.has(config.playerFighter) || FEMALE_FIGHTER_IDS.has(config.opponentFighter);
    const hasMale =
      !FEMALE_FIGHTER_IDS.has(config.playerFighter) || !FEMALE_FIGHTER_IDS.has(config.opponentFighter);
    this.sound.preloadMatchAudio(hasFemale, hasMale);
    this.sound.playCrowdBurst(
      [
        '/audio/bengali/crowd/marun_marun_m1.wav',
        '/audio/bengali/crowd/marun_marun_f1.wav',
        '/audio/bengali/crowd/aro_marun_m1.wav',
      ],
      0.7
    );
    if (hasFemale && !this.sound.isDialogueBusy()) {
      this.sound.speakCategory('crowd_character', BENGALI_CROWD_CHARACTER.mamata[0], true);
    }
    this.emitHud();
  }

  public rematch() {
    this.startMatch(this.config);
  }

  public nextStage() {
    const rosterIds = Object.keys(CHARACTERS) as FighterId[];
    if (this.config.mode === 'tournament') {
      this.tournamentStage += 1;
      const styles: FightingStyleId[] = ['muay_thai', 'wrestling', 'mma', 'bjj', 'taekwondo', 'sanda', 'judo'];
      const nextArena: ArenaId = this.tournamentStage % 2 === 0 ? 'street' : 'octagon';
      const nextStyle = styles[(this.tournamentStage - 1) % styles.length];
      const nextOpp =
        rosterIds[(rosterIds.indexOf(this.config.opponentFighter) + 1) % rosterIds.length] ??
        this.config.opponentFighter;
      this.startMatch({
        ...this.config,
        arena: nextArena,
        opponentStyle: nextStyle,
        opponentFighter: nextOpp === this.config.playerFighter ? rosterIds[(rosterIds.indexOf(nextOpp) + 1) % rosterIds.length] : nextOpp,
        opponentCostume: 0,
      });
    } else if (this.config.mode === 'survival') {
      this.survivalStreak += 1;
      const styles: FightingStyleId[] = ['boxing', 'kickboxing', 'muay_thai', 'judo', 'wrestling', 'bjj', 'taekwondo', 'sanda'];
      const nextStyle = styles[Math.floor(Math.random() * styles.length)];
      const candidates = rosterIds.filter((id) => id !== this.p2.fighterId && id !== this.p1.fighterId);
      const nextOpp = candidates[Math.floor(Math.random() * candidates.length)] ?? this.p2.fighterId;
      const keepHp = Math.min(100, this.p1.health + 38);
      this.p2 = this.createFighterState(
        'opponent',
        nextOpp,
        nextStyle,
        GAME_MODES[this.config.mode].allowWeapons ? this.config.opponentWeapon : 'none',
        0
      );
      this.syncFighterRigs();
      this.resetPositionsForRound(true);
      this.p1.health = keepHp;
      this.roundNumber += 1;
      this.phase = 'intro';
      this.phaseTimer = 1.6;
      this.bannerText = `WAVE ${this.survivalStreak + 1}`;
      this.bannerSubtext = `${CHARACTERS[nextOpp].name} · ${FIGHTING_STYLES[nextStyle].name}`;
      this.emitHud();
    } else {
      this.rematch();
    }
  }

  public returnToTitle() {
    this.phase = 'title';
    this.bannerText = '';
    this.bannerSubtext = '';
    this.victorySummary = null;
    this.submissionActive = false;
    this.heldKeys.clear();
    this.resetPositionsForRound();
    this.emitHud();
  }

  public previewArena(arena: ArenaId) {
    if (this.phase === 'title') {
      this.config.arena = arena;
      this.applyArenaVisuals(arena);
      this.resetPositionsForRound();
      this.emitHud();
    }
  }

  public setPaused(paused: boolean) {
    if (paused && (this.phase === 'playing' || this.phase === 'intro')) {
      this.phase = 'paused';
      this.heldKeys.clear();
      this.touchBlockHeld = false;
      this.virtualMoveX = 0;
      this.virtualMoveY = 0;
      this.padMoveX = 0;
      this.padMoveY = 0;
      this.p1.blocking = false;
      this.emitHud();
    } else if (!paused && this.phase === 'paused') {
      this.phase = 'playing';
      this.emitHud();
    }
  }

  // Seamless 3-way camera switch (TPP -> SIDE -> FPP -> TPP) WITHOUT resetting any match state!
  public toggleCameraMode(): CameraMode {
    const order: CameraMode[] = ['tpp', 'side', 'fpp'];
    const idx = order.indexOf(this.config.cameraMode);
    this.config.cameraMode = order[(idx + 1) % order.length];
    this.fppYawOffset = 0;
    this.fppPitchOffset = 0;
    this.fppRoll = 0;
    this.syncFppVisibility(this.isFppCameraActive());
    this.sound.playButtonClick();
    this.emitHud();
    return this.config.cameraMode;
  }

  public setCameraMode(mode: CameraMode) {
    this.config.cameraMode = mode;
    if (mode !== 'fpp') {
      this.fppYawOffset = 0;
      this.fppPitchOffset = 0;
      this.fppRoll = 0;
    }
    this.syncFppVisibility(this.isFppCameraActive());
    this.emitHud();
  }

  public switchPlayerStyleLive(style: FightingStyleId) {
    this.config.playerStyle = style;
    this.p1.style = style;
    this.p1.takedownType = FIGHTING_STYLES[style].preferredTakedown;
    this.p1.submissionType = FIGHTING_STYLES[style].preferredSubmission;
    this.lastMoveLabel = `Style: ${FIGHTING_STYLES[style].name}`;
    this.sound.playButtonClick();
    this.emitHud();
  }

  public switchPlayerWeaponLive(weapon: WeaponId) {
    if (!GAME_MODES[this.config.mode].allowWeapons) return;
    this.config.playerWeapon = weapon;
    this.p1.weapon = weapon;
    this.playerRig.setWeapon(weapon);
    this.lastMoveLabel = `Equipped: ${WEAPONS[weapon].name}`;
    this.sound.playButtonClick();
    this.emitHud();
  }

  public updateSettings(settings: GameSettings) {
    this.settings = settings;
    this.sound.setMuted(settings.muted);
    this.sound.setVolume(settings.masterVolume);
    this.sound.setCrowdVolume(settings.crowdVolume ?? 0.62);
    this.sound.setPlayerVoiceVolume(settings.playerVoiceVolume ?? 0.85);
    this.sound.setRefereeVolume(settings.refereeVolume ?? 0.9);
    this.sound.setSfxVolume(settings.sfxVolume ?? 0.82);
    this.sound.setMusicVolume(settings.musicVolume ?? 0.35);
    this.sound.setVoicesEnabled(settings.voicesEnabled);
  }

  public setVirtualJoystick(x: number, y: number) {
    this.virtualMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.virtualMoveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public rotateCameraByDrag(dx: number, dy: number) {
    const sens = 0.0065 * this.settings.cameraSensitivity;
    if (this.config.cameraMode === 'fpp') {
      this.fppYawOffset = THREE.MathUtils.clamp(this.fppYawOffset - dx * sens * 0.72, -0.45, 0.45);
      this.fppPitchOffset = THREE.MathUtils.clamp(this.fppPitchOffset - dy * sens * 0.55, -0.35, 0.4);
      return;
    }
    this.tppYawOffset -= dx * sens;
    this.tppPitch = THREE.MathUtils.clamp(this.tppPitch + dy * sens * 0.7, 0.1, 0.62);
  }

  public triggerAction(action: ControlAction) {
    this.sound.unlock();
    if (action === 'switch_camera') {
      this.toggleCameraMode();
      return;
    }
    if (action === 'pause') {
      if (this.phase === 'playing') this.setPaused(true);
      else if (this.phase === 'paused') this.setPaused(false);
      return;
    }
    if (this.phase !== 'playing') return;

    this.handleFighterAction(this.p1, this.p2, action);
  }

  public triggerDirectionalAttack(kind: 'punch' | 'kick', dir: AttackDirection) {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    this.handleFighterAction(this.p1, this.p2, kind, dir);
  }

  public triggerDirectionalDash(dir: 'forward' | 'backward' | 'left' | 'right') {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    this.playerIdleTimer = 0;
    const p = this.p1;
    const canDash =
      p.state === 'idle' || p.state === 'move' || p.state === 'block' || p.state === 'crouch';
    if (!canDash || p.dodgeCooldown > 0 || p.energy < 7) return;

    // Cancel any buffered attack so defensive/movement dash wins immediately
    p.bufferedAction = null;
    p.bufferTimer = 0;
    this.bufferedExplicitVariant = null;
    p.blocking = false;

    let dx = 0;
    let dz = 0;
    if (this.config.cameraMode === 'tpp' || this.config.cameraMode === 'fpp') {
      this.camera.getWorldDirection(_camForward);
      _camForward.y = 0;
      if (_camForward.lengthSq() < 0.0001) _camForward.set(0, 0, -1);
      _camForward.normalize();
      _camRight.crossVectors(_camForward, THREE.Object3D.DEFAULT_UP).normalize();
      if (dir === 'forward') {
        dx = _camForward.x;
        dz = _camForward.z;
      } else if (dir === 'backward') {
        dx = -_camForward.x;
        dz = -_camForward.z;
      } else if (dir === 'right') {
        dx = _camRight.x;
        dz = _camRight.z;
      } else {
        dx = -_camRight.x;
        dz = -_camRight.z;
      }
    } else {
      if (dir === 'left') dx = -1;
      else if (dir === 'right') dx = 1;
      else if (dir === 'forward') dz = -1;
      else dz = 1;
    }

    const len = Math.max(0.001, Math.hypot(dx, dz));
    p.state = 'dodge';
    p.stateTime = 0;
    p.stateDuration = 0.28;
    p.dodgeCooldown = 0.52;
    p.dodgeSign = dir === 'left' ? -1 : 1;
    p.defenseMove = 'dash';
    p.dodgeDirX = dx / len;
    p.dodgeDirZ = dz / len;
    p.energy = Math.max(0, p.energy - 10);
    p.staminaRegenDelay = 0.52;
    this.sound.playWhoosh(1.28);
    this.lastMoveLabel = `Dash ${dir.charAt(0).toUpperCase() + dir.slice(1)}`;
  }

  public triggerMobileAttack(
    kind: 'punch' | 'kick',
    joyX: number,
    joyY: number
  ): string {
    this.sound.unlock();
    if (this.phase !== 'playing') return '';
    this.playerIdleTimer = 0;

    const p = this.p1;
    const now = this.elapsedTime;
    // Suppress accidental duplicate touch events
    if (now - this.lastMobileAtkTime < this.MIN_MOBILE_ATK_GAP) return '';
    this.lastMobileAtkTime = now;

    // Contextual Submission states: Kick acts as SUBMISSION button!
    if (this.submissionActive && p.state === 'submission_atk' && kind === 'kick') {
      this.handleFighterAction(p, this.p2, 'grapple');
      return 'SUBMISSION';
    }
    if (p.state === 'ground_top' && kind === 'kick') {
      if (GAME_MODES[this.config.mode].allowSubmissions) {
        this.beginSubmission(p, this.p2);
        return 'SUBMISSION';
      }
      return '';
    }
    if (p.state === 'ground_top' && kind === 'punch') {
      this.handleFighterAction(p, this.p2, 'punch');
      return 'GROUND PUNCH';
    }
    if (p.state === 'clinch_hold') {
      this.handleFighterAction(p, this.p2, kind);
      return kind === 'punch' ? 'CLINCH STRIKE' : 'CLINCH KNEE';
    }

    // Determine exact mobile joystick direction relative to screen/facing
    const mag = Math.hypot(joyX, joyY);
    let dir: 'neutral' | 'forward' | 'backward' | 'up' | 'down' | 'left' | 'right' = 'neutral';
    if (mag >= 0.34) {
      // In Side-View, facing right/left determines which horizontal stick is "forward" vs "backward"
      const absX = Math.abs(joyX);
      const absY = Math.abs(joyY);
      const isVerticalDominant = absY > absX * 1.15;
      if (isVerticalDominant) {
        dir = joyY < 0 ? 'up' : 'down';
      } else if (this.config.cameraMode === 'side') {
        const facingRight = Math.sin(p.yaw) >= 0;
        const movingForward = (facingRight && joyX > 0) || (!facingRight && joyX < 0);
        dir = movingForward ? 'forward' : 'backward';
      } else {
        // TPP camera: stick up/down or side map cleanly
        if (absY >= absX) dir = joyY < 0 ? 'forward' : 'backward';
        else dir = joyX > 0 ? 'right' : 'left';
      }
    }

    let variant: StrikeVariant;
    if (kind === 'punch') {
      if (dir === 'up') {
        this.fwdPunchComboStep = 0;
        variant = 'uppercut';
      } else if (dir === 'down') {
        this.fwdPunchComboStep = 0;
        variant = 'body_shot';
      } else if (dir === 'backward') {
        this.fwdPunchComboStep = 0;
        variant = 'back_fist';
      } else if (dir === 'left') {
        this.fwdPunchComboStep = 0;
        variant = 'left_hook';
      } else if (dir === 'right') {
        this.fwdPunchComboStep = 0;
        variant = 'right_hook';
      } else {
        // Forward OR neutral: responsive 4-hit chain (Jab -> Cross -> Hook -> Uppercut)
        if (now - this.lastFwdPunchTime <= this.FWD_PUNCH_COMBO_WINDOW) {
          this.fwdPunchComboStep = (this.fwdPunchComboStep + 1) % 4;
        } else {
          this.fwdPunchComboStep = 0;
        }
        this.lastFwdPunchTime = now;
        const chain: StrikeVariant[] = ['jab', 'cross', 'left_hook', 'uppercut'];
        variant = chain[this.fwdPunchComboStep];
      }
    } else {
      // KICK mapping
      if (dir === 'up') {
        variant = 'jump_kick';
      } else if (dir === 'down') {
        variant = 'low_kick';
      } else if (dir === 'backward' || dir === 'left') {
        // Double quick backward/left Kick tap => upgrade to 360° Spinning Kick!
        if (now - this.lastBackKickTime <= this.BACK_KICK_DOUBLE_WINDOW) {
          this.lastBackKickTime = -10;
          variant = 'spinning_kick_360';
          // If still in early startup of 180° turning kick, seamlessly replace with 360° spin!
          if (
            p.state === 'strike' &&
            p.activeStrike === 'turning_kick_180' &&
            p.stateDuration > 0 &&
            p.stateTime / p.stateDuration < 0.45
          ) {
            this.executeExplicitStrike(p, this.p2, 'spinning_kick_360');
            return '360° SPIN KICK';
          }
        } else {
          this.lastBackKickTime = now;
          variant = 'turning_kick_180';
        }
      } else {
        // Forward / Right / Neutral => Front Kick (with crisp forward leg extension!)
        variant = 'front_kick';
      }
    }

    const canAct =
      p.state === 'idle' ||
      p.state === 'move' ||
      p.state === 'crouch' ||
      p.state === 'block' ||
      (p.state === 'jump' && kind === 'kick');

    if (canAct) {
      this.executeExplicitStrike(p, this.p2, variant);
    } else if (p.state === 'strike' && p.stateDuration > 0 && p.stateTime / p.stateDuration >= 0.45) {
      // Buffer follow-up smoothly so quick combos chain effortlessly
      p.bufferedAction = kind;
      p.bufferTimer = 0.28;
      this.bufferedExplicitVariant = variant;
    }

    return strikeDisplayName(variant).toUpperCase();
  }

  private executeExplicitStrike(
    actor: FighterRuntimeState,
    target: FighterRuntimeState,
    variant: StrikeVariant
  ) {
    const style = FIGHTING_STYLES[actor.style];
    const timing = STRIKE_TIMINGS[variant];
    this.faceOpponent(actor, target);
    actor.state = 'strike';
    actor.stateTime = 0;
    const sPerf = this.getStaminaPerf(actor.energy);
    actor.stateDuration = timing.duration / (style.speedMult * sPerf.speedMult);
    actor.activeStrike = variant;
    actor.strikeHitApplied = false;
    actor.comboWindow = 0.95;
    if (
      (variant === 'jump_kick' || variant === 'flying_kick' || variant === 'aerial_turning_kick') &&
      actor.isGrounded
    ) {
      actor.vy = variant === 'flying_kick' ? 5.9 : 5.4;
      actor.isGrounded = false;
    }
    actor.vx = Math.sin(actor.yaw) * timing.lungeSpeed * sPerf.moveMult;
    actor.vz = Math.cos(actor.yaw) * timing.lungeSpeed * sPerf.moveMult;
    this.spendAttackStamina(actor, timing.energyCost, timing.isHeavy);
    this.sound.playWhoosh(timing.isHeavy ? 0.88 : 1.16);
    if (actor.id === 'player') {
      this.lastMoveLabel = strikeDisplayName(variant);
    }
  }

  public triggerGroundPunch(variant: 'ground_pound_left' | 'ground_pound_right' | 'ground_hammerfist') {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (this.p1.state !== 'ground_top') return;
    this.launchMountPunch(this.p1, variant);
  }

  public setBlockHeld(held: boolean) {
    this.touchBlockHeld = held;
    this.p1.blocking = held || this.isActionHeld('block');
  }

  public triggerDefenseAction(joyX: number, joyY: number): string {
    this.sound.unlock();
    if (this.phase !== 'playing') return '';
    this.playerIdleTimer = 0;
    const p = this.p1;
    const opp = this.p2;

    // 1. Takedown instant escape window
    if (this.takedownEscapeActive && this.takedownDefender === p && this.takedownAttacker) {
      this.handleFighterAction(p, opp, 'escape');
      return 'ESCAPED!';
    }

    // 2. Submission escape struggle
    if (this.submissionActive && p.state === 'submission_def') {
      this.handleFighterAction(p, opp, 'escape');
      return 'ESCAPE!';
    }

    // 3. Ground defense / mount escape (tap builds escape, holding raises ground_defense guard)
    if (p.state === 'ground_bottom' || p.state === 'ground_defense') {
      this.handleFighterAction(p, opp, 'escape');
      return 'GROUND ESCAPE';
    }

    // 4. Ground top disengage / clinch break
    if (p.state === 'ground_top') {
      this.handleFighterAction(p, opp, 'escape');
      return 'STAND UP';
    }
    if (p.state === 'clinch_hold') {
      this.handleFighterAction(p, opp, 'escape');
      return 'CLINCH BREAK';
    }

    // 5. Standing defensive head movement, slipping, rolling & ducking
    const canDefend =
      p.state === 'idle' || p.state === 'move' || p.state === 'block' || p.state === 'crouch';
    if (!canDefend) {
      p.blocking = true;
      return '';
    }

    if (p.dodgeCooldown > 0 || p.energy < 5) {
      p.blocking = true;
      return 'GUARD';
    }

    // Decide best defensive movement from joystick input + opponent's live attack
    let move: 'slip_left' | 'slip_right' | 'roll' | 'duck' = 'slip_left';
    let label = 'SLIP LEFT!';
    if (joyX < -0.35) {
      move = 'slip_left';
      label = 'SLIP LEFT!';
    } else if (joyX > 0.35) {
      move = 'slip_right';
      label = 'SLIP RIGHT!';
    } else if (joyY > 0.35) {
      move = 'roll';
      label = 'HEAD ROLL!';
    } else if (opp.state === 'strike' || opp.state === 'weapon_strike') {
      const incoming = opp.activeStrike;
      const isWideOrHigh =
        incoming === 'left_hook' ||
        incoming === 'right_hook' ||
        incoming === 'high_kick' ||
        incoming === 'roundhouse_kick' ||
        incoming === 'spinning_kick' ||
        incoming === 'spinning_back_kick' ||
        incoming === 'spinning_back_fist' ||
        incoming === 'spinning_kick_360' ||
        incoming === 'turning_kick_180' ||
        incoming === 'aerial_turning_kick' ||
        incoming === 'axe_kick' ||
        incoming === 'uppercut' ||
        incoming === 'weapon_swing' ||
        opp.state === 'weapon_strike';
      if (isWideOrHigh) {
        move = 'roll';
        label = 'HEAD ROLL!';
      } else if (incoming === 'jab' || incoming === 'back_fist' || incoming === 'palm_strike') {
        move = 'slip_right';
        label = 'HEAD SLIP!';
      } else {
        move = 'slip_left';
        label = 'HEAD SLIP!';
      }
    } else {
      const cycle: Array<{ move: 'slip_left' | 'slip_right' | 'roll' | 'duck'; label: string }> = [
        { move: 'slip_left', label: 'SLIP LEFT!' },
        { move: 'slip_right', label: 'SLIP RIGHT!' },
        { move: 'roll', label: 'HEAD ROLL!' },
        { move: 'duck', label: 'HEAD DUCK!' },
      ];
      const pick = cycle[this.defenseMoveCycle % cycle.length];
      this.defenseMoveCycle += 1;
      move = pick.move;
      label = pick.label;
    }

    p.bufferedAction = null;
    p.bufferTimer = 0;
    this.bufferedExplicitVariant = null;
    p.state = 'dodge';
    p.defenseMove = move;
    p.stateTime = 0;
    p.stateDuration = move === 'roll' ? 0.38 : move === 'duck' ? 0.32 : 0.3;
    p.dodgeCooldown = 0.42;

    const sideAngle = p.yaw + Math.PI / 2;
    const fwdX = Math.sin(p.yaw);
    const fwdZ = Math.cos(p.yaw);
    if (move === 'slip_left') {
      p.dodgeSign = -1;
      p.dodgeDirX = -Math.sin(sideAngle);
      p.dodgeDirZ = -Math.cos(sideAngle);
    } else if (move === 'slip_right') {
      p.dodgeSign = 1;
      p.dodgeDirX = Math.sin(sideAngle);
      p.dodgeDirZ = Math.cos(sideAngle);
    } else if (move === 'roll') {
      const rollSign = joyX < -0.2 ? -1 : joyX > 0.2 ? 1 : this.defenseMoveCycle % 2 === 0 ? 1 : -1;
      p.dodgeSign = rollSign;
      p.dodgeDirX = Math.sin(sideAngle) * rollSign * 0.85 - fwdX * 0.32;
      p.dodgeDirZ = Math.cos(sideAngle) * rollSign * 0.85 - fwdZ * 0.32;
    } else {
      p.dodgeSign = 1;
      p.dodgeDirX = -fwdX;
      p.dodgeDirZ = -fwdZ;
    }

    p.energy = Math.max(0, p.energy - 6);
    p.staminaRegenDelay = 0.42;
    this.sound.playWhoosh(move === 'roll' ? 0.96 : 1.32);
    this.lastMoveLabel = label.replace('!', '');
    return label;
  }

  private isActionHeld(action: ControlAction): boolean {
    const code = this.settings.keyBindings[action];
    if (this.heldKeys.has(code)) return true;
    // Always allow Arrow keys as secondary convenience movement
    if (action === 'forward' && this.heldKeys.has('ArrowUp')) return true;
    if (action === 'backward' && this.heldKeys.has('ArrowDown')) return true;
    if (action === 'left' && this.heldKeys.has('ArrowLeft')) return true;
    if (action === 'right' && this.heldKeys.has('ArrowRight')) return true;
    return false;
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientationResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    document.addEventListener('fullscreenchange', this.handleOrientationResize);
    document.addEventListener('webkitfullscreenchange', this.handleOrientationResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleOrientationResize = () => {
    this.handleResize();
    window.setTimeout(() => this.handleResize(), 180);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    this.heldKeys.add(e.code);

    const bindings = this.settings.keyBindings;
    // Track directional taps for double-tap forward (Cross) and back+lateral (Spinning strikes)
    if (e.code === bindings.forward || e.code === 'ArrowUp') {
      this.recordDirectionalTap('forward');
    } else if (e.code === bindings.backward || e.code === 'ArrowDown') {
      this.recordDirectionalTap('backward');
    } else if (
      e.code === bindings.left ||
      e.code === bindings.right ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      this.recordDirectionalTap('lateral');
    }

    for (const key of Object.keys(bindings) as ControlAction[]) {
      if (bindings[key] === e.code) {
        if (key === 'pause' || key === 'switch_camera') {
          this.triggerAction(key);
          return;
        }
        if (this.phase === 'playing') {
          this.triggerAction(key);
        }
        break;
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private handleBlur = () => {
    this.heldKeys.clear();
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.padMoveX = 0;
    this.padMoveY = 0;
    this.touchBlockHeld = false;
    this.p1.blocking = false;
    this.isPointerDragging = false;
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.sound.unlock();
    if (
      this.phase === 'playing' &&
      (this.config.cameraMode === 'tpp' || this.config.cameraMode === 'fpp')
    ) {
      this.isPointerDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (
      !this.isPointerDragging ||
      (this.config.cameraMode !== 'tpp' && this.config.cameraMode !== 'fpp')
    ) {
      return;
    }
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.rotateCameraByDrag(dx, dy);
  };

  private handlePointerUp = () => {
    this.isPointerDragging = false;
  };

  private distanceBetween(a: FighterRuntimeState, b: FighterRuntimeState): number {
    return Math.hypot(b.x - a.x, b.z - a.z);
  }

  private faceOpponent(a: FighterRuntimeState, b: FighterRuntimeState, dt?: number, speed = 11) {
    const targetYaw = Math.atan2(b.x - a.x, b.z - a.z);
    if (!dt) {
      a.yaw = targetYaw;
      return;
    }
    let diff = targetYaw - a.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    a.yaw += diff * (1 - Math.exp(-speed * dt));
  }

  private pushCrowdBubble(
    text: string,
    subtext: string | undefined,
    isBengali: boolean,
    yBias = 0.28,
    speaker: 'crowd' | 'player' | 'referee' = 'crowd'
  ) {
    const xPct =
      speaker === 'player'
        ? 22 + Math.random() * 20
        : speaker === 'referee'
        ? 38 + Math.random() * 24
        : 16 + Math.random() * 68;
    const yPct =
      speaker === 'player'
        ? 42 + Math.random() * 12
        : 18 + yBias * 28 + Math.random() * 14;
    this.bubbles.push({
      id: this.bubbleIdCounter++,
      text,
      subtext,
      isBengali,
      speaker,
      screenX: xPct,
      screenY: yPct,
      color: speaker === 'player' ? '#7dd3fc' : speaker === 'referee' ? '#fda4af' : '#fbbf24',
      ttl: speaker === 'referee' ? 2.4 : 2.1,
    });
    if (this.bubbles.length > 4) this.bubbles.shift();
  }

  private pickNextCelebration(): FighterRuntimeState['celebrationVariant'] {
    const list: FighterRuntimeState['celebrationVariant'][] = [
      'arms_raised',
      'fist_pump',
      'bow_salute',
      'champion_bounce',
    ];
    let idx = Math.floor(Math.random() * list.length);
    if (idx === this.lastCelebrationIdx) idx = (idx + 1) % list.length;
    this.lastCelebrationIdx = idx;
    return list[idx];
  }

  private getSpeakerGender(fighterId?: FighterId): 'male' | 'female' {
    return fighterId && FEMALE_FIGHTER_IDS.has(fighterId) ? 'female' : 'male';
  }

  private getEntryUrls(entry: { audioUrl?: string; audioUrls?: string[] }): string[] {
    if (entry.audioUrls && entry.audioUrls.length) return entry.audioUrls;
    if (entry.audioUrl) return [entry.audioUrl];
    return [];
  }

  private maybeTriggerPlayerDialogue(
    bucket:
      | 'combat'
      | 'taunt'
      | 'miss'
      | 'damage'
      | 'knockback'
      | 'idle_taunt'
      | 'round_win'
      | 'match_win'
      | 'victory_ludo'
      | 'defeat',
    force = false,
    speakerFighterId?: FighterId
  ) {
    const resolvedSpeakerId = speakerFighterId ?? this.p1.fighterId;
    const speakerSlot: 'player' | 'opponent' =
      resolvedSpeakerId === this.p2.fighterId && resolvedSpeakerId !== this.p1.fighterId
        ? 'opponent'
        : 'player';

    if (!force) {
      const globalCooldown =
        bucket === 'damage'
          ? 9.0
          : bucket === 'knockback'
          ? 10.5
          : bucket === 'miss'
          ? 11.0
          : 9.5;
      if (this.elapsedTime - this.lastPlayerDialogueTime < globalCooldown) return;
      if (this.elapsedTime - this.lastVoiceTimeByFighter[speakerSlot] < 11.0) return;

      const chance =
        bucket === 'knockback'
          ? 0.55
          : bucket === 'damage'
          ? 0.28
          : bucket === 'taunt'
          ? 0.25
          : bucket === 'miss'
          ? 0.24
          : 0.22;
      if (Math.random() > chance) return;
    }

    this.lastPlayerDialogueTime = this.elapsedTime;
    this.lastVoiceTimeByFighter[speakerSlot] = this.elapsedTime;
    const entry = this.sound.pickNonRepeating(`player_${bucket}`, BENGALI_PLAYER_DIALOGUE[bucket]);
    const gender = this.getSpeakerGender(resolvedSpeakerId);
    // Pure audible Bengali player voiceover with unique per-character voice identity
    this.sound.speakCategory('player_voice', entry, force, gender, resolvedSpeakerId);
  }

  private maybeTriggerCrowdReaction(
    heavy = false,
    kind: 'positive' | 'negative' = 'positive',
    actorFighterId?: FighterId,
    eventType: 'punch' | 'kick' | 'combo' | 'takedown' | 'knockdown' | 'close_fight' | 'round_win' | 'match_win' = 'punch'
  ) {
    this.crowdExcitement = Math.min(1, this.crowdExcitement + (heavy ? 0.52 : 0.26));
    if (kind === 'negative') {
      if (Math.random() > 0.45) return;
      const entry = this.sound.pickNonRepeating('crowd_negative', BENGALI_CROWD_NEGATIVE);
      // Real teasing Bengali crowd shout (heard aloud, NOT displayed as subtitle!)
      this.sound.speakCategory('crowd_negative', entry);
      if (Math.random() < 0.24) {
        const defenderId = actorFighterId === this.p1.fighterId ? this.p2.fighterId : this.p1.fighterId;
        this.maybeTriggerPlayerDialogue('miss', false, defenderId);
      }
      return;
    }

    const isBigEvent =
      eventType === 'takedown' ||
      eventType === 'knockdown' ||
      eventType === 'round_win' ||
      eventType === 'match_win';
    if (!isBigEvent && Math.random() > (heavy ? 0.8 : 0.46)) return;

    if (isBigEvent) {
      const eventPool = BENGALI_CROWD_EVENTS[eventType] ?? BENGALI_CROWD_POSITIVE;
      const primary = this.sound.pickNonRepeating(`crowd_ev_${eventType}`, eventPool);
      const secondary = this.sound.pickNonRepeating('crowd_positive', BENGALI_CROWD_POSITIVE);
      const burstUrls = [
        ...this.getEntryUrls(primary),
        ...this.getEntryUrls(secondary),
      ];
      this.sound.playCrowdBurst(
        burstUrls,
        eventType === 'match_win' ? 1.0 : eventType === 'knockdown' ? 0.92 : 0.78
      );
      if (actorFighterId && FEMALE_FIGHTER_IDS.has(actorFighterId) && !this.sound.isDialogueBusy()) {
        this.sound.speakCategory('crowd_character', BENGALI_CROWD_CHARACTER.mamata[0], true);
      }
      return;
    }

    this.crowdPosToggle = (this.crowdPosToggle + 1) % 3;
    if (this.crowdPosToggle === 1 && actorFighterId) {
      const pool = BENGALI_CROWD_CHARACTER[actorFighterId] ?? BENGALI_CROWD_CHARACTER.default;
      const entry = this.sound.pickNonRepeating(`crowd_char_${actorFighterId}`, pool);
      this.sound.speakCategory('crowd_character', entry);
    } else if (this.crowdPosToggle === 2) {
      const eventPool = BENGALI_CROWD_EVENTS[eventType] ?? BENGALI_CROWD_POSITIVE;
      const entry = this.sound.pickNonRepeating(`crowd_ev_${eventType}`, eventPool);
      this.sound.speakCategory('crowd_positive', entry);
    } else {
      const entry = this.sound.pickNonRepeating('crowd_positive', BENGALI_CROWD_POSITIVE);
      this.sound.speakCategory('crowd_positive', entry);
    }
    this.sound.playCrowdSwell(heavy ? 0.56 : 0.3);
  }

  private recordDirectionalTap(dir: 'forward' | 'backward' | 'lateral') {
    const now = this.elapsedTime;
    if (dir === 'forward') {
      if (now - this.lastForwardTapTime < 0.36 && now - this.lastForwardTapTime > 0.04) {
        // Store double-tap window flag on lastForwardTapTime via negative sentinel offset
        this.lastMoveAxisZ = 2; // signals forward_double briefly
      }
      this.lastForwardTapTime = now;
    } else if (dir === 'backward') {
      this.lastBackwardTapTime = now;
    } else {
      this.lastLateralTapTime = now;
    }
  }

  private detectPlayerAttackDirection(): AttackDirection {
    const now = this.elapsedTime;
    const isAirborne = !this.p1.isGrounded;
    const heldFwd = this.isActionHeld('forward') || this.virtualMoveY < -0.45 || this.padMoveY < -0.45;
    const heldBack = this.isActionHeld('backward') || this.virtualMoveY > 0.45 || this.padMoveY > 0.45;
    const heldLeft = this.isActionHeld('left') || this.virtualMoveX < -0.45 || this.padMoveX < -0.45;
    const heldRight = this.isActionHeld('right') || this.virtualMoveX > 0.45 || this.padMoveX > 0.45;
    const heldDown = this.isActionHeld('crouch');
    const heldUp = this.isActionHeld('jump');

    if (isAirborne || (heldUp && !heldFwd)) return 'up';
    if (heldUp && heldFwd) return 'up_forward';
    if (heldDown) return 'down';

    const backSpinWindow =
      now - this.lastBackwardTapTime < 0.55 &&
      now - this.lastLateralTapTime < 0.55 &&
      Math.abs(this.lastBackwardTapTime - this.lastLateralTapTime) < 0.45;
    if (backSpinWindow) return 'back_spin';

    if (this.lastMoveAxisZ === 2 && now - this.lastForwardTapTime < 0.48) {
      this.lastMoveAxisZ = 0;
      return 'forward_double';
    }

    if (heldBack && (heldLeft || heldRight)) return 'back_spin';
    if (heldFwd && (heldLeft || heldRight)) return 'forward_side';
    if (heldBack) return 'backward';
    if (heldLeft) return 'left';
    if (heldRight) return 'right';
    if (heldFwd) return 'forward';
    return 'neutral';
  }

  private resolveDirectionalStrike(
    actor: FighterRuntimeState,
    kind: 'punch' | 'kick',
    dir: AttackDirection
  ): StrikeVariant {
    if (kind === 'punch') {
      switch (dir) {
        case 'forward_double':
          return 'cross';
        case 'left':
          return 'left_hook';
        case 'right':
          return 'right_hook';
        case 'down':
          return 'uppercut';
        case 'backward':
          return 'back_fist';
        case 'back_spin':
          return 'spinning_back_fist';
        case 'up_forward':
        case 'up':
        case 'forward_side':
          return 'power_straight';
        case 'forward':
          return 'jab';
        case 'neutral':
        default: {
          // Neutral cycles fluidly through jab -> cross -> power_straight
          const seq: StrikeVariant[] = ['jab', 'cross', 'left_hook', 'right_hook', 'power_straight'];
          return seq[actor.strikeComboIndex % seq.length];
        }
      }
    } else {
      // 12-kick repertoire: spinning / flying / aerial kicks appear occasionally, not continuously
      this.kickVarietyCounter += 1;
      switch (dir) {
        case 'up': {
          if (actor.energy >= 28 && this.kickVarietyCounter % 4 === 0) return 'aerial_turning_kick';
          if (actor.energy >= 20 && this.kickVarietyCounter % 2 === 0) return 'flying_kick';
          return 'jump_kick';
        }
        case 'up_forward':
          return this.kickVarietyCounter % 5 === 0 && actor.energy >= 26 ? 'flying_kick' : 'high_kick';
        case 'down':
          return 'low_kick';
        case 'backward':
          return 'back_kick';
        case 'back_spin': {
          const spinPool: StrikeVariant[] = ['spinning_back_kick', 'turning_kick_180', 'spinning_kick_360'];
          return spinPool[this.kickVarietyCounter % spinPool.length];
        }
        case 'forward_side':
          return 'side_kick';
        case 'left':
        case 'right':
          return this.kickVarietyCounter % 6 === 0 && actor.energy >= 22 ? 'turning_kick_180' : 'roundhouse_kick';
        case 'forward':
        case 'forward_double':
          return 'front_kick';
        case 'neutral':
        default: {
          const seq: StrikeVariant[] = [
            'front_kick',
            'low_kick',
            'roundhouse_kick',
            'side_kick',
            'high_kick',
            'back_kick',
          ];
          return seq[actor.strikeComboIndex % seq.length];
        }
      }
    }
  }

  private launchMountPunch(
    actor: FighterRuntimeState,
    variant: 'ground_pound_left' | 'ground_pound_right' | 'ground_hammerfist'
  ) {
    const timing = STRIKE_TIMINGS[variant];
    const sPerf = this.getStaminaPerf(actor.energy);
    actor.state = 'ground_strike';
    actor.stateTime = 0;
    actor.stateDuration = timing.duration / sPerf.speedMult;
    actor.activeStrike = variant;
    actor.strikeHitApplied = false;
    this.spendAttackStamina(actor, timing.energyCost, timing.isHeavy);
    this.sound.playWhoosh(variant === 'ground_hammerfist' ? 0.88 : 1.08);
    if (actor.id === 'player') {
      this.lastMoveLabel = strikeDisplayName(variant);
    }
  }

  private handleFighterAction(
    actor: FighterRuntimeState,
    target: FighterRuntimeState,
    action: ControlAction,
    explicitDir?: AttackDirection
  ) {
    const style = FIGHTING_STYLES[actor.style];
    const dist = this.distanceBetween(actor, target);
    if (actor.id === 'player') {
      this.playerIdleTimer = 0;
    }

    // 0. Exact 1.0-second instant Takedown Escape check (NO random chance — pure input timing!)
    if (this.takedownEscapeActive && this.takedownEscapeTimer > 0 && action === 'escape') {
      if (this.takedownDefender === actor && this.takedownAttacker) {
        this.resolveTakedownEscape(actor, this.takedownAttacker);
        return;
      }
    }

    // Prevent movement/attack inputs from interrupting locked transition animations (takedown, knockdown, get-up, hitstun)
    if (
      actor.state === 'takedown_atk' ||
      actor.state === 'takedown_def' ||
      actor.state === 'takedown_escape' ||
      actor.state === 'knockdown' ||
      actor.state === 'get_up' ||
      actor.state === 'hitstun' ||
      actor.state === 'standup' ||
      actor.state === 'ground_escape' ||
      actor.state === 'ground_recovery' ||
      actor.state === 'ko'
    ) {
      return;
    }

    // 1. Opposing Submission vs Escape Tug-of-War Duel (fast & responsive, ZERO auto-fill!)
    if (this.submissionActive && (actor.state === 'submission_def' || actor.state === 'submission_atk')) {
      const now = this.elapsedTime;
      const diffScale =
        actor.id === 'opponent'
          ? this.config.difficulty === 'easy'
            ? 0.76
            : this.config.difficulty === 'medium'
            ? 1.0
            : 1.24
          : 1.0;
      if (actor.state === 'submission_def' && action === 'escape') {
        if (now - this.lastSubDefTapTime < this.MIN_DUEL_TAP_GAP) return;
        this.lastSubDefTapTime = now;
        const bonus = actor.style === 'bjj' || actor.style === 'wrestling' ? 1.12 : 1.0;
        this.submissionEscape = Math.min(100, this.submissionEscape + 11.2 * bonus * diffScale);
        this.submissionProgress = Math.max(0, this.submissionProgress - 6.6 * diffScale);
        this.sound.playWhoosh(1.2);
        actor.energy = Math.max(0, actor.energy - 1.4);
        if (this.submissionEscape >= 100) {
          this.resolveSubmissionEscape(actor, target);
        }
      } else if (actor.state === 'submission_atk' && (action === 'grapple' || action === 'punch' || action === 'kick' || action === 'takedown')) {
        if (now - this.lastSubAtkTapTime < this.MIN_DUEL_TAP_GAP) return;
        this.lastSubAtkTapTime = now;
        this.submissionProgress = Math.min(100, this.submissionProgress + 10.6 * style.grappleBonus * diffScale);
        this.submissionEscape = Math.max(0, this.submissionEscape - 6.2 * diffScale);
        actor.energy = Math.max(0, actor.energy - 1.6);
        this.sound.playWhoosh(0.85);
        if (this.submissionProgress >= 100) {
          this.resolveSubmissionFinish(actor, target);
        }
      }
      return;
    }

    // 2. Mount / Ground Combat actions (strictly NO standing kicks/jumps/walking while grounded!)
    if (
      actor.state === 'ground_top' ||
      actor.state === 'ground_bottom' ||
      actor.state === 'ground_defense'
    ) {
      const isBottom = actor.state === 'ground_bottom' || actor.state === 'ground_defense';
      if (action === 'escape') {
        if (isBottom) {
          // Repeated manual presses build Ground Escape Progress Bar (0 -> 100)
          const now = this.elapsedTime;
          if (now - this.lastGroundEscTapTime < this.MIN_DUEL_TAP_GAP) return;
          this.lastGroundEscTapTime = now;
          const styleBonus = actor.style === 'bjj' || actor.style === 'wrestling' ? 1.15 : 1.0;
          const aiMountScale =
            actor.id === 'opponent'
              ? (DIFFICULTY_SPECS[this.config.difficulty] ?? DIFFICULTY_SPECS.medium).mountEscapeBonus
              : 1.0;
          this.groundEscapeProgress = Math.min(
            100,
            this.groundEscapeProgress + 11.5 * styleBonus * aiMountScale
          );
          actor.energy = Math.max(0, actor.energy - (actor.id === 'opponent' ? 1.15 : 1.6));
          this.sound.playWhoosh(1.05);
          if (this.groundEscapeProgress >= 100) {
            this.triggerGroundEscapeTransition(actor, target);
          }
        } else {
          // Top fighter cleanly disengages back to feet
          this.groundEscapeProgress = 0;
          this.standUpPair(actor, target);
          if (actor.id === 'player') this.lastMoveLabel = 'Disengaged to Feet';
        }
        return;
      }
      if (action === 'punch' && actor.state === 'ground_top') {
        // Cycle alternating Left Ground Punch -> Right Ground Punch -> Hammerfist
        const seq: Array<'ground_pound_left' | 'ground_pound_right' | 'ground_hammerfist'> = [
          'ground_pound_left',
          'ground_pound_right',
          'ground_hammerfist',
        ];
        const variant = seq[actor.groundPunchIndex % seq.length];
        actor.groundPunchIndex = (actor.groundPunchIndex + 1) % seq.length;
        this.launchMountPunch(actor, variant);
        return;
      }
      if ((action === 'grapple' || action === 'kick') && actor.state === 'ground_top' && GAME_MODES[this.config.mode].allowSubmissions) {
        this.beginSubmission(actor, target);
        return;
      }
      // Explicitly ignore standing jump / takedown / weapon inputs during mount
      return;
    }

    // 3. Clinch actions
    if (actor.state === 'clinch_hold') {
      if (action === 'escape') {
        actor.state = 'idle';
        target.state = 'idle';
        const dx = target.x - actor.x;
        const dz = target.z - actor.z;
        const len = Math.max(0.01, Math.hypot(dx, dz));
        actor.x -= (dx / len) * 0.45;
        actor.z -= (dz / len) * 0.45;
        target.x += (dx / len) * 0.45;
        target.z += (dz / len) * 0.45;
        if (actor.id === 'player') this.lastMoveLabel = 'Clinch Break';
        this.sound.playWhoosh(1.0);
        return;
      }
      if (action === 'takedown') {
        this.beginTakedown(actor, target);
        return;
      }
      if (action === 'punch' || action === 'kick') {
        actor.state = 'clinch_strike';
        actor.stateTime = 0;
        actor.stateDuration = 0.42;
        actor.activeStrike = style.clinchStrike;
        actor.strikeHitApplied = false;
        actor.energy = Math.max(0, actor.energy - 10);
        this.sound.playWhoosh(1.1);
        return;
      }
      return;
    }

    // Allow jumping kicks mid-air when pressing kick while airborne
    if (actor.state === 'jump' && action === 'kick') {
      this.faceOpponent(actor, target);
      const timing = STRIKE_TIMINGS.jump_kick;
      actor.state = 'strike';
      actor.stateTime = 0;
      actor.stateDuration = timing.duration / style.speedMult;
      actor.activeStrike = 'jump_kick';
      actor.strikeHitApplied = false;
      actor.vx = Math.sin(actor.yaw) * timing.lungeSpeed;
      actor.vz = Math.cos(actor.yaw) * timing.lungeSpeed;
      actor.energy = Math.max(0, actor.energy - timing.energyCost);
      actor.staminaRegenDelay = 0.5;
      this.sound.playWhoosh(0.85);
      if (actor.id === 'player') this.lastMoveLabel = 'Jump Kick';
      return;
    }

    // Only accept standing attacks from flexible standing states
    const canAct =
      actor.state === 'idle' ||
      actor.state === 'move' ||
      actor.state === 'crouch' ||
      actor.state === 'block';
    if (!canAct) {
      actor.bufferedAction = action;
      actor.bufferTimer = 0.16;
      return;
    }

    if (action === 'jump' && actor.isGrounded) {
      actor.vy = 6.9;
      actor.isGrounded = false;
      actor.state = 'jump';
      actor.stateTime = 0;
      actor.stateDuration = 0.55;
      this.sound.playWhoosh(0.8);
      return;
    }

    if (action === 'crouch') {
      if (actor.dodgeCooldown <= 0) {
        actor.state = 'dodge';
        actor.stateTime = 0;
        actor.stateDuration = 0.34;
        actor.dodgeCooldown = 0.6;
        const sign =
          actor.id === 'player' && Math.abs(actor.moveLocalX) > 0.2
            ? Math.sign(actor.moveLocalX)
            : Math.random() > 0.5
            ? 1
            : -1;
        actor.dodgeSign = sign;
        actor.defenseMove = sign < 0 ? 'slip_left' : 'slip_right';
        const sideAngle = actor.yaw + Math.PI / 2;
        actor.dodgeDirX = Math.sin(sideAngle) * sign;
        actor.dodgeDirZ = Math.cos(sideAngle) * sign;
        actor.energy = Math.max(0, actor.energy - 10);
        actor.staminaRegenDelay = 0.52;
        this.sound.playWhoosh(1.25);
        if (actor.id === 'player') this.lastMoveLabel = 'Slip / Dodge';
      }
      return;
    }

    if (action === 'grapple') {
      if (dist <= 1.45) {
        this.faceOpponent(actor, target);
        this.faceOpponent(target, actor);
        actor.state = 'clinch_hold';
        target.state = 'clinch_hold';
        actor.stateTime = 0;
        target.stateTime = 0;
        actor.energy = Math.max(0, actor.energy - 6);
        this.sound.playBlock();
        this.snapClinchSpacing(actor, target, 0.92);
        if (actor.id === 'player') this.lastMoveLabel = 'Clinch Lock-Up';
        this.maybeTriggerCrowdReaction(false, 'positive', actor.fighterId);
      } else {
        if (actor.id === 'player') this.lastMoveLabel = 'Move closer to grapple';
      }
      return;
    }

    if (action === 'takedown') {
      const targetBusy =
        this.takedownEscapeActive ||
        target.state === 'takedown_atk' ||
        target.state === 'takedown_def' ||
        target.state === 'takedown_escape' ||
        target.state === 'ground_top' ||
        target.state === 'ground_bottom' ||
        target.state === 'ground_defense' ||
        target.state === 'ground_strike' ||
        target.state === 'submission_atk' ||
        target.state === 'submission_def' ||
        target.state === 'knockdown' ||
        target.state === 'get_up' ||
        target.state === 'ko';
      if (targetBusy) return;
      if (dist <= 1.85) {
        this.beginTakedown(actor, target);
      } else {
        this.faceOpponent(actor, target);
        actor.state = 'takedown_atk';
        actor.stateTime = 0;
        actor.stateDuration = 0.44;
        actor.takedownType = 'level_change';
        actor.vx = Math.sin(actor.yaw) * 3.8;
        actor.vz = Math.cos(actor.yaw) * 3.8;
        this.sound.playWhoosh(0.8);
      }
      return;
    }

    if (action === 'weapon_attack' && actor.weapon !== 'none' && GAME_MODES[this.config.mode].allowWeapons) {
      const wSpec = WEAPONS[actor.weapon];
      const timing = STRIKE_TIMINGS.weapon_swing;
      if (actor.energy < wSpec.energyCost) return;
      this.faceOpponent(actor, target);
      actor.state = 'weapon_strike';
      actor.stateTime = 0;
      actor.stateDuration = timing.duration / wSpec.swingSpeed;
      actor.activeStrike = 'weapon_swing';
      actor.strikeHitApplied = false;
      actor.vx = Math.sin(actor.yaw) * timing.lungeSpeed;
      actor.vz = Math.cos(actor.yaw) * timing.lungeSpeed;
      actor.energy = Math.max(0, actor.energy - wSpec.energyCost);
      actor.staminaRegenDelay = 0.45;
      this.sound.playWhoosh(0.92);
      if (actor.id === 'player') this.lastMoveLabel = `${wSpec.name} Swing`;
      return;
    }

    if (action === 'punch') {
      this.faceOpponent(actor, target);
      const dir: AttackDirection =
        explicitDir ?? (actor.id === 'player' ? this.detectPlayerAttackDirection() : 'neutral');
      const variant = this.resolveDirectionalStrike(actor, 'punch', dir);
      const timing = STRIKE_TIMINGS[variant];
      const sPerf = this.getStaminaPerf(actor.energy);
      actor.strikeComboIndex = (actor.strikeComboIndex + 1) % 5;
      actor.comboWindow = 0.95;
      actor.state = 'strike';
      actor.stateTime = 0;
      actor.stateDuration = timing.duration / (style.speedMult * sPerf.speedMult);
      actor.activeStrike = variant;
      actor.strikeHitApplied = false;
      actor.vx = Math.sin(actor.yaw) * timing.lungeSpeed * sPerf.moveMult;
      actor.vz = Math.cos(actor.yaw) * timing.lungeSpeed * sPerf.moveMult;
      this.spendAttackStamina(actor, timing.energyCost, timing.isHeavy);
      this.sound.playWhoosh(timing.isHeavy ? 0.92 : 1.18);
      if (actor.id === 'player') this.lastMoveLabel = strikeDisplayName(variant);
      return;
    }

    if (action === 'kick') {
      this.faceOpponent(actor, target);
      const dir: AttackDirection =
        explicitDir ?? (actor.id === 'player' ? this.detectPlayerAttackDirection() : 'neutral');
      const variant = this.resolveDirectionalStrike(actor, 'kick', dir);
      const timing = STRIKE_TIMINGS[variant];
      const sPerf = this.getStaminaPerf(actor.energy);
      actor.strikeComboIndex = (actor.strikeComboIndex + 1) % 5;
      actor.comboWindow = 1.0;
      actor.state = 'strike';
      actor.stateTime = 0;
      actor.stateDuration = timing.duration / (style.speedMult * sPerf.speedMult);
      actor.activeStrike = variant;
      actor.strikeHitApplied = false;
      if (
        (variant === 'jump_kick' || variant === 'flying_kick' || variant === 'aerial_turning_kick') &&
        actor.isGrounded
      ) {
        actor.vy = variant === 'flying_kick' ? 5.9 : 5.4;
        actor.isGrounded = false;
      }
      actor.vx = Math.sin(actor.yaw) * timing.lungeSpeed * sPerf.moveMult;
      actor.vz = Math.cos(actor.yaw) * timing.lungeSpeed * sPerf.moveMult;
      this.spendAttackStamina(actor, timing.energyCost, timing.isHeavy);
      this.sound.playWhoosh(0.86);
      if (actor.id === 'player') this.lastMoveLabel = strikeDisplayName(variant);
    }
  }

  private snapClinchSpacing(a: FighterRuntimeState, b: FighterRuntimeState, spacing: number) {
    let midX = (a.x + b.x) * 0.5;
    let midZ = (a.z + b.z) * 0.5;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / len;
    const nz = dz / len;

    // Keep the pair midpoint safely inside the arena so neither fighter clips out during takedowns/ground holds
    const safeMidR = Math.max(0.5, this.getArenaRadius() - 0.85 - spacing * 0.5);
    const midDist = Math.hypot(midX, midZ);
    if (midDist > safeMidR) {
      midX = (midX / midDist) * safeMidR;
      midZ = (midZ / midDist) * safeMidR;
    }

    a.x = midX - nx * (spacing * 0.5);
    a.z = midZ - nz * (spacing * 0.5);
    b.x = midX + nx * (spacing * 0.5);
    b.z = midZ + nz * (spacing * 0.5);
    this.faceOpponent(a, b);
    this.faceOpponent(b, a);
  }

  private beginTakedown(actor: FighterRuntimeState, target: FighterRuntimeState) {
    const style = FIGHTING_STYLES[actor.style];
    const floorY = this.getFloorY();
    const tdSpacing = style.preferredTakedown === 'judo_throw' ? 0.88 : 1.0;

    // Stop all residual movement/lunge velocity so takedown executes cleanly in place
    actor.vx = 0;
    actor.vz = 0;
    actor.vy = 0;
    actor.y = floorY;
    actor.isGrounded = true;
    actor.moveBlend = 0;
    actor.bufferedAction = null;
    actor.blocking = false;
    actor.activeStrike = null;

    target.vx = 0;
    target.vz = 0;
    target.vy = 0;
    target.y = floorY;
    target.isGrounded = true;
    target.moveBlend = 0;
    target.bufferedAction = null;
    target.blocking = false;
    target.activeStrike = null;

    this.snapClinchSpacing(actor, target, tdSpacing);
    actor.state = 'takedown_atk';
    actor.stateTime = 0;
    actor.stateDuration = TAKEDOWN_ESCAPE_DURATION + 0.05;
    actor.takedownType = style.preferredTakedown;
    target.state = 'takedown_def';
    target.stateTime = 0;
    target.stateDuration = TAKEDOWN_ESCAPE_DURATION + 0.05;
    target.takedownType = style.preferredTakedown;
    actor.energy = Math.max(0, actor.energy - 14);

    // Start exact 1.0-second instant-escape window
    this.takedownEscapeActive = true;
    this.takedownEscapeTimer = TAKEDOWN_ESCAPE_DURATION;
    this.takedownEscapeDefenderIsPlayer = target.id === 'player';
    this.takedownAttacker = actor;
    this.takedownDefender = target;

    // Difficulty-scaled AI takedown defense inside exact 1.0s window (player escape is 100% pure timing!)
    if (target.id === 'opponent') {
      this.aiPlayerTakedownCount = Math.min(8, this.aiPlayerTakedownCount + 1);
      const diffSpec = DIFFICULTY_SPECS[this.config.difficulty] ?? DIFFICULTY_SPECS.medium;
      if (this.config.mode === 'practice') {
        this.takedownAiEscapeDelay = 99;
      } else {
        // Smarter pattern-adaptation: repeating takedowns makes Medium/Impossible sprawl even faster
        const spamBonus =
          diffSpec.id === 'easy'
            ? 0
            : Math.min(0.14, Math.max(0, this.aiPlayerTakedownCount - 1) * 0.05);
        const willSprawl = Math.random() < Math.min(0.94, diffSpec.takedownEscapeProb + spamBonus);
        this.takedownAiEscapeDelay = willSprawl
          ? Math.max(0.18, diffSpec.takedownEscapeDelay + (Math.random() - 0.5) * 0.14)
          : 1.25;
      }
    } else {
      this.takedownAiEscapeDelay = 99;
    }

    this.sound.playWhoosh(0.75);
    if (actor.id === 'player') {
      this.lastMoveLabel = `${strikeDisplayName(style.preferredTakedown)}!`;
    } else {
      this.lastMoveLabel = 'PRESS ESCAPE NOW (1.0s)!';
    }
    this.emitHud();
  }

  private resolveTakedownEscape(defender: FighterRuntimeState, attacker: FighterRuntimeState) {
    const floorY = this.getFloorY();
    this.takedownEscapeActive = false;
    this.takedownEscapeTimer = 0;
    this.takedownEscapeDefenderIsPlayer = false;
    this.takedownAttacker = null;
    this.takedownDefender = null;
    this.groundEscapeProgress = 0;

    defender.escapesCompleted += 1;
    defender.state = 'takedown_escape';
    defender.stateTime = 0;
    defender.stateDuration = 0.48;
    defender.y = floorY;
    defender.vy = 0;
    defender.isGrounded = true;
    defender.bufferedAction = null;
    attacker.state = 'takedown_escape';
    attacker.stateTime = 0;
    attacker.stateDuration = 0.48;
    attacker.y = floorY;
    attacker.vy = 0;
    attacker.isGrounded = true;
    attacker.bufferedAction = null;

    // Clean, controlled separation impulse so fighters break apart naturally within arena range
    this.snapClinchSpacing(attacker, defender, 1.05);
    const dx = attacker.x - defender.x;
    const dz = attacker.z - defender.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / len;
    const nz = dz / len;
    attacker.vx = nx * 2.2;
    attacker.vz = nz * 2.2;
    defender.vx = -nx * 1.1;
    defender.vz = -nz * 1.1;

    this.sound.playTakedownEscape();
    this.sound.speakCategory('referee_warning', BENGALI_REFEREE_CALLOUTS.takedownEscape);
    this.lastMoveLabel = 'Takedown Escaped!';
    this.bannerText = 'SPRAWLED!';
    this.bannerSubtext = `${defender.id === 'player' ? 'Clean 1s Escape!' : 'Opponent Defended!'}`;
    this.phaseTimer = 0.72;
    this.maybeTriggerCrowdReaction(true, 'positive', defender.fighterId, 'takedown');
    this.emitHud();
  }

  private completeTakedownToMount(attacker: FighterRuntimeState, defender: FighterRuntimeState) {
    this.takedownEscapeActive = false;
    this.takedownEscapeTimer = 0;
    this.takedownEscapeDefenderIsPlayer = false;
    this.takedownAttacker = null;
    this.takedownDefender = null;
    this.groundEscapeProgress = 0;

    this.sound.playSlam();
    this.shakeIntensity = 0.44;
    this.spawnImpactBurst(defender.x, this.getFloorY() + 0.14, defender.z, 0xd6d3d1, 16, 1.15);

    attacker.takedownsLanded += 1;
    attacker.state = 'ground_top';
    attacker.groundPos = 'mount';
    attacker.isTop = true;
    attacker.stateTime = 0;
    attacker.vx = 0;
    attacker.vz = 0;

    defender.state = 'ground_bottom';
    defender.groundPos = 'mount';
    defender.isTop = false;
    defender.stateTime = 0;
    defender.vx = 0;
    defender.vz = 0;
    defender.blocking = false;
    defender.health = Math.max(1, defender.health - 6.5);

    const diffSpec = DIFFICULTY_SPECS[this.config.difficulty] ?? DIFFICULTY_SPECS.medium;
    this.aiBlockTimer = 0;
    this.aiPendingDefense = false;
    if (defender.id === 'opponent') {
      this.aiGroundEscTimer = Math.max(this.MIN_DUEL_TAP_GAP, diffSpec.mountEscapeInterval * 0.55);
    } else {
      this.aiDecisionTimer = diffSpec.id === 'hard' ? 0.16 : diffSpec.id === 'medium' ? 0.24 : 0.42;
    }

    this.snapClinchSpacing(attacker, defender, 0.25);
    this.refereeCallout = '';
    this.sound.speakCategory('referee_warning', BENGALI_REFEREE_CALLOUTS.mount, true);
    if (attacker.id === 'player') {
      this.lastMoveLabel = 'Full Mount! Punch (J) / Submit (G)';
    } else {
      this.lastMoveLabel = 'Mounted! Block (L) / Mash Escape (E)';
    }
    this.maybeTriggerCrowdReaction(true, 'positive', attacker.fighterId, 'takedown');
    this.emitHud();
  }

  private triggerGroundEscapeTransition(defender: FighterRuntimeState, attacker: FighterRuntimeState) {
    this.groundEscapeProgress = 0;
    defender.escapesCompleted += 1;
    defender.state = 'ground_escape';
    defender.stateTime = 0;
    defender.stateDuration = 0.48;
    attacker.state = 'ground_recovery';
    attacker.stateTime = 0;
    attacker.stateDuration = 0.5;
    attacker.activeStrike = null;
    attacker.isTop = false;
    defender.isTop = false;

    const dx = attacker.x - defender.x;
    const dz = attacker.z - defender.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / len;
    const nz = dz / len;
    attacker.vx = nx * 2.4;
    attacker.vz = nz * 2.4;
    defender.vx = -nx * 1.1;
    defender.vz = -nz * 1.1;

    this.sound.playTakedownEscape();
    this.bannerText = 'ESCAPED!';
    this.bannerSubtext = 'Back to standing combat';
    this.phaseTimer = 0.72;
    this.lastMoveLabel = 'Ground Escape!';
    this.emitHud();
  }

  private beginSubmission(actor: FighterRuntimeState, target: FighterRuntimeState) {
    const subPool: SubmissionType[] = [
      'armbar_style',
      'triangle_style',
      'rear_control',
      'shoulder_lock_style',
      'leg_lock_style',
    ];
    const picked =
      Math.random() < 0.65
        ? FIGHTING_STYLES[actor.style].preferredSubmission
        : subPool[Math.floor(Math.random() * subPool.length)];
    this.submissionActive = true;
    this.submissionType = picked;
    this.submissionAttackerIsPlayer = actor.id === 'player';
    this.submissionProgress = 18;
    this.submissionEscape = 18;
    this.submissionTimer = 18.0;
    this.aiSubTapTimer = 0.25;
    this.lastSubAtkTapTime = -10;
    this.lastSubDefTapTime = -10;

    actor.state = 'submission_atk';
    actor.submissionType = picked;
    actor.stateTime = 0;
    actor.submissionsAttempted += 1;

    target.state = 'submission_def';
    target.submissionType = picked;
    target.stateTime = 0;

    this.refereeCallout = '';
    this.sound.speakCategory('referee_warning', BENGALI_REFEREE_CALLOUTS.submission, true);
    this.lastMoveLabel = SUBMISSION_LABELS[picked];
    this.sound.playCrowdSwell(0.55);
    this.emitHud();
  }

  private resolveSubmissionEscape(defender: FighterRuntimeState, attacker: FighterRuntimeState) {
    this.submissionActive = false;
    defender.escapesCompleted += 1;
    this.standUpPair(defender, attacker);
    this.lastMoveLabel = 'Submission Escaped!';
    this.bannerText = 'ESCAPED!';
    this.bannerSubtext = 'Back to standing combat';
    this.phaseTimer = 0.9;
    this.sound.playCrowdSwell(0.42);
    this.emitHud();
  }

  private resolveSubmissionFinish(attacker: FighterRuntimeState, defender: FighterRuntimeState) {
    this.submissionActive = false;
    defender.health = 0;
    defender.state = 'ko';
    attacker.state = 'victory';
    this.finishRound(attacker.id, 'Submission');
  }

  private standUpPair(a: FighterRuntimeState, b: FighterRuntimeState) {
    const floorY = this.getFloorY();
    this.snapClinchSpacing(a, b, 1.45);
    a.y = floorY;
    b.y = floorY;
    a.vx = 0;
    a.vz = 0;
    a.vy = 0;
    b.vx = 0;
    b.vz = 0;
    b.vy = 0;
    a.isGrounded = true;
    b.isGrounded = true;
    a.bufferedAction = null;
    b.bufferedAction = null;
    a.state = 'standup';
    a.stateTime = 0;
    a.stateDuration = 0.36;
    b.state = 'standup';
    b.stateTime = 0;
    b.stateDuration = 0.36;
    a.isTop = false;
    b.isTop = false;
    this.refereeCallout = '';
  }

  private isKickVariant(variant: StrikeVariant): boolean {
    return variant.includes('kick') || variant === 'sanda_sweep';
  }

  private isSweepingStrike(variant: StrikeVariant): boolean {
    return (
      variant === 'left_hook' ||
      variant === 'right_hook' ||
      variant === 'body_shot' ||
      variant === 'back_fist' ||
      variant === 'spinning_back_fist' ||
      variant === 'roundhouse_kick' ||
      variant === 'low_kick' ||
      variant === 'sanda_sweep' ||
      variant === 'high_kick' ||
      variant === 'spinning_kick' ||
      variant === 'spinning_back_kick' ||
      variant === 'turning_kick_180' ||
      variant === 'spinning_kick_360' ||
      variant === 'aerial_turning_kick' ||
      variant === 'weapon_swing'
    );
  }

  private computeEffectiveReach(
    attacker: FighterRuntimeState,
    variant: StrikeVariant,
    isWeapon: boolean
  ): number {
    const timing = STRIKE_TIMINGS[variant];
    const charSpec = CHARACTERS[attacker.fighterId];
    if (isWeapon) {
      return timing.reach + WEAPONS[attacker.weapon].reach;
    }
    if (attacker.state === 'ground_strike') {
      return timing.reach;
    }
    const anatomyScale = this.isKickVariant(variant)
      ? THREE.MathUtils.clamp(charSpec.legScale, 0.94, 1.07)
      : THREE.MathUtils.clamp((charSpec.heightScale + charSpec.shoulderScale) * 0.5, 0.94, 1.06);
    return timing.reach * anatomyScale;
  }

  private getStrikingLimbObject(
    rig: FighterRig,
    variant: StrikeVariant,
    isWeapon: boolean
  ): { limb: THREE.Object3D; hitRadius: number } {
    if (isWeapon) {
      return { limb: rig.weaponMount, hitRadius: 0.44 };
    }
    if (variant === 'elbow') {
      return { limb: rig.elbowR, hitRadius: 0.38 };
    }
    if (variant === 'knee' || variant === 'clinch_knee') {
      return { limb: rig.kneeR, hitRadius: 0.38 };
    }
    if (this.isKickVariant(variant)) {
      return { limb: rig.footR, hitRadius: 0.44 };
    }
    if (
      variant === 'jab' ||
      variant === 'left_hook' ||
      variant === 'body_shot' ||
      variant === 'back_fist' ||
      variant === 'ground_pound_left'
    ) {
      return { limb: rig.handL, hitRadius: 0.40 };
    }
    return { limb: rig.handR, hitRadius: 0.40 };
  }

  private applyStrikeDamage(attacker: FighterRuntimeState, defender: FighterRuntimeState): boolean {
    const style = FIGHTING_STYLES[attacker.style];
    const charSpec = CHARACTERS[attacker.fighterId];
    const defSpec = CHARACTERS[defender.fighterId];
    const weaponSpec = WEAPONS[attacker.weapon];
    const isWeapon = attacker.state === 'weapon_strike';
    const variant: StrikeVariant = attacker.activeStrike ?? 'jab';
    const timing = STRIKE_TIMINGS[variant];
    const isHeavy = isWeapon || timing.isHeavy;

    // 1. Exact anatomy-scaled per-strike reach check (never register hits visually out of range!)
    const reach = this.computeEffectiveReach(attacker, variant, isWeapon);
    const dist = this.distanceBetween(attacker, defender);
    if (dist > reach) return false;

    // 2. Tight facing-cone validation (prevents hits registering behind or far off to the side)
    if (dist > 0.25 && attacker.state !== 'ground_strike') {
      const toDefX = (defender.x - attacker.x) / dist;
      const toDefZ = (defender.z - attacker.z) / dist;
      const fwdX = Math.sin(attacker.yaw);
      const fwdZ = Math.cos(attacker.yaw);
      const minDot = this.isSweepingStrike(variant) ? 0.48 : 0.68;
      if (toDefX * fwdX + toDefZ * fwdZ < minDot) return false;
    }

    // 3. Live 3D limb world hitbox check matching the animated bone against the defender body cylinder
    const floorY = this.getFloorY();
    const isGroundTarget =
      defender.state === 'ground_bottom' || defender.state === 'ground_defense';
    let contactX = (attacker.x + defender.x) * 0.5;
    let contactZ = (attacker.z + defender.z) * 0.5;
    const isBodyShot = variant === 'body_shot';
    let contactY = floorY + (isGroundTarget ? 0.52 : isBodyShot ? 1.05 : 1.35);

    const isSpinningVariant =
      variant === 'spinning_back_fist' ||
      variant === 'spinning_kick' ||
      variant === 'spinning_back_kick' ||
      variant === 'turning_kick_180' ||
      variant === 'spinning_kick_360' ||
      variant === 'back_kick' ||
      variant === 'aerial_turning_kick';

    if (attacker.state !== 'ground_strike' && !isGroundTarget) {
      const attackerRig = attacker.id === 'player' ? this.playerRig : this.opponentRig;
      attackerRig.root.position.set(attacker.x, attacker.y, attacker.z);
      attackerRig.root.rotation.y = attacker.yaw;
      attackerRig.root.updateMatrixWorld(true);

      const { limb, hitRadius } = this.getStrikingLimbObject(attackerRig, variant, isWeapon);
      limb.getWorldPosition(_limbWorld);

      const defHeight = 1.85 * defSpec.heightScale;
      if (_limbWorld.y < floorY - 0.05 || _limbWorld.y > floorY + defHeight + 0.42) return false;

      if (!isSpinningVariant) {
        const defenderBodyRadius = 0.28 * THREE.MathUtils.lerp(1, defSpec.shoulderScale, 0.25);
        const maxLimbDist = defenderBodyRadius + hitRadius + (isWeapon ? weaponSpec.reach : 0);
        const horizLimbDist = Math.hypot(_limbWorld.x - defender.x, _limbWorld.z - defender.z);
        if (horizLimbDist > maxLimbDist) return false;
        contactX = THREE.MathUtils.lerp(_limbWorld.x, defender.x, 0.35);
        contactZ = THREE.MathUtils.lerp(_limbWorld.z, defender.z, 0.35);
      }

      contactY = THREE.MathUtils.clamp(_limbWorld.y, floorY + 0.35, floorY + defHeight);
    }

    // 4. Valid dodge / head-movement evasion
    if (defender.state === 'dodge') {
      const dm = defender.defenseMove;
      const evadeLabel =
        dm === 'roll' ? 'Rolled!' : dm === 'slip_left' || dm === 'slip_right' ? 'Slipped!' : dm === 'duck' ? 'Ducked!' : 'Evaded!';
      if (defender.id === 'player') {
        this.lastMoveLabel = evadeLabel;
        defender.energy = Math.min(defender.maxEnergy, defender.energy + 3.5);
        this.sound.playWhoosh(1.42);
      } else if (attacker.id === 'player') {
        this.lastMoveLabel = evadeLabel;
      }
      return true;
    }

    const atkPerf = this.getStaminaPerf(attacker.energy);
    const baseDmg = isWeapon ? timing.damage + weaponSpec.damageBonus : timing.damage;
    const staminaDmgScale = isHeavy ? atkPerf.heavyMult : atkPerf.powerMult;
    let dmg = baseDmg * style.powerMult * charSpec.basePower * staminaDmgScale;
    const isBlocked =
      defender.blocking &&
      defender.state !== 'clinch_strike' &&
      defender.state !== 'hitstun';

    const midX = contactX;
    const midZ = contactZ;
    const midY = contactY;

    const isLowThreat =
      attacker.activeStrike === 'low_kick' ||
      attacker.activeStrike === 'body_shot' ||
      attacker.activeStrike === 'sanda_sweep';
    if (defender.id === 'opponent') {
      this.aiThreatMemoryTimer = 1.85;
      if (isLowThreat) this.aiPlayerLowCount = Math.min(10, this.aiPlayerLowCount + 1);
      else this.aiPlayerHighCount = Math.min(10, this.aiPlayerHighCount + 1);
    }

    if (isBlocked) {
      dmg *= (isGroundTarget ? 0.28 : 0.24) / FIGHTING_STYLES[defender.style].defenseMult;
      defender.health = Math.max(1, defender.health - dmg);
      defender.energy = Math.max(0, defender.energy - (isGroundTarget ? 4.2 : 5.5));
      if (isGroundTarget) {
        // Blocked ground punch slightly disrupts escape bar
        this.groundEscapeProgress = Math.max(0, this.groundEscapeProgress - 5);
      } else if (defender.id === 'opponent') {
        const dSpec = DIFFICULTY_SPECS[this.config.difficulty] ?? DIFFICULTY_SPECS.medium;
        // Absorbing a blocked strike arms an intelligent counter window right as guard opens!
        this.aiCounterReadyTimer = dSpec.id === 'hard' ? 0.72 : dSpec.id === 'medium' ? 0.58 : 0.4;
        this.aiGuardPosture = isLowThreat ? 'low' : 'high';
        this.aiBlockTimer = Math.min(this.aiBlockTimer, 0.08 + dSpec.reactionDelay * 0.45);
        this.aiDecisionTimer = Math.min(this.aiDecisionTimer, 0.09);
      }
      this.sound.playBlock();
      this.spawnImpactBurst(midX, midY, midZ, 0x93c5fd, 6, 0.7);
      if (attacker.id === 'player') this.lastMoveLabel = 'Blocked!';
      return true;
    }

    // Track clean hits on AI so it immediately raises High Guard against multi-hit combos
    if (defender.id === 'opponent' && !isGroundTarget) {
      const dSpec = DIFFICULTY_SPECS[this.config.difficulty] ?? DIFFICULTY_SPECS.medium;
      this.aiComboHitPressure = Math.min(6, this.aiComboHitPressure + 1);
      if (Math.random() < dSpec.comboInterruptProb + Math.max(0, this.aiComboHitPressure - 1) * 0.14) {
        this.aiForceGuardTimer = dSpec.guardHoldMin + Math.random() * 0.1;
        this.aiGuardPosture = isLowThreat ? 'low' : 'high';
      }
    }

    defender.health = Math.max(0, defender.health - dmg);
    defender.hitFlash = 1.0;
    attacker.strikesLanded += 1;
    attacker.comboCount += 1;
    attacker.comboTimer = 2.1;
    if (attacker.comboCount > attacker.maxCombo) attacker.maxCombo = attacker.comboCount;

    // Track consecutive clean hits & accumulated impact for deterministic knockdowns (zero RNG!)
    defender.consecutiveHitsTaken += 1;
    defender.accumulatedImpact += dmg;
    defender.impactDecayTimer = 2.4;

    const isHeavyFinishStrike =
      attacker.activeStrike === 'spinning_back_fist' ||
      attacker.activeStrike === 'spinning_kick' ||
      attacker.activeStrike === 'spinning_back_kick' ||
      attacker.activeStrike === 'spinning_kick_360' ||
      attacker.activeStrike === 'turning_kick_180' ||
      attacker.activeStrike === 'flying_kick' ||
      attacker.activeStrike === 'aerial_turning_kick' ||
      attacker.activeStrike === 'power_straight' ||
      attacker.activeStrike === 'sanda_sweep' ||
      attacker.activeStrike === 'jump_kick' ||
      attacker.activeStrike === 'uppercut';

    if (isGroundTarget) {
      // Unblocked mount punch noticeably knocks back defender's escape progress bar
      this.groundEscapeProgress = Math.max(0, this.groundEscapeProgress - 14);
      this.shakeIntensity = isHeavy ? 0.24 : 0.12;
      this.sound.playHit(isHeavy ? 'heavy' : 'medium');
      this.spawnImpactBurst(midX, midY, midZ, isHeavy ? 0xf59e0b : 0xffe4b5, isHeavy ? 12 : 7, isHeavy ? 1.1 : 0.8);
      this.maybeTriggerCrowdReaction(isHeavy, 'positive', attacker.fighterId);
    } else {
      const pushX = defender.x - attacker.x;
      const pushZ = defender.z - attacker.z;
      const plen = Math.max(0.01, Math.hypot(pushX, pushZ));
      const landedStrike = attacker.activeStrike;
      const isPushKick = landedStrike === 'front_kick' || landedStrike === 'teep_kick';
      const kbBoost = isPushKick ? 1.48 : 1.0;
      defender.vx = (pushX / plen) * timing.knockback * kbBoost;
      defender.vz = (pushZ / plen) * timing.knockback * kbBoost;
      defender.hitReaction =
        isPushKick
          ? 'push'
          : landedStrike === 'low_kick' || landedStrike === 'sanda_sweep'
          ? 'leg'
          : landedStrike === 'body_shot' ||
            landedStrike === 'roundhouse_kick' ||
            landedStrike === 'side_kick' ||
            landedStrike === 'back_kick' ||
            landedStrike === 'knee' ||
            landedStrike === 'clinch_knee'
          ? 'body'
          : landedStrike === 'left_hook' || landedStrike === 'back_fist'
          ? 'head_left'
          : landedStrike === 'right_hook' ||
            landedStrike === 'high_kick' ||
            landedStrike === 'spinning_kick' ||
            landedStrike === 'spinning_back_fist' ||
            landedStrike === 'elbow' ||
            landedStrike === 'turning_kick_180'
          ? 'head_right'
          : 'head_back';
      defender.activeStrike = null;
      defender.blocking = false;
      defender.stateTime = 0;

      // Deterministic knockdown escalation: 5+ clean hits, OR 3+ hits with high accumulated impact, OR heavy finisher at threshold
      const shouldKnockdown =
        defender.health > 0 &&
        (defender.consecutiveHitsTaken >= 5 ||
          (defender.consecutiveHitsTaken >= 3 && defender.accumulatedImpact >= 14.5) ||
          (isHeavyFinishStrike && defender.accumulatedImpact >= 9.5));

      if (shouldKnockdown) {
        defender.state = 'knockdown';
        defender.stateDuration = 0.88;
        defender.consecutiveHitsTaken = 0;
        defender.accumulatedImpact = 0;
        defender.impactDecayTimer = 0;
        this.sound.playKnockdownImpact();
        this.shakeIntensity = 0.42;
        this.spawnImpactBurst(midX, midY, midZ, 0xfbbf24, 18, 1.35);
        this.lastMoveLabel = 'Knockdown!';
        this.maybeTriggerCrowdReaction(true, 'positive', attacker.fighterId, 'knockdown');
        // Occasional angry Bengali reaction on knockdown (non-forced, respecting cooldowns & variety)
        if (this.elapsedTime - this.lastKnockbackVoiceTime >= 10.5) {
          this.lastKnockbackVoiceTime = this.elapsedTime;
          this.maybeTriggerPlayerDialogue('knockback', false, defender.fighterId);
        }
      } else {
        defender.state = 'hitstun';
        defender.stateDuration = timing.hitstun;
        this.sound.playHit(isWeapon ? 'weapon' : isHeavy ? 'heavy' : 'medium');
        this.shakeIntensity = isHeavy ? 0.25 : 0.1;
        this.spawnImpactBurst(midX, midY, midZ, isHeavy ? 0xf59e0b : 0xffe4b5, isHeavy ? 14 : 8, isHeavy ? 1.2 : 0.85);
        const isKickStrike = Boolean(attacker.activeStrike && attacker.activeStrike.includes('kick'));
        const closeFight = Math.abs(this.p1.health - this.p2.health) < 18 && this.p1.health < 55;
        const ev: 'punch' | 'kick' | 'combo' | 'close_fight' =
          attacker.comboCount >= 3 ? 'combo' : closeFight ? 'close_fight' : isKickStrike ? 'kick' : 'punch';
        this.maybeTriggerCrowdReaction(isHeavy, 'positive', attacker.fighterId, ev);
        // Occasional non-spammy Bengali combat/damage dialogue (never forced mid-fight!)
        if (timing.knockback >= 3.6 && this.elapsedTime - this.lastKnockbackVoiceTime >= 10.5) {
          this.lastKnockbackVoiceTime = this.elapsedTime;
          this.maybeTriggerPlayerDialogue('knockback', false, defender.fighterId);
        } else if (
          this.elapsedTime - this.lastDamageVoiceTime >= 9.5 &&
          (defender.consecutiveHitsTaken >= 2 || isHeavy)
        ) {
          this.lastDamageVoiceTime = this.elapsedTime;
          this.maybeTriggerPlayerDialogue('damage', false, defender.fighterId);
        } else if (attacker.comboCount >= 3 || (isHeavy && Math.random() < 0.35)) {
          this.maybeTriggerPlayerDialogue(isHeavy ? 'taunt' : 'combat', false, attacker.fighterId);
        }
      }
    }

    this.hitstopTimer = isHeavy ? 0.055 : 0.028;

    if (defender.health <= 0) {
      if (this.config.mode === 'practice') {
        defender.health = 100;
      } else {
        defender.state = 'ko';
        defender.stateTime = 0;
        defender.vx = 0;
        defender.vz = 0;
        defender.blocking = false;
        defender.activeStrike = null;
        attacker.state = 'victory';
        attacker.activeStrike = null;
        this.finishRound(attacker.id, 'KO');
      }
    }
    return true;
  }

  private checkRefereeStrikeCollision(attacker: FighterRuntimeState): boolean {
    if (this.config.arena !== 'octagon' || this.refereeHitTimer > 0) return false;
    const variant: StrikeVariant = attacker.activeStrike ?? 'jab';
    const isWeapon = attacker.state === 'weapon_strike';
    const reach = this.computeEffectiveReach(attacker, variant, isWeapon) * 0.96;
    const rx = this.referee.root.position.x;
    const rz = this.referee.root.position.z;
    const dist = Math.hypot(rx - attacker.x, rz - attacker.z);
    if (dist > reach) return false;

    const fwdX = Math.sin(attacker.yaw);
    const fwdZ = Math.cos(attacker.yaw);
    const dot = ((rx - attacker.x) / Math.max(0.01, dist)) * fwdX + ((rz - attacker.z) / Math.max(0.01, dist)) * fwdZ;
    if (dot < 0.55) return false;

    // Real contact with the referee!
    this.refereeHitTimer = 1.75;
    const playComplaint = this.elapsedTime - this.lastRefComplaintTime >= 8.0;
    const warning = playComplaint
      ? BENGALI_REFEREE_HIT_COMPLAINT
      : this.sound.pickNonRepeating('referee_warning', BENGALI_REFEREE_WARNINGS);
    if (playComplaint) {
      this.lastRefComplaintTime = this.elapsedTime;
    }
    this.sound.playHit('medium');
    this.sound.playRefereeWarningTone();
    this.sound.speakCategory('referee_warning', warning, true);
    this.spawnImpactBurst(rx, this.getFloorY() + 1.32, rz, 0xf87171, 10, 0.9);
    this.refereeCallout = 'WARNING';
    this.lastMoveLabel = 'Referee Warning!';
    return true;
  }

  private finishRound(winner: 'player' | 'opponent' | 'draw', method: VictorySummary['method']) {
    if (this.phase === 'round_end' || this.phase === 'victory') return;
    this.sound.playBell(3);
    this.sound.playCrowdSwell(0.82);
    this.crowdExcitement = 1.0;

    if (winner === 'player') this.playerRoundWins += 1;
    else if (winner === 'opponent') this.opponentRoundWins += 1;
    // Save exact end-of-round winner & remaining stamina for round carryover
    this.lastRoundWinner = winner;
    this.p1RoundCarryEnergy = this.p1.energy;
    this.p2RoundCarryEnergy = this.p2.energy;

    // Assign varied non-repeating celebration & defeat poses!
    if (winner === 'player') {
      this.p1.celebrationVariant = this.pickNextCelebration();
      this.p1.state = 'victory';
      if (this.p2.state !== 'ko') this.p2.state = 'defeat';
    } else if (winner === 'opponent') {
      this.p2.celebrationVariant = this.pickNextCelebration();
      this.p2.state = 'victory';
      if (this.p1.state !== 'ko') this.p1.state = 'defeat';
    }

    const totalRounds = this.config.roundCount || 3;
    const roundsToWin = Math.floor(totalRounds / 2) + 1;
    const winnerName =
      winner === 'player'
        ? CHARACTERS[this.p1.fighterId].name
        : winner === 'opponent'
        ? CHARACTERS[this.p2.fighterId].name
        : 'Draw';

    const refCall =
      method === 'KO'
        ? BENGALI_REFEREE_CALLOUTS.ko
        : method === 'Submission'
        ? BENGALI_REFEREE_CALLOUTS.submissionWin
        : BENGALI_REFEREE_CALLOUTS.timeUp;
    this.refereeCallout = '';
    this.sound.speakCategory('referee_warning', refCall, true);

    const matchFinished =
      this.playerRoundWins >= roundsToWin ||
      this.opponentRoundWins >= roundsToWin ||
      this.roundNumber >= totalRounds ||
      this.config.mode === 'survival';

    if (matchFinished) {
      const overallWinner: 'player' | 'opponent' | 'draw' =
        this.playerRoundWins > this.opponentRoundWins
          ? 'player'
          : this.opponentRoundWins > this.playerRoundWins
          ? 'opponent'
          : winner;
      const overallWinnerName =
        overallWinner === 'player'
          ? CHARACTERS[this.p1.fighterId].name
          : overallWinner === 'opponent'
          ? CHARACTERS[this.p2.fighterId].name
          : 'Draw';

      this.phase = 'victory';
      this.bannerText = overallWinner === 'player' ? 'VICTORY' : overallWinner === 'opponent' ? 'DEFEAT' : 'DRAW';
      this.bannerSubtext = `${overallWinnerName} wins by ${method}`;
      this.victorySummary = {
        winner: overallWinner,
        winnerName: overallWinnerName,
        method,
        roundsWonPlayer: this.playerRoundWins,
        roundsWonOpponent: this.opponentRoundWins,
        totalRounds,
        strikesLanded: this.p1.strikesLanded,
        takedownsLanded: this.p1.takedownsLanded,
        submissionsAttempted: this.p1.submissionsAttempted,
        escapesCompleted: this.p1.escapesCompleted,
        maxCombo: this.p1.maxCombo,
        elapsedSeconds: Math.round(this.matchElapsedSeconds),
        creditsEarned: overallWinner === 'player' ? (this.config.mode === 'tournament' ? 120 : 65) : 20,
        tournamentStage: this.config.mode === 'tournament' ? this.tournamentStage : undefined,
        survivalStreak: this.config.mode === 'survival' ? this.survivalStreak : undefined,
      };
      // Real Bengali match victory / defeat voiceovers & roaring stadium crowd!
      const matchWinnerId = overallWinner === 'opponent' ? this.p2.fighterId : this.p1.fighterId;
      this.maybeTriggerCrowdReaction(true, 'positive', matchWinnerId, 'match_win');
      window.setTimeout(() => {
        if (this.phase === 'victory') {
          if (overallWinner === 'player') {
            this.maybeTriggerPlayerDialogue(
              method === 'Submission' ? 'victory_ludo' : 'match_win',
              true,
              matchWinnerId
            );
          } else {
            // Player lost: play the exact losing taunt ("বাড়ি গিয়ে লুডো খেল!") via opponent's voice
            this.sound.speakCategory(
              'player_voice',
              BENGALI_PLAYER_DIALOGUE.defeat[0],
              true,
              this.getSpeakerGender(this.p2.fighterId),
              this.p2.fighterId
            );
          }
        }
      }, 950);
    } else {
      this.phase = 'round_end';
      this.phaseTimer = 2.8;
      this.bannerText = method.toUpperCase();
      this.bannerSubtext = `${winnerName} takes Round ${this.roundNumber} / ${totalRounds}`;
      const roundWinnerId = winner === 'opponent' ? this.p2.fighterId : this.p1.fighterId;
      this.maybeTriggerCrowdReaction(true, 'positive', roundWinnerId, 'round_win');
      window.setTimeout(() => {
        if (this.phase === 'round_end') {
          this.maybeTriggerPlayerDialogue(
            winner === 'player' ? 'round_win' : 'defeat',
            true,
            this.p1.fighterId
          );
        }
      }, 900);
    }
    this.emitHud();
  }

  private updateAI(dt: number) {
    const modeSpec = GAME_MODES[this.config.mode];
    const diffSpec = DIFFICULTY_SPECS[this.config.difficulty] ?? DIFFICULTY_SPECS.medium;
    const ai = this.p2;
    const player = this.p1;
    const dist = this.distanceBetween(ai, player);

    // Practice mode: calm active-breathing sparring partner
    if (modeSpec.aiDifficulty === 0) {
      this.faceOpponent(ai, player, dt, 9);
      ai.blocking = false;
      ai.vx = THREE.MathUtils.damp(ai.vx, 0, 10, dt);
      ai.vz = THREE.MathUtils.damp(ai.vz, 0, 10, dt);
      ai.moveBlend = THREE.MathUtils.damp(ai.moveBlend, 0, 10, dt);
      if (ai.state === 'move') ai.state = 'idle';
      if (ai.state === 'submission_def') {
        this.submissionEscape += 14 * dt;
        if (this.submissionEscape >= 100) this.resolveSubmissionEscape(ai, player);
      }
      return;
    }

    // Decay tactical memory & switch fighting mindset dynamically (striker / counter / grappler)
    if (this.aiThreatMemoryTimer > 0) this.aiThreatMemoryTimer -= dt;
    if (this.aiCounterReadyTimer > 0) this.aiCounterReadyTimer -= dt;
    if (this.aiForceGuardTimer > 0) this.aiForceGuardTimer -= dt;
    this.aiPatternDecayTimer += dt;
    if (this.aiPatternDecayTimer >= 3.2) {
      this.aiPatternDecayTimer = 0;
      this.aiPlayerHighCount = Math.max(0, this.aiPlayerHighCount - 1);
      this.aiPlayerLowCount = Math.max(0, this.aiPlayerLowCount - 1);
      this.aiPlayerTakedownCount = Math.max(0, this.aiPlayerTakedownCount - 1);
      this.aiComboHitPressure = Math.max(0, this.aiComboHitPressure - 1);
    }
    this.aiStyleModeTimer -= dt;
    if (this.aiStyleModeTimer <= 0) {
      this.aiStyleModeTimer = diffSpec.id === 'hard' ? 2.8 + Math.random() * 1.8 : 4.0 + Math.random() * 2.5;
      const styleCat = FIGHTING_STYLES[ai.style].category;
      const r = Math.random();
      if (this.aiPlayerHighCount >= 4 && r < 0.55) {
        this.aiStyleMode = 'counter';
      } else if (styleCat === 'Grappling' && r < 0.52) {
        this.aiStyleMode = 'grappler';
      } else if (r < 0.42) {
        this.aiStyleMode = 'striker';
      } else if (r < 0.74) {
        this.aiStyleMode = 'counter';
      } else {
        this.aiStyleMode = 'grappler';
      }
    }

    const rememberAiMove = (tag: string) => {
      this.aiRecentMoves.push(tag);
      if (this.aiRecentMoves.length > 3) this.aiRecentMoves.shift();
    };

    const playerThreatRange =
      player.weapon !== 'none' && modeSpec.allowWeapons
        ? STRIKE_TIMINGS.weapon_swing.reach + WEAPONS[player.weapon].reach + 0.15
        : 1.9;
    const playerStrikeActive =
      (player.state === 'strike' || player.state === 'weapon_strike' || player.state === 'takedown_atk') &&
      dist <= playerThreatRange;
    const playerLowAttack =
      player.activeStrike === 'low_kick' ||
      player.activeStrike === 'body_shot' ||
      player.activeStrike === 'sanda_sweep';
    const playerHeavySpin =
      player.activeStrike === 'spinning_kick' ||
      player.activeStrike === 'spinning_back_kick' ||
      player.activeStrike === 'spinning_kick_360' ||
      player.activeStrike === 'turning_kick_180' ||
      player.activeStrike === 'spinning_back_fist' ||
      player.activeStrike === 'high_kick' ||
      player.activeStrike === 'axe_kick';

    // Decay block timer cleanly with dt — NEVER turtle passively once threat ends!
    if (this.aiBlockTimer > 0) {
      this.aiBlockTimer -= dt;
      ai.blocking = true;
      if (this.aiBlockTimer <= 0 || (!playerStrikeActive && this.aiCounterReadyTimer > 0 && ai.state === 'block')) {
        this.aiBlockTimer = 0;
        ai.blocking = false;
        if (ai.state === 'block') ai.state = 'idle';
      }
    } else {
      ai.blocking = false;
    }

    // 1. Submission duel (rapid fair taps scaled Easy < Medium < Impossible)
    if (this.submissionActive) {
      this.aiSubTapTimer -= dt;
      if (this.aiSubTapTimer <= 0) {
        const jitter = diffSpec.id === 'hard' ? 0.02 : 0.04;
        this.aiSubTapTimer = diffSpec.submissionTapInterval + Math.random() * jitter;
        if (ai.state === 'submission_def') {
          this.handleFighterAction(ai, player, 'escape');
        } else if (ai.state === 'submission_atk') {
          this.handleFighterAction(ai, player, 'grapple');
        }
      }
      return;
    }

    // 2. Live 1.0s Takedown Defense window
    if (this.takedownEscapeActive && this.takedownDefender === ai) {
      this.takedownAiEscapeDelay -= dt;
      if (this.takedownAiEscapeDelay <= 0) {
        this.takedownAiEscapeDelay = 99;
        this.handleFighterAction(ai, player, 'escape');
      }
      return;
    }

    // 3. Ground / Mount Combat (RAPID dedicated escape loop when pinned underneath!)
    if (ai.state === 'ground_top' || ai.state === 'ground_bottom' || ai.state === 'ground_defense') {
      const isBottom = ai.state === 'ground_bottom' || ai.state === 'ground_defense';
      if (isBottom) {
        const playerSwingingMount =
          player.state === 'ground_strike' &&
          player.stateDuration > 0 &&
          player.stateTime / player.stateDuration < 0.62;

        // Smart brief block only during the active punch swing (so damage & bar knockback stay low)
        const blockChance = Math.min(
          0.9,
          diffSpec.blockReactProb + (this.groundEscapeProgress >= 65 ? -0.25 : 0.14)
        );
        if (playerSwingingMount && this.aiBlockTimer <= 0 && Math.random() < blockChance) {
          ai.blocking = true;
          ai.state = 'ground_defense';
          this.aiBlockTimer = diffSpec.id === 'hard' ? 0.22 : 0.3;
          return;
        }

        // Release ground block right after punch impact & mash escape relentlessly!
        if (!playerSwingingMount && ai.state === 'ground_defense') {
          ai.blocking = false;
          this.aiBlockTimer = 0;
          ai.state = 'ground_bottom';
        }

        // Dedicated fast mount escape timer (independent of slow standing decision timer!)
        this.aiGroundEscTimer -= dt;
        if (this.aiGroundEscTimer <= 0 && !ai.blocking) {
          const jitter = diffSpec.id === 'hard' ? 0.015 : 0.035;
          this.aiGroundEscTimer = Math.max(
            this.MIN_DUEL_TAP_GAP + 0.008,
            diffSpec.mountEscapeInterval + Math.random() * jitter
          );
          ai.state = 'ground_bottom';
          this.handleFighterAction(ai, player, 'escape');
        }
        return;
      }

      // Mount top offense: fast alternating ground-and-pound + opportunistic submissions
      this.aiDecisionTimer -= dt;
      if (this.aiDecisionTimer <= 0) {
        this.aiDecisionTimer =
          diffSpec.id === 'hard'
            ? 0.22 + Math.random() * 0.1
            : diffSpec.id === 'medium'
            ? 0.32 + Math.random() * 0.14
            : 0.56 + Math.random() * 0.22;
        const r = Math.random();
        const subThreshold =
          modeSpec.allowSubmissions && (player.health < 55 || player.energy < 40) ? 0.38 : 0.2;
        if (modeSpec.allowSubmissions && r < subThreshold) {
          this.handleFighterAction(ai, player, 'grapple');
        } else if (r < 0.94 || diffSpec.id === 'hard') {
          this.handleFighterAction(ai, player, 'punch');
        } else {
          this.handleFighterAction(ai, player, 'escape');
        }
      }
      return;
    }

    // 4. Clinch Grapple (fast knees, takedowns, smart breaks)
    if (ai.state === 'clinch_hold') {
      this.aiDecisionTimer -= dt;
      if (this.aiDecisionTimer <= 0) {
        this.aiDecisionTimer = diffSpec.id === 'hard' ? 0.26 : diffSpec.id === 'medium' ? 0.38 : 0.58;
        const r = Math.random();
        if (ai.energy < 18) this.handleFighterAction(ai, player, 'escape');
        else if (r < 0.48) this.handleFighterAction(ai, player, 'kick');
        else if (r < 0.84) this.handleFighterAction(ai, player, 'takedown');
        else this.handleFighterAction(ai, player, 'escape');
      }
      return;
    }

    const canAct = ai.state === 'idle' || ai.state === 'move' || ai.state === 'block';
    if (!canAct) {
      // Clear guard timer while stunned/knocked down so AI doesn't stay stuck
      if (ai.state === 'hitstun') this.aiPendingDefense = false;
      return;
    }

    // Immediate post-hitstun High Guard against ongoing player combos!
    if (this.aiForceGuardTimer > 0 && !ai.blocking && ai.state !== 'dodge') {
      this.aiBlockTimer = this.aiForceGuardTimer;
      this.aiForceGuardTimer = 0;
      ai.blocking = true;
      ai.state = 'block';
    }

    // Smooth MMA facing pivot (faster on Medium & Impossible)
    const turnRate = diffSpec.id === 'hard' ? 16 : diffSpec.id === 'medium' ? 13 : 9.5;
    this.faceOpponent(ai, player, dt, turnRate);

    // 5. Intelligent Reactive Defense (High Guard / Low Guard / Slip / Combo Interrupt)
    if (playerStrikeActive && !ai.blocking) {
      this.aiGuardPosture = playerLowAttack ? 'low' : 'high';
      if (!this.aiPendingDefense) {
        this.aiPendingDefense = true;
        // Fighters react significantly faster when already under combo pressure!
        const pressureBoost = this.aiThreatMemoryTimer > 0 ? 0.62 : 1.0;
        const spinBoost = playerHeavySpin ? 0.72 : 1.0;
        this.aiReactDelayTimer = diffSpec.reactionDelay * pressureBoost * spinBoost;
      } else {
        this.aiReactDelayTimer -= dt;
        if (this.aiReactDelayTimer <= 0) {
          this.aiPendingDefense = false;
          const r = Math.random();
          // Bonus guard consistency when player is spamming combos
          const comboGuardBonus =
            this.aiComboHitPressure >= 2
              ? diffSpec.id === 'hard'
                ? 0.16
                : diffSpec.id === 'medium'
                ? 0.12
                : 0.04
              : 0;
          const effDodgeProb = Math.min(0.45, diffSpec.dodgeReactProb + (playerHeavySpin ? 0.1 : 0));
          const effBlockProb = Math.min(0.92, diffSpec.blockReactProb + comboGuardBonus);

          // Opportunistic Combo Interruption with a fast jab or low kick on Medium/Impossible
          if (
            diffSpec.id !== 'easy' &&
            playerHeavySpin &&
            dist <= 1.28 &&
            ai.energy >= 20 &&
            Math.random() < diffSpec.comboInterruptProb * 0.45
          ) {
            this.aiCounterReadyTimer = 0;
            this.handleFighterAction(ai, player, 'punch', 'forward');
            rememberAiMove('intercept_jab');
            return;
          }

          if (r < effDodgeProb && ai.energy > 14 && ai.dodgeCooldown <= 0) {
            this.aiCounterReadyTimer = diffSpec.id === 'hard' ? 0.75 : 0.55;
            this.handleFighterAction(ai, player, 'crouch');
            return;
          } else if (r < effDodgeProb + effBlockProb) {
            const holdSpan = diffSpec.guardHoldMax - diffSpec.guardHoldMin;
            this.aiBlockTimer = diffSpec.guardHoldMin + Math.random() * holdSpan;
            ai.blocking = true;
            ai.state = 'block';
          }
        }
      }
    } else if (!playerStrikeActive) {
      this.aiPendingDefense = false;
    }

    // Stamina recovery state machine:
    // <= 12% (including 0%) -> enter strict recovery mode (rest/guard, zero attacks)
    // >= 50% -> exit full rest into limited fighting mode
    // >= 75% -> full normal fighting mode; 100% -> peak performance
    if (ai.energy <= 12) {
      this.aiRecoveringStamina = true;
      this.aiComboQueue = [];
      this.aiCounterReadyTimer = 0;
    } else if (this.aiRecoveringStamina && ai.energy >= 50) {
      this.aiRecoveringStamina = false;
    }

    // Strict Stamina Recovery Mode (0%..49%): rest calmly at range or guard close threats (ZERO attacks!)
    if (this.aiRecoveringStamina) {
      this.aiComboQueue = [];
      this.aiCounterReadyTimer = 0;
      if (playerStrikeActive && dist <= 1.85) {
        ai.blocking = true;
        ai.state = 'block';
        this.aiBlockTimer = Math.max(this.aiBlockTimer, 0.22);
        ai.vx = THREE.MathUtils.damp(ai.vx, 0, 12, dt);
        ai.vz = THREE.MathUtils.damp(ai.vz, 0, 12, dt);
        this.updateLocomotionMetrics(ai, dt, 0);
        return;
      }
      if (dist < 1.85) {
        // Gentle retreat to safe resting range without burning stamina
        const dx = ai.x - player.x;
        const dz = ai.z - player.z;
        const len = Math.max(0.01, Math.hypot(dx, dz));
        const retreatSpd = 1.65;
        ai.vx = THREE.MathUtils.damp(ai.vx, (dx / len) * retreatSpd, 10, dt);
        ai.vz = THREE.MathUtils.damp(ai.vz, (dz / len) * retreatSpd, 10, dt);
        this.updateLocomotionMetrics(ai, dt, Math.hypot(ai.vx, ai.vz) / 3.6);
        if (!ai.blocking && ai.isGrounded) ai.state = 'move';
      } else {
        // Safe distance reached: FULL REST (idle) for maximum stamina recovery speed!
        ai.blocking = false;
        this.aiBlockTimer = 0;
        ai.vx = THREE.MathUtils.damp(ai.vx, 0, 12, dt);
        ai.vz = THREE.MathUtils.damp(ai.vz, 0, 12, dt);
        this.updateLocomotionMetrics(ai, dt, 0);
        if (ai.isGrounded) ai.state = 'idle';
      }
      return;
    }

    // 6. Dynamic MMA footwork & range management (actively closes distance on idle players!)
    const playerIdlePressure = this.playerIdleTimer >= 1.1 && ai.energy >= 32;
    this.aiFootworkTimer -= dt;
    if (this.aiFootworkTimer <= 0 || (playerIdlePressure && this.aiDesiredRange > 1.24)) {
      this.aiFootworkTimer = playerIdlePressure
        ? 0.28 + Math.random() * 0.24
        : diffSpec.id === 'hard'
        ? 0.36 + Math.random() * 0.42
        : 0.55 + Math.random() * 0.7;
      if (Math.random() < diffSpec.strafeSwitchProb) {
        this.aiStrafeDir = -this.aiStrafeDir;
      }
      const lowStaminaReset = ai.energy < 50;
      if (lowStaminaReset) {
        this.aiDesiredRange = 2.05 + Math.random() * 0.3;
      } else if (playerIdlePressure) {
        this.aiDesiredRange = 0.96 + Math.random() * 0.2;
      } else if (this.aiStyleMode === 'grappler') {
        this.aiDesiredRange = 0.95 + Math.random() * 0.2;
      } else if (this.aiStyleMode === 'counter') {
        this.aiDesiredRange = 1.22 + Math.random() * 0.24;
      } else {
        this.aiDesiredRange =
          Math.random() < diffSpec.pressureBias ? 1.0 + Math.random() * 0.2 : 1.28 + Math.random() * 0.2;
      }
      this.aiRangeWeave = (Math.random() - 0.5) * 0.16;
    }

    // Helpers for varied, non-repetitive directional move selection
    const pickPunchDir = (preferCounter = false): AttackDirection => {
      if (preferCounter) {
        const cDirs: AttackDirection[] =
          this.aiGuardPosture === 'low'
            ? ['up_forward', 'forward_double', 'left', 'right']
            : ['forward_double', 'left', 'right', 'down', 'up_forward'];
        return cDirs[Math.floor(Math.random() * cDirs.length)];
      }
      const pool: AttackDirection[] =
        diffSpec.id === 'easy'
          ? ['forward', 'forward_double', 'left', 'right', 'down']
          : ['forward', 'forward_double', 'left', 'right', 'down', 'backward', 'up_forward', 'back_spin'];
      const weighted = Math.random() < 0.74 ? pool.slice(0, Math.min(6, pool.length)) : pool;
      return weighted[Math.floor(Math.random() * weighted.length)];
    };

    const pickKickDir = (range: number): AttackDirection => {
      if (diffSpec.id === 'easy') {
        const simple: AttackDirection[] = ['forward', 'down', 'left', 'right'];
        return simple[Math.floor(Math.random() * simple.length)];
      }
      if (range > 1.28) {
        const longKicks: AttackDirection[] = ['forward', 'forward_side', 'up_forward', 'up', 'backward'];
        return longKicks[Math.floor(Math.random() * longKicks.length)];
      }
      const closeKicks: AttackDirection[] = ['down', 'left', 'right', 'forward', 'back_spin', 'up_forward'];
      return closeKicks[Math.floor(Math.random() * closeKicks.length)];
    };

    const aiHasWeapon = ai.weapon !== 'none' && modeSpec.allowWeapons;
    const maxAiAttackRange = aiHasWeapon
      ? Math.max(1.56, STRIKE_TIMINGS.weapon_swing.reach + WEAPONS[ai.weapon].reach)
      : 1.56;
    const punchReachLimit = 1.28;

    // 7. Immediate Counter Attack Window (after successful guard block or dodge slip!)
    if (this.aiCounterReadyTimer > 0 && !ai.blocking && dist <= maxAiAttackRange && ai.energy >= 12) {
      const counterNow =
        !playerStrikeActive ||
        (player.stateDuration > 0 && player.stateTime / player.stateDuration > 0.56);
      if (counterNow) {
        this.aiCounterReadyTimer = 0;
        if (Math.random() < diffSpec.counterProb) {
          const style = FIGHTING_STYLES[ai.style];
          const r = Math.random();
          if (style.category === 'Grappling' && dist <= 1.75 && r < 0.36) {
            this.handleFighterAction(ai, player, 'takedown');
            rememberAiMove('counter_td');
          } else if (dist <= punchReachLimit && r < 0.58) {
            const pDir = pickPunchDir(true);
            this.handleFighterAction(ai, player, 'punch', pDir);
            rememberAiMove(`cp_${pDir}`);
            if (Math.random() < diffSpec.comboFollowupProb) {
              this.aiComboQueue.push({ action: 'kick', dir: pickKickDir(dist) });
              if (diffSpec.id === 'hard') {
                this.aiComboQueue.push({ action: 'punch', dir: pickPunchDir() });
              }
            }
          } else if (dist <= 1.56) {
            const kDir = pickKickDir(dist);
            this.handleFighterAction(ai, player, 'kick', kDir);
            rememberAiMove(`ck_${kDir}`);
            if (diffSpec.id !== 'easy' && Math.random() < diffSpec.comboFollowupProb) {
              this.aiComboQueue.push({ action: 'punch', dir: pickPunchDir() });
            }
          } else if (aiHasWeapon) {
            this.handleFighterAction(ai, player, 'weapon_attack');
            rememberAiMove('counter_wpn');
          }
          this.aiDecisionTimer = diffSpec.id === 'hard' ? 0.14 : 0.2;
          return;
        }
      }
    }

    // 8. Decision tick: follow queued combo OR launch smart range-disciplined MMA offense
    this.aiDecisionTimer -= dt;
    if (this.aiDecisionTimer <= 0 && !ai.blocking) {
      // Tiered stamina discipline:
      // 50%..74% = limited fighting (light fast strikes, no heavy spinning kicks / takedowns)
      // 75%..100% = full normal fighting
      const isLimitedStamina = ai.energy < 75;
      const hasStamina = ai.energy >= 20;
      if (this.aiComboQueue.length > 0 && dist <= maxAiAttackRange && hasStamina) {
        const nextMove = this.aiComboQueue.shift()!;
        if (isLimitedStamina && (nextMove.action === 'takedown' || nextMove.dir === 'back_spin' || nextMove.dir === 'up')) {
          this.aiComboQueue = [];
        } else if (nextMove.action === 'punch' && dist > punchReachLimit) {
          // Don't throw empty-air punches outside arm's reach — switch to a kick if in kick range
          if (dist <= 1.56) {
            const kDir = pickKickDir(dist);
            this.aiLastAction = 'kick';
            this.handleFighterAction(ai, player, 'kick', kDir);
            rememberAiMove(`kick_${kDir}`);
            this.aiDecisionTimer = isLimitedStamina ? 0.28 : diffSpec.id === 'hard' ? 0.12 : 0.18;
            return;
          }
          this.aiComboQueue = [];
        } else {
          this.aiLastAction = nextMove.action;
          this.handleFighterAction(ai, player, nextMove.action, nextMove.dir);
          rememberAiMove(`${nextMove.action}_${nextMove.dir ?? ''}`);
          this.aiDecisionTimer = isLimitedStamina
            ? 0.28
            : diffSpec.id === 'hard'
            ? 0.12
            : diffSpec.id === 'medium'
            ? 0.16
            : 0.24;
          return;
        }
      }
      this.aiComboQueue = [];

      const span = diffSpec.decisionMax - diffSpec.decisionMin;
      const idlePaceMult = playerIdlePressure ? (diffSpec.id === 'hard' ? 0.52 : diffSpec.id === 'medium' ? 0.62 : 0.76) : 1.0;
      this.aiDecisionTimer =
        (diffSpec.decisionMin + Math.random() * span) * (isLimitedStamina ? 1.35 : 1.0) * idlePaceMult;

      // Punish whiffed/recovering OR idle players immediately!
      const playerWhiffed =
        (player.state === 'strike' || player.state === 'weapon_strike' || player.state === 'takedown_escape') &&
        player.stateDuration > 0 &&
        player.stateTime / player.stateDuration > 0.6;
      const effAttackProb = Math.min(
        0.99,
        diffSpec.attackProb * (isLimitedStamina ? 0.68 : 1.0) +
          (playerWhiffed ? 0.2 : 0) +
          (playerIdlePressure ? 0.32 : 0)
      );

      if (dist <= maxAiAttackRange && hasStamina && Math.random() < effAttackProb) {
        const style = FIGHTING_STYLES[ai.style];
        const r = Math.random();
        let chosen: ControlAction = 'punch';

        if (aiHasWeapon && (dist > 1.56 || r < 0.22)) {
          chosen = 'weapon_attack';
        } else if (
          (style.category === 'Grappling' || this.aiStyleMode === 'grappler') &&
          dist <= 1.75 &&
          r < diffSpec.takedownProb + diffSpec.grappleProb
        ) {
          chosen = r < diffSpec.takedownProb || dist > 1.38 ? 'takedown' : 'grapple';
        } else if (this.aiPlayerLowCount >= 3 && r < 0.3 && dist <= 1.56) {
          // Punish repetitive low kicks with jump kick or fast straight punch!
          chosen = dist > punchReachLimit || Math.random() < 0.55 ? 'kick' : 'punch';
        } else if (dist > punchReachLimit) {
          chosen = r < 0.8 ? 'kick' : ai.energy >= 22 ? 'takedown' : 'kick';
        } else if (r < 0.48) {
          chosen = 'punch';
        } else if (r < 0.78) {
          chosen = 'kick';
        } else if (r < 0.91 && ai.energy >= 22) {
          chosen = 'takedown';
        } else if (dist < 1.35) {
          chosen = 'grapple';
        } else {
          chosen = 'punch';
        }

        // Strict variety rule: avoid spamming the exact same action back-to-back
        if (chosen === this.aiLastAction && Math.random() < 0.78) {
          chosen = chosen === 'punch' ? 'kick' : chosen === 'kick' ? (dist <= punchReachLimit ? 'punch' : 'kick') : 'punch';
        }
        // Final reach safety: never throw punches from outside arm's reach
        if (chosen === 'punch' && dist > punchReachLimit) {
          chosen = dist <= 1.56 ? 'kick' : aiHasWeapon ? 'weapon_attack' : 'takedown';
        }
        this.aiLastAction = chosen;

        const dir =
          chosen === 'punch'
            ? isLimitedStamina
              ? 'forward'
              : pickPunchDir(false)
            : chosen === 'kick'
            ? isLimitedStamina
              ? Math.random() < 0.5
                ? 'down'
                : 'forward'
              : pickKickDir(dist)
            : undefined;
        // Skip expensive takedowns while in limited stamina recovery band (50%..74%)
        if (isLimitedStamina && chosen === 'takedown') {
          if (dist <= punchReachLimit) {
            this.handleFighterAction(ai, player, 'punch', 'forward');
            rememberAiMove('punch_forward');
          } else {
            this.handleFighterAction(ai, player, 'kick', 'down');
            rememberAiMove('kick_down');
          }
          return;
        }
        const moveKey = `${chosen}_${dir ?? ''}`;
        if (this.aiRecentMoves.includes(moveKey) && chosen === 'punch') {
          const altDir: AttackDirection = dir === 'down' ? 'left' : dir === 'left' ? 'right' : 'down';
          this.handleFighterAction(ai, player, 'punch', altDir);
          rememberAiMove(`punch_${altDir}`);
        } else if (this.aiRecentMoves.includes(moveKey) && chosen === 'kick') {
          const altKick: AttackDirection = dir === 'up_forward' ? 'right' : dir === 'right' ? 'forward' : 'up_forward';
          this.handleFighterAction(ai, player, 'kick', altKick);
          rememberAiMove(`kick_${altKick}`);
        } else {
          this.handleFighterAction(ai, player, chosen, dir);
          rememberAiMove(moveKey);
        }

        // Queue fluid multi-hit MMA combinations (guaranteed pressure chains against idle players when stamina allows!)
        const effComboProb = playerIdlePressure ? Math.max(diffSpec.comboFollowupProb, 0.86) : diffSpec.comboFollowupProb;
        if (!isLimitedStamina && Math.random() < effComboProb && (chosen === 'punch' || chosen === 'kick')) {
          if (chosen === 'punch') {
            this.aiComboQueue.push(
              Math.random() < 0.56
                ? { action: 'kick', dir: pickKickDir(dist) }
                : { action: 'punch', dir: pickPunchDir(false) }
            );
            if ((diffSpec.id === 'hard' || playerIdlePressure) && Math.random() < (playerIdlePressure ? 0.72 : 0.68)) {
              this.aiComboQueue.push(
                (style.category === 'Grappling' || this.aiStyleMode === 'grappler') && !playerIdlePressure
                  ? { action: 'takedown' }
                  : { action: 'kick', dir: pickKickDir(dist) }
              );
            } else if (diffSpec.id === 'medium' && Math.random() < 0.34) {
              this.aiComboQueue.push({ action: 'kick', dir: pickKickDir(dist) });
            }
          } else if (diffSpec.id !== 'easy' && Math.random() < (playerIdlePressure ? 0.8 : 0.58)) {
            this.aiComboQueue.push({ action: 'punch', dir: pickPunchDir(false) });
            if (diffSpec.id === 'hard' && Math.random() < 0.48) {
              this.aiComboQueue.push({ action: 'kick', dir: pickKickDir(dist) });
            }
          }
        }
        return;
      }

      // Opportunistic level-change shooting takedown from realistic shoot range
      if (
        dist > 1.65 &&
        dist < 2.65 &&
        Math.random() < diffSpec.takedownProb * (this.aiStyleMode === 'grappler' ? 0.85 : 0.42) &&
        ai.energy > 28
      ) {
        this.handleFighterAction(ai, player, 'takedown');
        rememberAiMove('shoot_td');
        return;
      }
    }

    // 9. Smooth responsive delta-time MMA footwork (continuous motion, faster forward close on idle players!)
    const styleSpeed = FIGHTING_STYLES[ai.style].speedMult * CHARACTERS[ai.fighterId].baseSpeed;
    const aiPerf = this.getStaminaPerf(ai.energy);
    const pressureSpdBoost = playerIdlePressure ? 1.18 : 1.0;
    const baseSpd = (ai.blocking ? 2.1 : 3.65) * styleSpeed * diffSpec.moveSpeedMult * aiPerf.moveMult * pressureSpdBoost;
    const dx = player.x - ai.x;
    const dz = player.z - ai.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / len;
    const nz = dz / len;
    const tx = -nz * this.aiStrafeDir;
    const tz = nx * this.aiStrafeDir;

    const targetRange = this.aiDesiredRange + this.aiRangeWeave;
    let radial = 0;
    let tangent = diffSpec.id === 'hard' ? 0.78 : diffSpec.id === 'medium' ? 0.68 : 0.52;

    if (dist > targetRange + 0.14) {
      radial = 1.0;
      tangent = playerIdlePressure ? 0.16 : 0.32;
    } else if (dist < Math.max(0.92, targetRange - 0.28)) {
      radial = ai.energy < 20 ? -0.88 : -0.62;
      tangent = 0.66;
    } else {
      radial = Math.sin(this.elapsedTime * (diffSpec.id === 'hard' ? 3.2 : 2.3)) * 0.28;
      tangent = diffSpec.id === 'hard' ? 0.82 : 0.66;
    }

    const dirLen = Math.max(1, Math.hypot(radial, tangent));
    const targetVx = ((nx * radial + tx * tangent) / dirLen) * baseSpd;
    const targetVz = ((nz * radial + tz * tangent) / dirLen) * baseSpd;

    const accelDamp = diffSpec.id === 'hard' ? 14 : diffSpec.id === 'medium' ? 11.5 : 8.5;
    ai.vx = THREE.MathUtils.damp(ai.vx, targetVx, accelDamp, dt);
    ai.vz = THREE.MathUtils.damp(ai.vz, targetVz, accelDamp, dt);

    const spd = Math.hypot(ai.vx, ai.vz);
    this.updateLocomotionMetrics(ai, dt, spd / 3.6);
    if (!ai.blocking && ai.isGrounded) {
      ai.state = spd > 0.16 ? 'move' : 'idle';
    }
  }

  private lastPadButtons: boolean[] = new Array<boolean>(16).fill(false);

  private updateGamepadCombat() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pad = navigator.getGamepads()?.[0];
    if (!pad) {
      this.padMoveX = 0;
      this.padMoveY = 0;
      return;
    }

    // Separate gamepad stick from virtual touch joystick & reset cleanly inside deadzone!
    const rawLx = pad.axes[0] ?? 0;
    const rawLy = pad.axes[1] ?? 0;
    this.padMoveX = Math.abs(rawLx) > 0.2 ? rawLx : 0;
    this.padMoveY = Math.abs(rawLy) > 0.2 ? rawLy : 0;

    const rx = pad.axes[2] ?? 0;
    if (
      (this.config.cameraMode === 'tpp' || this.config.cameraMode === 'fpp') &&
      Math.abs(rx) > 0.16
    ) {
      this.rotateCameraByDrag(rx * 5.5, 0);
    }

    const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
    const just = (idx: number) => pressed(idx) && !this.lastPadButtons[idx];

    if (just(0)) this.handleFighterAction(this.p1, this.p2, 'punch');
    if (just(1)) this.handleFighterAction(this.p1, this.p2, 'crouch');
    if (just(2)) this.handleFighterAction(this.p1, this.p2, 'kick');
    if (just(3)) this.handleFighterAction(this.p1, this.p2, 'jump');
    if (just(4)) this.handleFighterAction(this.p1, this.p2, 'grapple');
    if (just(5)) this.handleFighterAction(this.p1, this.p2, 'takedown');
    if (just(6)) this.handleFighterAction(this.p1, this.p2, 'weapon_attack');
    if (just(8)) this.toggleCameraMode();
    if (just(9)) this.setPaused(true);
    if (just(12) || just(13)) this.handleFighterAction(this.p1, this.p2, 'escape');

    this.p1.blocking = pressed(7) || this.touchBlockHeld || this.isActionHeld('block');

    for (let i = 0; i < 16; i++) {
      this.lastPadButtons[i] = pressed(i);
    }
  }

  private updateLocomotionMetrics(f: FighterRuntimeState, dt: number, blendTarget: number) {
    const spd = Math.hypot(f.vx, f.vz);
    f.moveBlend = THREE.MathUtils.damp(f.moveBlend, THREE.MathUtils.clamp(blendTarget, 0, 1), 12, dt);

    if (spd > 0.18) {
      const fwdX = Math.sin(f.yaw);
      const fwdZ = Math.cos(f.yaw);
      const rightX = -Math.cos(f.yaw);
      const rightZ = Math.sin(f.yaw);
      const nvx = f.vx / spd;
      const nvz = f.vz / spd;
      f.moveLocalZ = nvx * fwdX + nvz * fwdZ;   // +1 forward, -1 retreat
      f.moveLocalX = nvx * rightX + nvz * rightZ; // +1 strafe right, -1 left
      f.walkPhase += dt * (5.2 + spd * 1.95);
    } else {
      f.moveLocalX = THREE.MathUtils.damp(f.moveLocalX, 0, 12, dt);
      f.moveLocalZ = THREE.MathUtils.damp(f.moveLocalZ, 0, 12, dt);
    }
  }

  private updatePlayerMovement(dt: number) {
    const p = this.p1;
    p.blocking = this.touchBlockHeld || this.isActionHeld('block');

    // Grounded mount defense: defender holding block enters ground_defense (cannot walk!)
    if (p.state === 'ground_bottom' && p.blocking) {
      p.state = 'ground_defense';
      return;
    }
    if (p.state === 'ground_defense' && !p.blocking) {
      p.state = 'ground_bottom';
      return;
    }

    const canMove = p.state === 'idle' || p.state === 'move' || p.state === 'block' || p.state === 'jump';
    if (!canMove) return;

    // Combine touch joystick, gamepad stick, and keyboard cleanly
    let ix = this.virtualMoveX + this.padMoveX;
    let iz = this.virtualMoveY + this.padMoveY;
    if (this.isActionHeld('left')) ix -= 1;
    if (this.isActionHeld('right')) ix += 1;
    if (this.isActionHeld('forward')) iz -= 1;
    if (this.isActionHeld('backward')) iz += 1;

    const rawMag = Math.hypot(ix, iz);
    let moveMag = 0;
    if (rawMag > 0.1) {
      // Smooth deadzone remapping + clamp diagonal magnitude to 1.0
      moveMag = THREE.MathUtils.clamp((rawMag - 0.1) / 0.9, 0, 1);
      ix = (ix / rawMag) * moveMag;
      iz = (iz / rawMag) * moveMag;
    } else {
      ix = 0;
      iz = 0;
    }

    const styleSpeed = FIGHTING_STYLES[p.style].speedMult * CHARACTERS[p.fighterId].baseSpeed;
    const presetMult =
      p.movementPreset === 'aggressive' ? 1.08 : p.movementPreset === 'evasive' ? 1.12 : 1.0;
    const pPerf = this.getStaminaPerf(p.energy);
    const maxSpd = (p.blocking ? 2.25 : 4.25) * styleSpeed * presetMult * pPerf.moveMult;

    let targetVx = 0;
    let targetVz = 0;

    if (moveMag > 0) {
      if (this.config.cameraMode === 'tpp' || this.config.cameraMode === 'fpp') {
        // Compute camera-relative horizontal basis directly from TPP/FPP view
        this.camera.getWorldDirection(_camForward);
        _camForward.y = 0;
        if (_camForward.lengthSq() < 0.0001) _camForward.set(0, 0, -1);
        _camForward.normalize();
        _camRight.crossVectors(_camForward, THREE.Object3D.DEFAULT_UP).normalize();
        // Forward (iz < 0) moves along +_camForward; Left/Right circles smoothly
        targetVx = (_camRight.x * ix - _camForward.x * iz) * maxSpd;
        targetVz = (_camRight.z * ix - _camForward.z * iz) * maxSpd;
      } else {
        // Side-View: explicit crisp screen-space movement (left/right = X, up/down = Z depth)
        targetVx = ix * maxSpd;
        targetVz = iz * maxSpd;
      }
    }

    // Responsive delta-time acceleration & deceleration (consistent across 30/60/120Hz!)
    const accelLambda = moveMag > 0 ? 15.5 : 13.0;
    p.vx = THREE.MathUtils.damp(p.vx, targetVx, accelLambda, dt);
    p.vz = THREE.MathUtils.damp(p.vz, targetVz, accelLambda, dt);

    const curSpeed = Math.hypot(p.vx, p.vz);
    this.updateLocomotionMetrics(p, dt, moveMag > 0 ? Math.max(0.32, moveMag) : curSpeed / maxSpd);

    if (p.isGrounded) {
      if (p.blocking) {
        p.state = 'block';
      } else if (moveMag > 0 || curSpeed > 0.25) {
        p.state = 'move';
      } else {
        p.state = 'idle';
      }
    }

    this.faceOpponent(p, this.p2, dt, 12.5);
  }

  private stepFighterPhysics(f: FighterRuntimeState, other: FighterRuntimeState, dt: number) {
    f.stateTime += dt;
    f.hitFlash = Math.max(0, f.hitFlash - dt * 5.2);
    f.dodgeCooldown = Math.max(0, f.dodgeCooldown - dt);
    f.landingTimer = Math.max(0, f.landingTimer - dt);
    if (f.comboWindow > 0) {
      f.comboWindow -= dt;
      if (f.comboWindow <= 0) f.strikeComboIndex = 0;
    }
    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) f.comboCount = 0;
    }
    if (f.impactDecayTimer > 0) {
      f.impactDecayTimer -= dt;
      if (f.impactDecayTimer <= 0) {
        f.consecutiveHitsTaken = 0;
        f.accumulatedImpact = 0;
      }
    }
    // Realistic tiered stamina recovery (NEVER locks at 0% while walking/circling!):
    // Resting idle recovers fastest; guarding & footwork recover steadily; only active strikes/dodges/grapples drain stamina!
    const moveSpd = Math.hypot(f.vx, f.vz);
    const fatigueFactor = Math.max(0.75, 1 - (this.roundNumber - 1) * 0.05);
    if (f.staminaRegenDelay > 0) {
      f.staminaRegenDelay -= dt;
    } else if (f.state !== 'submission_def' && f.state !== 'submission_atk') {
      if (f.state === 'idle' || f.state === 'ground_top' || f.state === 'ground_bottom') {
        f.energy = Math.min(f.maxEnergy, f.energy + dt * 22.0 * fatigueFactor);
      } else if (f.blocking || f.state === 'block' || f.state === 'ground_defense') {
        f.energy = Math.min(f.maxEnergy, f.energy + dt * 9.5 * fatigueFactor);
      } else if (f.state === 'move') {
        const rate = moveSpd <= 2.4 ? 11.5 : 7.0;
        f.energy = Math.min(f.maxEnergy, f.energy + dt * rate * fatigueFactor);
      } else {
        f.energy = Math.min(f.maxEnergy, f.energy + dt * 13.0 * fatigueFactor);
      }
    }

    // Input buffer drain
    if (f.bufferTimer > 0) {
      f.bufferTimer -= dt;
      if (f.bufferTimer <= 0) f.bufferedAction = null;
    }

    // Synchronized Active Strike Hit Window [startupEnd .. activeEnd]
    if (
      (f.state === 'strike' ||
        f.state === 'weapon_strike' ||
        f.state === 'clinch_strike' ||
        f.state === 'ground_strike') &&
      !f.strikeHitApplied &&
      f.stateDuration > 0
    ) {
      const prog = f.stateTime / f.stateDuration;
      const timing = f.activeStrike ? STRIKE_TIMINGS[f.activeStrike] : STRIKE_TIMINGS.jab;
      if (prog >= timing.startupEnd && prog <= timing.activeEnd) {
        const connected = this.applyStrikeDamage(f, other);
        if (connected) {
          f.strikeHitApplied = true;
        } else if (f.state !== 'ground_strike' && this.checkRefereeStrikeCollision(f)) {
          f.strikeHitApplied = true;
        }
      } else if (prog > timing.activeEnd) {
        f.strikeHitApplied = true; // Missed cleanly — no late phantom hits or impact SFX!
        if (f.state === 'strike' && (timing.isHeavy || Math.random() < 0.35)) {
          this.maybeTriggerCrowdReaction(false, 'negative', f.fighterId);
        }
      }
    }

    // Dodge / head-movement motion (slips stay tight in boxing range; dashes burst further)
    if (f.state === 'dodge') {
      const dm = f.defenseMove;
      const spd =
        dm === 'slip_left' || dm === 'slip_right'
          ? 2.15
          : dm === 'roll'
          ? 2.65
          : dm === 'duck'
          ? 1.45
          : 5.8;
      f.vx = f.dodgeDirX * spd;
      f.vz = f.dodgeDirZ * spd;
    }

    // Delta-time friction on hitstun / strike / level-change shoot / escape push-back states
    if (
      f.state === 'hitstun' ||
      f.state === 'strike' ||
      f.state === 'weapon_strike' ||
      f.state === 'takedown_atk' ||
      f.state === 'takedown_escape' ||
      f.state === 'ground_escape' ||
      f.state === 'ground_recovery'
    ) {
      f.vx *= Math.exp(-8.5 * dt);
      f.vz *= Math.exp(-8.5 * dt);
    }

    // State duration transitions
    if (f.state === 'takedown_atk' && f.stateTime >= f.stateDuration) {
      if (f.takedownType === 'level_change') {
        f.state = 'idle';
        f.vx = 0;
        f.vz = 0;
      } else if (this.takedownEscapeActive && this.takedownAttacker === f) {
        // Fallback safety in case state timer finishes before loop countdown
        this.completeTakedownToMount(f, other);
      }
    } else if (f.state === 'ground_strike' && f.stateTime >= f.stateDuration) {
      f.state = 'ground_top';
      f.activeStrike = null;
      f.stateTime = 0;
    } else if (f.state === 'clinch_strike' && f.stateTime >= f.stateDuration) {
      f.state = 'clinch_hold';
      f.activeStrike = null;
      f.stateTime = 0;
    } else if (f.state === 'knockdown' && f.stateTime >= f.stateDuration) {
      f.state = 'get_up';
      f.stateTime = 0;
      f.stateDuration = 0.62;
      // Occasional angry Bengali recovery line when standing back up from a knockdown
      if (this.elapsedTime - this.lastGetUpVoiceTime >= 11.5 && Math.random() < 0.45) {
        this.lastGetUpVoiceTime = this.elapsedTime;
        this.maybeTriggerPlayerDialogue('knockback', false, f.fighterId);
      }
    } else if (f.state === 'ground_escape' && f.stateTime >= f.stateDuration) {
      f.state = 'ground_recovery';
      f.stateTime = 0;
      f.stateDuration = 0.44;
    } else if (
      (f.state === 'strike' ||
        f.state === 'weapon_strike' ||
        f.state === 'hitstun' ||
        f.state === 'dodge' ||
        f.state === 'standup' ||
        f.state === 'get_up' ||
        f.state === 'takedown_escape' ||
        f.state === 'ground_recovery') &&
      f.stateTime >= f.stateDuration
    ) {
      f.state = 'idle';
      f.activeStrike = null;
      f.stateTime = 0;
      if (f.bufferedAction && f.state === 'idle') {
        const nextAct = f.bufferedAction;
        f.bufferedAction = null;
        if (f.id === 'player' && this.bufferedExplicitVariant) {
          const explicitVar = this.bufferedExplicitVariant;
          this.bufferedExplicitVariant = null;
          this.executeExplicitStrike(f, other, explicitVar);
        } else {
          this.handleFighterAction(f, other, nextAct);
        }
      }
    }

    // Apply position integration (only when not locked to takedown/ground/clinch/sub)
    const locked =
      (f.state === 'takedown_atk' && f.takedownType !== 'level_change') ||
      f.state === 'takedown_def' ||
      f.state === 'ground_top' ||
      f.state === 'ground_bottom' ||
      f.state === 'ground_defense' ||
      f.state === 'ground_strike' ||
      f.state === 'submission_atk' ||
      f.state === 'submission_def' ||
      f.state === 'clinch_hold';

    if (!locked) {
      f.x += f.vx * dt;
      f.z += f.vz * dt;
    }

    // Vertical gravity + landing detection
    const floorY = this.getFloorY();
    f.prevIsGrounded = f.isGrounded;
    if (!f.isGrounded || f.y > floorY) {
      f.vy -= 18.5 * dt;
      f.y += f.vy * dt;
      if (f.y <= floorY) {
        f.y = floorY;
        f.vy = 0;
        f.isGrounded = true;
        if (!f.prevIsGrounded) {
          f.landingTimer = 0.16;
        }
        if (f.state === 'jump') {
          f.state = 'idle';
          f.stateTime = 0;
        }
      }
    }

    // Keep inside arena bounds (cage radius or street crowd ring)
    const maxR = this.getArenaRadius() - 0.55;
    const distFromCenter = Math.hypot(f.x, f.z);
    if (distFromCenter > maxR) {
      f.x = (f.x / distFromCenter) * maxR;
      f.z = (f.z / distFromCenter) * maxR;
    }
  }

  private synchronizePairedStates() {
    // Keep paired fighters synchronized seamlessly with zero drifting or teleporting!
    if (this.takedownEscapeActive && this.takedownAttacker && this.takedownDefender) {
      const tdSpacing = this.takedownAttacker.takedownType === 'judo_throw' ? 0.88 : 1.0;
      this.takedownAttacker.vx = 0;
      this.takedownAttacker.vz = 0;
      this.takedownDefender.vx = 0;
      this.takedownDefender.vz = 0;
      this.takedownAttacker.y = this.getFloorY();
      this.takedownDefender.y = this.getFloorY();
      this.snapClinchSpacing(this.takedownAttacker, this.takedownDefender, tdSpacing);
    } else if (this.p1.state === 'clinch_hold' && this.p2.state === 'clinch_hold') {
      this.snapClinchSpacing(this.p1, this.p2, 0.92);
    } else if (
      this.p1.state === 'ground_top' ||
      this.p2.state === 'ground_top' ||
      this.p1.state === 'ground_strike' ||
      this.p2.state === 'ground_strike' ||
      this.submissionActive
    ) {
      const top =
        this.p1.state === 'ground_top' ||
        this.p1.state === 'ground_strike' ||
        this.p1.state === 'submission_atk'
          ? this.p1
          : this.p2;
      const bot = top === this.p1 ? this.p2 : this.p1;
      const spacing = this.submissionActive ? 0.55 : top.groundPos === 'mount' ? 0.25 : 0.48;
      this.snapClinchSpacing(top, bot, spacing);
    } else {
      // Standing collision separation so fighters never overlap bodies
      const dx = this.p2.x - this.p1.x;
      const dz = this.p2.z - this.p1.z;
      const dist = Math.hypot(dx, dz);
      const minDist = 0.88;
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const nz = dist > 0.001 ? dz / dist : 0;
        const push = (minDist - dist) * 0.5;
        this.p1.x -= nx * push;
        this.p1.z -= nz * push;
        this.p2.x += nx * push;
        this.p2.z += nz * push;
      }
    }
  }

  private updateSimulation(dt: number) {
    this.elapsedTime += dt;
    this.crowdExcitement = THREE.MathUtils.damp(this.crowdExcitement, 0.22, 1.4, dt);
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.6);

    // Update crowd bubbles TTL
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      this.bubbles[i].ttl -= dt;
      if (this.bubbles[i].ttl <= 0) this.bubbles.splice(i, 1);
    }

    // Update pooled particles
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      if (pt.life > 0) {
        pt.life -= dt;
        pt.vy -= 9.8 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        const mat = pt.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, pt.life / pt.maxLife);
        if (pt.life <= 0) pt.mesh.visible = false;
      }
    }

    // Hitstop freeze for heavy strike impact feel
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.phase === 'title') {
      this.activeArena.updateCrowd(this.elapsedTime, 0.35);
      updateFighterRigAnimation(this.playerRig, this.p1, this.elapsedTime, dt);
      updateFighterRigAnimation(this.opponentRig, this.p2, this.elapsedTime, dt);
      if (this.config.arena === 'octagon') {
        updateRefereeAnimation(this.referee, this.p1, this.p2, this.getFloorY(), this.elapsedTime, 'idle', dt);
      }
      return;
    }

    if (this.phase === 'paused') {
      return;
    }

    if (this.phase === 'intro') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0.65 && this.bannerText !== 'FIGHT!') {
        this.bannerText = 'FIGHT!';
        this.bannerSubtext = '';
        this.sound.playBell(1);
        // The ONLY English spoken word in the entire game!
        this.sound.speakFightStartEnglish();
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'playing';
        this.bannerText = '';
        this.bannerSubtext = '';
        this.refereeCallout = '';
        this.emitHud();
      }
    } else if (this.phase === 'round_end') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.roundNumber += 1;
        this.resetPositionsForRound(false, true);
        this.phase = 'intro';
        this.phaseTimer = 2.4;
        this.bannerText = `ROUND ${this.roundNumber}`;
        const p1Txt = `${CHARACTERS[this.p1.fighterId].shortName} ${Math.round(this.p1.health)}% (${this.p1RoundHpDelta}%)`;
        const p2Txt = `${CHARACTERS[this.p2.fighterId].shortName} ${Math.round(this.p2.health)}% (${this.p2RoundHpDelta}%)`;
        this.bannerSubtext = `${p1Txt} · ${p2Txt}`;
        this.emitHud();
      }
    } else if (this.phase === 'playing') {
      // Clear transient banner
      if (this.phaseTimer > 0) {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.bannerText = '';
          this.bannerSubtext = '';
        }
      }

      // Match clock & round countdown (3:00 per round, not in infinite practice)
      this.matchElapsedSeconds += dt;
      if (this.config.mode !== 'practice') {
        this.timerSeconds = Math.max(0, this.timerSeconds - dt);
        if (this.timerSeconds <= 0) {
          const winner =
            this.p1.health > this.p2.health ? 'player' : this.p2.health > this.p1.health ? 'opponent' : 'draw';
          this.finishRound(winner, 'Decision');
        }
      }

      // Exact 1.0-second takedown instant escape countdown
      if (this.takedownEscapeActive && this.takedownAttacker && this.takedownDefender) {
        this.takedownEscapeTimer -= dt;
        if (this.takedownEscapeTimer <= 0) {
          this.completeTakedownToMount(this.takedownAttacker, this.takedownDefender);
        }
      }

      // Referee hit reaction decay
      if (this.refereeHitTimer > 0) {
        this.refereeHitTimer -= dt;
        if (this.refereeHitTimer <= 0 && !this.submissionActive) {
          this.refereeCallout = '';
        }
      }

      // Active submission timer: ZERO passive progress or escape completion!
      // When the hold clock runs out, referee resets fighters cleanly to standing.
      if (this.submissionActive) {
        this.submissionTimer -= dt;
        if (this.submissionTimer <= 0) {
          this.submissionActive = false;
          this.standUpPair(this.p1, this.p2);
          this.refereeCallout = 'BREAK';
          this.sound.speakCategory('referee_warning', BENGALI_REFEREE_CALLOUTS.breakStand, true);
          this.bannerText = 'BREAK!';
          this.bannerSubtext = 'Hold timed out — back to feet';
          this.phaseTimer = 0.9;
        }
      }

      this.updateGamepadCombat();
      this.updatePlayerMovement(dt);
      this.updateAI(dt);
      this.stepFighterPhysics(this.p1, this.p2, dt);
      this.stepFighterPhysics(this.p2, this.p1, dt);
      this.synchronizePairedStates();

      // Special Idle Player Detection: if player stays completely stationary/inactive for ~5s,
      // opponent mocks them with "ভয় পেয়ে গেলি?" (10s cooldown, no dialogue overlap)
      const isPlayerActive =
        this.heldKeys.size > 0 ||
        Math.hypot(this.virtualMoveX, this.virtualMoveY) > 0.1 ||
        Math.hypot(this.padMoveX, this.padMoveY) > 0.2 ||
        this.touchBlockHeld ||
        this.p1.blocking ||
        this.p1.state !== 'idle' ||
        Math.hypot(this.p1.vx, this.p1.vz) > 0.25;
      const inSpecialState =
        this.submissionActive ||
        this.takedownEscapeActive ||
        this.p1.state === 'ko' ||
        this.p2.state === 'ko';
      if (isPlayerActive || inSpecialState) {
        this.playerIdleTimer = 0;
      } else {
        this.playerIdleTimer += dt;
        const opponentCanTaunt = this.p2.state === 'idle' || this.p2.state === 'move';
        if (
          this.playerIdleTimer >= 5.0 &&
          this.elapsedTime - this.lastIdleTauntTime >= 10.0 &&
          opponentCanTaunt &&
          !this.sound.isDialogueBusy()
        ) {
          this.lastIdleTauntTime = this.elapsedTime;
          this.playerIdleTimer = 0;
          this.maybeTriggerPlayerDialogue('idle_taunt', true, this.p2.fighterId);
        }
      }
    }

    // Update visuals
    this.activeArena.updateCrowd(this.elapsedTime, this.crowdExcitement);
    updateFighterRigAnimation(this.playerRig, this.p1, this.elapsedTime, dt);
    updateFighterRigAnimation(this.opponentRig, this.p2, this.elapsedTime, dt);

    if (this.config.arena === 'octagon') {
      const refSig =
        this.refereeHitTimer > 0
          ? 'hit_react'
          : this.phase === 'intro'
          ? 'start'
          : this.phase === 'victory' || this.phase === 'round_end'
          ? 'stop'
          : this.submissionActive ||
            this.p1.state === 'ground_top' ||
            this.p2.state === 'ground_top' ||
            this.p1.state === 'ground_strike' ||
            this.p2.state === 'ground_strike'
          ? 'watch_ground'
          : 'idle';
      updateRefereeAnimation(this.referee, this.p1, this.p2, this.getFloorY(), this.elapsedTime, refSig, dt);
    }
  }

  private updateCamera(dt: number) {
    const floorY = this.getFloorY();
    const midX = (this.p1.x + this.p2.x) * 0.5;
    const midZ = (this.p1.z + this.p2.z) * 0.5;
    const dist = this.distanceBetween(this.p1, this.p2);
    const isGroundOrSub =
      this.submissionActive ||
      this.p1.state === 'ground_top' ||
      this.p2.state === 'ground_top' ||
      this.p1.state === 'ground_strike' ||
      this.p2.state === 'ground_strike';

    // Always keep player head/wings visibility synchronized with active FPP state
    const fppNow = this.isFppCameraActive();
    if (fppNow !== this.fppActive) {
      this.syncFppVisibility(fppNow);
    }

    // Smoothly adapt FOV (wide natural eye perspective in FPP, cinematic 46° in TPP/SIDE)
    const targetFov = fppNow ? (this.p1.blocking ? 63 : 68) : 46;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7.5, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.phase === 'title') {
      // Atmospheric slow orbit showcase on Title screen
      const a = this.elapsedTime * 0.22;
      _camDesired.set(Math.sin(a) * 8.2, floorY + 3.15, Math.cos(a) * 8.2);
      _lookTarget.set(0, floorY + 1.15, 0);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 3, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 3, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 3, dt);
      this.fppRoll = THREE.MathUtils.damp(this.fppRoll, 0, 10, dt);
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(_lookTarget);
      return;
    }

    if (fppNow && this.playerRig && this.opponentRig) {
      // Update world transforms so hidden head matrix stays 100% accurate with zero 1-frame lag
      this.playerRig.root.updateMatrixWorld(true);
      this.opponentRig.root.updateMatrixWorld(true);
      this.playerRig.head.getWorldPosition(_fppHeadWorld);
      this.opponentRig.head.getWorldPosition(_fppOppWorld);

      // Compute clean horizontal facing vector toward opponent
      _fppFwd.set(this.p2.x - this.p1.x, 0, this.p2.z - this.p1.z);
      const horizDist = _fppFwd.length();
      if (horizDist < 0.001) {
        _fppFwd.set(Math.sin(this.p1.yaw), 0, Math.cos(this.p1.yaw));
      } else {
        _fppFwd.multiplyScalar(1 / horizDist);
      }
      _fppRight.set(-_fppFwd.z, 0, _fppFwd.x);

      // Softly recenter manual glance offsets when player isn't actively dragging
      if (!this.isPointerDragging) {
        this.fppYawOffset = THREE.MathUtils.damp(this.fppYawOffset, 0, 2.8, dt);
        this.fppPitchOffset = THREE.MathUtils.damp(this.fppPitchOffset, 0, 2.8, dt);
      }

      // Subtle natural movement head-bob (figure-8, gentle and motion-sickness safe)
      const isMovingStanding = this.p1.state === 'move' && this.p1.moveBlend > 0.08;
      const bobV = isMovingStanding ? Math.sin(this.p1.walkPhase * 2) * 0.017 * this.p1.moveBlend : 0;
      const bobH = isMovingStanding ? Math.sin(this.p1.walkPhase) * 0.011 * this.p1.moveBlend : 0;

      // Subtle kinetic motion during Punch, Kick, Guard, and Hitstun
      let fwdShift = 0.22; // keeps player's chest & shoulders safely behind near plane (zero clipping!)
      let upShift = 0.14;  // eye level slightly above neck base
      let sideShift = 0;
      let targetRoll = 0;
      let pitchBias = 0;

      const prog =
        this.p1.stateDuration > 0
          ? THREE.MathUtils.clamp(this.p1.stateTime / this.p1.stateDuration, 0, 1)
          : 0;
      const pulse = Math.sin(prog * Math.PI);

      if (this.p1.blocking || this.p1.state === 'block' || this.p1.state === 'ground_defense') {
        // Tuck slightly into tight high-guard posture so raised gloves frame peripheral view
        fwdShift -= 0.03;
        upShift -= 0.065;
        pitchBias = -0.02;
      } else if (
        this.p1.state === 'strike' ||
        this.p1.state === 'weapon_strike' ||
        this.p1.state === 'clinch_strike' ||
        this.p1.state === 'ground_strike'
      ) {
        const sv = this.p1.activeStrike ?? 'jab';
        const isKick =
          sv.includes('kick') || sv === 'sanda_sweep' || sv === 'knee' || sv === 'clinch_knee';
        if (isKick) {
          const isHighOrSpin =
            sv === 'high_kick' ||
            sv === 'roundhouse_kick' ||
            sv === 'spinning_kick' ||
            sv === 'spinning_back_kick' ||
            sv === 'spinning_kick_360' ||
            sv === 'turning_kick_180' ||
            sv === 'axe_kick';
          fwdShift -= (isHighOrSpin ? 0.08 : 0.04) * pulse;
          upShift += (sv === 'jump_kick' || sv === 'flying_kick' || sv === 'aerial_turning_kick' ? 0.05 : 0.025) * pulse;
          sideShift += (isHighOrSpin ? -0.05 : -0.02) * pulse;
          targetRoll = (isHighOrSpin ? 0.058 : 0.032) * pulse;
          pitchBias = 0.025 * pulse;
        } else {
          // Punch / elbow / palm / weapon swing: crisp forward drive with slight hip/shoulder roll
          const isLeft = sv === 'jab' || sv === 'left_hook' || sv === 'ground_pound_left';
          const isPower =
            sv === 'cross' ||
            sv === 'power_straight' ||
            sv === 'left_hook' ||
            sv === 'right_hook' ||
            sv === 'uppercut' ||
            sv === 'spinning_back_fist' ||
            sv === 'weapon_swing';
          fwdShift += (isPower ? 0.11 : 0.065) * pulse;
          upShift += (sv === 'body_shot' ? -0.05 : sv === 'uppercut' ? 0.03 : 0.008) * pulse;
          sideShift += (isLeft ? 0.025 : -0.025) * pulse;
          targetRoll = (isLeft ? -0.028 : 0.028) * (isPower ? 1.25 : 0.75) * pulse;
          pitchBias = (sv === 'uppercut' ? 0.035 : sv === 'body_shot' ? -0.03 : 0) * pulse;
        }
      } else if (this.p1.state === 'hitstun') {
        fwdShift -= 0.055 * pulse;
        pitchBias = 0.045 * pulse;
        targetRoll = -0.05 * pulse;
      }

      // Prevent clipping inside the opponent during ultra-close clinches or mount
      const safeFwdOffset = Math.min(fwdShift, Math.max(0.08, horizDist - 0.36));

      _camDesired.set(
        _fppHeadWorld.x + _fppFwd.x * safeFwdOffset + _fppRight.x * (sideShift + bobH),
        Math.max(floorY + 0.34, _fppHeadWorld.y + upShift + bobV),
        _fppHeadWorld.z + _fppFwd.z * safeFwdOffset + _fppRight.z * (sideShift + bobH)
      );

      // Compute smooth look direction locked onto opponent with gentle manual glance offset
      const baseLookYaw = Math.atan2(_fppFwd.x, _fppFwd.z) + this.fppYawOffset;
      const lookDirX = Math.sin(baseLookYaw);
      const lookDirZ = Math.cos(baseLookYaw);
      const lookDist = Math.max(1.2, horizDist);
      const oppEyeY = Math.max(floorY + 0.32, _fppOppWorld.y + (isGroundOrSub ? 0.08 : 0.08));
      const lookTargetY = THREE.MathUtils.clamp(
        oppEyeY + Math.tan(this.fppPitchOffset + pitchBias) * lookDist,
        floorY + 0.15,
        floorY + 3.2
      );
      _lookTarget.set(
        _camDesired.x + lookDirX * lookDist,
        lookTargetY,
        _camDesired.z + lookDirZ * lookDist
      );

      // Tight, responsive exponential damping (zero lag behind player movement, zero harsh jitter!)
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 14, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 14, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 14, dt);

      if (this.shakeIntensity > 0.01) {
        const mild = Math.min(0.035, this.shakeIntensity * 0.32);
        this.camera.position.x += (Math.random() - 0.5) * mild;
        this.camera.position.y += (Math.random() - 0.5) * mild * 0.7;
      }

      _camTarget.lerp(_lookTarget, 1 - Math.exp(-13 * dt));
      this.fppRoll = THREE.MathUtils.damp(this.fppRoll, targetRoll, 11, dt);
      const rollSin = Math.sin(this.fppRoll);
      const rollCos = Math.cos(this.fppRoll);
      this.camera.up.set(_fppRight.x * rollSin, rollCos, _fppRight.z * rollSin);
      this.camera.lookAt(_camTarget);
      _projVec.set(midX, floorY + 1.2, midZ).project(this.camera);
      return;
    }

    // Reset FPP roll & up-vector when switching back to TPP / SIDE / Intro / Victory
    this.fppRoll = THREE.MathUtils.damp(this.fppRoll, 0, 12, dt);
    this.camera.up.set(0, 1, 0);

    if (this.phase === 'intro') {
      const a = (2.15 - this.phaseTimer) * 0.65;
      _camDesired.set(midX + Math.sin(a) * 6.4, floorY + 2.35, midZ + Math.cos(a) * 6.8);
      _lookTarget.set(midX, floorY + 1.25, midZ);
    } else if (this.phase === 'victory') {
      const winner = this.victorySummary?.winner === 'opponent' ? this.p2 : this.p1;
      const a = this.elapsedTime * 0.55;
      _camDesired.set(winner.x + Math.sin(a) * 3.8, floorY + 1.9, winner.z + Math.cos(a) * 3.8);
      _lookTarget.set(winner.x, floorY + 1.25, winner.z);
    } else if (this.config.cameraMode === 'side') {
      // Cinematic Side-View framing both fighters with smooth zoom on clinch/submissions
      const zoomDist = isGroundOrSub ? 4.9 : THREE.MathUtils.clamp(5.2 + dist * 0.72, 5.6, 8.8);
      const height = isGroundOrSub ? 1.85 : 2.35;
      _camDesired.set(midX, floorY + height, midZ + zoomDist);
      _lookTarget.set(midX, floorY + (isGroundOrSub ? 0.62 : 1.15), midZ);
    } else {
      // Third-Person View (TPP): behind controlled player, tracks opponent, mouse/touch rotatable!
      const baseYaw = Math.atan2(this.p2.x - this.p1.x, this.p2.z - this.p1.z) + this.tppYawOffset;
      const camDist = isGroundOrSub ? 3.8 : 4.65;
      const horiz = Math.cos(this.tppPitch) * camDist;
      const vert = Math.sin(this.tppPitch) * camDist;
      _camDesired.set(
        this.p1.x - Math.sin(baseYaw) * horiz,
        floorY + 1.45 + vert,
        this.p1.z - Math.cos(baseYaw) * horiz
      );
      _lookTarget.set(
        THREE.MathUtils.lerp(this.p1.x, this.p2.x, 0.52),
        floorY + (isGroundOrSub ? 0.6 : 1.25),
        THREE.MathUtils.lerp(this.p1.z, this.p2.z, 0.52)
      );
    }

    // Smooth damping & decaying camera shake
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 7.2, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 7.2, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 7.2, dt);

    if (this.shakeIntensity > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.7;
    }

    _camTarget.lerp(_lookTarget, 1 - Math.exp(-8.5 * dt));
    this.camera.lookAt(_camTarget);
    // Keep projection matrix warm for future screen-space projections
    _projVec.set(midX, floorY + 1.2, midZ).project(this.camera);
  }

  private buildSnapshot(): HudSnapshot {
    const modeSpec = GAME_MODES[this.config.mode];
    const isGround =
      this.p1.state === 'ground_top' ||
      this.p1.state === 'ground_bottom' ||
      this.p1.state === 'ground_defense' ||
      this.p1.state === 'ground_strike';
    const groundPos = isGround ? this.p1.groundPos : null;

    const totalRounds = this.config.roundCount || 3;
    return {
      phase: this.phase,
      mode: this.config.mode,
      arena: this.config.arena,
      cameraMode: this.config.cameraMode,
      difficulty: this.config.difficulty,
      roundNumber: this.roundNumber,
      totalRounds,
      roundsToWin: Math.floor(totalRounds / 2) + 1,
      playerRoundWins: this.playerRoundWins,
      opponentRoundWins: this.opponentRoundWins,
      timerSeconds: this.timerSeconds,
      playerName: CHARACTERS[this.p1.fighterId].name,
      opponentName: CHARACTERS[this.p2.fighterId].name,
      playerFighter: this.p1.fighterId,
      opponentFighter: this.p2.fighterId,
      playerHealth: Math.round(this.p1.health),
      playerMaxHealth: this.p1.maxHealth,
      playerEnergy: Math.round(this.p1.energy),
      playerMaxEnergy: this.p1.maxEnergy,
      opponentHealth: Math.round(this.p2.health),
      opponentMaxHealth: this.p2.maxHealth,
      opponentEnergy: Math.round(this.p2.energy),
      opponentMaxEnergy: this.p2.maxEnergy,
      playerStyle: this.p1.style,
      opponentStyle: this.p2.style,
      playerWeapon: this.p1.weapon,
      opponentWeapon: this.p2.weapon,
      weaponsAllowed: modeSpec.allowWeapons,
      playerState: this.p1.state,
      opponentState: this.p2.state,
      groundPosition: groundPos,
      playerIsTop: this.p1.isTop,
      comboCount: this.p1.comboCount,
      lastMoveLabel: this.lastMoveLabel,
      playerActionLabel: this.p1.state.replace('_', ' ').toUpperCase(),
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      takedownEscape: this.takedownEscapeActive
        ? {
            active: true,
            defenderIsPlayer: this.takedownEscapeDefenderIsPlayer,
            timeRemaining: Math.max(0, this.takedownEscapeTimer),
            duration: TAKEDOWN_ESCAPE_DURATION,
          }
        : null,
      groundEscapeActive:
        (this.p1.state === 'ground_bottom' || this.p1.state === 'ground_defense') &&
        !this.submissionActive,
      groundEscapeProgress: Math.round(this.groundEscapeProgress),
      submission: this.submissionActive
        ? {
            active: true,
            type: this.submissionType,
            label: SUBMISSION_LABELS[this.submissionType],
            playerIsAttacker: this.submissionAttackerIsPlayer,
            progress: Math.round(this.submissionProgress),
            escapeMeter: Math.round(this.submissionEscape),
            timeRemaining: Math.max(0, this.submissionTimer),
          }
        : null,
      crowdBubbles: this.bubbles.map(({ ttl: _ttl, ...b }) => b),
      victorySummary: this.victorySummary,
      distance: this.distanceBetween(this.p1, this.p2),
      tournamentStage: this.tournamentStage,
      survivalStreak: this.survivalStreak,
      specialPowerArchitecture: this.p1.specialPower,
      refereeCallout: this.refereeCallout,
      playerExhausted: this.p1.energy <= 10,
      opponentExhausted: this.p2.energy <= 10,
      playerStaminaPerf: Math.round(this.getStaminaPerf(this.p1.energy).powerMult * 100),
      opponentStaminaPerf: Math.round(this.getStaminaPerf(this.p2.energy).powerMult * 100),
      playerRoundHpDelta: this.p1RoundHpDelta,
      opponentRoundHpDelta: this.p2RoundHpDelta,
    };
  }

  private emitHud() {
    this.onHudUpdate(this.buildSnapshot());
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(rawDt, 0.05);

    this.updateSimulation(dt);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.065) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientationResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    document.removeEventListener('fullscreenchange', this.handleOrientationResize);
    document.removeEventListener('webkitfullscreenchange', this.handleOrientationResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.streetArena.dispose();
    this.octagonArena.dispose();
    this.referee.dispose();
    this.rigCache.forEach((rig) => rig.dispose());
    this.textures.dispose();
    this.sound.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
