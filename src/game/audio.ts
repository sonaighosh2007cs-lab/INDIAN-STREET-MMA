import { ArenaId, FighterId } from './types';

export type VoiceCategory =
  | 'crowd_positive'
  | 'crowd_character'
  | 'crowd_negative'
  | 'player_voice'
  | 'referee_warning'
  | 'announcer_bn'
  | 'fight_start_en';

export interface DialogueEntry {
  text: string;
  subtext?: string;
  audioUrl?: string;
  audioUrls?: string[];
  femaleAudioUrl?: string;
}

// Separate, consistent voice identity for every fighter
const CHARACTER_VOICE_PROFILE: Record<
  FighterId,
  { rate: number; pitch: number; pan: number; gainScale: number }
> = {
  modi: { rate: 0.91, pitch: 0.80, pan: -0.18, gainScale: 1.08 },   // SODI: deep resonant calm
  mamata: { rate: 1.04, pitch: 1.22, pan: 0.16, gainScale: 1.08 },  // PISI: fierce energetic female
  yogi: { rate: 0.86, pitch: 0.72, pan: -0.06, gainScale: 1.12 },   // OGGY: heavy commanding low
  rahul: { rate: 1.07, pitch: 1.08, pan: 0.22, gainScale: 1.06 },   // RAHUL: lighter brisk youthful
  solar_sentinel: { rate: 0.94, pitch: 0.85, pan: -0.12, gainScale: 1.06 },
  silk_striker: { rate: 1.05, pitch: 1.04, pan: 0.14, gainScale: 1.06 },
};

const PRIORITY_PRELOAD_URLS = [
  '/audio/bengali/referee/fight_start_en.wav',
  '/audio/bengali/referee/prastut_hao.wav',
  '/audio/bengali/referee/bhalo_kore_khelo.wav',
  '/audio/bengali/referee/niyom_mene_khelo.wav',
  '/audio/bengali/referee/sabdhane.wav',
  '/audio/bengali/referee/thamun.wav',
  '/audio/bengali/referee/amake_marben_na.wav',
  '/audio/bengali/referee/nijeder_modhye_marpit.wav',
  '/audio/bengali/referee/niche_pore_gechhe.wav',
  '/audio/bengali/referee/hold_legechhe.wav',
  '/audio/bengali/referee/thamun_dariye_khelun.wav',
  '/audio/bengali/referee/ko_khela_shesh.wav',
  '/audio/bengali/referee/tap_korechhe.wav',
  '/audio/bengali/referee/somoy_shesh.wav',
  '/audio/bengali/referee/bhalo_bachale.wav',
  '/audio/bengali/crowd/marun_marun_m1.wav',
  '/audio/bengali/crowd/marun_marun_f1.wav',
  '/audio/bengali/crowd/marun_pisi_m1.wav',
  '/audio/bengali/crowd/marun_pisi_f1.wav',
  '/audio/bengali/crowd/darun_hochhe_m1.wav',
  '/audio/bengali/crowd/darun_hochhe_f1.wav',
  '/audio/bengali/crowd/heavy_marche_m1.wav',
  '/audio/bengali/crowd/aro_marun_m1.wav',
  '/audio/bengali/crowd/aro_marun_f1.wav',
  '/audio/bengali/crowd/bah_ki_mar_m1.wav',
  '/audio/bengali/crowd/bah_ki_mar_f1.wav',
  '/audio/bengali/crowd/chaliye_jan_m1.wav',
  '/audio/bengali/crowd/oi_je_abar_marun_f1.wav',
  '/audio/bengali/crowd/oi_to_bhalo_m1.wav',
  '/audio/bengali/crowd/marun_chharben_na_m1.wav',
  '/audio/bengali/crowd/miss_tease_m1.wav',
  '/audio/bengali/crowd/hay_hay_miss_f1.wav',
  '/audio/bengali/crowd/eta_ki_holo_m1.wav',
  '/audio/bengali/crowd/thik_kore_marun_m1.wav',
];

const MALE_PLAYER_PRELOAD_URLS = [
  '/audio/bengali/player/balta_khelte_pare_na_m.wav',
  '/audio/bengali/player/miss_korli_m.wav',
  '/audio/bengali/player/etodin_dhore_shikhe_m.wav',
  '/audio/bengali/player/dekhli_kemon_marlam_m.wav',
  '/audio/bengali/player/toke_hariyei_chharbo_m.wav',
  '/audio/bengali/player/dhur_thik_kore_mar_m.wav',
  '/audio/bengali/player/eta_ki_khelchish_m.wav',
  '/audio/bengali/player/bhalo_kore_khel_m.wav',
  '/audio/bengali/player/ebar_dekh_m.wav',
  '/audio/bengali/player/ar_parbi_na_m.wav',
  '/audio/bengali/player/dhur_abar_miss_m.wav',
  '/audio/bengali/player/victory_ludo_m.wav',
  '/audio/bengali/player/knockback_angry_m.wav',
  '/audio/bengali/player/dmg_dhur_baba_m.wav',
  '/audio/bengali/player/dmg_ish_laglo_m.wav',
  '/audio/bengali/player/dmg_ore_dara_m.wav',
  '/audio/bengali/player/dmg_tham_dekha_m.wav',
  '/audio/bengali/player/victory_ludo_exact_m.wav',
  '/audio/bengali/player/taunt_ludo_only_m.wav',
  '/audio/bengali/player/taunt_not_your_game_m.wav',
  '/audio/bengali/player/taunt_dare_me_m.wav',
  '/audio/bengali/player/street_angry_1_m.wav',
  '/audio/bengali/player/street_taunt_2_m.wav',
  '/audio/bengali/player/street_angry_3_m.wav',
  '/audio/bengali/player/idle_taunt_m.wav',
];

const FEMALE_PLAYER_PRELOAD_URLS = [
  '/audio/bengali/player/balta_khelte_pare_na_f.wav',
  '/audio/bengali/player/miss_korli_f.wav',
  '/audio/bengali/player/etodin_dhore_shikhe_f.wav',
  '/audio/bengali/player/dekhli_kemon_marlam_f.wav',
  '/audio/bengali/player/toke_hariyei_chharbo_f.wav',
  '/audio/bengali/player/dhur_thik_kore_mar_f.wav',
  '/audio/bengali/player/eta_ki_khelchish_f.wav',
  '/audio/bengali/player/bhalo_kore_khel_f.wav',
  '/audio/bengali/player/ebar_dekh_f.wav',
  '/audio/bengali/player/ar_parbi_na_f.wav',
  '/audio/bengali/player/dhur_abar_miss_f.wav',
  '/audio/bengali/player/victory_ludo_f.wav',
  '/audio/bengali/player/knockback_angry_f.wav',
  '/audio/bengali/player/dmg_dhur_baba_f.wav',
  '/audio/bengali/player/dmg_ish_laglo_f.wav',
  '/audio/bengali/player/dmg_ore_dara_f.wav',
  '/audio/bengali/player/dmg_tham_dekha_f.wav',
  '/audio/bengali/player/victory_ludo_exact_f.wav',
  '/audio/bengali/player/taunt_ludo_only_f.wav',
  '/audio/bengali/player/taunt_not_your_game_f.wav',
  '/audio/bengali/player/taunt_dare_me_f.wav',
  '/audio/bengali/player/street_angry_1_f.wav',
  '/audio/bengali/player/street_taunt_2_f.wav',
  '/audio/bengali/player/street_angry_3_f.wav',
  '/audio/bengali/player/idle_taunt_f.wav',
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private crowdVoiceGain: GainNode | null = null;
  private playerVoiceGain: GainNode | null = null;
  private refereeVoiceGain: GainNode | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private musicTimerId = 0;
  private musicBeatIdx = 0;

  // Real recorded / pre-synthesized Bengali WAV buffer cache
  private bufferCache = new Map<string, AudioBuffer>();
  private loadingBuffers = new Map<string, Promise<AudioBuffer | null>>();
  private failedUrls = new Set<string>();
  private activeVoiceSources = new Set<AudioBufferSourceNode>();
  private activeDialogueSource: AudioBufferSourceNode | null = null;
  private isFallbackSpeaking = false;
  private queuedTimerId = 0;
  private duckTimerId = 0;
  private isDucked = false;
  private panCycleIdx = 0;
  private lastPlayedUrlByCat = new Map<VoiceCategory, string>();

  // 5 independent audio channels
  private muted = false;
  private volume = 0.8;
  private crowdVolume = 0.78;
  private playerVoiceVolume = 0.9;
  private refereeVolume = 0.95;
  private sfxVolume = 0.82;
  private musicVolume = 0.3;
  private voicesEnabled = true;
  private currentArena: ArenaId = 'octagon';

  // Non-repeating voice tracking & overlap spacing
  private lastVoiceTimeByCat = new Map<VoiceCategory, number>();
  private lastPlayedTimeByUrl = new Map<string, number>();
  private lastAnyDialogueTime = 0;
  private lastCrowdShoutTime = 0;
  private lastLineHistoryByKey = new Map<string, number[]>();

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume * 0.24;
      this.musicGain.connect(this.masterGain);

      this.crowdVoiceGain = this.ctx.createGain();
      this.crowdVoiceGain.gain.value = this.crowdVolume * 0.92;
      this.crowdVoiceGain.connect(this.masterGain);

      this.playerVoiceGain = this.ctx.createGain();
      this.playerVoiceGain.gain.value = this.playerVoiceVolume;
      this.playerVoiceGain.connect(this.masterGain);

      this.refereeVoiceGain = this.ctx.createGain();
      this.refereeVoiceGain.gain.value = this.refereeVolume;
      this.refereeVoiceGain.connect(this.masterGain);

      this.createNoiseBuffer();
      this.startAmbience(this.currentArena);
      this.startMusicPulse();

      // Preload core Bengali crowd & referee WAV clips immediately
      this.preloadUrls(PRIORITY_PRELOAD_URLS);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public preloadMatchAudio(hasFemaleFighter: boolean, hasMaleFighter: boolean) {
    this.unlock();
    const list = [...PRIORITY_PRELOAD_URLS];
    if (hasMaleFighter) list.push(...MALE_PLAYER_PRELOAD_URLS);
    if (hasFemaleFighter) list.push(...FEMALE_PLAYER_PRELOAD_URLS);
    this.preloadUrls(list);
  }

  private preloadUrls(urls: string[]) {
    if (!this.ctx) return;
    for (const url of urls) {
      if (!this.bufferCache.has(url) && !this.loadingBuffers.has(url) && !this.failedUrls.has(url)) {
        void this.loadAudioBuffer(url);
      }
    }
  }

  private loadAudioBuffer(url: string): Promise<AudioBuffer | null> {
    if (!this.ctx) return Promise.resolve(null);
    const cached = this.bufferCache.get(url);
    if (cached) return Promise.resolve(cached);
    const inflight = this.loadingBuffers.get(url);
    if (inflight) return inflight;
    if (this.failedUrls.has(url)) return Promise.resolve(null);

    const ctx = this.ctx;
    const p = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} loading ${url}`);
        return res.arrayBuffer();
      })
      .then((ab) => ctx.decodeAudioData(ab))
      .then((audioBuf) => {
        this.bufferCache.set(url, audioBuf);
        this.loadingBuffers.delete(url);
        return audioBuf;
      })
      .catch((err) => {
        console.warn('[SoundEngine] Failed to load Bengali voice clip:', url, err);
        this.failedUrls.add(url);
        this.loadingBuffers.delete(url);
        return null;
      });
    this.loadingBuffers.set(url, p);
    return p;
  }

  private duckBackground(durationSec: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.isDucked = true;
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.09, now, 0.05);
    }
    if (this.ambienceGain) {
      this.ambienceGain.gain.setTargetAtTime(this.getAmbienceBase() * 0.52, now, 0.06);
    }
    if (this.duckTimerId) window.clearTimeout(this.duckTimerId);
    this.duckTimerId = window.setTimeout(() => {
      this.isDucked = false;
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.24, t, 0.22);
      }
      if (this.ambienceGain) {
        this.ambienceGain.gain.setTargetAtTime(this.getAmbienceBase(), t, 0.25);
      }
    }, Math.max(300, Math.round(durationSec * 1000) + 120));
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
    if (muted) {
      this.stopAllVoices();
    }
  }

  private stopAllVoices() {
    if (this.queuedTimerId) {
      window.clearTimeout(this.queuedTimerId);
      this.queuedTimerId = 0;
    }
    for (const src of this.activeVoiceSources) {
      try {
        src.stop();
      } catch {
        // ignore
      }
    }
    this.activeVoiceSources.clear();
    this.activeDialogueSource = null;
    this.isFallbackSpeaking = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public isDialogueBusy(): boolean {
    return this.activeDialogueSource !== null || this.isFallbackSpeaking;
  }

  private speakWithBrowserFallback(
    text: string,
    category: VoiceCategory,
    gender: 'male' | 'female',
    isPriority: boolean,
    speakerFighterId?: FighterId
  ) {
    if (this.muted || !this.voicesEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    const synth = window.speechSynthesis;
    if (!isPriority && this.isDialogueBusy()) return;
    if (isPriority && this.isDialogueBusy()) {
      // Wait cleanly instead of cutting off an active line
      if (this.queuedTimerId) window.clearTimeout(this.queuedTimerId);
      this.queuedTimerId = window.setTimeout(() => {
        this.queuedTimerId = 0;
        this.speakWithBrowserFallback(text, category, gender, false, speakerFighterId);
      }, 320);
      return;
    }

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'bn-IN';
    const voices = synth.getVoices();
    const bnVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('bn'));
    if (bnVoices.length > 0) {
      const wantFemale = category === 'player_voice' && gender === 'female';
      const match =
        bnVoices.find((v) =>
          wantFemale
            ? /female|woman|tanisha|priya|aditi|kalpana/i.test(v.name)
            : /male|man|bashkar|pradeep|rishi|hemant/i.test(v.name)
        ) ?? bnVoices[0];
      utter.voice = match;
    }

    const busVol =
      category === 'player_voice'
        ? this.playerVoiceVolume
        : category === 'referee_warning' || category === 'announcer_bn'
        ? this.refereeVolume
        : this.crowdVolume;
    utter.volume = Math.max(0.05, Math.min(1, this.volume * busVol));
    if (category === 'referee_warning' || category === 'announcer_bn' || category === 'fight_start_en') {
      utter.pitch = 1.04;
      utter.rate = 1.0;
    } else if (speakerFighterId && CHARACTER_VOICE_PROFILE[speakerFighterId]) {
      const vp = CHARACTER_VOICE_PROFILE[speakerFighterId];
      utter.pitch = vp.pitch;
      utter.rate = vp.rate;
    } else if (gender === 'female') {
      utter.pitch = 1.2;
      utter.rate = 1.04;
    } else {
      utter.pitch = 0.9;
      utter.rate = 0.98;
    }

    this.isFallbackSpeaking = true;
    this.duckBackground(Math.max(1.2, text.length * 0.085));
    utter.onend = () => {
      this.isFallbackSpeaking = false;
    };
    utter.onerror = () => {
      this.isFallbackSpeaking = false;
    };
    try {
      synth.speak(utter);
    } catch {
      this.isFallbackSpeaking = false;
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setCrowdVolume(vol: number) {
    this.crowdVolume = Math.max(0, Math.min(1, vol));
    if (this.crowdVoiceGain && this.ctx) {
      this.crowdVoiceGain.gain.setTargetAtTime(this.crowdVolume * 0.92, this.ctx.currentTime, 0.05);
    }
    this.applyAmbienceBase();
  }

  public setPlayerVoiceVolume(vol: number) {
    this.playerVoiceVolume = Math.max(0, Math.min(1, vol));
    if (this.playerVoiceGain && this.ctx) {
      this.playerVoiceGain.gain.setTargetAtTime(this.playerVoiceVolume, this.ctx.currentTime, 0.05);
    }
  }

  public setRefereeVolume(vol: number) {
    this.refereeVolume = Math.max(0, Math.min(1, vol));
    if (this.refereeVoiceGain && this.ctx) {
      this.refereeVoiceGain.gain.setTargetAtTime(this.refereeVolume, this.ctx.currentTime, 0.05);
    }
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.04);
    }
  }

  public setMusicVolume(vol: number) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.musicGain && this.ctx) {
      const mult = this.isDucked ? 0.09 : 0.24;
      this.musicGain.gain.setTargetAtTime(this.musicVolume * mult, this.ctx.currentTime, 0.08);
    }
  }

  public setVoicesEnabled(enabled: boolean) {
    this.voicesEnabled = enabled;
    if (!enabled) this.stopAllVoices();
  }

  private getAmbienceBase(): number {
    const arenaBase = this.currentArena === 'octagon' ? 0.085 : 0.062;
    return arenaBase * (0.2 + this.crowdVolume * 0.95);
  }

  private applyAmbienceBase() {
    if (this.ambienceGain && this.ctx) {
      const mult = this.isDucked ? 0.52 : 1.0;
      this.ambienceGain.gain.setTargetAtTime(this.getAmbienceBase() * mult, this.ctx.currentTime, 0.18);
    }
  }

  public setArena(arena: ArenaId) {
    this.currentArena = arena;
    if (this.ambienceFilter && this.ambienceGain && this.ctx) {
      const now = this.ctx.currentTime;
      if (arena === 'octagon') {
        this.ambienceFilter.frequency.setTargetAtTime(420, now, 0.25);
        this.ambienceFilter.Q.setTargetAtTime(1.2, now, 0.25);
      } else {
        this.ambienceFilter.frequency.setTargetAtTime(620, now, 0.25);
        this.ambienceFilter.Q.setTargetAtTime(0.8, now, 0.25);
      }
      this.applyAmbienceBase();
    }
  }

  public pickNonRepeating<T>(key: string, list: T[]): T {
    if (list.length <= 1) return list[0];
    const maxHistory = Math.min(list.length - 1, 3);
    const history = this.lastLineHistoryByKey.get(key) ?? [];
    const available: number[] = [];
    for (let i = 0; i < list.length; i++) {
      if (!history.includes(i)) available.push(i);
    }
    const pool = available.length > 0 ? available : list.map((_, i) => i).filter((i) => i !== history[history.length - 1]);
    const idx = pool[Math.floor(Math.random() * pool.length)] ?? 0;
    const nextHistory = [...history, idx].slice(-maxHistory);
    this.lastLineHistoryByKey.set(key, nextHistory);
    return list[idx];
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2.5;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 2.6 + white * 0.22;
    }
    this.noiseBuffer = buffer;
  }

  private startAmbience(arena: ArenaId) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
      } catch {
        // ignore
      }
    }
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = arena === 'octagon' ? 420 : 620;
    filter.Q.value = arena === 'octagon' ? 1.2 : 0.8;

    const gain = this.ctx.createGain();
    gain.gain.value = this.getAmbienceBase();

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start();

    this.ambienceSource = source;
    this.ambienceFilter = filter;
    this.ambienceGain = gain;
  }

  // Subtle rhythmic arena background music (dhol/bass groove) with independent Music volume
  private startMusicPulse() {
    if (this.musicTimerId || typeof window === 'undefined') return;
    const stepMs = 260;
    this.musicTimerId = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.musicVolume < 0.02 || this.ctx.state !== 'running') {
        return;
      }
      const step = this.musicBeatIdx % 8;
      this.musicBeatIdx += 1;
      const now = this.ctx.currentTime;

      if (step === 0 || step === 3 || step === 6) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        const baseFreq = step === 0 ? 96 : step === 3 ? 112 : 88;
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
        g.gain.setValueAtTime(step === 0 ? 0.42 : 0.28, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      if (this.noiseBuffer && (step === 2 || step === 4 || step === 7)) {
        const n = this.ctx.createBufferSource();
        n.buffer = this.noiseBuffer;
        const f = this.ctx.createBiquadFilter();
        f.type = 'highpass';
        f.frequency.value = 3200;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.075, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        n.connect(f);
        f.connect(g);
        g.connect(this.musicGain);
        n.start(now);
        n.stop(now + 0.06);
      }
    }, stepMs);
  }

  public playHit(weight: 'light' | 'medium' | 'heavy' | 'weapon' = 'medium') {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = weight === 'weapon' ? 'triangle' : 'sine';
    const startFreq =
      weight === 'light' ? 195 : weight === 'heavy' ? 138 : weight === 'weapon' ? 280 : 168;
    const endFreq = weight === 'heavy' ? 36 : 52;
    const dur = weight === 'heavy' ? 0.16 : 0.11;
    const amp =
      weight === 'light' ? 0.3 : weight === 'heavy' ? 0.58 : weight === 'weapon' ? 0.45 : 0.42;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = weight === 'weapon' ? 'highpass' : 'bandpass';
      f.frequency.setValueAtTime(weight === 'weapon' ? 1600 : 1120, now);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(amp * 0.62, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      n.connect(f);
      f.connect(ng);
      ng.connect(this.sfxGain);
      n.start(now);
      n.stop(now + 0.085);
    }
  }

  public playBlock() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 600;
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playWhoosh(pitch = 1) {
    if (!this.ctx || !this.sfxGain || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(520 * pitch, now);
    f.frequency.exponentialRampToValueAtTime(190 * pitch, now + 0.12);
    f.Q.value = 2.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    n.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    n.start(now);
    n.stop(now + 0.14);
  }

  public playSlam() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.3);
    g.gain.setValueAtTime(0.64, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.34);
    this.playCrowdSwell(0.5);
  }

  public playKnockdownImpact() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.36);
    g.gain.setValueAtTime(0.68, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
    this.playCrowdSwell(0.75);
  }

  public playTakedownEscape() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.14);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playRefereeWarningTone() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.setValueAtTime(340, now + 0.08);
    g.gain.setValueAtTime(0.2 * this.refereeVolume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playBell(rings = 1) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < rings; i++) {
      const start = now + i * 0.24;
      const freqs = [880, 1320, 1765, 2410];
      freqs.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        const amp = 0.2 / (idx + 1);
        g.gain.setValueAtTime(amp, start);
        g.gain.exponentialRampToValueAtTime(0.0008, start + 0.85);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 0.9);
      });
    }
  }

  // Multi-spectator stereo crowd swell across the arena
  public playCrowdSwell(intensity = 0.35) {
    if (!this.ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    if (this.ambienceGain && this.ambienceFilter) {
      const base = this.getAmbienceBase() * (this.isDucked ? 0.52 : 1.0);
      const swell = intensity * 0.24 * (0.2 + this.crowdVolume * 0.95);
      this.ambienceGain.gain.cancelScheduledValues(now);
      this.ambienceGain.gain.setValueAtTime(base, now);
      this.ambienceGain.gain.linearRampToValueAtTime(base + swell, now + 0.12);
      this.ambienceGain.gain.exponentialRampToValueAtTime(base, now + 1.35);

      this.ambienceFilter.frequency.cancelScheduledValues(now);
      this.ambienceFilter.frequency.setTargetAtTime(1020, now, 0.12);
      this.ambienceFilter.frequency.setTargetAtTime(
        this.currentArena === 'octagon' ? 420 : 620,
        now + 0.6,
        0.45
      );
    }

    const panPositions = [-0.72, 0.0, 0.74];
    panPositions.forEach((panVal, idx) => {
      if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
      const start = now + idx * 0.065;
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(740 + idx * 210, start);
      f.Q.value = 1.5;
      const g = this.ctx.createGain();
      const peak = Math.min(0.22, intensity * 0.16 * this.crowdVolume);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.88);

      if (typeof this.ctx.createStereoPanner === 'function') {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = panVal;
        n.connect(f);
        f.connect(g);
        g.connect(panner);
        panner.connect(this.masterGain);
      } else {
        n.connect(f);
        f.connect(g);
        g.connect(this.masterGain);
      }
      n.start(start);
      n.stop(start + 0.92);
    });
  }

  public playButtonClick() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.04);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  private resolveClipUrl(
    category: VoiceCategory,
    entry: string | DialogueEntry,
    gender: 'male' | 'female' = 'male'
  ): string | undefined {
    if (category === 'fight_start_en') {
      return '/audio/bengali/referee/fight_start_en.wav';
    }
    if (typeof entry === 'string') return undefined;

    if (category === 'player_voice' && gender === 'female' && entry.femaleAudioUrl) {
      return entry.femaleAudioUrl;
    }
    if (entry.audioUrls && entry.audioUrls.length > 0) {
      const last = this.lastPlayedUrlByCat.get(category);
      const candidates = entry.audioUrls.length > 1 ? entry.audioUrls.filter((u) => u !== last) : entry.audioUrls;
      const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? entry.audioUrls[0];
      return chosen;
    }
    return entry.audioUrl;
  }

  private playDecodedBuffer(
    buffer: AudioBuffer,
    category: VoiceCategory,
    options: { pan?: number; gainScale?: number; rate?: number; delaySec?: number; isPriority?: boolean } = {}
  ) {
    if (!this.ctx || this.muted || !this.voicesEnabled) return;
    const isCrowd =
      category === 'crowd_positive' ||
      category === 'crowd_character' ||
      category === 'crowd_negative';

    const targetBus = isCrowd
      ? this.crowdVoiceGain
      : category === 'player_voice'
      ? this.playerVoiceGain
      : this.refereeVoiceGain;
    if (!targetBus) return;

    // Prevent overlapping player/referee dialogue (keep speech crystal clear!)
    if (!isCrowd && options.isPriority && this.activeDialogueSource) {
      try {
        this.activeDialogueSource.stop();
      } catch {
        // ignore
      }
      this.activeDialogueSource = null;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const rate = options.rate ?? 1;
    src.playbackRate.value = rate;

    const g = this.ctx.createGain();
    g.gain.value = Math.max(0.05, Math.min(1.4, options.gainScale ?? 1));

    src.connect(g);
    if (typeof this.ctx.createStereoPanner === 'function' && options.pan !== undefined) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, options.pan));
      g.connect(panner);
      panner.connect(targetBus);
    } else {
      g.connect(targetBus);
    }

    this.activeVoiceSources.add(src);
    if (!isCrowd) {
      this.activeDialogueSource = src;
      this.duckBackground((buffer.duration / rate) + (options.delaySec ?? 0));
    }
    src.onended = () => {
      this.activeVoiceSources.delete(src);
      if (this.activeDialogueSource === src) {
        this.activeDialogueSource = null;
      }
    };

    const startTime = this.ctx.currentTime + Math.max(0, options.delaySec ?? 0);
    src.start(startTime);
  }

  // Categorized real audio voice engine: ONLY 'fight_start_en' is English ("FIGHT!"), all others are strict Bengali!
  public speakCategory(
    category: VoiceCategory,
    entry: string | DialogueEntry,
    force = false,
    gender: 'male' | 'female' = 'male',
    speakerFighterId?: FighterId
  ) {
    if (this.muted || !this.voicesEnabled || typeof window === 'undefined') return;
    this.unlock();

    const isCrowd =
      category === 'crowd_positive' ||
      category === 'crowd_character' ||
      category === 'crowd_negative';

    const minCatCooldown =
      category === 'referee_warning'
        ? 1800
        : category === 'player_voice'
        ? 5500
        : category === 'announcer_bn' || category === 'fight_start_en'
        ? 700
        : 2200;
    const now = performance.now();
    const lastCat = this.lastVoiceTimeByCat.get(category) ?? 0;

    if (!force) {
      if (now - lastCat < minCatCooldown) return;
      if (isCrowd) {
        if (now - this.lastCrowdShoutTime < 1800) return;
      } else if (this.isDialogueBusy() || now - this.lastAnyDialogueTime < 1400) {
        return;
      }
    } else if (!isCrowd && this.isDialogueBusy() && category !== 'fight_start_en') {
      // Queue priority dialogue briefly so the currently playing voice line completes without cutoff
      if (this.queuedTimerId) window.clearTimeout(this.queuedTimerId);
      this.queuedTimerId = window.setTimeout(() => {
        this.queuedTimerId = 0;
        this.speakCategory(category, entry, true, gender, speakerFighterId);
      }, 360);
      return;
    }

    const url = this.resolveClipUrl(category, entry, gender);
    if (!url) {
      return;
    }

    // Per-clip cooldown prevents repeating the exact same line too soon during combat
    if (!force) {
      const clipCooldownMs = category === 'player_voice' ? 18000 : isCrowd ? 9000 : 6000;
      const lastUrlAt = this.lastPlayedTimeByUrl.get(url) ?? 0;
      if (now - lastUrlAt < clipCooldownMs) return;
    }

    this.lastVoiceTimeByCat.set(category, now);
    this.lastPlayedUrlByCat.set(category, url);
    this.lastPlayedTimeByUrl.set(url, now);
    if (isCrowd) this.lastCrowdShoutTime = now;
    else this.lastAnyDialogueTime = now;

    // Positional stereo spread across the stadium for crowd voices & fixed unique identity per fighter
    const panStops = [-0.76, 0.72, -0.34, 0.36, 0.0];
    let pan = 0;
    let gainScale = 1.0;
    let rate = 1.0;
    if (isCrowd) {
      pan = panStops[this.panCycleIdx % panStops.length];
      this.panCycleIdx += 1;
      gainScale = 0.84 + Math.random() * 0.24;
      rate = 0.96 + Math.random() * 0.08;
    } else if (category === 'player_voice') {
      const profile = speakerFighterId ? CHARACTER_VOICE_PROFILE[speakerFighterId] : undefined;
      if (profile) {
        pan = profile.pan;
        gainScale = profile.gainScale;
        rate = profile.rate;
      } else {
        pan = gender === 'female' ? 0.16 : -0.15;
        gainScale = 1.08;
        rate = gender === 'female' ? 1.04 : 0.96;
      }
    } else {
      pan = 0;
      gainScale = 1.15;
      rate = 1.0;
    }

    const cached = this.bufferCache.get(url);
    if (cached) {
      this.playDecodedBuffer(cached, category, { pan, gainScale, rate, isPriority: force });
      return;
    }

    // Load asynchronously on first touch if not yet cached
    const fallbackText = typeof entry === 'string' ? entry : entry.text;
    void this.loadAudioBuffer(url).then((buf) => {
      if (this.muted || !this.voicesEnabled) return;
      if (buf) {
        this.playDecodedBuffer(buf, category, { pan, gainScale, rate, isPriority: force });
      } else if ((!isCrowd || category === 'crowd_character') && fallbackText) {
        // Temporary Bengali browser-speech fallback when a WAV clip has not yet been generated
        this.speakWithBrowserFallback(fallbackText, category, gender, force, speakerFighterId);
      }
    });
  }

  // Layered multi-spectator stadium burst (male + female voices shouting from left/right/center!)
  public playCrowdBurst(urls: string[], intensity = 0.85) {
    if (this.muted || !this.voicesEnabled || !urls.length) return;
    this.unlock();
    this.playCrowdSwell(intensity);

    const unique = Array.from(new Set(urls)).slice(0, 3);
    const pans = [-0.74, 0.76, 0.05];
    unique.forEach((url, idx) => {
      const delaySec = idx === 0 ? 0.0 : idx * 0.22 + Math.random() * 0.12;
      const pan = pans[idx % pans.length];
      const gainScale = (idx === 0 ? 1.05 : 0.78 + Math.random() * 0.18) * Math.min(1.15, 0.75 + intensity * 0.35);
      const rate = 0.95 + Math.random() * 0.11;
      const cached = this.bufferCache.get(url);
      if (cached) {
        this.playDecodedBuffer(cached, 'crowd_positive', { pan, gainScale, rate, delaySec });
      } else {
        void this.loadAudioBuffer(url).then((buf) => {
          if (buf && !this.muted && this.voicesEnabled) {
            this.playDecodedBuffer(buf, 'crowd_positive', { pan, gainScale, rate, delaySec });
          }
        });
      }
    });
    this.lastCrowdShoutTime = performance.now();
  }

  public speakFightStartEnglish() {
    this.speakCategory('fight_start_en', 'FIGHT!', true);
  }

  public speakBengali(
    entry: string | DialogueEntry,
    category: Exclude<VoiceCategory, 'fight_start_en'> = 'announcer_bn',
    force = false,
    gender: 'male' | 'female' = 'male'
  ) {
    this.speakCategory(category, entry, force, gender);
  }

  public dispose() {
    if (this.musicTimerId) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = 0;
    }
    if (this.duckTimerId) {
      window.clearTimeout(this.duckTimerId);
      this.duckTimerId = 0;
    }
    this.stopAllVoices();
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
      } catch {
        // ignore
      }
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
