import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const ROOT = process.cwd();
const OUT_BASE = path.join(ROOT, 'public', 'audio', 'bengali');

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const CLIPS = [
  // === CROWD: ENERGETIC MALE & FEMALE BENGALI SPECTATOR SHOUTS ===
  {
    file: 'crowd/marun_marun_m1.wav',
    text: 'মারুন! মারুন!',
    lang: 'bn-IN',
    voice: 'Puck',
    style: 'Loud, wild, energetic young Bengali male stadium spectator shouting enthusiastically at a live MMA fight, natural Kolkata Bengali accent, clearly pronouncing Marun, NOT Maro',
  },
  {
    file: 'crowd/marun_marun_f1.wav',
    text: 'মারুন! মারুন!',
    lang: 'bn-IN',
    voice: 'Kore',
    style: 'Loud, excited Bengali female spectator cheering passionately in a packed fighting arena, authentic Kolkata Bengali accent, crisp clear pronunciation of Marun',
  },
  {
    file: 'crowd/marun_didi_m1.wav',
    text: 'মারুন দিদি, মারুন!',
    lang: 'bn-IN',
    voice: 'Fenrir',
    style: 'Passionate, roaring Bengali male fan shouting loudly from the ringside crowd, natural Kolkata accent, clearly pronouncing Marun Didi Marun',
  },
  {
    file: 'crowd/marun_didi_f1.wav',
    text: 'মারুন দিদি, মারুন!',
    lang: 'bn-IN',
    voice: 'Zephyr',
    style: 'Thrilled Bengali female fan shouting loudly and cheerfully at a live match, authentic Bengali accent, crystal clear Marun Didi Marun',
  },
  {
    file: 'crowd/darun_hochhe_m1.wav',
    text: 'দারুণ হচ্ছে! দারুণ হচ্ছে!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Loud, pumped-up Bengali male spectator roaring in excitement during a huge combo, natural Kolkata Bengali accent',
  },
  {
    file: 'crowd/darun_hochhe_f1.wav',
    text: 'দারুণ হচ্ছে! দারুণ হচ্ছে!',
    lang: 'bn-IN',
    voice: 'Kore',
    style: 'Joyful, loud Bengali female spectator cheering wildly in a stadium, natural Bengali accent',
  },
  {
    file: 'crowd/heavy_marche_m1.wav',
    text: 'হেভি মারছে!',
    lang: 'bn-IN',
    voice: 'Fenrir',
    style: 'Shocked, hyped, loud Bengali male fan shouting after a brutal heavy strike in MMA, authentic Kolkata slang energy',
  },
  {
    file: 'crowd/aro_marun_m1.wav',
    text: 'আরও মারুন!',
    lang: 'bn-IN',
    voice: 'Puck',
    style: 'Aggressive, excited Bengali male spectator chanting loudly at ringside, clearly pronouncing Aaro Marun',
  },
  {
    file: 'crowd/aro_marun_f1.wav',
    text: 'আরও মারুন!',
    lang: 'bn-IN',
    voice: 'Zephyr',
    style: 'Energetic Bengali female spectator shouting loudly from the stands, clear pronunciation of Aaro Marun',
  },
  {
    file: 'crowd/bah_ki_mar_m1.wav',
    text: 'বাহ! কী মার!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Awestruck, booming Bengali male spectator shouting after a devastating punch, authentic Kolkata accent',
  },
  {
    file: 'crowd/bah_ki_mar_f1.wav',
    text: 'বাহ! কী মার!',
    lang: 'bn-IN',
    voice: 'Kore',
    style: 'Amazed, excited Bengali female fan screaming in appreciation after a huge kick, natural Bengali accent',
  },
  {
    file: 'crowd/chaliye_jan_m1.wav',
    text: 'চালিয়ে যান!',
    lang: 'bn-IN',
    voice: 'Puck',
    style: 'Loud, motivating Bengali male fan shouting encouragement at a live fighting match',
  },
  {
    file: 'crowd/oi_je_abar_marun_f1.wav',
    text: 'ওই যে! আবার মারুন!',
    lang: 'bn-IN',
    voice: 'Zephyr',
    style: 'Excited Bengali female spectator shouting and pointing loudly from the crowd, clearly pronouncing Marun',
  },
  {
    file: 'crowd/oi_to_bhalo_m1.wav',
    text: 'ওই তো! ভালো হয়েছে!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Loud, approving Bengali male spectator cheering after a clean takedown or hit, natural Kolkata accent',
  },
  {
    file: 'crowd/marun_chharben_na_m1.wav',
    text: 'মারুন! ছাড়বেন না!',
    lang: 'bn-IN',
    voice: 'Fenrir',
    style: 'Intense, fiery Bengali male ringside spectator shouting loudly, clearly pronouncing Marun',
  },
  {
    file: 'crowd/miss_tease_m1.wav',
    text: 'মিস করলি!',
    lang: 'bn-IN',
    voice: 'Puck',
    style: 'Playful, teasing, laughing Bengali male spectator mocking a missed punch from the crowd',
  },
  {
    file: 'crowd/hay_hay_miss_f1.wav',
    text: 'হায় হায়, মিস!',
    lang: 'bn-IN',
    voice: 'Zephyr',
    style: 'Amused, teasing Bengali female spectator gasping and laughing at a whiffed kick',
  },
  {
    file: 'crowd/eta_ki_holo_m1.wav',
    text: 'এটা কী হলো?!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Disbelieving, loud, dramatic Bengali male crowd reaction after an awkward miss',
  },
  {
    file: 'crowd/thik_kore_marun_m1.wav',
    text: 'আরে, ঠিক করে মারুন!',
    lang: 'bn-IN',
    voice: 'Fenrir',
    style: 'Rowdy, impatient Bengali male spectator shouting advice from ringside, clearly pronouncing Marun',
  },

  // === PLAYER VOICEOVER: MALE FIGHTERS ===
  {
    file: 'player/balta_khelte_pare_na_m.wav',
    text: 'বালটা খেলতে পারে না!',
    lang: 'bn-IN',
    voice: 'Fenrir',
    style: 'Cocky, mocking, furious street fighter taunting his opponent dismissively in natural Kolkata Bengali',
  },
  {
    file: 'player/miss_korli_m.wav',
    text: 'মিস করলি!',
    lang: 'bn-IN',
    voice: 'Puck',
    style: 'Fast, arrogant, laughing taunt from an adrenaline-filled Bengali MMA fighter dodging a punch',
  },
  {
    file: 'player/etodin_dhore_shikhe_m.wav',
    text: 'এতদিন ধরে শিখে এই খেলছিস?',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Smug, taunting, condescending Bengali fighter mocking his opponent fiercely',
  },
  {
    file: 'player/dekhli_kemon_marlam_m.wav',
    text: 'দেখলি? কেমন মারলাম!',
    lang: 'bn-IN',
    voice: 'Fenrir',
    style: 'Proud, triumphant, celebrating Bengali fighter shouting right after landing a huge combo',
  },
  {
    file: 'player/toke_hariyei_chharbo_m.wav',
    text: 'তোকে হারিয়েই ছাড়ব!',
    lang: 'bn-IN',
    voice: 'Puck',
    style: 'Fierce, fiery, determined Bengali fighter roaring with confidence in battle',
  },
  {
    file: 'player/dhur_thik_kore_mar_m.wav',
    text: 'ধুর! ঠিক করে মার!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Frustrated, angry, gritty Bengali street fighter barking aggressively mid-match',
  },
  {
    file: 'player/eta_ki_khelchish_m.wav',
    text: 'এটা কী খেলছিস?',
    lang: 'bn-IN',
    voice: 'Puck',
    style: 'Annoyed, scoffing, frustrated Bengali fighter reacting during combat',
  },
  {
    file: 'player/bhalo_kore_khel_m.wav',
    text: 'ভালো করে খেল!',
    lang: 'bn-IN',
    voice: 'Fenrir',
    style: 'Confident, commanding, aggressive Bengali fighter challenging his opponent',
  },
  {
    file: 'player/ebar_dekh_m.wav',
    text: 'এবার দেখ!',
    lang: 'bn-IN',
    voice: 'Puck',
    style: 'Explosive, fierce, confident shout right before unleashing an attack in Bengali',
  },
  {
    file: 'player/ar_parbi_na_m.wav',
    text: 'আর পারবি না!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Slightly breathless, exhausted yet fierce and victorious Bengali fighter breathing heavily mid-fight',
  },
  {
    file: 'player/dhur_abar_miss_m.wav',
    text: 'ধুর! আবার মিস করলি!',
    lang: 'bn-IN',
    voice: 'Fenrir',
    style: 'Mocking, amused, taunting Bengali fighter laughing at an opponent miss',
  },

  // === PLAYER VOICEOVER: FEMALE FIGHTER (for Mamata / female characters) ===
  {
    file: 'player/miss_korli_f.wav',
    text: 'মিস করলি!',
    lang: 'bn-IN',
    voice: 'Kore',
    style: 'Sharp, confident, teasing female Bengali fighter mocking a missed attack',
  },
  {
    file: 'player/dekhli_kemon_marlam_f.wav',
    text: 'দেখলি? কেমন মারলাম!',
    lang: 'bn-IN',
    voice: 'Zephyr',
    style: 'Triumphant, fierce, celebrating Bengali female fighter after landing a massive blow',
  },
  {
    file: 'player/toke_hariyei_chharbo_f.wav',
    text: 'তোকে হারিয়েই ছাড়ব!',
    lang: 'bn-IN',
    voice: 'Kore',
    style: 'Fierce, fiery, determined Bengali female fighter roaring confidently',
  },
  {
    file: 'player/ebar_dekh_f.wav',
    text: 'এবার দেখ!',
    lang: 'bn-IN',
    voice: 'Zephyr',
    style: 'Bold, aggressive, energetic Bengali female fighter about to counterattack',
  },
  {
    file: 'player/dhur_thik_kore_mar_f.wav',
    text: 'ধুর! ঠিক করে মার!',
    lang: 'bn-IN',
    voice: 'Kore',
    style: 'Feisty, frustrated, angry Bengali female fighter scolding her opponent',
  },
  {
    file: 'player/etodin_dhore_shikhe_f.wav',
    text: 'এতদিন ধরে শিখে এই খেলছিস?',
    lang: 'bn-IN',
    voice: 'Zephyr',
    style: 'Taunting, fiery, sharp Bengali female fighter mocking her opponent',
  },
  {
    file: 'player/ar_parbi_na_f.wav',
    text: 'আর পারবি না!',
    lang: 'bn-IN',
    voice: 'Kore',
    style: 'Breathless, exhausted yet fierce Bengali female fighter pressing forward',
  },

  // === REFEREE VOICEOVER (ONLY fight_start_en IS ENGLISH!) ===
  {
    file: 'referee/fight_start_en.wav',
    text: 'FIGHT!',
    lang: 'en-US',
    voice: 'Charon',
    style: 'Powerful, thunderous, booming UFC MMA octagon referee starting a championship round, shouting one explosive word',
  },
  {
    file: 'referee/bhalo_kore_khelo.wav',
    text: 'ভালো করে খেলো!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Stern, authoritative male Bengali MMA referee warning fighters cleanly in Kolkata Bengali',
  },
  {
    file: 'referee/niyom_mene_khelo.wav',
    text: 'নিয়ম মেনে খেলো!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Firm, commanding male Bengali referee enforcing the rules strictly',
  },
  {
    file: 'referee/sabdhane.wav',
    text: 'সাবধানে!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Sharp, alert, urgent male Bengali referee shout warning fighters',
  },
  {
    file: 'referee/thamun.wav',
    text: 'থামুন!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Loud, booming, commanding male Bengali referee shouting stop right now',
  },
  {
    file: 'referee/amake_marben_na.wav',
    text: 'ঠিক করে খেলো! আমাকে মারবেন না!',
    lang: 'bn-IN',
    voice: 'Fenrir',
    style: 'Angry, startled male Bengali referee shouting sternly after accidentally getting punched',
  },
  {
    file: 'referee/prastut_hao.wav',
    text: 'প্রস্তুত হও!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Crisp, dramatic male Bengali MMA referee preparing both fighters before the round',
  },
  {
    file: 'referee/niche_pore_gechhe.wav',
    text: 'নিচে পড়ে গেছে! চালিয়ে যান!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Urgent, loud male Bengali MMA referee calling ground combat live',
  },
  {
    file: 'referee/hold_legechhe.wav',
    text: 'সাবধান! হোল্ড লেগেছে!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Alert, tense male Bengali MMA referee reacting to a dangerous submission hold',
  },
  {
    file: 'referee/thamun_dariye_khelun.wav',
    text: 'থামুন! দাঁড়িয়ে খেলুন!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Loud, authoritative male Bengali referee breaking a clinch and standing fighters up',
  },
  {
    file: 'referee/ko_khela_shesh.wav',
    text: 'থামুন! থামুন! খেলা শেষ!',
    lang: 'bn-IN',
    voice: 'Fenrir',
    style: 'Urgent, dramatic male Bengali MMA referee waving off a knockout excitedly',
  },
  {
    file: 'referee/tap_korechhe.wav',
    text: 'ট্যাপ করেছে! খেলা শেষ!',
    lang: 'bn-IN',
    voice: 'Fenrir',
    style: 'Loud, decisive male Bengali MMA referee ending the match on a submission tap-out',
  },
  {
    file: 'referee/somoy_shesh.wav',
    text: 'সময় শেষ!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Loud, clear male Bengali referee ending the round as the bell rings',
  },
  {
    file: 'referee/bhalo_bachale.wav',
    text: 'ভালো বাঁচালে!',
    lang: 'bn-IN',
    voice: 'Charon',
    style: 'Sharp, impressed male Bengali referee reacting to a clean takedown escape',
  },
];

async function generateOne(clip, attempt = 1) {
  const outPath = path.join(OUT_BASE, clip.file);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 2000) {
    return { file: clip.file, status: 'cached', bytes: fs.statSync(outPath).size };
  }
  try {
    const res = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: clip.text,
          annotations: [
            {
              type: 'speech_metadata',
              style: clip.style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ language: clip.lang, voice: clip.voice }],
      },
      store: false,
    });
    const b64 = res.output_audio?.data;
    if (!b64) {
      throw new Error('No output_audio.data returned');
    }
    const buf = Buffer.from(b64, 'base64');
    fs.writeFileSync(outPath, buf);
    return { file: clip.file, status: 'generated', bytes: buf.length };
  } catch (err) {
    const msg = err?.message || String(err);
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 1200 * attempt));
      return generateOne(clip, attempt + 1);
    }
    return { file: clip.file, status: 'failed', error: msg };
  }
}

async function main() {
  const concurrency = 4;
  const results = [];
  for (let i = 0; i < CLIPS.length; i += concurrency) {
    const batch = CLIPS.slice(i, i + concurrency);
    const out = await Promise.all(batch.map((c) => generateOne(c)));
    for (const r of out) {
      results.push(r);
      console.log(
        r.status === 'failed'
          ? `FAIL  ${r.file}: ${r.error}`
          : `${r.status.toUpperCase().padEnd(9)} ${r.file} (${r.bytes} bytes)`
      );
    }
  }
  const ok = results.filter((r) => r.status !== 'failed').length;
  const fail = results.filter((r) => r.status === 'failed');
  console.log(`\nDone: ${ok}/${CLIPS.length} clips ready, ${fail.length} failed.`);
  if (fail.length > 0) {
    process.exitCode = 1;
  }
}

main();
