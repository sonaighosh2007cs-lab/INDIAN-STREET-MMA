import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'audio', 'bengali', 'player');
fs.mkdirSync(OUT_DIR, { recursive: true });

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

function readWavPcm16(buf) {
  let offset = 12;
  let sampleRate = 24000;
  let dataOffset = 44;
  let dataSize = buf.length - 44;
  while (offset < buf.length - 8) {
    const id = buf.subarray(offset, offset + 4).toString('ascii');
    const size = buf.readUInt32LE(offset + 4);
    if (id === 'fmt ') sampleRate = buf.readUInt32LE(offset + 12);
    else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = size;
      break;
    }
    offset += 8 + size;
  }
  const numSamples = Math.floor(dataSize / 2);
  const samples = new Int16Array(numSamples);
  for (let i = 0; i < numSamples; i++) {
    samples[i] = buf.readInt16LE(dataOffset + i * 2);
  }
  return { sampleRate, samples };
}

function writeWavPcm16(filePath, samples, sampleRate) {
  const dataSize = samples.length * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i++) {
    buf.writeInt16LE(samples[i], 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

function splitBySilence(buf, expectedCount) {
  const { sampleRate, samples } = readWavPcm16(buf);
  const winMs = 20;
  const winLen = Math.floor((sampleRate * winMs) / 1000);
  const totalWins = Math.floor(samples.length / winLen);
  const rms = new Float32Array(totalWins);
  for (let w = 0; w < totalWins; w++) {
    let sum = 0;
    const base = w * winLen;
    for (let i = 0; i < winLen; i++) {
      const v = samples[base + i] / 32768;
      sum += v * v;
    }
    rms[w] = Math.sqrt(sum / winLen);
  }

  const extract = (thresh, minGapSec) => {
    const minGapWins = Math.round((minGapSec * 1000) / winMs);
    const minSegWins = 6;
    const segs = [];
    let inSeg = false;
    let startW = 0;
    let silenceCount = 0;
    for (let w = 0; w < totalWins; w++) {
      const loud = rms[w] >= thresh;
      if (!inSeg) {
        if (loud) {
          inSeg = true;
          startW = w;
          silenceCount = 0;
        }
      } else if (loud) {
        silenceCount = 0;
      } else {
        silenceCount++;
        if (silenceCount >= minGapWins) {
          const endW = w - silenceCount + 1;
          if (endW - startW >= minSegWins) segs.push({ startW, endW });
          inSeg = false;
          silenceCount = 0;
        }
      }
    }
    if (inSeg) {
      const endW = totalWins - silenceCount;
      if (endW - startW >= minSegWins) segs.push({ startW, endW });
    }
    return segs;
  };

  for (const g of [0.7, 0.55, 0.85, 0.42, 0.95, 0.34, 1.1]) {
    for (const t of [0.014, 0.02, 0.01, 0.028, 0.036]) {
      const segs = extract(t, g);
      if (segs.length === expectedCount) {
        return { sampleRate, samples, winLen, segs, exact: true };
      }
    }
  }
  return { sampleRate, samples, winLen, segs: extract(0.016, 0.6), exact: false };
}

async function synthText(text, voice, style) {
  const res = await ai.interactions.create({
    model: 'gemini-3.8-flash-tts',
    input: [
      {
        type: 'text',
        text,
        annotations: [{ type: 'speech_metadata', style }],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ language: 'bn-IN', voice }],
    },
    store: false,
  });
  const b64 = res.output_audio?.data;
  if (!b64) throw new Error('No output_audio.data returned');
  return Buffer.from(b64, 'base64');
}

async function saveSingle(filename, text, voice, style) {
  const out = path.join(OUT_DIR, filename);
  if (fs.existsSync(out) && fs.statSync(out).size > 2000) {
    console.log(`CACHED    ${filename} (${fs.statSync(out).size} bytes)`);
    return;
  }
  const buf = await synthText(text, voice, style);
  fs.writeFileSync(out, buf);
  console.log(`GENERATED ${filename} (${buf.length} bytes)`);
}

async function savePack(label, files, lines, voice, style) {
  const allCached = files.every((f) => {
    const p = path.join(OUT_DIR, f);
    return fs.existsSync(p) && fs.statSync(p).size > 2000;
  });
  if (allCached) {
    console.log(`CACHED    pack ${label}`);
    return;
  }
  const prompt = lines.join('\n...\n...\n');
  const buf = await synthText(
    prompt,
    voice,
    `${style}. Read each separate line briskly with a clear 1.2 second silent pause between lines.`
  );
  const split = splitBySilence(buf, files.length);
  console.log(`PACK ${label}: found ${split.segs.length}/${files.length} segments (exact=${split.exact})`);
  if (!split.exact) {
    fs.writeFileSync(`/tmp/${label}.wav`, buf);
    throw new Error(`Segment count mismatch for ${label}: ${split.segs.length} != ${files.length} (saved /tmp/${label}.wav)`);
  }
  const pad = Math.floor(split.sampleRate * 0.06);
  for (let i = 0; i < files.length; i++) {
    const s = split.segs[i];
    const startIdx = Math.max(0, s.startW * split.winLen - pad);
    const endIdx = Math.min(split.samples.length, s.endW * split.winLen + pad);
    const slice = split.samples.subarray(startIdx, endIdx);
    const out = path.join(OUT_DIR, files[i]);
    writeWavPcm16(out, slice, split.sampleRate);
    console.log(`SLICED    ${files[i]} (${slice.length * 2 + 44} bytes)`);
  }
}

async function main() {
  // 1. Victory trash-talk (exact requested line!) - male & female
  await saveSingle(
    'victory_ludo_m.wav',
    'যা বাড়ি গিয়ে লুডো খেল, এম এম এ তোর জন্য না! এই গেম তোর জন্য না!',
    'Fenrir',
    'Fast, triumphant, hilarious, cocky young Bengali male MMA fighter mocking his defeated rival in authentic Kolkata Bengali accent, punchy energetic delivery'
  );
  await saveSingle(
    'victory_ludo_f.wav',
    'যা বাড়ি গিয়ে লুডো খেল, এম এম এ তোর জন্য না! এই গেম তোর জন্য না!',
    'Kore',
    'Fast, triumphant, hilarious, sharp-tongued Bengali female fighter teasing her defeated rival in authentic Kolkata Bengali accent, confident lively delivery'
  );

  // 2. Knockback angry reactions (fast, furious, comedic street-fighter tone, clean phrasing)
  await saveSingle(
    'knockback_angry_m.wav',
    'ধুর ছাই! আমারে মারলি? দাঁড়া, তোরে দেখাচ্ছি!',
    'Puck',
    'Very fast, furious, shocked and comedic angry Bengali male street fighter getting knocked back hard and shouting back fiercely, authentic Kolkata Bengali accent'
  );
  await saveSingle(
    'knockback_angry_f.wav',
    'ধুর ছাই! আমারে মারলি? দাঁড়া, তোরে দেখাচ্ছি!',
    'Zephyr',
    'Very fast, furious, shocked and comedic angry Bengali female street fighter getting knocked back hard and shouting back fiercely, authentic Kolkata Bengali accent'
  );

  // 3. Damage reactions (4 fast, angry, funny clips packed per gender)
  await savePack(
    'damage_male',
    ['dmg_dhur_baba_m.wav', 'dmg_ish_laglo_m.wav', 'dmg_ore_dara_m.wav', 'dmg_tham_dekha_m.wav'],
    ['ধুর বাবা!', 'ইশ, লাগলো!', 'ওরে দাঁড়া, দাঁড়া!', 'থাম, তোকে দেখাচ্ছি!'],
    'Charon',
    'Short, fast, angry, funny Bengali male MMA fighter reacting immediately to taking a hard punch in the ring, authentic Kolkata Bengali accent'
  );

  await savePack(
    'damage_female',
    ['dmg_dhur_baba_f.wav', 'dmg_ish_laglo_f.wav', 'dmg_ore_dara_f.wav', 'dmg_tham_dekha_f.wav'],
    ['ধুর বাবা!', 'ইশ, লাগলো!', 'ওরে দাঁড়া, দাঁড়া!', 'থাম, তোকে দেখাচ্ছি!'],
    'Kore',
    'Short, fast, angry, funny Bengali female MMA fighter reacting immediately to taking a hard punch in the ring, authentic Kolkata Bengali accent'
  );

  console.log('\nALL NEW BENGALI VOICE CLIPS READY!');
}

main().catch((err) => {
  console.error('ERROR:', err);
  process.exit(1);
});
