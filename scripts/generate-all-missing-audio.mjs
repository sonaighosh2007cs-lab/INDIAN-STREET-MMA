import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const ROOT = process.cwd();
const PLAYER_DIR = path.join(ROOT, 'public', 'audio', 'bengali', 'player');
const REF_DIR = path.join(ROOT, 'public', 'audio', 'bengali', 'referee');
const CROWD_DIR = path.join(ROOT, 'public', 'audio', 'bengali', 'crowd');
fs.mkdirSync(PLAYER_DIR, { recursive: true });
fs.mkdirSync(REF_DIR, { recursive: true });
fs.mkdirSync(CROWD_DIR, { recursive: true });

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const BATCHES = [
  {
    name: 'male_player_and_ref',
    voice: 'Fenrir',
    style:
      'Expressive Indian Kolkata Bengali voice acting for a street fighting game. Speak each numbered item distinctly with a clear 2-second silence between items.',
    clips: [
      { out: path.join(PLAYER_DIR, 'street_angry_3_m.wav'), text: 'ওরে গাধা, আমায় মারবি?!' },
      { out: path.join(PLAYER_DIR, 'idle_taunt_m.wav'), text: 'ভয় পেয়ে গেলি?' },
      { out: path.join(REF_DIR, 'nijeder_modhye_marpit.wav'), text: 'নিজেদের মধ্যে মারপিট করো, আমাকে কেন মারছো?' },
    ],
  },
  {
    name: 'female_player',
    voice: 'Kore',
    style:
      'Fierce, sarcastic, bold Indian Kolkata Bengali female street fighter voice acting. Speak each separate line clearly with a clear 2-second silence between lines.',
    clips: [
      { out: path.join(PLAYER_DIR, 'street_taunt_2_f.wav'), text: 'আরে, তোর কেমন খেলা দ্যাখ!' },
      { out: path.join(PLAYER_DIR, 'street_angry_3_f.wav'), text: 'ওরে গাধা, আমায় মারবি?!' },
      { out: path.join(PLAYER_DIR, 'idle_taunt_f.wav'), text: 'ভয় পেয়ে গেলি?' },
    ],
  },
  {
    name: 'male_crowd',
    voice: 'Charon',
    style:
      'Loud, roaring, excited Kolkata Bengali male stadium crowd fan cheering during an MMA fight. Leave a clear 2-second silent pause between each separate chant.',
    clips: [
      { out: path.join(CROWD_DIR, 'marun_marun_m1.wav'), text: 'মারুন! মারুন!' },
      { out: path.join(CROWD_DIR, 'darun_hochhe_m1.wav'), text: 'দারুণ হচ্ছে!' },
      { out: path.join(CROWD_DIR, 'aro_marun_m1.wav'), text: 'আরও মারুন!' },
      { out: path.join(CROWD_DIR, 'bah_ki_mar_m1.wav'), text: 'বাহ! দারুণ দারুণ!' },
      { out: path.join(CROWD_DIR, 'heavy_marche_m1.wav'), text: 'ও কি মারল!' },
      { out: path.join(CROWD_DIR, 'oi_to_bhalo_m1.wav'), text: 'ওই তো! ভালো হয়েছে!' },
      { out: path.join(CROWD_DIR, 'chaliye_jan_m1.wav'), text: 'চালিয়ে যান!' },
      { out: path.join(CROWD_DIR, 'marun_chharben_na_m1.wav'), text: 'মারুন! ছাড়বেন না!' },
      { out: path.join(CROWD_DIR, 'marun_pisi_m1.wav'), text: 'মারুন পিসি, মারুন!' },
    ],
  },
  {
    name: 'female_crowd',
    voice: 'Zephyr',
    style:
      'Loud, thrilled, energetic Kolkata Bengali female spectator cheering at an MMA match. Leave a clear 2-second silent pause between each separate chant.',
    clips: [
      { out: path.join(CROWD_DIR, 'marun_marun_f1.wav'), text: 'মারুন! মারুন!' },
      { out: path.join(CROWD_DIR, 'darun_hochhe_f1.wav'), text: 'দারুণ হচ্ছে!' },
      { out: path.join(CROWD_DIR, 'aro_marun_f1.wav'), text: 'আরও মারুন!' },
      { out: path.join(CROWD_DIR, 'bah_ki_mar_f1.wav'), text: 'বাহ! দারুণ দারুণ!' },
      { out: path.join(CROWD_DIR, 'marun_pisi_f1.wav'), text: 'মারুন পিসি, মারুন!' },
    ],
  },
];

// Robust silence splitter: keeps the (expectedCount - 1) LONGEST internal silences as cut points
function splitWavByLongestSilences(buf, expectedCount) {
  const headerSize = 44;
  const sampleRate = buf.readUInt32LE(24);
  const channels = buf.readUInt16LE(22);
  const bitsPerSample = buf.readUInt16LE(34);
  const frameBytes = (bitsPerSample / 8) * channels;
  const totalFrames = Math.floor((buf.length - headerSize) / frameBytes);

  if (expectedCount <= 1) return [buf];

  const winFrames = Math.floor(sampleRate * 0.02); // 20ms window
  const numWins = Math.floor(totalFrames / winFrames);
  const rms = new Float32Array(numWins);
  for (let w = 0; w < numWins; w++) {
    let sumSq = 0;
    const base = headerSize + w * winFrames * frameBytes;
    for (let i = 0; i < winFrames; i++) {
      const s = buf.readInt16LE(base + i * frameBytes);
      sumSq += s * s;
    }
    rms[w] = Math.sqrt(sumSq / winFrames);
  }

  const silenceThr = 380;
  // Find first and last active window so leading/trailing silence isn't picked as a split gap
  let firstActive = 0;
  while (firstActive < numWins && rms[firstActive] < silenceThr) firstActive++;
  let lastActive = numWins - 1;
  while (lastActive > firstActive && rms[lastActive] < silenceThr) lastActive--;

  const gaps = [];
  let gapStart = null;
  for (let w = firstActive; w <= lastActive; w++) {
    if (rms[w] < silenceThr) {
      if (gapStart === null) gapStart = w;
    } else if (gapStart !== null) {
      const len = w - gapStart;
      if (len >= 8) {
        // >= 160ms quiet span
        gaps.push({ start: gapStart, end: w, len, mid: Math.floor((gapStart + w) / 2) });
      }
      gapStart = null;
    }
  }

  if (gaps.length < expectedCount - 1) {
    throw new Error(`Not enough silence gaps: found ${gaps.length}, need ${expectedCount - 1}`);
  }

  // Choose the (expectedCount - 1) longest silences, then sort chronologically
  const cutPoints = gaps
    .sort((a, b) => b.len - a.len)
    .slice(0, expectedCount - 1)
    .sort((a, b) => a.mid - b.mid);

  const bounds = [Math.max(0, firstActive - 3), ...cutPoints.map((g) => g.mid), Math.min(numWins, lastActive + 4)];
  const results = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    // Trim leading/trailing silence cleanly within each segment
    let s = bounds[i];
    let e = bounds[i + 1];
    while (s < e - 1 && rms[s] < silenceThr) s++;
    while (e > s + 1 && rms[e - 1] < silenceThr) e--;
    s = Math.max(0, s - 3);
    e = Math.min(numWins, e + 4);

    const startByte = headerSize + s * winFrames * frameBytes;
    const endByte = headerSize + e * winFrames * frameBytes;
    const pcm = buf.subarray(startByte, endByte);
    const hdr = Buffer.alloc(headerSize);
    buf.copy(hdr, 0, 0, headerSize);
    hdr.writeUInt32LE(36 + pcm.length, 4);
    hdr.writeUInt32LE(pcm.length, 40);
    results.push(Buffer.concat([hdr, pcm]));
  }
  return results;
}

async function runBatch(batch) {
  const missing = batch.clips.filter((c) => !fs.existsSync(c.out) || fs.statSync(c.out).size < 2000);
  if (missing.length === 0) {
    console.log(`SKIP ${batch.name} (all exist)`);
    return;
  }

  const cleanPrompt = missing.map((c) => c.text).join('\n\n...\n\n...\n\n');

  const res = await ai.interactions.create({
    model: 'gemini-3.8-flash-tts',
    input: [
      {
        type: 'text',
        text: cleanPrompt,
        annotations: [{ type: 'speech_metadata', style: batch.style }],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ language: 'bn-IN', voice: batch.voice }],
    },
    store: false,
  });

  const b64 = res.output_audio?.data;
  if (!b64) throw new Error(`No audio data for batch ${batch.name}`);
  const wav = Buffer.from(b64, 'base64');
  console.log(`GOT batch ${batch.name}: ${wav.length} bytes for ${missing.length} clips`);

  const parts = splitWavByLongestSilences(wav, missing.length);
  parts.forEach((part, idx) => {
    fs.writeFileSync(missing[idx].out, part);
    const durSec = ((part.length - 44) / (wav.readUInt32LE(24) * 2)).toFixed(2);
    console.log(`  SAVED ${path.basename(missing[idx].out)} (${part.length}B, ~${durSec}s)`);
  });
}

async function main() {
  for (const batch of BATCHES) {
    await runBatch(batch);
  }
  console.log('ALL 20 MISSING BENGALI WAV CLIPS GENERATED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
