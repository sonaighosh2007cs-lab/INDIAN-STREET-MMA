import { CHARACTER_ROSTER } from './roster';
import {
  AIDifficulty,
  ControlAction,
  DifficultySpec,
  FightingStyleId,
  FightingStyleSpec,
  GameModeId,
  GameModeSpec,
  KeyBindings,
  MatchConfig,
  StrikeTimingSpec,
  StrikeVariant,
  SubmissionType,
  WeaponId,
  WeaponSpec,
} from './types';

// Export 6-character roster under CHARACTERS for seamless backward compatibility
export const CHARACTERS = CHARACTER_ROSTER;

export const FIGHTING_STYLES: Record<FightingStyleId, FightingStyleSpec> = {
  boxing: {
    id: 'boxing',
    name: 'Boxing',
    origin: 'Sweet Science',
    shortDesc: 'Jabs, crosses, tight hooks, uppercuts, peek-a-boo guard, and slick head slips.',
    category: 'Striking',
    primaryStance: 'High Guard & Bob',
    punchCombo: ['jab', 'cross', 'left_hook', 'right_hook', 'uppercut'],
    kickCombo: ['low_kick', 'front_kick'],
    clinchStrike: 'uppercut',
    preferredTakedown: 'level_change',
    preferredSubmission: 'shoulder_lock_style',
    speedMult: 1.12,
    powerMult: 1.04,
    grappleBonus: 0.9,
    defenseMult: 1.15,
    accentColor: '#ef4444',
  },
  kickboxing: {
    id: 'kickboxing',
    name: 'Kickboxing',
    origin: 'Ring Striking',
    shortDesc: 'Balanced punch-to-kick combos with crisp front, roundhouse, low, and high kicks.',
    category: 'Striking',
    primaryStance: 'Tall Rhythmic Bounce',
    punchCombo: ['jab', 'cross', 'left_hook'],
    kickCombo: ['low_kick', 'front_kick', 'roundhouse_kick', 'high_kick'],
    clinchStrike: 'knee',
    preferredTakedown: 'double_leg',
    preferredSubmission: 'armbar_style',
    speedMult: 1.08,
    powerMult: 1.06,
    grappleBonus: 0.94,
    defenseMult: 1.04,
    accentColor: '#f97316',
  },
  muay_thai: {
    id: 'muay_thai',
    name: 'Muay Thai',
    origin: 'Art of Eight Limbs',
    shortDesc: 'Powerful elbows, clinch knees, teep push kicks, and whipping roundhouse kicks.',
    category: 'Striking',
    primaryStance: 'Long Rhythm Guard',
    punchCombo: ['jab', 'elbow', 'cross', 'elbow'],
    kickCombo: ['teep_kick', 'roundhouse_kick', 'knee', 'high_kick'],
    clinchStrike: 'clinch_knee',
    preferredTakedown: 'judo_throw',
    preferredSubmission: 'triangle_style',
    speedMult: 0.98,
    powerMult: 1.16,
    grappleBonus: 1.06,
    defenseMult: 1.05,
    accentColor: '#eab308',
  },
  judo: {
    id: 'judo',
    name: 'Judo',
    origin: 'Throwing Art',
    shortDesc: 'Aggressive clinch entries, balance breaks, stylized throws, and mat transitions.',
    category: 'Grappling',
    primaryStance: 'Grip-Ready Upright',
    punchCombo: ['palm_strike', 'jab', 'right_hook'],
    kickCombo: ['sanda_sweep', 'low_kick'],
    clinchStrike: 'knee',
    preferredTakedown: 'judo_throw',
    preferredSubmission: 'armbar_style',
    speedMult: 0.98,
    powerMult: 1.02,
    grappleBonus: 1.24,
    defenseMult: 1.08,
    accentColor: '#06b6d4',
  },
  wrestling: {
    id: 'wrestling',
    name: 'Wrestling',
    origin: 'Freestyle Control',
    shortDesc: 'Deep level changes, single-leg & double-leg takedowns, sprawls, and top control.',
    category: 'Grappling',
    primaryStance: 'Low Level-Change',
    punchCombo: ['left_hook', 'cross', 'uppercut'],
    kickCombo: ['low_kick', 'knee'],
    clinchStrike: 'clinch_knee',
    preferredTakedown: 'double_leg',
    preferredSubmission: 'shoulder_lock_style',
    speedMult: 1.02,
    powerMult: 1.06,
    grappleBonus: 1.28,
    defenseMult: 1.08,
    accentColor: '#3b82f6',
  },
  bjj: {
    id: 'bjj',
    name: 'Brazilian Jiu-Jitsu',
    origin: 'Ground Strategy',
    shortDesc: 'Fluid guard, mount, and side-control transitions with 5 stylized submission flows.',
    category: 'Grappling',
    primaryStance: 'Low Balanced Base',
    punchCombo: ['jab', 'palm_strike', 'cross'],
    kickCombo: ['teep_kick', 'low_kick'],
    clinchStrike: 'knee',
    preferredTakedown: 'single_leg',
    preferredSubmission: 'triangle_style',
    speedMult: 0.97,
    powerMult: 0.96,
    grappleBonus: 1.32,
    defenseMult: 1.12,
    accentColor: '#10b981',
  },
  taekwondo: {
    id: 'taekwondo',
    name: 'Taekwondo',
    origin: 'Dynamic Kicking',
    shortDesc: 'High kicks, side kicks, spinning kicks, jump kicks, and sweeping axe kicks.',
    category: 'Striking',
    primaryStance: 'Bladed Side Stance',
    punchCombo: ['jab', 'cross'],
    kickCombo: ['side_kick', 'high_kick', 'spinning_kick', 'axe_kick', 'jump_kick'],
    clinchStrike: 'front_kick',
    preferredTakedown: 'level_change',
    preferredSubmission: 'leg_lock_style',
    speedMult: 1.14,
    powerMult: 1.04,
    grappleBonus: 0.88,
    defenseMult: 0.98,
    accentColor: '#0ea5e9',
  },
  karate: {
    id: 'karate',
    name: 'Karate',
    origin: 'Traditional Blitz',
    shortDesc: 'Chambered snap punches, karate chops, sharp side kicks, and explosive entry bursts.',
    category: 'Striking',
    primaryStance: 'Wide Chambered Stance',
    punchCombo: ['cross', 'karate_chop', 'jab', 'uppercut'],
    kickCombo: ['front_kick', 'side_kick', 'roundhouse_kick', 'axe_kick'],
    clinchStrike: 'elbow',
    preferredTakedown: 'judo_throw',
    preferredSubmission: 'armbar_style',
    speedMult: 1.1,
    powerMult: 1.08,
    grappleBonus: 0.96,
    defenseMult: 1.08,
    accentColor: '#f43f5e',
  },
  kung_fu: {
    id: 'kung_fu',
    name: 'Kung Fu',
    origin: 'Traditional Forms',
    shortDesc: 'Flowing palm strikes, circular guards, sweeping low lines, and nimble footwork.',
    category: 'Hybrid',
    primaryStance: 'Flowing Crane Base',
    punchCombo: ['palm_strike', 'left_hook', 'karate_chop', 'cross'],
    kickCombo: ['sanda_sweep', 'spinning_kick', 'high_kick', 'teep_kick'],
    clinchStrike: 'palm_strike',
    preferredTakedown: 'judo_throw',
    preferredSubmission: 'shoulder_lock_style',
    speedMult: 1.12,
    powerMult: 0.99,
    grappleBonus: 1.04,
    defenseMult: 1.1,
    accentColor: '#d97706',
  },
  sanda: {
    id: 'sanda',
    name: 'Sanda',
    origin: 'Kick-Throw Hybrid',
    shortDesc: 'Rapid punch-kick entries mixed seamlessly with sweeps and snappy takedowns.',
    category: 'Hybrid',
    primaryStance: 'High-Low Hybrid',
    punchCombo: ['jab', 'cross', 'right_hook', 'palm_strike'],
    kickCombo: ['sanda_sweep', 'side_kick', 'roundhouse_kick', 'front_kick'],
    clinchStrike: 'clinch_knee',
    preferredTakedown: 'single_leg',
    preferredSubmission: 'leg_lock_style',
    speedMult: 1.07,
    powerMult: 1.05,
    grappleBonus: 1.12,
    defenseMult: 1.04,
    accentColor: '#a855f7',
  },
  mma: {
    id: 'mma',
    name: 'MMA',
    origin: 'Mixed Martial Arts',
    shortDesc: 'Complete standing, clinch, takedown, ground control, and submission toolkit.',
    category: 'Hybrid',
    primaryStance: 'Balanced Octagon Stance',
    punchCombo: ['jab', 'cross', 'left_hook', 'elbow'],
    kickCombo: ['low_kick', 'roundhouse_kick', 'teep_kick', 'high_kick'],
    clinchStrike: 'clinch_knee',
    preferredTakedown: 'double_leg',
    preferredSubmission: 'rear_control',
    speedMult: 1.06,
    powerMult: 1.08,
    grappleBonus: 1.16,
    defenseMult: 1.08,
    accentColor: '#f59e0b',
  },
};

export const FIGHTING_STYLE_LIST: FightingStyleSpec[] = Object.values(FIGHTING_STYLES);

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  none: {
    id: 'none',
    name: 'Unarmed / Gloves',
    category: 'Unarmed',
    damageBonus: 0,
    reach: 0,
    swingSpeed: 1,
    energyCost: 0,
    description: 'Pure martial arts strikes, clinches, takedowns, and submissions.',
  },
  // Street Props
  chai_kettle: {
    id: 'chai_kettle',
    name: 'Brass Chai Kettle',
    category: 'Street Prop',
    damageBonus: 6,
    reach: 0.45,
    swingSpeed: 0.96,
    energyCost: 11,
    description: 'Classic roadside tea kettle prop with crisp arc swing.',
  },
  bamboo: {
    id: 'bamboo',
    name: 'Bamboo Lathi',
    category: 'Street Prop',
    damageBonus: 7,
    reach: 0.95,
    swingSpeed: 0.92,
    energyCost: 13,
    description: 'Long-reach satirical street bamboo stick.',
  },
  mic_stand: {
    id: 'mic_stand',
    name: 'Rally Mic Stand',
    category: 'Street Prop',
    damageBonus: 8,
    reach: 0.85,
    swingSpeed: 0.86,
    energyCost: 14,
    description: 'Heavy metallic rally microphone stand.',
  },
  umbrella: {
    id: 'umbrella',
    name: 'Monsoon Umbrella',
    category: 'Street Prop',
    damageBonus: 5,
    reach: 0.72,
    swingSpeed: 1.08,
    energyCost: 9,
    description: 'Fast Kolkata monsoon classic with quick reach.',
  },
  chappal: {
    id: 'chappal',
    name: 'Iconic White Chappal',
    category: 'Street Prop',
    damageBonus: 6,
    reach: 0.55,
    swingSpeed: 1.18,
    energyCost: 8,
    description: 'Rapid-fire satirical street slap prop.',
  },
  // Martial Arts & Fantasy Weapons
  katana: {
    id: 'katana',
    name: 'Katana',
    category: 'Martial Arts',
    damageBonus: 9,
    reach: 1.0,
    swingSpeed: 1.05,
    energyCost: 13,
    description: 'Curved steel blade with swift sweeping slash arc.',
  },
  long_sword: {
    id: 'long_sword',
    name: 'Long Sword',
    category: 'Martial Arts',
    damageBonus: 10,
    reach: 1.08,
    swingSpeed: 0.92,
    energyCost: 14,
    description: 'Balanced straight dueling blade with regal crossguard.',
  },
  dual_swords: {
    id: 'dual_swords',
    name: 'Dual Swords',
    category: 'Martial Arts',
    damageBonus: 9,
    reach: 0.85,
    swingSpeed: 1.16,
    energyCost: 12,
    dualWield: true,
    description: 'Matched twin short-blades held in both hands.',
  },
  nunchaku: {
    id: 'nunchaku',
    name: 'Nunchaku',
    category: 'Martial Arts',
    damageBonus: 7,
    reach: 0.68,
    swingSpeed: 1.24,
    energyCost: 10,
    description: 'Rapid linked wooden batons for dazzling close combos.',
  },
  staff: {
    id: 'staff',
    name: 'Bo Staff',
    category: 'Martial Arts',
    damageBonus: 7,
    reach: 1.18,
    swingSpeed: 1.0,
    energyCost: 12,
    description: 'Extended hardwood staff offering superior spacing control.',
  },
  spear: {
    id: 'spear',
    name: 'War Spear',
    category: 'Martial Arts',
    damageBonus: 10,
    reach: 1.32,
    swingSpeed: 0.88,
    energyCost: 15,
    description: 'Long shaft topped with a forged steel thrust tip.',
  },
  daggers: {
    id: 'daggers',
    name: 'Twin Daggers',
    category: 'Martial Arts',
    damageBonus: 7,
    reach: 0.56,
    swingSpeed: 1.28,
    energyCost: 9,
    dualWield: true,
    description: 'Ultra-fast dual close-range stealth blades.',
  },
  axe: {
    id: 'axe',
    name: 'Battle Axe',
    category: 'Fantasy',
    damageBonus: 12,
    reach: 0.82,
    swingSpeed: 0.82,
    energyCost: 16,
    description: 'Heavy forged single-bit axe delivering massive knockback.',
  },
  heavy_sword: {
    id: 'heavy_sword',
    name: 'Heavy Greatsword',
    category: 'Fantasy',
    damageBonus: 13,
    reach: 1.16,
    swingSpeed: 0.78,
    energyCost: 17,
    description: 'Colossal wide-blade claymore with dramatic cleave arcs.',
  },
  energy_blade: {
    id: 'energy_blade',
    name: 'Energy Blade',
    category: 'Fantasy',
    damageBonus: 11,
    reach: 0.96,
    swingSpeed: 1.1,
    energyCost: 14,
    description: 'Original luminous plasma-edged sci-fi martial blade.',
  },
};

export const WEAPON_LIST: WeaponSpec[] = Object.values(WEAPONS);

export const GAME_MODES: Record<GameModeId, GameModeSpec> = {
  street_fight: {
    id: 'street_fight',
    name: 'Indian Street Fight',
    shortDesc: 'Classic Kolkata-Delhi street clash with weapons and roaring Bengali crowd.',
    defaultArena: 'street',
    allowWeapons: true,
    allowSubmissions: true,
    roundsToWin: 2,
    roundSeconds: 180,
    aiDifficulty: 1,
  },
  mma_octagon: {
    id: 'mma_octagon',
    name: 'MMA Octagon Fight',
    shortDesc: 'Step inside the eight-sided cage with 3-minute rounds, referee, and stadium crowd.',
    defaultArena: 'octagon',
    allowWeapons: false,
    allowSubmissions: true,
    roundsToWin: 2,
    roundSeconds: 180,
    aiDifficulty: 1,
  },
  mma_rules: {
    id: 'mma_rules',
    name: 'MMA Rules Match',
    shortDesc: 'Official 3-minute rounds: directional striking, clinch, takedowns, ground control & submissions.',
    defaultArena: 'octagon',
    allowWeapons: false,
    allowSubmissions: true,
    roundsToWin: 2,
    roundSeconds: 180,
    aiDifficulty: 1.35,
  },
  practice: {
    id: 'practice',
    name: 'Practice Mode',
    shortDesc: 'Test directional punches, kicks, grapples, all 6 fighters, weapons, and cameras.',
    defaultArena: 'octagon',
    allowWeapons: true,
    allowSubmissions: true,
    roundsToWin: 99,
    roundSeconds: 999,
    aiDifficulty: 0,
  },
  versus: {
    id: 'versus',
    name: 'Character vs Character',
    shortDesc: 'Choose any of the 6 fighters, round count (3/5/10), arena, and rules.',
    defaultArena: 'street',
    allowWeapons: true,
    allowSubmissions: true,
    roundsToWin: 2,
    roundSeconds: 180,
    aiDifficulty: 1.1,
  },
  tournament: {
    id: 'tournament',
    name: 'Tournament',
    shortDesc: 'Climb escalating 3-minute bouts across street & octagon arenas for bonus Credits.',
    defaultArena: 'octagon',
    allowWeapons: false,
    allowSubmissions: true,
    roundsToWin: 2,
    roundSeconds: 180,
    aiDifficulty: 1.0,
  },
  survival: {
    id: 'survival',
    name: 'Survival',
    shortDesc: 'Endless waves of opponents with partial health recovery between victories.',
    defaultArena: 'street',
    allowWeapons: true,
    allowSubmissions: true,
    roundsToWin: 1,
    roundSeconds: 180,
    aiDifficulty: 1.05,
  },
  weapon_fight: {
    id: 'weapon_fight',
    name: 'Weapon Fight',
    shortDesc: 'All-out prop, katana, greatsword, and fantasy blade showdown.',
    defaultArena: 'street',
    allowWeapons: true,
    allowSubmissions: false,
    roundsToWin: 2,
    roundSeconds: 180,
    aiDifficulty: 1.15,
  },
};

export const GAME_MODE_LIST: GameModeSpec[] = Object.values(GAME_MODES);

export const SUBMISSION_LABELS: Record<SubmissionType, string> = {
  armbar_style: 'Armbar-Style Hold',
  triangle_style: 'Triangle-Style Hold',
  rear_control: 'Rear-Control Hold',
  shoulder_lock_style: 'Shoulder-Lock-Style Hold',
  leg_lock_style: 'Leg-Lock-Style Hold',
};

// === BENGALI CROWD, PLAYER & REFEREE REAL VOICEOVER CATALOG ===
export interface DialogueLine {
  text: string;
  subtext: string;
  audioUrl?: string;
  audioUrls?: string[];      // Multiple male/female spectator variations
  femaleAudioUrl?: string;   // Dedicated female fighter voice clip
}

export const FEMALE_FIGHTER_IDS = new Set<string>(['mamata']);

// Positive Bengali crowd chants (explicitly using real recorded "মারুন" WAV files!)
export const BENGALI_CROWD_POSITIVE: DialogueLine[] = [
  {
    text: 'মারুন! মারুন!',
    subtext: 'Strike! Strike!',
    audioUrls: [
      '/audio/bengali/crowd/marun_marun_m1.wav',
      '/audio/bengali/crowd/marun_marun_f1.wav',
    ],
  },
  {
    text: 'দারুণ হচ্ছে! দারুণ হচ্ছে!',
    subtext: 'Awesome! Keep it up!',
    audioUrls: [
      '/audio/bengali/crowd/darun_hochhe_m1.wav',
      '/audio/bengali/crowd/darun_hochhe_f1.wav',
    ],
  },
  {
    text: 'আরও মারুন!',
    subtext: 'Hit harder!',
    audioUrls: [
      '/audio/bengali/crowd/aro_marun_m1.wav',
      '/audio/bengali/crowd/aro_marun_f1.wav',
    ],
  },
  {
    text: 'বাহ! কী মার!',
    subtext: 'Wow! What a hit!',
    audioUrls: [
      '/audio/bengali/crowd/bah_ki_mar_m1.wav',
      '/audio/bengali/crowd/bah_ki_mar_f1.wav',
    ],
  },
  {
    text: 'হেভি মারছে!',
    subtext: 'Heavy hits!',
    audioUrls: ['/audio/bengali/crowd/heavy_marche_m1.wav'],
  },
  {
    text: 'ওই তো! ভালো হয়েছে!',
    subtext: 'Yes! Well done!',
    audioUrls: ['/audio/bengali/crowd/oi_to_bhalo_m1.wav'],
  },
  {
    text: 'চালিয়ে যান!',
    subtext: 'Keep going!',
    audioUrls: ['/audio/bengali/crowd/chaliye_jan_m1.wav'],
  },
  {
    text: 'ওই যে! আবার মারুন!',
    subtext: 'There! Hit again!',
    audioUrls: ['/audio/bengali/crowd/oi_je_abar_marun_f1.wav'],
  },
  {
    text: 'মারুন! ছাড়বেন না!',
    subtext: 'Strike! Do not let go!',
    audioUrls: ['/audio/bengali/crowd/marun_chharben_na_m1.wav'],
  },
  {
    text: 'বাহ! দারুণ দারুণ!',
    subtext: 'Wow! Awesome awesome!',
    audioUrls: [
      '/audio/bengali/crowd/bah_ki_mar_m1.wav',
      '/audio/bengali/crowd/bah_ki_mar_f1.wav',
    ],
  },
  {
    text: 'খুব জোরে মারুন!',
    subtext: 'Hit very hard!',
    audioUrls: [
      '/audio/bengali/crowd/aro_marun_m1.wav',
      '/audio/bengali/crowd/heavy_marche_m1.wav',
    ],
  },
  {
    text: 'ও কি মারল!',
    subtext: 'What a hit!',
    audioUrls: [
      '/audio/bengali/crowd/heavy_marche_m1.wav',
      '/audio/bengali/crowd/bah_ki_mar_m1.wav',
    ],
  },
  {
    text: 'মারুন দিদি, মারুন!',
    subtext: 'Go Didi, strike!',
    audioUrls: ['/audio/bengali/crowd/marun_marun_m1.wav'],
  },
];

// Backward-compatible alias
export const BENGALI_CROWD_VOICES = BENGALI_CROWD_POSITIVE;

// Event-specific real crowd chants keyed by gameplay event
export const BENGALI_CROWD_EVENTS: Record<
  'punch' | 'kick' | 'combo' | 'takedown' | 'knockdown' | 'close_fight' | 'round_win' | 'match_win',
  DialogueLine[]
> = {
  punch: [
    BENGALI_CROWD_POSITIVE[0],
    BENGALI_CROWD_POSITIVE[3],
    BENGALI_CROWD_POSITIVE[2],
    BENGALI_CROWD_POSITIVE[7],
  ],
  kick: [
    BENGALI_CROWD_POSITIVE[4],
    BENGALI_CROWD_POSITIVE[5],
    BENGALI_CROWD_POSITIVE[1],
    BENGALI_CROWD_POSITIVE[3],
  ],
  combo: [
    BENGALI_CROWD_POSITIVE[6],
    BENGALI_CROWD_POSITIVE[8],
    BENGALI_CROWD_POSITIVE[1],
    BENGALI_CROWD_POSITIVE[2],
  ],
  takedown: [
    BENGALI_CROWD_POSITIVE[3],
    BENGALI_CROWD_POSITIVE[5],
    BENGALI_CROWD_POSITIVE[8],
    BENGALI_CROWD_POSITIVE[7],
  ],
  knockdown: [
    BENGALI_CROWD_POSITIVE[4],
    BENGALI_CROWD_POSITIVE[3],
    BENGALI_CROWD_POSITIVE[0],
    BENGALI_CROWD_POSITIVE[1],
  ],
  close_fight: [
    BENGALI_CROWD_POSITIVE[1],
    BENGALI_CROWD_POSITIVE[6],
    BENGALI_CROWD_POSITIVE[2],
  ],
  round_win: [
    BENGALI_CROWD_POSITIVE[5],
    BENGALI_CROWD_POSITIVE[1],
    BENGALI_CROWD_POSITIVE[6],
    BENGALI_CROWD_POSITIVE[0],
  ],
  match_win: [
    BENGALI_CROWD_POSITIVE[1],
    BENGALI_CROWD_POSITIVE[3],
    BENGALI_CROWD_POSITIVE[5],
    BENGALI_CROWD_POSITIVE[0],
  ],
};

// Character-specific spectator cheers (male & female real shouting!)
export const BENGALI_CROWD_CHARACTER: Record<string, DialogueLine[]> = {
  mamata: [
    {
      text: 'মারুন পিসি, মারুন!',
      subtext: 'Go PISI, strike!',
      audioUrls: [
        '/audio/bengali/crowd/marun_pisi_m1.wav',
        '/audio/bengali/crowd/marun_pisi_f1.wav',
      ],
    },
    BENGALI_CROWD_POSITIVE[5],
    BENGALI_CROWD_POSITIVE[1],
  ],
  modi: [
    BENGALI_CROWD_POSITIVE[0],
    BENGALI_CROWD_POSITIVE[3],
    BENGALI_CROWD_POSITIVE[6],
  ],
  default: [
    BENGALI_CROWD_POSITIVE[0],
    BENGALI_CROWD_POSITIVE[5],
    BENGALI_CROWD_POSITIVE[1],
  ],
};

// Negative / teasing crowd reactions on missed attacks
export const BENGALI_CROWD_NEGATIVE: DialogueLine[] = [
  {
    text: 'মিস করলি!',
    subtext: 'Missed!',
    audioUrls: ['/audio/bengali/crowd/miss_tease_m1.wav'],
  },
  {
    text: 'হায় হায়, মিস!',
    subtext: 'Oh no, missed!',
    audioUrls: ['/audio/bengali/crowd/hay_hay_miss_f1.wav'],
  },
  {
    text: 'এটা কী হলো?!',
    subtext: 'What was that?!',
    audioUrls: ['/audio/bengali/crowd/eta_ki_holo_m1.wav'],
  },
  {
    text: 'আরে, ঠিক করে মারুন!',
    subtext: 'Aim properly!',
    audioUrls: ['/audio/bengali/crowd/thik_kore_marun_m1.wav'],
  },
];

// Configurable Bengali player voiceover system (male + female real WAV clips!)
export const BENGALI_PLAYER_DIALOGUE: {
  combat: DialogueLine[];
  taunt: DialogueLine[];
  miss: DialogueLine[];
  damage: DialogueLine[];
  knockback: DialogueLine[];
  idle_taunt: DialogueLine[];
  round_win: DialogueLine[];
  match_win: DialogueLine[];
  victory_ludo: DialogueLine[];
  defeat: DialogueLine[];
} = {
  combat: [
    {
      text: 'ধুর! ঠিক করে মার!',
      subtext: 'Hit properly!',
      audioUrl: '/audio/bengali/player/dhur_thik_kore_mar_m.wav',
      femaleAudioUrl: '/audio/bengali/player/dhur_thik_kore_mar_f.wav',
    },
    {
      text: 'এটা কী খেলছিস?',
      subtext: 'What are you doing?',
      audioUrl: '/audio/bengali/player/eta_ki_khelchish_m.wav',
      femaleAudioUrl: '/audio/bengali/player/eta_ki_khelchish_f.wav',
    },
    {
      text: 'ভালো করে খেল!',
      subtext: 'Play well!',
      audioUrl: '/audio/bengali/player/bhalo_kore_khel_m.wav',
      femaleAudioUrl: '/audio/bengali/player/bhalo_kore_khel_f.wav',
    },
    {
      text: 'এবার দেখ!',
      subtext: 'Watch this now!',
      audioUrl: '/audio/bengali/player/ebar_dekh_m.wav',
      femaleAudioUrl: '/audio/bengali/player/ebar_dekh_f.wav',
    },
    {
      text: 'আর পারবি না!',
      subtext: 'You cannot take more!',
      audioUrl: '/audio/bengali/player/ar_parbi_na_m.wav',
      femaleAudioUrl: '/audio/bengali/player/ar_parbi_na_f.wav',
    },
    {
      text: 'ধুর, একদম ফালতু!',
      subtext: 'Ugh, total rubbish!',
      audioUrl: '/audio/bengali/player/street_angry_1_m.wav',
      femaleAudioUrl: '/audio/bengali/player/street_angry_1_f.wav',
    },
  ],
  taunt: [
    {
      text: 'বালটা খেলতে পারে না!',
      subtext: 'Cannot even play!',
      audioUrl: '/audio/bengali/player/balta_khelte_pare_na_m.wav',
      femaleAudioUrl: '/audio/bengali/player/balta_khelte_pare_na_f.wav',
    },
    {
      text: 'এতদিন ধরে শিখে এই খেলছিস?',
      subtext: 'All that training for this?',
      audioUrl: '/audio/bengali/player/etodin_dhore_shikhe_m.wav',
      femaleAudioUrl: '/audio/bengali/player/etodin_dhore_shikhe_f.wav',
    },
    {
      text: 'দেখলি? কেমন মারলাম!',
      subtext: 'Did you see that hit?',
      audioUrl: '/audio/bengali/player/dekhli_kemon_marlam_m.wav',
      femaleAudioUrl: '/audio/bengali/player/dekhli_kemon_marlam_f.wav',
    },
    {
      text: 'তোকে হারিয়েই ছাড়ব!',
      subtext: 'I will defeat you!',
      audioUrl: '/audio/bengali/player/toke_hariyei_chharbo_m.wav',
      femaleAudioUrl: '/audio/bengali/player/toke_hariyei_chharbo_f.wav',
    },
    {
      text: 'আরে, তোর কেমন খেলা দ্যাখ!',
      subtext: 'Hey, look how you fight!',
      audioUrl: '/audio/bengali/player/street_taunt_2_m.wav',
      femaleAudioUrl: '/audio/bengali/player/street_taunt_2_f.wav',
    },
  ],
  miss: [
    {
      text: 'মিস করলি!',
      subtext: 'You missed!',
      audioUrl: '/audio/bengali/player/miss_korli_m.wav',
      femaleAudioUrl: '/audio/bengali/player/miss_korli_f.wav',
    },
    {
      text: 'ধুর! আবার মিস করলি!',
      subtext: 'Missed again!',
      audioUrl: '/audio/bengali/player/dhur_abar_miss_m.wav',
      femaleAudioUrl: '/audio/bengali/player/dhur_abar_miss_f.wav',
    },
  ],
  damage: [
    {
      text: 'ধুর বাবা!',
      subtext: 'Ugh, hey!',
      audioUrl: '/audio/bengali/player/dmg_dhur_baba_m.wav',
      femaleAudioUrl: '/audio/bengali/player/dmg_dhur_baba_f.wav',
    },
    {
      text: 'ইশ, লাগলো!',
      subtext: 'Oof, that stung!',
      audioUrl: '/audio/bengali/player/dmg_ish_laglo_m.wav',
      femaleAudioUrl: '/audio/bengali/player/dmg_ish_laglo_f.wav',
    },
    {
      text: 'ওরে দাঁড়া, দাঁড়া!',
      subtext: 'Hey hold on!',
      audioUrl: '/audio/bengali/player/dmg_ore_dara_m.wav',
      femaleAudioUrl: '/audio/bengali/player/dmg_ore_dara_f.wav',
    },
    {
      text: 'থাম, তোকে দেখাচ্ছি!',
      subtext: 'Wait, I will show you!',
      audioUrl: '/audio/bengali/player/dmg_tham_dekha_m.wav',
      femaleAudioUrl: '/audio/bengali/player/dmg_tham_dekha_f.wav',
    },
    {
      text: 'ওরে গাধা, আমায় মারবি?!',
      subtext: 'Hey fool, you dare hit me?!',
      audioUrl: '/audio/bengali/player/street_angry_3_m.wav',
      femaleAudioUrl: '/audio/bengali/player/street_angry_3_f.wav',
    },
  ],
  knockback: [
    {
      text: 'ধুর ছাই! আমারে মারলি? দাঁড়া, তোরে দেখাচ্ছি!',
      subtext: 'You hit me? Wait, I will show you!',
      audioUrl: '/audio/bengali/player/knockback_angry_m.wav',
      femaleAudioUrl: '/audio/bengali/player/knockback_angry_f.wav',
    },
    {
      text: 'থাম, তোকে দেখাচ্ছি!',
      subtext: 'Wait, I will show you!',
      audioUrl: '/audio/bengali/player/dmg_tham_dekha_m.wav',
      femaleAudioUrl: '/audio/bengali/player/dmg_tham_dekha_f.wav',
    },
    {
      text: 'ওরে দাঁড়া, দাঁড়া!',
      subtext: 'Hey, hold on!',
      audioUrl: '/audio/bengali/player/dmg_ore_dara_m.wav',
      femaleAudioUrl: '/audio/bengali/player/dmg_ore_dara_f.wav',
    },
    {
      text: 'এবার দেখ!',
      subtext: 'Watch this now!',
      audioUrl: '/audio/bengali/player/ebar_dekh_m.wav',
      femaleAudioUrl: '/audio/bengali/player/ebar_dekh_f.wav',
    },
  ],
  idle_taunt: [
    {
      text: 'ভয় পেয়ে গেলি?',
      subtext: 'Got scared?',
      audioUrl: '/audio/bengali/player/idle_taunt_m.wav',
      femaleAudioUrl: '/audio/bengali/player/idle_taunt_f.wav',
    },
  ],
  round_win: [
    {
      text: 'দেখলি? কেমন মারলাম!',
      subtext: 'Round won!',
      audioUrl: '/audio/bengali/player/dekhli_kemon_marlam_m.wav',
      femaleAudioUrl: '/audio/bengali/player/dekhli_kemon_marlam_f.wav',
    },
    {
      text: 'এবার দেখ!',
      subtext: 'Next round!',
      audioUrl: '/audio/bengali/player/ebar_dekh_m.wav',
      femaleAudioUrl: '/audio/bengali/player/ebar_dekh_f.wav',
    },
    {
      text: 'তোকে হারিয়েই ছাড়ব!',
      subtext: 'Not stopping!',
      audioUrl: '/audio/bengali/player/toke_hariyei_chharbo_m.wav',
      femaleAudioUrl: '/audio/bengali/player/toke_hariyei_chharbo_f.wav',
    },
  ],
  match_win: [
    {
      text: 'যা বাড়ি গিয়ে লুডো খেল! এই গেম তোর জন্য না!',
      subtext: 'Go home and play Ludo! This game is not for you!',
      audioUrl: '/audio/bengali/player/victory_ludo_exact_m.wav',
      femaleAudioUrl: '/audio/bengali/player/victory_ludo_exact_f.wav',
    },
    {
      text: 'যা বাড়ি গিয়ে লুডো খেল!',
      subtext: 'Go home and play Ludo!',
      audioUrl: '/audio/bengali/player/taunt_ludo_only_m.wav',
      femaleAudioUrl: '/audio/bengali/player/taunt_ludo_only_f.wav',
    },
    {
      text: 'এই গেম তোর জন্যে না!',
      subtext: 'This game is not for you!',
      audioUrl: '/audio/bengali/player/taunt_not_your_game_m.wav',
      femaleAudioUrl: '/audio/bengali/player/taunt_not_your_game_f.wav',
    },
    {
      text: 'ওরে, আমার সঙ্গে লাগতে এসেছিস?',
      subtext: 'You really tried to fight me?',
      audioUrl: '/audio/bengali/player/taunt_dare_me_m.wav',
      femaleAudioUrl: '/audio/bengali/player/taunt_dare_me_f.wav',
    },
  ],
  victory_ludo: [
    {
      text: 'যা বাড়ি গিয়ে লুডো খেল! এই গেম তোর জন্য না!',
      subtext: 'Go home and play Ludo! This game is not for you!',
      audioUrl: '/audio/bengali/player/victory_ludo_exact_m.wav',
      femaleAudioUrl: '/audio/bengali/player/victory_ludo_exact_f.wav',
    },
  ],
  defeat: [
    {
      text: 'বাড়ি গিয়ে লুডো খেল!',
      subtext: 'Go home and play Ludo!',
      audioUrl: '/audio/bengali/player/taunt_ludo_only_m.wav',
      femaleAudioUrl: '/audio/bengali/player/taunt_ludo_only_f.wav',
    },
    {
      text: 'ধুর! ঠিক করে মার!',
      subtext: 'Next time!',
      audioUrl: '/audio/bengali/player/dhur_thik_kore_mar_m.wav',
      femaleAudioUrl: '/audio/bengali/player/dhur_thik_kore_mar_f.wav',
    },
    {
      text: 'আর পারবি না!',
      subtext: 'Exhausted!',
      audioUrl: '/audio/bengali/player/ar_parbi_na_m.wav',
      femaleAudioUrl: '/audio/bengali/player/ar_parbi_na_f.wav',
    },
  ],
};

// Referee warning lines when bumped/struck (real Bengali WAV clips!)
export const BENGALI_REFEREE_WARNINGS: DialogueLine[] = [
  {
    text: 'ভালো করে খেলো!',
    subtext: 'Play properly!',
    audioUrl: '/audio/bengali/referee/bhalo_kore_khelo.wav',
  },
  {
    text: 'নিয়ম মেনে খেলো!',
    subtext: 'Follow the rules!',
    audioUrl: '/audio/bengali/referee/niyom_mene_khelo.wav',
  },
  {
    text: 'সাবধানে!',
    subtext: 'Be careful!',
    audioUrl: '/audio/bengali/referee/sabdhane.wav',
  },
  {
    text: 'থামুন!',
    subtext: 'Stop!',
    audioUrl: '/audio/bengali/referee/thamun.wav',
  },
  {
    text: 'ঠিক করে খেলো! আমাকে মারবেন না!',
    subtext: 'Watch the referee!',
    audioUrl: '/audio/bengali/referee/amake_marben_na.wav',
  },
];

// Dedicated annoyed/funny referee reaction when actually struck by a fighter
export const BENGALI_REFEREE_HIT_COMPLAINT: DialogueLine = {
  text: 'নিজেদের মধ্যে মারপিট করো, আমাকে কেন মারছো?',
  subtext: 'Fight each other, why are you hitting me?',
  audioUrl: '/audio/bengali/referee/nijeder_modhye_marpit.wav',
};

// Bengali referee callouts for round events (ONLY round start says English "FIGHT!")
export const BENGALI_REFEREE_CALLOUTS = {
  ready: {
    text: 'প্রস্তুত হও!',
    subtext: 'Get ready!',
    audioUrl: '/audio/bengali/referee/prastut_hao.wav',
  },
  mount: {
    text: 'নিচে পড়ে গেছে! চালিয়ে যান!',
    subtext: 'Full mount!',
    audioUrl: '/audio/bengali/referee/niche_pore_gechhe.wav',
  },
  submission: {
    text: 'সাবধান! হোল্ড লেগেছে!',
    subtext: 'Watch the hold!',
    audioUrl: '/audio/bengali/referee/hold_legechhe.wav',
  },
  breakStand: {
    text: 'থামুন! দাঁড়িয়ে খেলুন!',
    subtext: 'Break! Stand up!',
    audioUrl: '/audio/bengali/referee/thamun_dariye_khelun.wav',
  },
  ko: {
    text: 'থামুন! থামুন! খেলা শেষ!',
    subtext: 'Stop! KO!',
    audioUrl: '/audio/bengali/referee/ko_khela_shesh.wav',
  },
  submissionWin: {
    text: 'ট্যাপ করেছে! খেলা শেষ!',
    subtext: 'Submission!',
    audioUrl: '/audio/bengali/referee/tap_korechhe.wav',
  },
  timeUp: {
    text: 'সময় শেষ!',
    subtext: 'Time up!',
    audioUrl: '/audio/bengali/referee/somoy_shesh.wav',
  },
  takedownEscape: {
    text: 'ভালো বাঁচালে!',
    subtext: 'Clean escape!',
    audioUrl: '/audio/bengali/referee/bhalo_bachale.wav',
  },
};

// Both Street and Octagon crowds shout real recorded Bengali!
export const OCTAGON_CROWD_CHEERS: DialogueLine[] = BENGALI_CROWD_POSITIVE;

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  punch: 'KeyJ',
  kick: 'KeyK',
  block: 'KeyL',
  jump: 'Space',
  crouch: 'KeyC',
  grapple: 'KeyG',
  takedown: 'KeyT',
  escape: 'KeyE',
  weapon_attack: 'KeyF',
  switch_camera: 'KeyV',
  pause: 'Escape',
};

export const CONTROL_ACTION_LABELS: Record<ControlAction, string> = {
  forward: 'Move Forward',
  backward: 'Move Backward',
  left: 'Move Left',
  right: 'Move Right',
  punch: 'Punch / Ground Strike',
  kick: 'Kick / Transition',
  block: 'Block / Defend',
  jump: 'Jump',
  crouch: 'Crouch / Level Change',
  grapple: 'Grapple / Clinch / Submit',
  takedown: 'Takedown',
  escape: 'Ground / Sub Escape',
  weapon_attack: 'Weapon Attack',
  switch_camera: 'Switch Camera (TPP/Side)',
  pause: 'Pause Match',
};

export const ROUND_COUNT_OPTIONS: (3 | 5 | 10)[] = [3, 5, 10];
export const OFFICIAL_ROUND_SECONDS = 180;

export const DEFAULT_MATCH_CONFIG: MatchConfig = {
  mode: 'mma_octagon',
  arena: 'octagon',
  playerFighter: 'modi',
  opponentFighter: 'mamata',
  playerCostume: 0,
  opponentCostume: 0,
  cameraMode: 'side',
  playerStyle: 'mma',
  opponentStyle: 'kickboxing',
  playerWeapon: 'none',
  opponentWeapon: 'none',
  movementPreset: 'balanced',
  animationVariation: 'athletic',
  difficulty: 'medium',
  roundCount: 3,
};

export const DIFFICULTY_SPECS: Record<AIDifficulty, DifficultySpec> = {
  easy: {
    id: 'easy',
    name: 'Easy',
    shortDesc: 'Relaxed pace, slower reactions, occasional defense & counters. Great for learning.',
    decisionMin: 0.68,
    decisionMax: 1.18,
    attackProb: 0.44,
    comboFollowupProb: 0.24,
    blockReactProb: 0.22,
    dodgeReactProb: 0.08,
    takedownProb: 0.08,
    grappleProb: 0.09,
    strafeSwitchProb: 0.3,
    pressureBias: 0.46,
    reactionDelay: 0.32,
    submissionRate: 0.68,
    submissionTapInterval: 0.46,
    moveSpeedMult: 0.86,
    guardHoldMin: 0.28,
    guardHoldMax: 0.44,
    counterProb: 0.18,
    comboInterruptProb: 0.14,
    mountEscapeInterval: 0.4,
    mountEscapeBonus: 0.94,
    takedownEscapeProb: 0.18,
    takedownEscapeDelay: 0.72,
    accentColor: '#10b981',
  },
  medium: {
    id: 'medium',
    name: 'Medium',
    shortDesc: 'Fast movement, solid guard, regular counters, takedowns & rapid mount escapes.',
    decisionMin: 0.28,
    decisionMax: 0.54,
    attackProb: 0.74,
    comboFollowupProb: 0.62,
    blockReactProb: 0.56,
    dodgeReactProb: 0.2,
    takedownProb: 0.2,
    grappleProb: 0.18,
    strafeSwitchProb: 0.48,
    pressureBias: 0.72,
    reactionDelay: 0.14,
    submissionRate: 1.25,
    submissionTapInterval: 0.22,
    moveSpeedMult: 1.06,
    guardHoldMin: 0.22,
    guardHoldMax: 0.38,
    counterProb: 0.5,
    comboInterruptProb: 0.38,
    mountEscapeInterval: 0.18,
    mountEscapeBonus: 1.32,
    takedownEscapeProb: 0.58,
    takedownEscapeDelay: 0.48,
    accentColor: '#f59e0b',
  },
  hard: {
    id: 'hard',
    name: 'Impossible',
    shortDesc: 'Elite MMA champion AI: blazing speed, reads patterns, ruthless counters & ground defense.',
    decisionMin: 0.13,
    decisionMax: 0.26,
    attackProb: 0.92,
    comboFollowupProb: 0.86,
    blockReactProb: 0.78,
    dodgeReactProb: 0.32,
    takedownProb: 0.28,
    grappleProb: 0.24,
    strafeSwitchProb: 0.64,
    pressureBias: 0.88,
    reactionDelay: 0.055,
    submissionRate: 1.85,
    submissionTapInterval: 0.12,
    moveSpeedMult: 1.22,
    guardHoldMin: 0.18,
    guardHoldMax: 0.32,
    counterProb: 0.82,
    comboInterruptProb: 0.64,
    mountEscapeInterval: 0.105,
    mountEscapeBonus: 1.65,
    takedownEscapeProb: 0.86,
    takedownEscapeDelay: 0.28,
    accentColor: '#ef4444',
  },
};

export const DIFFICULTY_LIST: DifficultySpec[] = [
  DIFFICULTY_SPECS.easy,
  DIFFICULTY_SPECS.medium,
  DIFFICULTY_SPECS.hard,
];

export const STRIKE_TIMINGS: Record<StrikeVariant, StrikeTimingSpec> = {
  // === 8 DIRECTIONAL PUNCHES (realistic arm reach from 0.57m arm + torso lean + defender radius) ===
  jab: {
    duration: 0.30, startupEnd: 0.22, activeEnd: 0.54, reach: 1.18, damage: 2.1,
    energyCost: 4.5, isHeavy: false, hitstun: 0.18, knockback: 1.1, lungeSpeed: 1.1,
  },
  cross: {
    duration: 0.37, startupEnd: 0.27, activeEnd: 0.58, reach: 1.24, damage: 2.9,
    energyCost: 6.0, isHeavy: false, hitstun: 0.22, knockback: 1.6, lungeSpeed: 1.4,
  },
  left_hook: {
    duration: 0.42, startupEnd: 0.30, activeEnd: 0.60, reach: 1.10, damage: 3.5,
    energyCost: 7.0, isHeavy: false, hitstun: 0.25, knockback: 1.9, lungeSpeed: 1.0,
  },
  right_hook: {
    duration: 0.44, startupEnd: 0.30, activeEnd: 0.60, reach: 1.12, damage: 3.7,
    energyCost: 7.5, isHeavy: false, hitstun: 0.26, knockback: 2.1, lungeSpeed: 1.1,
  },
  uppercut: {
    duration: 0.46, startupEnd: 0.32, activeEnd: 0.60, reach: 1.04, damage: 5.4,
    energyCost: 8.5, isHeavy: true, hitstun: 0.32, knockback: 2.3, lungeSpeed: 1.0,
  },
  body_shot: {
    duration: 0.38, startupEnd: 0.27, activeEnd: 0.58, reach: 1.10, damage: 4.1,
    energyCost: 6.5, isHeavy: false, hitstun: 0.26, knockback: 1.7, lungeSpeed: 1.1,
  },
  back_fist: {
    duration: 0.38, startupEnd: 0.26, activeEnd: 0.56, reach: 1.16, damage: 2.8,
    energyCost: 6.0, isHeavy: false, hitstun: 0.22, knockback: 1.5, lungeSpeed: 0.9,
  },
  spinning_back_fist: {
    duration: 0.62, startupEnd: 0.38, activeEnd: 0.66, reach: 1.24, damage: 7.6,
    energyCost: 12.0, isHeavy: true, hitstun: 0.38, knockback: 3.2, lungeSpeed: 1.5,
  },
  power_straight: {
    duration: 0.56, startupEnd: 0.36, activeEnd: 0.64, reach: 1.28, damage: 7.2,
    energyCost: 11.5, isHeavy: true, hitstun: 0.36, knockback: 3.4, lungeSpeed: 1.6,
  },
  // === CLINCH & SUPPLEMENTAL STRIKES ===
  palm_strike: {
    duration: 0.36, startupEnd: 0.26, activeEnd: 0.58, reach: 1.12, damage: 2.6,
    energyCost: 5.5, isHeavy: false, hitstun: 0.22, knockback: 1.8, lungeSpeed: 1.0,
  },
  karate_chop: {
    duration: 0.42, startupEnd: 0.30, activeEnd: 0.60, reach: 1.14, damage: 3.2,
    energyCost: 6.5, isHeavy: false, hitstun: 0.24, knockback: 1.7, lungeSpeed: 1.0,
  },
  elbow: {
    duration: 0.38, startupEnd: 0.28, activeEnd: 0.58, reach: 0.96, damage: 4.4,
    energyCost: 8.0, isHeavy: true, hitstun: 0.28, knockback: 2.1, lungeSpeed: 1.1,
  },
  knee: {
    duration: 0.44, startupEnd: 0.30, activeEnd: 0.60, reach: 1.04, damage: 4.4,
    energyCost: 8.5, isHeavy: true, hitstun: 0.28, knockback: 2.2, lungeSpeed: 1.2,
  },
  clinch_knee: {
    duration: 0.42, startupEnd: 0.28, activeEnd: 0.58, reach: 1.02, damage: 4.1,
    energyCost: 8.0, isHeavy: true, hitstun: 0.26, knockback: 1.1, lungeSpeed: 0,
  },
  // === 12 DIRECTIONAL KICKS (realistic leg reach from 0.99m leg + hip pivot + defender radius) ===
  front_kick: {
    duration: 0.45, startupEnd: 0.29, activeEnd: 0.59, reach: 1.44, damage: 3.1,
    energyCost: 7.5, isHeavy: false, hitstun: 0.24, knockback: 2.5, lungeSpeed: 1.0,
  },
  teep_kick: {
    duration: 0.44, startupEnd: 0.28, activeEnd: 0.58, reach: 1.48, damage: 2.6,
    energyCost: 7.0, isHeavy: false, hitstun: 0.23, knockback: 3.2, lungeSpeed: 0.9,
  },
  low_kick: {
    duration: 0.43, startupEnd: 0.28, activeEnd: 0.57, reach: 1.36, damage: 2.9,
    energyCost: 7.0, isHeavy: false, hitstun: 0.22, knockback: 1.7, lungeSpeed: 0.9,
  },
  sanda_sweep: {
    duration: 0.50, startupEnd: 0.32, activeEnd: 0.62, reach: 1.36, damage: 4.2,
    energyCost: 9.0, isHeavy: true, hitstun: 0.34, knockback: 2.3, lungeSpeed: 1.1,
  },
  side_kick: {
    duration: 0.50, startupEnd: 0.30, activeEnd: 0.60, reach: 1.50, damage: 5.4,
    energyCost: 9.0, isHeavy: true, hitstun: 0.30, knockback: 3.4, lungeSpeed: 1.1,
  },
  back_kick: {
    duration: 0.54, startupEnd: 0.33, activeEnd: 0.62, reach: 1.48, damage: 5.6,
    energyCost: 9.5, isHeavy: true, hitstun: 0.32, knockback: 3.6, lungeSpeed: 1.0,
  },
  roundhouse_kick: {
    duration: 0.51, startupEnd: 0.31, activeEnd: 0.61, reach: 1.44, damage: 5.2,
    energyCost: 9.5, isHeavy: true, hitstun: 0.30, knockback: 2.9, lungeSpeed: 1.0,
  },
  high_kick: {
    duration: 0.56, startupEnd: 0.34, activeEnd: 0.62, reach: 1.42, damage: 5.8,
    energyCost: 10.5, isHeavy: true, hitstun: 0.34, knockback: 3.2, lungeSpeed: 0.9,
  },
  spinning_back_kick: {
    duration: 0.62, startupEnd: 0.36, activeEnd: 0.64, reach: 1.52, damage: 7.4,
    energyCost: 12.0, isHeavy: true, hitstun: 0.38, knockback: 3.8, lungeSpeed: 1.3,
  },
  turning_kick_180: {
    duration: 0.56, startupEnd: 0.34, activeEnd: 0.62, reach: 1.48, damage: 6.4,
    energyCost: 10.5, isHeavy: true, hitstun: 0.34, knockback: 3.3, lungeSpeed: 1.3,
  },
  spinning_kick_360: {
    duration: 0.72, startupEnd: 0.42, activeEnd: 0.70, reach: 1.52, damage: 8.6,
    energyCost: 14.0, isHeavy: true, hitstun: 0.42, knockback: 4.1, lungeSpeed: 1.4,
  },
  spinning_kick: {
    duration: 0.64, startupEnd: 0.38, activeEnd: 0.66, reach: 1.48, damage: 8.0,
    energyCost: 12.5, isHeavy: true, hitstun: 0.40, knockback: 3.7, lungeSpeed: 1.3,
  },
  jump_kick: {
    duration: 0.58, startupEnd: 0.31, activeEnd: 0.64, reach: 1.54, damage: 7.2,
    energyCost: 12.0, isHeavy: true, hitstun: 0.36, knockback: 3.6, lungeSpeed: 2.6,
  },
  flying_kick: {
    duration: 0.68, startupEnd: 0.30, activeEnd: 0.66, reach: 1.62, damage: 8.4,
    energyCost: 14.0, isHeavy: true, hitstun: 0.40, knockback: 4.0, lungeSpeed: 3.4,
  },
  aerial_turning_kick: {
    duration: 0.74, startupEnd: 0.38, activeEnd: 0.70, reach: 1.56, damage: 8.8,
    energyCost: 15.0, isHeavy: true, hitstun: 0.44, knockback: 3.9, lungeSpeed: 2.8,
  },
  axe_kick: {
    duration: 0.60, startupEnd: 0.40, activeEnd: 0.68, reach: 1.36, damage: 6.8,
    energyCost: 11.0, isHeavy: true, hitstun: 0.34, knockback: 2.7, lungeSpeed: 0.9,
  },
  weapon_swing: {
    duration: 0.46, startupEnd: 0.30, activeEnd: 0.62, reach: 1.16, damage: 5.2,
    energyCost: 9.5, isHeavy: true, hitstun: 0.30, knockback: 2.6, lungeSpeed: 1.2,
  },
  ground_pound: {
    duration: 0.42, startupEnd: 0.30, activeEnd: 0.58, reach: 1.12, damage: 2.8,
    energyCost: 6.5, isHeavy: false, hitstun: 0.18, knockback: 0, lungeSpeed: 0,
  },
  ground_pound_left: {
    duration: 0.38, startupEnd: 0.28, activeEnd: 0.56, reach: 1.12, damage: 2.5,
    energyCost: 6.0, isHeavy: false, hitstun: 0.18, knockback: 0, lungeSpeed: 0,
  },
  ground_pound_right: {
    duration: 0.40, startupEnd: 0.29, activeEnd: 0.57, reach: 1.12, damage: 2.9,
    energyCost: 6.5, isHeavy: false, hitstun: 0.20, knockback: 0, lungeSpeed: 0,
  },
  ground_hammerfist: {
    duration: 0.48, startupEnd: 0.34, activeEnd: 0.62, reach: 1.15, damage: 4.8,
    energyCost: 8.5, isHeavy: true, hitstun: 0.26, knockback: 0, lungeSpeed: 0,
  },
};

export const TAKEDOWN_ESCAPE_DURATION = 1.0;

export function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'Space') return 'Space';
  if (code === 'Escape') return 'Esc';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  return code;
}

export const OCTAGON_RADIUS = 5.6;
export const STREET_RADIUS = 6.2;
export const OCTAGON_FLOOR_Y = 0.85;
export const STREET_FLOOR_Y = 0.0;

export function strikeDisplayName(strike: string | null): string {
  if (!strike) return '';
  return strike
    .split('_')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}
