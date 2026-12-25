export type FighterCategory =
  | 'indian_politics'
  | 'original_heroes';

export type UnlockType = 'starter' | 'unlockable' | 'premium';

export type RarityTier = 'common' | 'rare' | 'epic' | 'legendary';

export type FighterId =
  // A. Indian Political Characters (satirical)
  | 'modi'
  | 'mamata'
  | 'yogi'
  | 'rahul'
  // B. Original Superhero Fighters (original alternatives, no licensed IP)
  | 'solar_sentinel'
  | 'silk_striker';

export type FightingStyleId =
  | 'boxing'
  | 'kickboxing'
  | 'muay_thai'
  | 'judo'
  | 'wrestling'
  | 'bjj'
  | 'taekwondo'
  | 'karate'
  | 'kung_fu'
  | 'sanda'
  | 'mma';

export type ArenaId = 'street' | 'octagon';

export type CameraMode = 'tpp' | 'side' | 'fpp';

export type AIDifficulty = 'easy' | 'medium' | 'hard';

export interface StrikeTimingSpec {
  duration: number;      // base seconds before style speedMult
  startupEnd: number;    // normalized 0..1 when active window begins
  activeEnd: number;     // normalized 0..1 when active window ends (recovery follows)
  reach: number;         // exact meters for valid hit registration
  damage: number;        // base damage
  energyCost: number;    // stamina cost
  isHeavy: boolean;
  hitstun: number;       // seconds of hitstun on clean hit
  knockback: number;     // impulse velocity
  lungeSpeed: number;    // small forward step during startup/active
}

export interface DifficultySpec {
  id: AIDifficulty;
  name: string;
  shortDesc: string;
  decisionMin: number;
  decisionMax: number;
  attackProb: number;
  comboFollowupProb: number;
  blockReactProb: number;
  dodgeReactProb: number;
  takedownProb: number;
  grappleProb: number;
  strafeSwitchProb: number;
  pressureBias: number;   // 0..1 preference to close distance vs circle
  reactionDelay: number;       // seconds before reacting to incoming strike
  submissionRate: number;      // fair escape/pressure multiplier
  submissionTapInterval: number; // seconds between AI taps during submissions
  moveSpeedMult: number;       // smooth movement speed multiplier (physics-fair)
  guardHoldMin: number;        // min seconds to hold guard when raised
  guardHoldMax: number;        // max seconds to hold guard before countering/moving
  counterProb: number;         // probability to counter immediately after block/slip
  comboInterruptProb: number;  // probability to raise guard or intercept mid-combo
  mountEscapeInterval: number; // seconds between AI rapid escape taps in mount bottom
  mountEscapeBonus: number;    // escape progress multiplier per AI tap in mount bottom
  takedownEscapeProb: number;  // probability AI sprawls inside 1.0s takedown window
  takedownEscapeDelay: number; // AI reaction time inside 1.0s takedown window
  accentColor: string;
}

export type GameModeId =
  | 'street_fight'
  | 'mma_octagon'
  | 'practice'
  | 'versus'
  | 'tournament'
  | 'survival'
  | 'weapon_fight'
  | 'mma_rules';

export type WeaponId =
  | 'none'
  // Classic Street Props
  | 'chai_kettle'
  | 'bamboo'
  | 'mic_stand'
  | 'umbrella'
  | 'chappal'
  // Martial Arts & Fantasy Weapons
  | 'katana'
  | 'long_sword'
  | 'dual_swords'
  | 'nunchaku'
  | 'staff'
  | 'spear'
  | 'daggers'
  | 'axe'
  | 'heavy_sword'
  | 'energy_blade';

export type GroundPosition = 'guard' | 'mount' | 'side_control';

export type SubmissionType =
  | 'armbar_style'
  | 'triangle_style'
  | 'rear_control'
  | 'shoulder_lock_style'
  | 'leg_lock_style';

export type PreviewAnimationId =
  | 'idle'
  | 'boxing'
  | 'kickboxing'
  | 'muay_thai'
  | 'grappling'
  | 'weapon'
  | 'victory';

export type CombatState =
  | 'idle'
  | 'move'
  | 'jump'
  | 'crouch'
  | 'block'
  | 'dodge'
  | 'strike'
  | 'weapon_strike'
  | 'hitstun'
  | 'clinch_entry'
  | 'clinch_hold'
  | 'clinch_strike'
  | 'takedown_atk'
  | 'takedown_def'
  | 'takedown_escape'
  | 'ground_top'
  | 'ground_bottom'
  | 'ground_defense'
  | 'ground_strike'
  | 'ground_escape'
  | 'ground_recovery'
  | 'submission_atk'
  | 'submission_def'
  | 'standup'
  | 'knockdown'
  | 'get_up'
  | 'ko'
  | 'defeat'
  | 'victory';

export type AttackDirection =
  | 'neutral'
  | 'forward'
  | 'forward_double'
  | 'backward'
  | 'back_spin'
  | 'left'
  | 'right'
  | 'down'
  | 'up'
  | 'up_forward'
  | 'forward_side';

export type StrikeVariant =
  | 'jab'
  | 'cross'
  | 'left_hook'
  | 'right_hook'
  | 'uppercut'
  | 'body_shot'
  | 'back_fist'
  | 'spinning_back_fist'
  | 'power_straight'
  | 'front_kick'
  | 'roundhouse_kick'
  | 'low_kick'
  | 'high_kick'
  | 'side_kick'
  | 'back_kick'
  | 'spinning_back_kick'
  | 'turning_kick_180'
  | 'spinning_kick_360'
  | 'spinning_kick'
  | 'jump_kick'
  | 'flying_kick'
  | 'aerial_turning_kick'
  | 'teep_kick'
  | 'elbow'
  | 'knee'
  | 'axe_kick'
  | 'karate_chop'
  | 'palm_strike'
  | 'sanda_sweep'
  | 'weapon_swing'
  | 'clinch_knee'
  | 'ground_pound'
  | 'ground_pound_left'
  | 'ground_pound_right'
  | 'ground_hammerfist';

export type TakedownType = 'single_leg' | 'double_leg' | 'judo_throw' | 'level_change';

export type GamePhase =
  | 'title'
  | 'character_select'
  | 'intro'
  | 'playing'
  | 'round_end'
  | 'paused'
  | 'victory';

export type ControlAction =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'punch'
  | 'kick'
  | 'block'
  | 'jump'
  | 'crouch'
  | 'grapple'
  | 'takedown'
  | 'escape'
  | 'weapon_attack'
  | 'switch_camera'
  | 'pause';

export type KeyBindings = Record<ControlAction, string>;

export interface FightingStyleSpec {
  id: FightingStyleId;
  name: string;
  origin: string;
  shortDesc: string;
  category: 'Striking' | 'Grappling' | 'Hybrid';
  primaryStance: string;
  punchCombo: StrikeVariant[];
  kickCombo: StrikeVariant[];
  clinchStrike: StrikeVariant;
  preferredTakedown: TakedownType;
  preferredSubmission: SubmissionType;
  speedMult: number;
  powerMult: number;
  grappleBonus: number;
  defenseMult: number;
  accentColor: string;
}

export interface CharacterCostume {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  emissive?: string;
}

export interface CharacterStats {
  speed: number;     // 0..100 fictional
  strength: number;  // 0..100 fictional
  defense: number;   // 0..100 fictional
  stamina: number;   // 0..100 fictional
  agility: number;   // 0..100 fictional
  grappling: number; // 0..100 fictional
}

export type CharacterBuildType =
  | 'average'
  | 'lean'
  | 'athletic'
  | 'heavy'
  | 'female_athletic'
  | 'armored'
  | 'robotic';

export type CharacterHairStyle =
  | 'short_white'
  | 'bun_dark'
  | 'bald'
  | 'short_dark'
  | 'short_brown'
  | 'spiky_dark'
  | 'buzz'
  | 'ponytail'
  | 'long_dark'
  | 'hood'
  | 'helmet_samurai'
  | 'helmet_tactical'
  | 'helmet_cyber'
  | 'helmet_silk'
  | 'turban';

export type CharacterFaceDetail =
  | 'glasses_beard'
  | 'glasses_bindi'
  | 'monk_tilak'
  | 'stubble'
  | 'full_beard'
  | 'clean'
  | 'mask_shinobi'
  | 'mask_skull'
  | 'mask_samurai'
  | 'mask_cyber'
  | 'mask_silk'
  | 'mask_hunter'
  | 'visor_tactical'
  | 'visor_phoenix'
  | 'mustache_warrior';

export type CharacterOutfitKind =
  | 'nehru_kurta'
  | 'saree'
  | 'saffron_robe'
  | 'white_kurta'
  | 'mma_shorts'
  | 'shadow_armor'
  | 'samurai_armor'
  | 'tactical_gear'
  | 'phoenix_suit'
  | 'electric_gi'
  | 'rajput_armor'
  | 'cyber_suit'
  | 'solar_armor'
  | 'silk_suit'
  | 'robot_titan'
  | 'monk_robe'
  | 'panther_suit'
  | 'hunter_coat';

export interface CharacterSpec {
  id: FighterId;
  rosterNumber: string; // "01" .. "24"
  name: string;
  shortName: string;
  inspiredLabel?: string; // Transparent note for fictional archetypes
  category: FighterCategory;
  characterClass: string;
  archetype: string;
  tagline: string;
  bio: string;
  rarity: RarityTier;
  unlockType: UnlockType;
  unlockCost: number; // Victory credits (0 for starter / premium)
  unlockRequirement: string;
  implementedFull: boolean; // True for all 24 procedural rigs; flags Phase 10+ expansion tiers
  // Colors (default costume)
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  emissiveColor?: string;
  skinTone: string;
  hairColor: string;
  // Anatomy & unique silhouette
  buildType: CharacterBuildType;
  heightScale: number;
  shoulderScale: number;
  torsoScale: number;
  legScale: number;
  hairStyle: CharacterHairStyle;
  faceDetail: CharacterFaceDetail;
  outfitKind: CharacterOutfitKind;
  hasElectricAura?: boolean;
  hasPhoenixWings?: boolean;
  // Combat identity
  baseSpeed: number;
  basePower: number;
  stats: CharacterStats;
  defaultStyle: FightingStyleId;
  defaultWeapon: WeaponId;
  compatibleWeapons: WeaponId[];
  costumes: CharacterCostume[];
  idleFlavor: number; // subtle per-character stance offset
  portraitAccent: string;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  category: 'Unarmed' | 'Street Prop' | 'Martial Arts' | 'Fantasy';
  damageBonus: number;
  reach: number;
  swingSpeed: number;
  energyCost: number;
  dualWield?: boolean;
  description: string;
}

export interface GameModeSpec {
  id: GameModeId;
  name: string;
  shortDesc: string;
  defaultArena: ArenaId;
  allowWeapons: boolean;
  allowSubmissions: boolean;
  roundsToWin: number;
  roundSeconds: number;
  aiDifficulty: number;
}

export interface SpecialPowerSlot {
  enabled: false;
  slotId: string;
  charge: number;
  cooldownRemaining: number;
}

export interface MatchConfig {
  mode: GameModeId;
  arena: ArenaId;
  playerFighter: FighterId;
  opponentFighter: FighterId;
  playerCostume: number;
  opponentCostume: number;
  cameraMode: CameraMode;
  playerStyle: FightingStyleId;
  opponentStyle: FightingStyleId;
  playerWeapon: WeaponId;
  opponentWeapon: WeaponId;
  movementPreset: 'balanced' | 'aggressive' | 'evasive';
  animationVariation: 'classic' | 'athletic' | 'technical';
  difficulty: AIDifficulty;
  roundCount: 3 | 5 | 10;
}

export interface GameSettings {
  keyBindings: KeyBindings;
  cameraSensitivity: number;
  muted: boolean;
  masterVolume: number;
  crowdVolume: number;
  playerVoiceVolume: number;
  refereeVolume: number;
  sfxVolume: number;
  musicVolume: number;
  voicesEnabled: boolean;
  showMobileControls: 'auto' | 'always' | 'never';
}

export interface PlayerProgression {
  credits: number;
  wins: number;
  matchesPlayed: number;
  unlockedIds: FighterId[];
}

export interface CrowdBubble {
  id: number;
  text: string;
  subtext?: string;
  isBengali: boolean;
  speaker?: 'crowd' | 'player' | 'referee';
  screenX: number;
  screenY: number;
  color: string;
}

export interface TakedownEscapeHudState {
  active: boolean;
  defenderIsPlayer: boolean;
  timeRemaining: number;
  duration: number;
}

export interface SubmissionHudState {
  active: boolean;
  type: SubmissionType;
  label: string;
  playerIsAttacker: boolean;
  progress: number;
  escapeMeter: number;
  timeRemaining: number;
}

export interface VictorySummary {
  winner: 'player' | 'opponent' | 'draw';
  winnerName: string;
  method: 'KO' | 'TKO' | 'Submission' | 'Decision' | 'Time Up';
  roundsWonPlayer: number;
  roundsWonOpponent: number;
  totalRounds: number;
  strikesLanded: number;
  takedownsLanded: number;
  submissionsAttempted: number;
  escapesCompleted: number;
  maxCombo: number;
  elapsedSeconds: number;
  creditsEarned: number;
  tournamentStage?: number;
  survivalStreak?: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameModeId;
  arena: ArenaId;
  cameraMode: CameraMode;
  difficulty: AIDifficulty;
  roundNumber: number;
  totalRounds: number;
  roundsToWin: number;
  playerRoundWins: number;
  opponentRoundWins: number;
  timerSeconds: number;
  playerName: string;
  opponentName: string;
  playerFighter: FighterId;
  opponentFighter: FighterId;
  playerHealth: number;
  playerMaxHealth: number;
  playerEnergy: number;
  playerMaxEnergy: number;
  opponentHealth: number;
  opponentMaxHealth: number;
  opponentEnergy: number;
  opponentMaxEnergy: number;
  playerStyle: FightingStyleId;
  opponentStyle: FightingStyleId;
  playerWeapon: WeaponId;
  opponentWeapon: WeaponId;
  weaponsAllowed: boolean;
  playerState: CombatState;
  opponentState: CombatState;
  groundPosition: GroundPosition | null;
  playerIsTop: boolean;
  comboCount: number;
  lastMoveLabel: string;
  playerActionLabel: string;
  bannerText: string;
  bannerSubtext: string;
  takedownEscape: TakedownEscapeHudState | null;
  groundEscapeActive: boolean;
  groundEscapeProgress: number;
  submission: SubmissionHudState | null;
  crowdBubbles: CrowdBubble[];
  victorySummary: VictorySummary | null;
  distance: number;
  tournamentStage: number;
  survivalStreak: number;
  specialPowerArchitecture: SpecialPowerSlot;
  refereeCallout: string;
  playerExhausted: boolean;
  opponentExhausted: boolean;
  playerStaminaPerf: number;
  opponentStaminaPerf: number;
  playerRoundHpDelta: number;
  opponentRoundHpDelta: number;
}

export interface MatchStateSnapshot {
  roundNumber: number;
  playerRoundWins: number;
  opponentRoundWins: number;
  lastRoundWinner: 'player' | 'opponent' | 'draw' | null;
  lastAppliedRoundTransition: number;
  p1Health: number;
  p1Energy: number;
  p1RoundStartHealth: number;
  p2Health: number;
  p2Energy: number;
  p2RoundStartHealth: number;
  timerSeconds: number;
  matchElapsedSeconds: number;
}

export interface FighterRuntimeState {
  id: 'player' | 'opponent';
  fighterId: FighterId;
  costumeIndex: number;
  style: FightingStyleId;
  weapon: WeaponId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  state: CombatState;
  stateTime: number;
  stateDuration: number;
  activeStrike: StrikeVariant | null;
  strikeHitApplied: boolean;
  strikeComboIndex: number;
  comboWindow: number;
  takedownType: TakedownType;
  hitFlash: number;
  staminaRegenDelay: number;
  comboCount: number;
  comboTimer: number;
  isGrounded: boolean;
  isCrouching: boolean;
  blocking: boolean;
  dodgeCooldown: number;
  dodgeDirX: number;
  dodgeDirZ: number;
  bufferedAction: ControlAction | null;
  bufferTimer: number;
  animSeed: number;
  strikesLanded: number;
  takedownsLanded: number;
  submissionsAttempted: number;
  escapesCompleted: number;
  maxCombo: number;
  groundPos: GroundPosition;
  isTop: boolean;
  submissionType: SubmissionType;
  movementPreset: 'balanced' | 'aggressive' | 'evasive';
  animationVariation: 'classic' | 'athletic' | 'technical';
  specialPower: SpecialPowerSlot;
  // Smooth locomotion & animation sync fields
  walkPhase: number;
  moveLocalX: number; // -1 strafe left, +1 strafe right (relative to fighter yaw)
  moveLocalZ: number; // +1 forward toward opponent, -1 retreat backward
  moveBlend: number;  // 0 idle .. 1 walk .. >0.7 run
  landingTimer: number;
  dodgeSign: number;  // -1 left slip, +1 right slip
  defenseMove?: 'dash' | 'slip_left' | 'slip_right' | 'roll' | 'duck';
  hitReaction?: 'head_left' | 'head_right' | 'head_back' | 'body' | 'push' | 'leg';
  prevIsGrounded: boolean;
  // Consecutive clean hit accumulation for deterministic combo knockdowns
  consecutiveHitsTaken: number;
  accumulatedImpact: number;
  impactDecayTimer: number;
  consecutiveAttackBurst: number;
  lastAttackTime: number;
  groundPunchIndex: number;
  celebrationVariant: 'arms_raised' | 'fist_pump' | 'bow_salute' | 'champion_bounce';
}
