import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const ROOT = process.cwd();
const PLAYER_DIR = path.join(ROOT, 'public', 'audio', 'bengali', 'player');
const REF_DIR = path.join(ROOT, 'public', 'audio', 'bengali', 'referee');
fs.mkdirSync(PLAYER_DIR, { recursive: true });
fs.mkdirSync(REF_DIR, { recursive: true });

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Grouped into at most 2 TTS batches to stay well within free-tier daily quota.
// Already-generated files are skipped automatically.
const BATCHES = [
  {
    name: 'male_and_referee',
    voice: 'Fenrir',
    style:
      'Expressive Indian Kolkata Bengali street fighting game dialogue. Pause clearly with 1.2 seconds of silence between each separate line.',
    clips: [
      { out: path.join(PLAYER_DIR, 'street_angry_1_m.wav'), text: 'ধুর, একদম ফালতু!' },
      { out: path.join(PLAYER_DIR, 'street_taunt_2_m.wav'), text: 'আরে, তোর কেমন খেলা দ্যাখ!' },
      { out: path.join(PLAYER_DIR, 'street_angry_3_m.wav'), text: 'ওরে গাধা, আমায় মারবি?!' },
      { out: path.join(PLAYER_DIR, 'idle_taunt_m.wav'), text: 'ভয় পেয়ে গেলি?' },
      { out: path.join(REF_DIR, 'nijeder_modhye_marpit.wav'), text: 'নিজেদের মধ্যে মারপিট করো, আমাকে কেন মারছো?' },
    ],
  },
  {
    name: 'female',
    voice: 'Kore',
    style:
      'Fierce, sarcastic Indian Kolkata Bengali female street fighter dialogue. Pause clearly with 1.2 seconds of silence between each separate line.',
    clips: [
      { out: path.join(PLAYER_DIR, 'street_angry_1_f.wav'), text: 'ধুর, একদম ফালতু!' },
      { out: path.join(PLAYER_DIR, 'street_taunt_2_f.wav'), text: 'আরে, তোর কেমন খেলা দ্যাখ!' },
      { out: path.join(PLAYER_DIR, 'street_angry_3_f.wav'), text: 'ওরে গাধা, আমায় মারবি?!' },
      { out: path.join(PLAYER_DIR, 'idle_taunt_f.wav'), text: 'ভয় পেয়ে গেলি?' },
    ],
  },
];

function splitWavBySilence(buf, expectedCount) {
  const headerSize = 44;
  const sampleRate = buf.readUInt32LE(24);
  const channels = buf.readUInt16LE(22);
  const bitsPerSample = buf.readUInt16LE(34);
  const bytesPerSample = bitsPerSample / 8;
  const frameBytes = bytesPerSample * channels;
  const totalFrames = Math.floor((buf.length - headerSize) / frameBytes);

  const winFrames = Math.floor(sampleRate * 0.04);
  const silenceThreshold = 420;
  const minSilenceWindows = 11; // ~0.44s
  const minSegFrames = Math.floor(sampleRate * 0.35);

  const silentWins = [];
  for (let i = 0; i + winFrames <= totalFrames; i += winFrames) {
    let sum = 0;
    for (let j = 0; j < winFrames; j++) {
      const sample = buf.readInt16LE(headerSize + (i + j) * frameBytes);
      sum += Math.abs(sample);
    }
    silentWins.push(sum / winFrames < silenceThreshold);
  }

  const segments = [];
  let segStart = null;
  let silentRun = 0;
  for (let w = 0; w < silentWins.length; w++) {
    if (!silentWins[w]) {
      if (segStart === null) segStart = w * winFrames;
      silentRun = 0;
    } else if (segStart !== null) {
      silentRun++;
      if (silentRun >= minSilenceWindows) {
        const segEnd = (w - silentRun + 2) * winFrames;
        if (segEnd - segStart >= minSegFrames) {
          segments.push([Math.max(0, segStart - Math.floor(sampleRate * 0.05)), Math.min(totalFrames, segEnd)]);
        }
        segStart = null;
        silentRun = 0;
      }
    }
  }
  if (segStart !== null && totalFrames - segStart >= minSegFrames) {
    segments.push([Math.max(0, segStart - Math.floor(sampleRate * 0.05)), totalFrames]);
  }
  if (segments.length !== expectedCount) {
    throw new Error(`Expected ${expectedCount} silence-split segments, got ${segments.length}`);
  }

  return segments.map(([s, e]) => {
    const pcm = buf.subarray(headerSize + s * frameBytes, headerSize + e * frameBytes);
    const hdr = Buffer.alloc(headerSize);
    buf.copy(hdr, 0, 0, headerSize);
    hdr.writeUInt32LE(36 + pcm.length, 4);
    hdr.writeUInt32LE(pcm.length, 40);
    return Buffer.concat([hdr, pcm]);
  });
}

async function runBatch(batch) {
  const missing = batch.clips.filter((c) => !fs.existsSync(c.out) || fs.statSync(c.out).size < 2000);
  if (missing.length === 0) {
    console.log(`SKIP batch ${batch.name} (all clips exist)`);
    return;
  }
  const combinedText = missing.map((c) => c.text).join('\n...\n...\n');
  const res = await ai.interactions.create({
    model: 'gemini-3.8-flash-tts',
    input: [
      {
        type: 'text',
        text: combinedText,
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
  if (!b64) throw new Error(`No audio data returned for batch ${batch.name}`);
  const wav = Buffer.from(b64, 'base64');
  const parts = missing.length === 1 ? [wav] : splitWavBySilence(wav, missing.length);
  parts.forEach((part, idx) => {
    fs.writeFileSync(missing[idx].out, part);
    console.log(`SAVED ${path.basename(missing[idx].out)} (${part.length} bytes)`);
  });
}

async function main() {
  for (const batch of BATCHES) {
    await runBatch(batch);
  }
  console.log('DONE!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
